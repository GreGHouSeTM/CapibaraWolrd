# État de l'Alpha U2 « Capyville » (poste unreal-monde)

Fiche : `docs/taches/U2-capyville.md` (décisions D1 à D7 validées le 2026-12-02). Projet : `C:\Users\greg7\Documents\CLAUDE\CapyWorld-UE\CapyWorld.uproject` (UE 5.9, hors dépôt).
Scripts : `unreal/` du dépôt. Preuves : `docs/u2/`. Lancer l'éditeur et un script : voir `docs/ETAT-U1.md` (même commande ; toujours `charger_tout.py` d'abord).

Reprise (2026-12-06, poste terrain-artist, **Terrain v4 de l'Aurore, option C**) : **plan 2D livré en version réduite (quota), à valider par le client.** Rien dans Unreal, pas de commit. Livrables : `docs/u1/terrain-aurore-v4/` (PLAN.md, carte_avant_apres.webp, vue_place_avant_apres.webp, donnees/plan_v4.json et gates_v4.json). Générateur : `unreal/relief/aurore_v4_plan.mjs` (18 s, sortie hors dépôt `CapyWorld-UE/Sources/relief_v4_plan/`). Tenu : écart nul hors zone et village, Pic pyramide maîtresse vu de la place (+1,6°), versants élargis (43° et 38° au lieu de 67° et 60°). **Pas tenu, à reprendre au même générateur** : étages 2 et 3 sous 30° à 18 % et 11 % (cible 35 %) ; voie 5,9 km, 33 min, max 55,9° (balcon trop long, vire et Brèche du Chamois à reprendre) ; sortie vers la crique sans chemin (haut de la Brèche trop raide) ; face sud de la Dent 218 m vue du village. Coupes en travers et profil en long : données dans plan_v4.json, images non faites. Questions au client dans PLAN.md.


Reprise (2026-12-05, poste terrain-artist, fiche `docs/taches/U2-aurore-1250.md`) : **passe TERMINÉE, en attente de validation du producteur et du client.** Éditeur fermé, projet sauvé. Pas de commit.
- Compte rendu : `docs/u1/COMPTE-RENDU-aurore-1250.md` (il commence par la comparaison au lore). Preuves : `docs/u1/terrain-aurore-1250/` (avant/, apres/, planche_avant_apres.webp, profil_lore.svg).
- **Générateur** `unreal/relief/aurore_1250.mjs` (déterministe), sortie dans `CapyWorld-UE/Sources/relief_1250/`. Le codage devient `h = v × 0,02078125 − 60` : échelle Z 266, centre Z 62 096 cm.
- **Dans l'éditeur** (`unreal/py/26_aurore_1250.py`) :
  - relief importé ; calque Capyville_Relief réécrit en cm monde ; masques ; 15 corps d'eau reconstruits ; 38 murs relevés ; caméras du sommet, du col et de la vire posées.
  - Pic 1 250,3, Neiges 999,6, Dent 820,0 ; hors massifs, écart max 1,98 cm (deux calques recodés).
  - Voie mesurée sur la collision : 4 414 m, 25,1 min, médiane 16,3°, max 32,8°, 0 mur traversé.
- **FPS sur secteur** : Capyville 70,2 → 82,6/83,3 (1er passage à froid : 24,6) ; eau 2,57 → 2,20 ms GPU.
- **Reste** (détail au §8 du compte rendu) :
  - versants trop raides (médiane de 61 à 70° hors replats ; « alpages en pente douce » non atteints) ;
  - partie basse de 115 à 533 m sans replat ;
  - Ermitage et Grotte de glace à placer ;
  - destination « sommet » de `regions.json` et `10_graphes` à passer en (-2600, 520) (unreal-monde) ;
  - pour les scripts 22-24 : `delta_unités = delta_m / 0,02078125`.

Reprise (2026-12-03 01:10, passe P0 d'U2.1 EN PAUSE, décision du producteur) : le client trouve le plan du blockout v1 trop linéaire, trop uniforme et trop aligné : c'est le plan masse de `zones.ts` (lots le long des rues droites). On refait D'ABORD un plan 2D (village en terrasses sur un versant, rues sinueuses le long des courbes de niveau, grappes irrégulières), validé par le client, AVANT tout nouveau blockout. ÉDITEUR FERMÉ, projet sauvegardé. Le blockout v1 est EN PLACE dans la carte (tag BO_U2, calque Capyville_Relief, eau Eau_U2_*) ; il est entièrement jetable :
`23_blockout_capyville.py` le retire puis le repose depuis le JSON, `22_relief_capyville.py supprimer` retire le calque de relief. Aucune capture en jeu ni mesure de FPS n'a été faite (arrêt avant l'étape des preuves). Pas de commit.
Pour reprendre avec le nouveau plan : réécrire la partie « plan » de `unreal/relief/capyville_u2.mjs` (ou un nouveau générateur qui écrit le MÊME format de JSON), puis rejouer l'ordre ci-dessous.

## Fait (blockout v1, sur le plan de zones.ts)
- Plan généré : `node unreal/relief/capyville_u2.mjs` → `unreal/donnees/capyville_blockout.json` ; contrôle visuel `docs/u2/p0/plan_relief_blockout_v1.png`, vue aérienne d'éditeur `docs/u2/p0/apercu_aerien_editeur.png` (960×540).
- Relief D1 dans le calque non destructif « Capyville_Relief » : butte (sommet 36,0, terrasse 24,0, falaise NO), cuvette de l'étang (12,5 / 10,5, îlot, perte), fosse du yubatake (16,0), bassin du rotenburo, Source-Mère, lit du torrent dans l'emprise. Preuve `docs/u2/mesures/relief_hors_emprise.json` : 37 228 points hors emprise (r > 318 m, grille de 10 m sur 2 × 2 km) : **0 unité de hauteur modifiée** (le calque vaut exactement 32768 hors emprise) ; la collision recalculée bouge de ± 2 mm dans les composants voisins (r ≤ 707 m), sous l'unité de 1,6 cm ; dans l'emprise, écart au relief visé ≤ 1,8 cm.
- Eau (plugin Water, `affects_landscape` = False) : torrent (116 points, de la Source du Yuzawa à l'étang ; posé sur le sol hors emprise), étang, rotenburo, yubatake, ashiyu, Source-Mère.
- Blockout : 67 ouvrages BO_* (lots A et B), 978 volumes, 124 étiquettes 3D, 6 escaliers (marches 0,15), 9 ponts (garde-corps 0,60), murs du torrent (parapet 0,55), 8 lanternes provisoires d'U1 replacées, 20 caméras (§2.7 et preuves), départ, destinations 1 (entrée, sous le Grand Torii) et 2 (Belvédère en (−430, −570)).
- Graphes : touche E (étiquettes, tournées vers la caméra et agrandies avec la distance), option `-sansetiquettes` (10_graphes.py) ; aide et région du Belvédère (19_graphes_nuit.py).
- Parcours automatique (`25_parcours.py`, jeu dans l'éditeur, capybara provisoire poussé comme au clavier) : 30 essais sur 32 réussis (escaliers montée et descente, 9 ponts aller-retour, 2 traversées du village) ; les 2 autres (descentes du yubatake et de l'escalier d'eau) arrivent en bas sans blocage, mais 0,5 m au-dessus de l'altitude visée (point d'arrivée de l'essai sur le fond en pente). Résultat : `docs/u2/mesures/parcours_blockout_v1.json`.

## Réutilisable quel que soit le plan
- **Outillage** : `ue.cjs` (MCP), `charger_tout.py`, `quitter.py`, `unreal/Jouer-U2.bat` (lancement non cuit, copié dans CapyWorld-UE), `unreal/outils/captures_u2.ps1` (7 preuves + FPS jour/nuit en jeu autonome non cuit, prêt mais pas encore lancé).
- **Calque de relief** : `22_relief_capyville.py` importe N'IMPORTE QUELLE image `relief_u2.png` (delta = valeur − 32768, 1,6 cm par unité) dans le calque, avec contrôle des pixels témoins ; `21_releve_hauteurs.py` + `capyville_controle.mjs` prouvent l'écart hors emprise. Le relevé « avant » (sans calque) est gardé : `Sources/capyville/releve_avant.json`. Le générateur de relief (`hf`, `pourChaque`, fonctions butte, cuvette, fosse, lit) se garde ; seules les formes changent (un village en terrasses = des plates-formes et des talus dans ce même calque).
- **Placement piloté par JSON** : `23_blockout_capyville.py` (ouvrages, toits importés `unreal/donnees/toit_*.obj`, rues, escaliers, ponts, murs, portes, repères, vapeurs, lanternes, caméras, départ, regions.json) et `24_eau_capyville.py` ne connaissent que le JSON : un nouveau plan = un nouveau JSON au même format.
- **Étiquettes** (TextRender, tag Etiquette, touche E) et **mesures** (parcours automatique `25_parcours.py`, relief, captures).

## Ordre de reconstruction de P0
1. `node unreal/relief/capyville_u2.mjs` → JSON (versionné) et `CapyWorld-UE/Sources/capyville/relief_u2.png`.
2. Éditeur : `charger_tout.py` ; `21_releve_hauteurs.py avant` (seulement sans calque) ; `22_relief_capyville.py` ; dans un autre appel `22_relief_capyville.py sauver` ; `21_releve_hauteurs.py apres` ; hors éditeur `node unreal/relief/capyville_controle.mjs`.
3. `23_blockout_capyville.py` (toujours après `18_nuit.py`), `24_eau_capyville.py`, puis dans des appels séparés `10_graphes.py` et `19_graphes_nuit.py hud`.
4. `25_parcours.py lancer`, puis `25_parcours.py etat` jusqu'à la fin.
5. `quitter.py`, puis `powershell -File unreal\outils\captures_u2.ps1` (secteur, éditeur fermé).

## Pièges rencontrés en P0
- `RenderingLibrary.import_file_as_texture2d` crée une texture sRGB (l'octet 128 ressortait à 55) : mettre `srgb = False` (fait dans 22).
- Python : `unreal.MaterialLibrary` (pas KismetMaterialLibrary) ; pas de `Texture2D.update_resource`, ni de `force_linear_gamma`, ni de `teleport_to` sur un pion (utiliser `set_actor_location(..., False, True)`).
- Un rappel `register_slate_post_tick_callback` qui lève une erreur reste enregistré et inonde le journal : 25 garde chaque image dans un try et se désinscrit.
- La grille de 2 m du Landscape fait un talus d'un pas au bord de toute plate-forme : un palier posé à cheval (terrasse / palier des mille torii, haut du rotenburo) évite le trou.
- Le graphe du capybara téléporte à la destination 1 au démarrage : le jeu commence à l'entrée du village (PlayerStart déplacé quand même en (−3, 26)).
