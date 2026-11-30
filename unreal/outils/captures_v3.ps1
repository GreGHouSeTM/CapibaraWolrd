# Terrain v3 : toutes les preuves en jeu autonome, par lot (éditeur fermé, sur secteur, plein écran 1920×1080, Épique).
# Chaque caméra (tag = étiquette, posée par 13_scene_v3.py) : un lancement court (-vue=<cam> -duree=3), capture HighResShot copiée dans
# docs/u1/terrain-v3/<cam>.png ; puis mesures FPS (20 s) : Capyville en marche, la crique (eau à l'écran) avec et sans le maillage d'eau.
# Usage : powershell -File unreal\outils\captures_v3.ps1 [captures|mesures|tout]
param([string]$quoi = "tout")
$m = "C:\Users\greg7\Documents\CLAUDE\CapibaraWolrd\unreal\outils\mesure.ps1"
$dst = "C:\Users\greg7\Documents\CLAUDE\CapibaraWolrd\docs\u1\terrain-v3"
$mes = "C:\Users\greg7\Documents\CLAUDE\CapyWorld-UE\Mesures"
New-Item -ItemType Directory -Force $dst | Out-Null
if ((Get-CimInstance Win32_Battery).BatteryStatus -ne 2) { "ATTENTION : portable sur batterie (mesures non valables)" }
if ($quoi -ne "mesures") {
  foreach ($c in @("Vue_Ile", "Sol_1", "Sol_2", "Sol_3", "Sol_4", "Sol_5", "Sol_6", "Sous_Eau", "Mi_Eau", "FrameTest", "Sommet")) {
    $env:CAPY_EXEC = ""
    & $m "v3_$c" 1920 1080 100 /Game/Monde/Cartes/Monde "-vue=$c" "-duree=3" | Out-Null
    if (Test-Path "$mes\v3_$c\capture.png") { Copy-Item "$mes\v3_$c\capture.png" "$dst\$c.png" -Force; "$c : ok" } else { "$c : PAS DE CAPTURE" }
  }
}
if ($quoi -ne "captures") {
  $env:CAPY_EXEC = ""
  & $m "v3_fps_capyville" 1920 1080 100 /Game/Monde/Cartes/Monde "-aller=hub" "-marche" "-duree=20" | Out-Null
  & $m "v3_fps_crique" 1920 1080 100 /Game/Monde/Cartes/Monde "-vue=Sol_5" "-duree=20" | Out-Null
  $env:CAPY_EXEC = "r.Water.WaterMesh.Enabled 0"
  & $m "v3_fps_crique_sans_eau" 1920 1080 100 /Game/Monde/Cartes/Monde "-vue=Sol_5" "-duree=20" | Out-Null
  $env:CAPY_EXEC = ""
  "mesures faites"
}
