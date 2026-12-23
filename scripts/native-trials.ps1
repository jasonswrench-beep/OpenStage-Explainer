param(
    [Parameter(Mandatory)] [ValidateSet("lesson","primary","advanced","camera","locations","tour","practice","other","continuous","endurance","quick","props")] [string]$Group,
    [int]$Offset=340
)
# Run the isolated Windows checks in dependency order, keeping each run's log.
$ErrorActionPreference='Stop'
$groups=@{
  lesson=@("661 castlesson castrevise")
  practice=@("651 draftlesson reviselesson")
  primary=@("662 main restart","663 angles","664 coverage","665 voice","666 close")
  other=@("663 angles","664 coverage","665 voice","666 close")
  advanced=@("671 walk walkagain","672 locations reopen","673 performance roundtrip","674 film")
  camera=@("673 performance roundtrip")
  locations=@("671 walk walkagain","672 locations reopen","674 film")
  tour=@("675 tour")
  props=@("676 props propreturn")
  continuous=@("681 continuous retained")
  quick=@("682 shortfilm")
  endurance=@("683 endurance")
}
Push-Location -LiteralPath (Join-Path $PSScriptRoot "..")
$problems=@()
try{
  foreach($row in $groups[$Group]){
     $number,$phases=$row.Split(' ')
     $code=([int]$number)+$Offset
     $trial="run-$code"
     if(Test-Path -LiteralPath "qa\$trial"){throw "Use a fresh trial for $trial"}
     foreach($phase in $phases){
       $file="review\$trial-$phase.log"
       Write-Output ("Starting $trial $phase at "+(Get-Date -Format HH:mm:ss))
       try{
         & .\scripts\qa-run.ps1 -Step $phase -Trial $trial *> $file
         Write-Output "OK $trial $phase"
       }catch{
         $problems+="$trial $phase"
         Write-Output "Error in $trial $phase"
         Write-Output $_.Exception.Message
         if(Test-Path -LiteralPath $file){
           Get-Content -LiteralPath $file -Tail 5 | ForEach-Object {Write-Output $_.Substring(0,[math]::Min(320,$_.Length))}
         }
         break
       }
     }
  }
}finally{Pop-Location}
if($problems){throw "Native test failures in $problems"}

