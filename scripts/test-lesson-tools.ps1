# Use an unused offset for each run. This never opens the release app or user library.
param([ValidateRange(0,1000000)][int]$Offset=6100, [switch]$VerifyOnly, [switch]$WithBrowser)
$ErrorActionPreference = "Stop"
Push-Location -LiteralPath (Join-Path $PSScriptRoot "..")
function Invoke-ExplainerTrial([int]$Number, [string[]]$Steps) {
    foreach ($step in $Steps) {
        & .\scripts\qa-run.ps1 -Step $step -Trial "run-$Number"
        if ($LASTEXITCODE) { throw "Failed $step" }
    }
}
try {
    $proof = Get-Content "review/embedded.json" -Raw | ConvertFrom-Json
    if ((Get-FileHash "qa/OpenStage-Test.exe").Hash -ne $proof.test) { throw "Build the QA and release executables together first." }
    $speed,$readings,$materials,$extended = 1..4 | ForEach-Object { $Offset + $_ }
    if (!$VerifyOnly) {
        foreach ($number in $speed,$readings,$materials,$extended) {
            if (Test-Path -LiteralPath "qa/run-$number") { throw "Choose a fresh offset for this run." }
        }
        Invoke-ExplainerTrial $speed @("speed96")
        Invoke-ExplainerTrial $readings @("readings96","readback96")
        Invoke-ExplainerTrial $materials @("materials96")
        python scripts/check-teaching-files.py $speed $readings $materials
        if ($LASTEXITCODE) { throw "Export validation failed." }
        Invoke-ExplainerTrial $materials @("materialsreturn")
        Invoke-ExplainerTrial $extended @("extended96","extendedreturn")
    }
    python scripts/check-teaching-files.py $speed $readings $materials --reopened
    if ($LASTEXITCODE) { throw "The edited lesson did not survive moving and reopening." }
    python scripts/check-extended.py $extended
    if ($LASTEXITCODE) { throw "Long lesson verification failed." }
    if ($WithBrowser) {
        node scripts/check-offline-lessons.cjs $materials $extended
        if ($LASTEXITCODE) { throw "Offline playback or video checker failed." }
    }
} finally {
    Pop-Location
}
