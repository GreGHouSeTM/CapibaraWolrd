# U2 Aurore 1 250 m : preuves en jeu autonome, par lot (éditeur fermé, sur secteur, plein écran 1920×1080).
# Caméras A1250_* (posées par unreal/py/26_aurore_1250.py) : capture HighResShot copiée dans docs/u1/terrain-aurore-1250/<etat>/<cam>.png ;
# puis mesures FPS de 20 s, comme captures_v3.ps1 : Capyville en marche, la crique (eau à l'écran) avec et sans le maillage d'eau.
# Usage : powershell -File unreal\outils\captures_aurore.ps1 avant|apres [captures|mesures|tout] [cam1,cam2…]
param([string]$etat = "avant", [string]$quoi = "tout", [string]$cams = "")
$m = "C:\Users\greg7\Documents\CLAUDE\CapibaraWolrd\unreal\outils\mesure.ps1"
$dst = "C:\Users\greg7\Documents\CLAUDE\CapibaraWolrd\docs\u1\terrain-aurore-1250\$etat"
$mes = "C:\Users\greg7\Documents\CLAUDE\CapyWorld-UE\Mesures"
New-Item -ItemType Directory -Force $dst | Out-Null
$secteur = ((Get-CimInstance Win32_Battery).BatteryStatus -eq 2)
if (-not $secteur) { "ATTENTION : portable sur batterie : aucune mesure de FPS (captures seulement)" }
$liste = @("A1250_Place", "A1250_W2", "A1250_W2_Aurore", "A1250_RueMarchande", "A1250_Ras_Place", "A1250_Ras_Crique", "A1250_Ras_Plaine")
if ($etat -eq "apres") { $liste += @("A1250_Sommet", "A1250_Col_Village", "A1250_Vire", "Sommet_Ouest", "Sommet_NE") }
if ($cams) { $liste = $cams.Split(",") }
if ($quoi -ne "mesures") {
  foreach ($c in $liste) {
    $env:CAPY_EXEC = ""
    & $m "a1250_${etat}_$c" 1920 1080 100 /Game/Monde/Cartes/Monde "-vue=$c" "-duree=3" | Out-Null
    if (Test-Path "$mes\a1250_${etat}_$c\capture.png") { Copy-Item "$mes\a1250_${etat}_$c\capture.png" "$dst\$c.png" -Force; "$c : ok" } else { "$c : PAS DE CAPTURE" }
  }
}
if ($quoi -ne "captures" -and $secteur) {
  $env:CAPY_EXEC = ""
  & $m "a1250_${etat}_fps_capyville" 1920 1080 100 /Game/Monde/Cartes/Monde "-aller=hub" "-marche" "-duree=20" | Out-Null
  & $m "a1250_${etat}_fps_crique" 1920 1080 100 /Game/Monde/Cartes/Monde "-vue=Sol_5" "-duree=20" | Out-Null
  $env:CAPY_EXEC = "r.Water.WaterMesh.Enabled 0"
  & $m "a1250_${etat}_fps_crique_sans_eau" 1920 1080 100 /Game/Monde/Cartes/Monde "-vue=Sol_5" "-duree=20" | Out-Null
  $env:CAPY_EXEC = ""
  "mesures faites (dossiers $mes\a1250_${etat}_fps_*)"
}
