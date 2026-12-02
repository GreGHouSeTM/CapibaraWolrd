@echo off
rem Capy World, U2.1 passe P0 : blockout jouable de Capyville (volumes gris, provisoires).
rem Lancement NON CUIT par l'editeur Unreal en mode jeu (-game) : il reprend le projet tel qu'il est, sans les 48 min d'empaquetage.
rem La version empaquetee (Empaquete\Windows, lancee par Jouer-U1.bat) date d'U1 et ne contient PAS le village.
rem Fermer l'editeur Unreal avant de jouer. Premier lancement : 1 a 2 min avant la premiere image.
rem ZQSD/WASD + souris : marcher ; Maj : courir ; Espace : sauter ; E : etiquettes ; N : jour / nuit ; 1 : Capyville ; 2 : Belvedere ;
rem Tab : liste des lieux ; Alt+F4 : quitter.
tasklist /FI "IMAGENAME eq UnrealEditor.exe" | find /I "UnrealEditor.exe" >nul && (
  echo L'editeur Unreal est ouvert : le fermer avant de jouer.
  pause
  exit /b 1
)
start "" "C:\Users\greg7\Epic Games\UE_5.9\Engine\Binaries\Win64\UnrealEditor.exe" "C:\Users\greg7\Documents\CLAUDE\CapyWorld-UE\CapyWorld.uproject" /Game/Monde/Cartes/Monde -game -fullscreen -ResX=1920 -ResY=1080 %*
