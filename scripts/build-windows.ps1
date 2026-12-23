# Build the application and an isolated, hidden QA twin from the same assets.
# -Package bundles the release already verified here without rebuilding it.
# -Package -Sign <Author's tools\sign_windows.py> signs a tagged release on the way.
param([switch]$Package, [switch]$Offline, [string]$Sign)
$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath (Join-Path $PSScriptRoot '..')
try {
    if ($env:OS -ne 'Windows_NT' -or ![Environment]::Is64BitOperatingSystem) {
        throw 'Run this build on Windows x64.'
    }
    if (!(Test-Path -LiteralPath 'node_modules/.bin/tauri.cmd')) { throw 'Run npm ci first.' }
    $null = New-Item -ItemType Directory -Force -Path 'review','qa'
    if ($Sign -and !$Package) { throw 'Build and test first. Then use -Package -Sign.' }
    $env:OPENSTAGE_SETUP_SIGNED = ''
    if (!$Package) {
        & npm.cmd test
        if ($LASTEXITCODE) { throw 'Editor build or tests failed.' }
        $options = @('--manifest-path','src-tauri/Cargo.toml','--release','--locked','--bin','openstage-explainer')
        if ($Offline) { $options += '--offline' }
        & cargo test @options --features custom-protocol
        if ($LASTEXITCODE) { throw 'Native tests failed.' }
        & cargo build @options --features custom-protocol,qa
        if ($LASTEXITCODE) { throw 'Test executable failed to build.' }
        Copy-Item -LiteralPath 'src-tauri/target/release/openstage-explainer.exe' -Destination 'qa/OpenStage-Test.exe' -Force
        & cargo build @options --features custom-protocol
        if ($LASTEXITCODE) { throw 'Release executable failed to build.' }
    }
    if ($Sign) {
        python scripts/kokoro_kit.py --verify
        if ($LASTEXITCODE) { throw 'Prepare the reviewed starter voices first.' }
        python scripts/sign-release.py $Sign
        if ($LASTEXITCODE) { throw 'The programs were not signed.' }
    }
    node scripts/verify-embedded.mjs
    if ($LASTEXITCODE) { throw 'The two binaries do not share the tested editor.' }
    if ($Package) {
        python scripts/kokoro_kit.py --verify
        if ($LASTEXITCODE) { throw 'Prepare the reviewed starter voices before packaging.' }
        $options = @('--bundles','nsis','--ci','--no-binary-patching')
        if ($Sign) {
            $options += @('--config','review/signing.conf.json')
            $env:OPENSTAGE_SETUP_SIGNED = if ($env:OPENSTAGE_SIGN_DRY_RUN -eq '1') { 'rehearsal' } else { 'yes' }
        } else { $options += @('--no-sign','--config','src-tauri/tauri.kokoro.conf.json') }
        & .\node_modules\.bin\tauri.cmd bundle @options
        if ($LASTEXITCODE) { throw 'Installer bundling failed.' }
        if ($Sign) {
            $setup = Get-ChildItem 'src-tauri/target/release/bundle/nsis/OpenStage Explainer_*-setup.exe' | Sort-Object LastWriteTime | Select-Object -Last 1
            python scripts/sign-release.py --check $Sign $setup.FullName
            if ($LASTEXITCODE) { throw 'Setup is not signed.' }
        }
        python scripts/verify-setup.py
        if ($LASTEXITCODE) { throw 'Installer or portable verification failed.' }
    }
} finally {
    $env:OPENSTAGE_SETUP_SIGNED = ''
    Pop-Location
}
