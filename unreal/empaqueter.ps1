# U1 : empaquetage Windows (BuildCookRun), éditeur FERMÉ (16 Go de mémoire : le cuiseur est lourd).
# Configuration Development, choisie pour l'Alpha (voir docs/u1/COMPTE-RENDU-U1.md) : elle garde le profileur CSV, HighResShot et les
# options de ligne de commande des mesures (-vue, -nuit, -duree...), dont nos preuves ont besoin ; Shipping les retire.
# Sortie : C:\Users\greg7\Documents\CLAUDE\CapyWorld-UE\Empaquete\Windows\CapyWorld.exe ; journal : Saved\empaquetage.log.
# Usage : powershell -File unreal\empaqueter.ps1 [Development|Shipping]
param([string]$config = "Development")
$uat = "C:\Users\greg7\Epic Games\UE_5.9\Engine\Build\BatchFiles\RunUAT.bat"
$proj = "C:\Users\greg7\Documents\CLAUDE\CapyWorld-UE\CapyWorld.uproject"
$out = "C:\Users\greg7\Documents\CLAUDE\CapyWorld-UE\Empaquete"
$log = "C:\Users\greg7\Documents\CLAUDE\CapyWorld-UE\Saved\empaquetage.log"
if (Get-Process UnrealEditor -ErrorAction SilentlyContinue) { "L'éditeur est ouvert : le fermer avant d'empaqueter."; exit 1 }
if ((Get-CimInstance Win32_Battery).BatteryStatus -ne 2) { "ATTENTION : portable sur batterie" }
$t0 = Get-Date
& $uat BuildCookRun "-project=$proj" -noP4 -platform=Win64 "-clientconfig=$config" -build -cook -stage -pak -iostore -compressed -prereqs `
  -archive "-archivedirectory=$out" "-map=/Game/Monde/Cartes/Monde" -nocompileeditor -unattended -utf8output *> $log
$code = $LASTEXITCODE
$duree = [int]((Get-Date) - $t0).TotalSeconds
$exe = Get-ChildItem "$out\Windows" -Filter CapyWorld*.exe -ErrorAction SilentlyContinue | Select -First 1
$poids = if (Test-Path "$out\Windows") { [math]::Round((Get-ChildItem "$out\Windows" -Recurse -File | Measure-Object Length -Sum).Sum / 1MB) } else { 0 }
[ordered]@{ config = $config; code_retour = $code; duree_s = $duree; exe = [string]$exe.FullName; poids_mo = $poids } | ConvertTo-Json
