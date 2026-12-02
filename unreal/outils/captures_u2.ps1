# U2.1 passe P0 : preuves du blockout de Capyville en JEU AUTONOME NON CUIT (UnrealEditor.exe -game : le projet tel quel, sans les 48 min
# d'empaquetage ; la version empaquetée date d'U1). Éditeur fermé, sur secteur, plein écran 1920×1080, qualité Épique, aide masquée.
# Usage : powershell -File unreal\outils\captures_u2.ps1 [captures|mesures|tout]
param([string]$quoi = "tout")
$m = "C:\Users\greg7\Documents\CLAUDE\CapibaraWolrd\unreal\outils\mesure.ps1"
$dst = "C:\Users\greg7\Documents\CLAUDE\CapibaraWolrd\docs\u2\p0"
$mes = "C:\Users\greg7\Documents\CLAUDE\CapyWorld-UE\Mesures"
if ((Get-CimInstance Win32_Battery).BatteryStatus -ne 2) { "SUR BATTERIE : pas de mesure (relancer sur secteur)"; exit 2 }
if (Get-Process UnrealEditor -ErrorAction SilentlyContinue) { "éditeur ouvert : le fermer avant les mesures"; exit 3 }
$env:CAPY_EXE = ""; $env:CAPY_EXEC = ""
New-Item -ItemType Directory -Force $dst | Out-Null
$carte = "/Game/Monde/Cartes/Monde"
if ($quoi -in @("captures", "tout")) {
  $c = [ordered]@{
    "Aerienne_Etiquettes" = @("-vue=U2_Aerienne")
    "Place"               = @("-vue=U2_Place")
    "Rue_des_Bains"       = @("-vue=U2_RueBains")
    "Moulin_Torrent"      = @("-vue=U2_Moulin")
    "Butte_Pagode"        = @("-vue=U2_Butte")
    "Belvedere_W2"        = @("-aller=belvedere", "-vue=W2")
    "Nuit_Lanternes"      = @("-vue=U2_Nuit", "-nuit")
  }
  foreach ($k in $c.Keys) {
    & $m "u2p0_$k" 1920 1080 100 $carte ($c[$k] + @("-sansaide", "-duree=3")) | Out-Null
    if (Test-Path "$mes\u2p0_$k\capture.png") { Copy-Item "$mes\u2p0_$k\capture.png" "$dst\$k.png" -Force; "$k : ok" } else { "$k : PAS DE CAPTURE" }
  }
}
if ($quoi -in @("mesures", "tout")) {
  & $m "u2p0_fps_centre_jour" 1920 1080 100 $carte "-vue=U2_Centre" "-sansaide" "-duree=20" | Out-Null
  & $m "u2p0_fps_centre_nuit" 1920 1080 100 $carte "-vue=U2_Centre" "-nuit" "-sansaide" "-duree=20" | Out-Null
  & $m "u2p0_fps_marche_jour" 1920 1080 100 $carte "-aller=hub" "-marche" "-sansaide" "-duree=20" | Out-Null
  "mesures faites"
}
