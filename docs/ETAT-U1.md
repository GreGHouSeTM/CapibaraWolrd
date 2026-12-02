# État de l'Alpha U1 « Le monde » (poste unreal-monde)


Fiche : `docs/taches/U1-le-monde.md`. Projet : `C:\Users\greg7\Documents\CLAUDE\CapyWorld-UE\CapyWorld.uproject` (UE 5.9, hors dépôt).
Scripts : `unreal/` du dépôt. Preuves : `docs/u1/`. Lancer un script dans l'éditeur : `node unreal\outils\ue.cjs py unreal\py\<script>.py [args]`
(ajouter `C:\Program Files\nodejs` au PATH).

Lancer l'éditeur (sans surveillance : pas de dialogue « Restore Packages » ; MCP, captures et Python vérifiés dans ce mode le 2026-11-26) :
`"C:\Users\greg7\Epic Games\UE_5.9\Engine\Binaries\Win64\UnrealEditor.exe" "C:\Users\greg7\Documents\CLAUDE\CapyWorld-UE\CapyWorld.uproject" -ModelContextProtocolStartServer -unattended -nosplash`
puis TOUJOURS `charger_tout.py` (charge les 64 parcelles World Partition du Landscape ; sans lui, les lancers de rayon ne touchent rien).


**U1 CLÔTURÉE le 2026-12-02 (docs/u1/COMPTE-RENDU-U1.md). Avant : Terrain v3 (`docs/taches/U1-terrain-v3.md`), périmètre réduit par le client le 2026-11-29 : relief de TOUTE l'île généré et figé ; seule la zone ouverte (Capyville + couloir Aurore + vallée et crique du Loup) est finie et prouvée.**

Reprise (2026-12-02 07:45, U1 CLÔTURÉE côté poste unreal-monde, en attente de la note du DA et du test client) : ÉDITEUR FERMÉ, projet sauvegardé (carte en état de JOUR). Tout est fait : nuit touche N (BP_AmbianceJN), nom de région (HUD), empaquetage Development 1 158 Mo (Empaquete\Windows ; Jouer-U1.bat lance UnrealGame.exe signé, repli éditeur), mesures finales tenues (57,5 à 65,9 FPS, p95 ≥ 39), eau 2,64 ms (essai LOD gardé, critère 2 ms non tenu), jour re-réglé aux pastilles. Compte rendu : docs/u1/COMPTE-RENDU-U1.md ; preuves docs/u1/finales/*.webp ; mesures docs/u1/mesures/{mesures-finales-u1.json, pastilles-jour-nuit.json, u1f_*}. Reste hors U1 : passe « matières » (herbe h 125, neige, sable, roche), passe « eau » (ordre des valeurs, coût), parcours automatique, reconstruction de zéro à rejouer.
Reprise précédente : (2026-12-02 00:15, CLÔTURE U1, poste unreal-monde ; 00:40 : captures et mesures finales FAITES, docs/u1/finales/*.png, Mesures1f_* ; reste WebP, pastilles, compte rendu) : ÉDITEUR FERMÉ, projet sauvegardé (carte en état de JOUR, lanternes à 0 cd). EMPAQUETAGE FAIT : `powershell -File unreal\empaqueter.ps1` (Development, 48 min, 1 158 Mo, Empaquete\Windows\CapyWorld.exe ; jeu sans code : UnrealGame.exe signé d'Epic + petit lanceur). Jouer-U1.bat (copié dans CapyWorld-UE) lance la version empaquetée, repli éditeur. À refaire si interrompu : `powershell -File unreal\outils\captures_u1.ps1 tout` (captures et mesures finales dans la version empaquetée → docs/u1/finales/ et CapyWorld-UE\Mesures\u1f_*), puis WebP, pastilles (`node unreal/outils/pastilles.cjs <png> <témoin> <jour|nuit> --court`), COMPTE-RENDU-U1.md. Fait dans l'éditeur : Fab désactivé (DLL bloquée par Smart App Control), 07_lumiere (jour re-réglé aux pastilles + nuit bornée), 18_nuit, 19_graphes_nuit, 10_graphes (sans PrintString), 20_eau_lod 5 (eau 2,40 ms au lieu de 2,79, sans perte visible). Après tout aperçu de nuit dans l'éditeur : 07_lumiere.py jour puis apercu_lanternes.py 0 AVANT de sauvegarder.
Ordre de reconstruction U1 (après celui du Terrain v3) : 07_lumiere.py jour → 18_nuit.py → sauver → 19_graphes_nuit.py → 10_graphes.py → 20_eau_lod.py 5 → sauver, quitter → unreal\empaqueter.ps1 → copier unreal\Jouer-U1.bat dans CapyWorld-UE → unreal\outils\captures_u1.ps1 tout.
Reprise précédente : (2026-12-01 23:30, CLÔTURE U1 EN COURS, poste unreal-monde) : Fab désactivé dans le .uproject (DLL non signée bloquée par Smart App Control, l'éditeur quittait au démarrage). Nuit : 07_lumiere.py (deux étalonnages actifs, nuit à poids 0 le jour, exposition bornée, lune 35° NO), 18_nuit.py (MPC_Ambiance, 5 lanternes provisoires, BP_AmbianceJN, caméras Nuit_Capyville / Nuit_Arete), 19_graphes_nuit.py (graphes N + HUD nom de région) FAITS et sauvegardés ; 10_graphes.py relancé (plus de PrintString). Jour re-réglé aux pastilles (EV 0,5, ciel ×3,6, Sky Light 0,3, brume 0,005 bleue) : outil unreal/outils/pastilles.cjs + unreal/outils/pastilles/*.json. RESTE : vérifier en jeu autonome (-nuit, -nomregion, -sansaide), empaquetage, mesures jour/nuit, essai LOD eau, preuves, COMPTE-RENDU-U1.md. Après tout aperçu de nuit dans l'éditeur : 07_lumiere.py jour puis apercu_lanternes.py 0 0 AVANT de sauvegarder.
Reprise (2026-11-30 22:40, FINALISATION du Terrain v3 FAITE, projet sauvegardé, ÉDITEUR FERMÉ, Jouer-U1.bat jouable) : relief finalisé importé (Sources/relief ; le relief livré se régénère à l'identique par `node unreal/relief/terrain_v3.mjs --livre`, md5 e26d9b81…, dans Sources/relief_v3_livre, d'où la zone ouverte est recopiée bit à bit : écart 0 m). Eau : 12_eau_v3 (zone d'eau complète 8,8 km), 16_ecume (rochers dans l'embouchure, matériaux d'origine), 17_cameras_fin (Sommet_Ouest, Sommet_NE). Preuves : docs/u1/terrain-v3/{Vue_Ile,Sommet_Ouest,Sommet_NE,Sol_5}.webp (+ Vue_Ile_avant, Sol_5_avant). Sur secteur : 57,0 FPS Capyville, 53,9 crique, eau 2,79 ms (> 2 ms ; zone resserrée essayée puis écartée, zone complète remise). Compte rendu : section « Finalisation » de docs/u1/COMPTE-RENDU-terrain-v3.md. Reste : écume autour des rochers (simulation de fluide du plugin ou décalque, décision du producteur), coût de l'eau (LOD du maillage d'eau). Ordre de reconstruction : terrain_v3.mjs --livre → terrain_v3.mjs → zone_v3.mjs → plan.cjs → éditeur : charger_tout, 11_terrain_v3, 05_materiaux, 12_eau_v3, 13_scene_v3, 16_ecume, 17_cameras_fin, 14_sentier_mesure, 10_graphes, 15_finitions_v3, quitter → captures_v3.ps1.
Reprise précédente (2026-11-30, Terrain v3 LIVRÉ) : éditeur fermé, tout sauvegardé. Preuves dans docs/u1/terrain-v3/*.webp, docs/u1/mesures/, compte rendu docs/u1/COMPTE-RENDU-terrain-v3.md. RESTE UNIQUEMENT : refaire les mesures SUR SECTEUR (powershell -File unrealoutilscaptures_v3.ps1 mesures ; sur batterie : 31,7 FPS, eau 4,0 ms GPU) ; si l'eau > 2 ms, resserrer zone_extent de Zone_Eau (12_eau_v3.py) sur la zone ouverte. Ordre de reconstruction Terrain v3 : terrain_v3.mjs → zone_v3.mjs → plan.cjs → éditeur : charger_tout, 11_terrain_v3, 05_materiaux, 12_eau_v3, 13_scene_v3, 14_sentier_mesure, 10_graphes, 15_finitions_v3, quitter → captures_v3.ps1.
FAIT : relief v3 généré hors éditeur et contrôlé (`node unreal/relief/terrain_v3.mjs` → Sources/relief ; ancien relief gardé dans Sources/relief_v1 ;
contrôles `Sources/relief/controles_v3.json`) ; plan `docs/u1/plan-terrain-v3.png` (`node unreal/relief/plan.cjs`) ; zone ouverte + murs + pyramide.glb
(`node unreal/relief/zone_v3.mjs`) ; plugins Water + Landmass activés (.uproject et creer_projet.ps1) ; dans l'éditeur : `11_terrain_v3.py`
(import heightmap + masques, FAIT), `05_materiaux.py` (grès ocre du désert, FAIT), `12_eau_v3.py` (zone d'eau, mer, 5 rivières, 3 lacs ; FAIT ;
piège : le rendu d'un corps d'eau ne se reconstruit qu'après une modif de `max_wave_height_offset`, le script le fait puis sauvegarde),
`13_scene_v3.py` (rochers/fougères CC0, 3 pyramides provisoires, 344 murs invisibles, BP_Sentier + Sentier_Aurore, caméras de preuve ; FAIT).
RESTE, dans l'ordre : (1) vérifier l'éclairage (captures éditeur sombres / grises depuis la 2e session : `07_lumiere.py jour` à relancer, et
voir si le post-process sous-marin s'active à tort près du torrent) ; (2) `10_graphes.py` (touches 1-8 → les 8 destinations de la zone ouverte,
regions.json v3) + marche automatique sur le sentier (option `-sentier`) ; (3) `quitter.py`, puis captures par lot en jeu autonome
(`unreal/outils/mesure.ps1 <nom> 1920 1080 100 /Game/Monde/Cartes/Monde -vue=<Camera> -duree=3`) : Sol_1..6, Sous_Eau, Mi_Eau, FrameTest,
Sommet, Vue_Ile + FPS ; WebP via `node unreal/outils/image.cjs webp` ; (4) Jouer-U1.bat, compte rendu `docs/u1/COMPTE-RENDU-terrain-v3.md`.
Zone ouverte (coordonnées du jeu, m ; x est, z sud) : union des capsules de `ZONE_OUVERTE` (plan_v3.mjs) : disque (0,0) r 1500 ; (-1000,250)→(-1700,380) r 380 ;
(-600,560)→(-2300,520) r 330 ; (-1950,280)→(-2120,170) r 260 ; (-2120,170)→(-2400,150) r 280 ; (-2400,150)→(-3560,60) r 320 ; disque (-3650,60) r 380 ; 9,08 km².
Fermeture : murs invisibles `Mur_Zone_*` (cube caché en jeu, collision BlockAll, tag MurZone) le long du bord. Ouvrir une région : ajouter sa capsule, relancer
`zone_v3.mjs` puis `13_scene_v3.py` (les murs en trop sont supprimés) — le relief ne bouge pas.

Reprise précédente (2026-11-26 21:45) : DÉMO JOUABLE LIVRÉE au producteur (première passe). Éditeur fermé, tout sauvegardé.
`C:\Users\greg7\Documents\CLAUDE\CapyWorld-UE\Jouer-U1.bat` testé (jeu non cuit, plein écran, 61 FPS à Capyville, se ferme seul avec `-duree=10`).
Seconde passe à faire, dans l'ordre : nuit lisible en jeu (bascule touche N : le graphe `Ambiance` de l'ancienne version de 09 est à
réécrire avec les noms de nœuds vérifiés par Schema), nom de région par le HUD au lieu de PrintString (Shipping), coutures de l'eau des
rivières, empaquetage Windows, mesures jour/nuit (campagne à réécrire : `campagne.ps1`/`captures.ps1` de la preuve retirés), captures des
8 régions en WebP, parcours sans chute, compte rendu final.

## Fait
- Export du relief (`unreal/relief/export_relief.mjs`, exécute le vrai `heightmap.ts` du jeu dans Node, avec esbuild) : `hauteur.r16` 4065²,
  masques 4096², `eau.glb`, 20 points de contrôle, 8 destinations hors de l'eau. Contrôle avant import (`verifier_export.mjs`) : écart max 0,131 m.
- Projet (`unreal/creer_projet.ps1`), carte World Partition `/Game/Monde/Cartes/Monde`.
- Landscape 4065 × 4065 sommets (pas de 2 m, 16 × 16 composants, 64 parcelles) importé en 44 s. 20 points mesurés par lancer de rayon
  dans l'éditeur : écart max **0,128 m** (`docs/u1/points-controle.md`) ; revérifié identique après le plantage.
- Matériaux HLSL : M_Sol_Ile + MI_Sol_Ile (8 couches CC0, masques du jeu, roche triplanaire, étage alpin, fondu « très loin » sans motif répété),
  M_Eau (Single Layer Water), M_Glace, M_Repere. Eau (lacs, 18 rivières, mer), 8 bornes de région, jour (exposition fixe), caméras Vue_*.
- Capybara provisoire (formes simples, signalé à l'écran), caméra basse, ZQSD/WASD + souris, Maj pour courir, Espace pour sauter ;
  touches 1 à 8 = « Aller à » (arrivées posées par lancer de rayon), nom de la région affiché 4 s, Tab = liste ; filet anti-chute.
- `Jouer-U1.bat` (copie versionnée : `unreal/Jouer-U1.bat`).

## Ordre de reconstruction (de zéro)
1. `powershell -File unreal\creer_projet.ps1`
2. `node unreal\relief\export_relief.mjs` puis `node unreal\relief\verifier_export.mjs`
3. Lancer l'éditeur (commande ci-dessus), puis dans l'ordre : `01_carte.py`, `02_landscape.py`, `sauver.py`, `charger_tout.py`,
   `03_controle_points.py`, `04_textures.py`, `05_materiaux.py`, `06_scene.py`, `07_lumiere.py jour`, `08_cameras.py`, `sauver.py`,
   `09_personnage.py`, `sauver.py`, `10_graphes.py` (vérifier d'abord avec `10_graphes.py apercu`), `quitter.py`.
4. Copier `unreal\Jouer-U1.bat` dans `CapyWorld-UE\`.

## Pièges rencontrés
- Éditeur réduit dans la barre des tâches : il ne rend plus rien (captures bloquées). `unreal\outils\fenetre_editeur.ps1` le restaure.
- Masques en BC7 : jamais reconstruits → le matériau lisait du blanc. Compression par défaut (BC3).
- Single Layer Water : créer le nœud de sortie SLW avant de passer le modèle d'ombrage en SLW.
- **Plantage 1 (2026-11-25 22:49 UTC)** : assertion du préprocesseur de shaders (stb_preprocess). Cause exacte : dans M_Sol_Ile, une macro
  `#define COUCHE(...)` sur plusieurs lignes contenait, après un `\` de continuation, la suite littérale `\n` (barre oblique + n) insérée par un
  remplacement de texte : directive mal formée. Correctif : plus aucune directive (`#define`, `#if`, `#include`) dans les nœuds Custom ;
  la couche est une méthode de structure HLSL (`CapyCouche.echantillon`).
- **Plantages 2 et 3** (2026-11-26 00:05 et 21:24) : assertion « Outer != nullptr » quand une écriture de graphe DSL est refusée puis
  annulée (undo). Le premier cas sur un Blueprint créé dans le même appel, le second sur un Blueprint déjà sauvegardé ; la cause des refus :
  `Character.GetCharacterMovement` n'existe pas (c'est la variable `self.CharacterMovement`). Correctifs : création des Blueprints (09) et
  graphes (10) dans deux appels séparés, sauvegarde entre les deux, noms de nœuds vérifiés avec l'outil Schema, relecture `apercu` avant
  écriture, pas d'événement personnalisé à paramètres. Les refus suivants (arguments `self` mal placés) n'ont pas fait planter.
- Lancement depuis Git Bash : les chemins `/Game/...` sont convertis en `C:/Program Files/Git/Game/...` → `MSYS_NO_PATHCONV=1`.
- Un premier essai de mesure visait encore `CapyWorld-UE\CapyForet.uproject` (script recopié de la preuve) : boîte Windows chez le client.
  Corrigé dans `mesure.ps1` ; `campagne.ps1` et `captures.ps1` de la preuve retirés de `unreal/outils` (à réécrire pour U1).

## Retour du client sur la démo (2026-11-26) : décision du producteur
- **Constat :**
  - Le relief porté « fidèlement » reprend tous les défauts du relief Three.js : marches et dents le long des rivières, formes sans logique, transitions brutales.
  - L'eau des rivières est en plans coupés.
  - Les hauteurs et le pic de l'Aurore impressionnent le client.
  - L'erreur vient du critère « fidélité à 0,5 m » de la fiche, qui a recopié les défauts.
- **Décision (complétée par le client le 2026-11-26, voir `docs/taches/U1-terrain-v3.md`) :** le terrain est plafonné à **une seule passe**, outils natifs d'Unreal uniquement, puis on passe à Capyville et au gameplay :
  1. lissage et érosion de la carte de hauteur à l'export (suppression des marches, sauf aux falaises voulues) ;
  2. rivières refaites avec le plugin Water d'Unreal (rivières sur splines qui creusent le Landscape), d'après les tracés du jeu ;
  3. pente plafonnée sur un chemin d'accès au sommet de l'Aurore.
- Le critère de fidélité devient : mêmes régions et mêmes sommets à ±5 m, sans marche ni dent visible.
