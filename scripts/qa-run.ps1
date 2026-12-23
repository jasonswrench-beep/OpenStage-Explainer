param(
    [Parameter(Mandatory)] [ValidateSet("main","restart","voice","close","coverage","angles","draftlesson","reviselesson","castlesson","castrevise","tour","locations","reopen","film","performance","roundtrip","walk","walkagain","shortfilm","endurance","continuous","retained","props","propreturn","kokoro","kokororeturn","kokorosaved","speed96","readings96","readback96","materials96","materialsreturn","extended96","extendedreturn")] [string]$Step,
    [Parameter(Mandatory)] [ValidatePattern('^run-[0-9]+$')] [string]$Trial
)
$ErrorActionPreference="Stop"
$workspace = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot "..")).Path
$binary = "qa\OpenStage-Test.exe"
$program = (Resolve-Path -LiteralPath (Join-Path $workspace $binary)).Path
$run = Join-Path $workspace "qa\$Trial"
$directory = Join-Path $run "Explainer Data"
$inputs = Join-Path $directory "inputs"
$null=New-Item -ItemType Directory -Path $inputs -Force
if($Step -eq "main"){
    $null=New-Item -ItemType Directory -Path (Join-Path $run "Examples") -Force
    Copy-Item -LiteralPath (Join-Path $workspace "dist/lesson.txt") -Destination (Join-Path $run "Examples/Lesson.txt") -Force
    Copy-Item -LiteralPath (Join-Path $workspace "tools/video-check/output/Check a video.html") -Destination $run -Force
}
$log=Join-Path $directory "qa.jsonl"
$entries=0
if(Test-Path -LiteralPath $log){$entries=@(Get-Content -LiteralPath $log).Count}
foreach ($sample in @('Olive-cover.osexplain','Active-listening.osexplain','Look-at-the-speaker.osexplain','Face-the-speaker.osexplain')) {
    Copy-Item -LiteralPath (Join-Path $workspace "fixtures\$sample") -Destination $inputs -Force
}
if($Step -eq "tour"){Copy-Item -LiteralPath (Join-Path $workspace "qa\Location-tour.osexplain") -Destination $inputs -Force}
if($Step -eq "speed96"){
    Copy-Item -LiteralPath (Join-Path $workspace "dist/lesson.txt") -Destination (Join-Path $inputs "Lesson.txt") -Force
}
if($Step -eq "materialsreturn"){
    $extracted=Join-Path $workspace ("qa/moved-"+$Trial.Substring(4)+"/collaborator/source.osexplain")
    Copy-Item -LiteralPath $extracted -Destination (Join-Path $inputs "Performance.osexplain") -Force
}
if($Step -eq "extended96"){
    python (Join-Path $workspace "scripts/extended-lesson.py")
    if($LASTEXITCODE){throw "Could not create the extended narration."}
    foreach($name in @("Extended.wav","Extended.vtt")){
        Copy-Item -LiteralPath (Join-Path $workspace "qa/$name") -Destination $inputs -Force
    }
}
if($Step -eq "continuous"){
    $test=Join-Path $workspace 'qa'
    $source=Join-Path $test 'Narration.wav'
    $manifest=Get-Content -LiteralPath (Join-Path $test 'narration.json') -Raw | ConvertFrom-Json
    if((Get-FileHash -LiteralPath $source).Hash -ne $manifest.'Narration.wav'){throw 'Different test narration'}
    Copy-Item -LiteralPath $source -Destination $inputs
}
if($Step -eq "retained"){
    $saved=@(Get-ChildItem -File -LiteralPath (Join-Path $directory 'Exports\Projects') -Filter '*.osexplain')
    if($saved.Count -ne 1){throw 'Create one continuous recording before testing its portable copy.'}
    Copy-Item -LiteralPath $saved[0].FullName -Destination (Join-Path $inputs 'Continuous.osexplain')
}
if($Step -in @("shortfilm","endurance")){
    $n=if($Step -eq "shortfilm"){0}else{1}
    $test=Join-Path $workspace "examples"
    $case=(Get-Content -LiteralPath (Join-Path $test 'fixtures.json') -Raw | ConvertFrom-Json).cases[$n]
    $source=Join-Path $test $case.file
    if((Get-FileHash -LiteralPath $source).Hash -ne $case.sha256){throw "Wrong duration fixture"}
    Copy-Item -LiteralPath $source -Destination $inputs -Force
}
if($Step -eq "voice"){Copy-Item -LiteralPath (Join-Path $workspace "qa\script.docx") -Destination $inputs -Force}
if($Step -in @("locations","performance","props")){Copy-Item -LiteralPath (Join-Path $workspace "fixtures\Locations-2.osexplain") -Destination $inputs -Force}
if($Step -eq "kokoro"){
    $fixture=Join-Path $workspace "ready\Kokoro\Voice\huggingface\hub\models--hexgrad--Kokoro-82M\snapshots\f3ff3571791e39611d31c381e3a41a3af07b4987\voices\bf_lily.pt"
    Copy-Item -LiteralPath $fixture -Destination $inputs -Force
}
if($Step -in @("roundtrip","walkagain","propreturn","kokorosaved","readback96","extendedreturn")){
    $saved=@(Get-ChildItem -File -LiteralPath (Join-Path $directory "Exports\Projects") -Filter "*.osexplain")
    if($saved.Count -ne 1){throw "Run the matching first phase in this trial."}
    Copy-Item -LiteralPath $saved[0].FullName -Destination (Join-Path $inputs "Performance.osexplain")
}
$exe=Join-Path $run "OpenStage-Test.exe"
if(!(Test-Path -LiteralPath $exe)){
    Copy-Item -LiteralPath $program -Destination $exe
}elseif((Get-FileHash -LiteralPath $program).Hash -ne (Get-FileHash -LiteralPath $exe).Hash){
    throw "Use a fresh trial for a different application binary."
}
$profileBefore=$env:WEBVIEW2_USER_DATA_FOLDER
$voiceBefore=$env:OPENSTAGE_AVATAR_RUNTIME
try {
    if($Step -in @("kokoro","kokororeturn","speed96","readings96")){
        $env:OPENSTAGE_AVATAR_RUNTIME=if(Test-Path -LiteralPath (Join-Path $run "Kokoro")){$null}else{(Resolve-Path -LiteralPath (Join-Path $workspace "ready/English96")).Path}
    }elseif($Step -in @("kokorosaved","readback96","extended96","extendedreturn","materials96","materialsreturn")){
        $env:OPENSTAGE_AVATAR_RUNTIME="no-voice-pack"
    }
    $env:WEBVIEW2_USER_DATA_FOLDER=Join-Path $run "TestWebView"
    $proc=Start-Process -FilePath $exe -ArgumentList @("--portable","--check=$Step") -WorkingDirectory $run -WindowStyle Hidden -PassThru
} finally {
    $env:OPENSTAGE_AVATAR_RUNTIME=$voiceBefore
    $env:WEBVIEW2_USER_DATA_FOLDER=$profileBefore
}
$end=(Get-Date).AddMinutes($(if($Step -in @("endurance","extendedreturn")){45}else{6}))
while(!( $proc.WaitForExit(750) )){
    if(Test-Path -LiteralPath $log){
        $rows=@(Get-Content -LiteralPath $log -Encoding UTF8)
        if($rows.Count -gt $entries){
            $rows | Select-Object -Skip $entries | Write-Output
            $entries=$rows.Count
        }
    }
    if((Get-Date) -gt $end){
        $proc.Kill()
        throw "The isolated test timed out"
    }
}
if(Test-Path -LiteralPath $log){
    Get-Content -LiteralPath $log -Encoding UTF8 | Select-Object -Skip $entries
}
if($proc.ExitCode -ne 0){throw "OpenStage hidden test failed with exit code $($proc.ExitCode)"}
if(!(Test-Path -LiteralPath $log)){throw "Missing test report"}
$final=Get-Content -LiteralPath $log -Encoding UTF8 -Tail 1 | ConvertFrom-Json
if($Step -eq "close" -and $final.closing){
    $saved=Get-ChildItem -Path "$directory\projects\*\*.osexplain" | Where-Object { $_.Name -match '^[0-9]+\.osexplain$' }
    if(!$saved -or !(Select-String -LiteralPath $saved.FullName -SimpleMatch 'Keep the shoulder steady. Leave the hand relaxed.')){throw "Script not saved before closing"}
    Write-Output "Script recovered on immediate close."
}elseif(!$final.done -or $final.step -ne $Step){throw "Incomplete test report"}
