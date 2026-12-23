# Build the application and an isolated, hidden QA twin from the same assets.
# -Package bundles the release already verified here without rebuilding it.
param([switch]$Package, [switch]$Offline)
$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath (Join-Path $PSScriptRoot '..')
try {
    if ($env:OS -ne 'Windows_NT' -or ![Environment]::Is64BitOperatingSystem) {
        throw 'Run this build on Windows x64.'
    }
    if (!(Test-Path -LiteralPath 'node_modules/.bin/tauri.cmd')) { throw 'Run npm ci first.' }
    $null = New-Item -ItemType Directory -Force -Path 'review','qa'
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
    node scripts/verify-embedded.mjs
    if ($LASTEXITCODE) { throw 'The two binaries do not share the tested editor.' }
    if ($Package) {
        python scripts/kokoro_kit.py --verify
        if ($LASTEXITCODE) { throw 'Prepare the reviewed starter voices before packaging the Windows preview.' }
        & .\node_modules\.bin\tauri.cmd bundle --bundles nsis --ci --no-sign --no-binary-patching --config src-tauri/tauri.kokoro.conf.json
        if ($LASTEXITCODE) { throw 'Installer bundling failed.' }
        python scripts/verify-setup.py
        if ($LASTEXITCODE) { throw 'Installer or portable verification failed.' }
    }
} finally {
    Pop-Location
}
