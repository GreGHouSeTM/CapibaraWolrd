@echo off
rem Capy World, Alpha U1 « Le monde ». Lance la version EMPAQUETÉE (Empaquete\Windows). On démarre directement UnrealGame.exe, signé
rem par Epic : le petit lanceur CapyWorld.exe n'est pas signé et Smart App Control l'a bloqué une fois (2026-12-02).
rem Si la version empaquetée est absente : repli sur le jeu non cuit par l'éditeur Unreal (fermer alors l'éditeur avant de jouer).
rem ZQSD/WASD + souris : marcher ; Maj : courir ; Espace : sauter ; N : jour / nuit ; 1 à 8 : lieux de la zone ouverte ; Tab : liste ; Alt+F4 : quitter.
set "BIN=%~dp0Empaquete\Windows\Engine\Binaries\Win64"
if exist "%BIN%\UnrealGame.exe" (
  pushd "%BIN%"
  start "" "%BIN%\UnrealGame.exe" ../../../CapyWorld/CapyWorld.uproject -fullscreen -ResX=1920 -ResY=1080 %*
  popd
) else (
  echo Version empaquetee absente : lancement par l'editeur Unreal.
  start "" "C:\Users\greg7\Epic Games\UE_5.9\Engine\Binaries\Win64\UnrealEditor.exe" "C:\Users\greg7\Documents\CLAUDE\CapyWorld-UE\CapyWorld.uproject" /Game/Monde/Cartes/Monde -game -fullscreen -ResX=1920 -ResY=1080 %*
)
