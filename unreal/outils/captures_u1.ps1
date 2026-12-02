# U1 (clôture, 2026-12-01) : preuves et mesures finales dans la VERSION EMPAQUETÉE (éditeur fermé, sur secteur, plein écran 1920×1080,
# qualité Épique, HUD d'aide masqué par -sansaide). Chaque lancement : mesure.ps1 avec $env:CAPY_EXE.
# Usage : powershell -File unreal\outils\captures_u1.ps1 [captures|mesures|demarrage|tout]
param([string]$quoi = "tout")
$m = "C:\Users\greg7\Documents\CLAUDE\CapibaraWolrd\unreal\outils\mesure.ps1"
$dst = "C:\Users\greg7\Documents\CLAUDE\CapibaraWolrd\docs\u1\finales"
$mes = "C:\Users\greg7\Documents\CLAUDE\CapyWorld-UE\Mesures"
$exe = "C:\Users\greg7\Documents\CLAUDE\CapyWorld-UE\Empaquete\Windows\CapyWorld.exe"
if (-not (Test-Path $exe)) { "pas d'exécutable : lancer unreal\empaqueter.ps1"; exit 1 }
if ((Get-CimInstance Win32_Battery).BatteryStatus -ne 2) { "SUR BATTERIE : pas de mesure (relancer sur secteur)"; exit 2 }
if (Get-Process UnrealEditor -ErrorAction SilentlyContinue) { "éditeur ouvert : le fermer avant les mesures"; exit 3 }
$env:CAPY_EXE = $exe
New-Item -ItemType Directory -Force $dst | Out-Null
$carte = "/Game/Monde/Cartes/Monde"
if ($quoi -in @("captures", "tout")) {
  $c = [ordered]@{
    "Nuit_Capyville"    = @("-vue=Nuit_Capyville", "-nuit")
    "Jour_Capyville"    = @("-vue=Nuit_Capyville")
    "Nuit_Arete"        = @("-vue=Nuit_Arete", "-nuit")
    "Jour_Arete"        = @("-vue=Nuit_Arete")
    "Nom_Region"        = @("-aller=sommet", "-nomregion=10")
    "FrameTest_Jour"    = @("-vue=FrameTest")
    "Crique_Jour"       = @("-vue=Sol_5")
  }
  foreach ($k in $c.Keys) {
    $env:CAPY_EXEC = ""
    & $m "u1f_$k" 1920 1080 100 $carte ($c[$k] + @("-sansaide", "-duree=3")) | Out-Null
    if (Test-Path "$mes\u1f_$k\capture.png") { Copy-Item "$mes\u1f_$k\capture.png" "$dst\$k.png" -Force; "$k : ok" } else { "$k : PAS DE CAPTURE" }
  }
}
if ($quoi -in @("mesures", "tout")) {
  $env:CAPY_EXEC = ""
  & $m "u1f_fps_capyville_jour" 1920 1080 100 $carte "-aller=hub" "-marche" "-sansaide" "-duree=20" | Out-Null
  & $m "u1f_fps_capyville_nuit" 1920 1080 100 $carte "-aller=hub" "-marche" "-nuit" "-sansaide" "-duree=20" | Out-Null
  & $m "u1f_fps_crique_jour" 1920 1080 100 $carte "-vue=Sol_5" "-sansaide" "-duree=20" | Out-Null
  & $m "u1f_fps_crique_nuit" 1920 1080 100 $carte "-vue=Sol_5" "-nuit" "-sansaide" "-duree=20" | Out-Null
  $env:CAPY_EXEC = "r.Water.WaterMesh.Enabled 0"
  & $m "u1f_fps_crique_jour_sans_eau" 1920 1080 100 $carte "-vue=Sol_5" "-sansaide" "-duree=20" | Out-Null
  $env:CAPY_EXEC = ""
  "mesures faites"
}
if ($quoi -in @("demarrage", "tout")) {
  # temps jusqu'à la première image : lancement nu (double-clic), puis horodatage de la première image rendue dans le journal du jeu
  # (« LogLoad: Took … to LoadMap » = carte chargée ; la première image suit dans la même seconde) ; le jeu se ferme seul (-duree).
  $log = Join-Path (Split-Path $exe) "CapyWorld\Saved\Logs\CapyWorld.log"
  $t0 = Get-Date
  $p = Start-Process $exe -ArgumentList @("-sansaide", "-duree=1") -PassThru
  $p.WaitForExit(240000) | Out-Null
  $l = Select-String -Path $log -Pattern "Took .* seconds to LoadMap\(/Game/Monde/Cartes/Monde\)" | Select -Last 1
  $deb = Select-String -Path $log -Pattern "^\[(\d{4}\.\d\d\.\d\d-\d\d\.\d\d\.\d\d:\d{3})\]" | Select -First 1
  [ordered]@{ lancement = $t0.ToString("HH:mm:ss.fff"); premiere_ligne = $deb.Matches[0].Groups[1].Value; carte_chargee = [string]$l.Line } | ConvertTo-Json | Set-Content -Encoding utf8 "$mes\u1f_demarrage.json"
  Get-Content "$mes\u1f_demarrage.json"
}
$env:CAPY_EXE = ""
