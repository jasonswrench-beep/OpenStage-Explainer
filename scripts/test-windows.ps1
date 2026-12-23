# Keep each run in its own folders. Verification never launches the release.
param([ValidateRange(0,1000000)][int]$Offset=340, [switch]$VerifyOnly, [switch]$WithBrowser)
$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath (Join-Path $PSScriptRoot '..')
function Invoke-OpenStageCheck([string]$ScriptName, [string[]]$Values) {
    & python "scripts/$ScriptName.py" @Values
    if ($LASTEXITCODE) { throw "Failed $ScriptName" }
}
try {
    $proof = Get-Content 'review/embedded.json' -Raw | ConvertFrom-Json
    if ((Get-FileHash 'qa/OpenStage-Test.exe').Hash -ne $proof.test) { throw 'Rebuild the paired executables.' }
    if (!$VerifyOnly) {
        Invoke-OpenStageCheck 'qa-docx'
        Invoke-OpenStageCheck 'narration'
        foreach ($group in 'props','primary','lesson','continuous','quick','endurance','advanced','practice') {
            & .\scripts\native-trials.ps1 -Group $group -Offset $Offset
        }
    }
    foreach ($number in 651,661,662,663,664,665,666,671,672,673,674,676,681,682,683) {
        $run = "qa/run-$($number+$Offset)"
        if ((Get-FileHash "$run/OpenStage-Test.exe").Hash -ne $proof.test) {
            throw "Different executable in $run"
        }
        $log = Get-Content -LiteralPath "$run/Explainer Data/qa.jsonl" -Encoding UTF8 | ConvertFrom-Json
        if ($log | Where-Object { $_.error -or $_.csp -or $_.promise }) { throw "WebView error in $run" }
    }
    Invoke-OpenStageCheck 'check-windows' @((662+$Offset),(665+$Offset),(666+$Offset),(664+$Offset),(663+$Offset))
    Invoke-OpenStageCheck 'check-practice' @((651+$Offset))
    Invoke-OpenStageCheck 'check-practice' @((661+$Offset),'--cast')
    Invoke-OpenStageCheck 'check-duration' @('continuous',(681+$Offset))
    Invoke-OpenStageCheck 'check-duration' @('quick',(682+$Offset))
    Invoke-OpenStageCheck 'check-duration' @('endurance',(683+$Offset))
    Invoke-OpenStageCheck 'check-walk' @((671+$Offset))
    Invoke-OpenStageCheck 'check-locations' @((672+$Offset))
    Invoke-OpenStageCheck 'check-performance' @((673+$Offset))
    Invoke-OpenStageCheck 'check-film' @((674+$Offset))
    Invoke-OpenStageCheck 'check-props' @((676+$Offset))
    if ($WithBrowser) {
        node scripts/check-lesson-tools.cjs
        if ($LASTEXITCODE) { throw 'Pronunciations, teaching files or long lesson controls failed.' }
        node scripts/check-voices.cjs
        if ($LASTEXITCODE) { throw 'Narrator and optional voice controls failed.' }
        node scripts/check-recovery.cjs
        if ($LASTEXITCODE) { throw 'Recovery layout and keyboard checks failed.' }
        node scripts/check-player.cjs
        if ($LASTEXITCODE) { throw 'Offline player verification failed.' }
        node scripts/check-video.cjs $Offset
        if ($LASTEXITCODE) { throw 'Video check verification failed.' }
    }
    Write-Output 'Windows checks passed. See review for measurements.'
} finally {
    Pop-Location
}
