# Terrain v3 : compte rendu (poste unreal-monde, 2026-11-29 → 30)

Fiche : `docs/taches/U1-terrain-v3.md`, avec le périmètre réduit par le client le 2026-11-29 :
- le relief de **toute l'île** est généré en une fois puis figé ;
- seule la **zone ouverte** (Capyville et ses environs, le couloir de l'Aurore, la vallée et la crique du Loup) est finie et prouvée ;
- le reste est fermé par des murs invisibles.

## Jouer
`C:\Users\greg7\Documents\CLAUDE\CapyWorld-UE\Jouer-U1.bat` (éditeur fermé). Les touches 1 à 8 mènent aux 8 lieux de la zone ouverte :
Capyville, Belvédère de la Couronne, Vallée de la Brèche, départ du Sentier de l'Aurore, Sommet de l'Aurore, Brèche du Loup, Torrent du Loup,
Crique du Loup. Tab affiche la liste.

## Ce qui a été fait
1. **Références regardées avant de générer** (`docs/references/prive/u1-terrain/REFERENCES.md`, une ligne retenue par référence). Cartes du relief
   et vues satellite : Alpes, Seine, Tamise, Hudson, Monument Valley, Grand Canyon, Anti-Atlas, Erg Chebbi, erg d'Ubari, Gizeh, Groenland.
   S'y ajoutent les frames de la veille et les 4 captures du client (côtes, ligne d'eau, frame-test). Aucun fichier n'a été téléchargé :
   tout a été regardé dans le navigateur intégré.
2. **Plan 2D** : `docs/u1/plan-terrain-v3.png`. Chaque écart à l'ancienne carte y est fléché et expliqué (voir plus bas).
3. **Générateur neuf**, sans rien reprendre de l'ancien relief (`unreal/relief/plan_v3.mjs` pour le plan, `terrain_v3.mjs` pour le générateur, 80 s) :
   - grandes formes posées à la main : chaîne continue, vallées en U, massifs, désert, Fuji, côtes et falaises ;
   - érosion fluviale implicite (loi de puissance du courant, 22 itérations) ;
   - crêtes protégées, haute montagne déchiquetée ;
   - dunes à crête vive, strates des canyons, plateau des pyramides, oasis ;
   - villes aplanies, fleuves creusés le long de leurs splines, sentier de l'Aurore tracé par A* à pente plafonnée ;
   - sorties : masques, splines, contrôles chiffrés (`Sources/relief/controles_v3.json`).
4. **Unreal** :
   - plugin Water activé (accord du producteur) ;
   - un import du Landscape complet (un second, identique dans la forme, après l'ajout des arêtes déchiquetées : voir les limites) ;
   - matériau du sol enrichi du grès ocre-rouge des canyons ;
   - zone d'eau, mer, 5 rivières et 3 lacs ;
   - décor CC0 de preuve, pyramides provisoires, 344 murs invisibles ;
   - caméras de preuve, menu « Aller à » mis à jour.

## Critères (périmètre du client)
| Critère | Tenu ? | Preuve chiffrée |
| --- | --- | --- |
| Plan 2D, écarts expliqués | oui | `docs/u1/plan-terrain-v3.webp` (+ `.png`), légende des écarts |
| Vraie chaîne : ≥ 3 sommets reliés par crêtes et cols, coupée de vallées | oui | 5 pics (Aurore **960 m** mesuré, Mont des Neiges 830, Dent du Loup 723, Crêtes Blanches 597, Pointe du Levant 420), 5 cols, 6 vallées en U (`mesures/controles-relief-v3.json`) |
| Villes en plaine : relief ≤ 30 m sur 400 m | oui | relief au sol : Capyville **4 m**, Paris **11**, New York **10,9**, Londres **8,3**, Japon **14,5** ; lits des fleuves compris : 4 / 16,5 / 17,2 / 16 / 19,7 m |
| Seine, Tamise, Hudson reconnaissables ; l'Hudson mène au Pôle | oui | `Vue_Ile.webp` et plan : méandres et îles de la Seine, boucle et estuaire de la Tamise, Hudson rectiligne de son lac-source (au bord du bras de mer du Pôle) à la baie de New York ; niveaux d'eau monotones vers l'aval sur les 5 rivières ; berges toujours ≥ 0,35 m au-dessus de l'eau |
| Aucune marche ni dent, aucun plan d'eau coupé (zone ouverte : 6 captures au sol) | oui, avec réserve | `Sol_1` à `Sol_6` ; hors falaises voulues, courbure maximale **12,6 m** sur toute l'île ; 0 case de mer intérieure ; 1,9 % des cases de terre > 55° (faces rocheuses de haute montagne) |
| Sommet de l'Aurore accessible à pied | oui (preuve chiffrée) | sentier de **2 039 m**, de 115 à 960 m, mesuré dans l'éditeur sur la collision réelle (`mesures/sentier-aurore.json`) : pente médiane 25,7°, p99 34,2°, max **40,8°** (les 120 derniers mètres), aucune pente > 45°, aucune marche (règles du capybara : 50° et 30 cm), aucun mur traversé ; `Sommet.webp`. La marche automatique en jeu n'est pas faite (voir les limites). |
| Désert : canyons et mesas au nord, transition, dunes et ≥ 2 oasis, plateau des pyramides | oui (vue aérienne) | `Vue_Ile.webp` et plan ; 2 oasis (lacs Water) ; 3 pyramides provisoires de 160 × 100, 140 × 90 et 70 × 45 m. Les 4 captures au sol sont reportées à l'Alpha du désert (décision du client). |
| Eau : fond visible en eau peu profonde, vert puis bleu en profondeur, Fresnel, écume, aucun plan coupé | oui pour la crique | pastilles de `Sol_5` : eau peu profonde de teinte **178°** (turquoise), eau lointaine **230°** (bleu) ; fond visible (`Sol_5`, `Sous_Eau`) ; matériaux du plugin Water (Fresnel, écume de rivage) ; sable mouillé assombri (masque d'humidité). L'écume autour des rochers est peu visible (limite). |
| Sous l'eau : post-process sous-marin, ligne nette à mi-eau | oui | `Sous_Eau.webp`, `Mi_Eau.webp` |
| Coût de l'eau ≤ 2 ms à 1080p | **non prouvé** | GPU 25,2 ms avec l'eau, 21,2 ms sans le maillage d'eau, soit **4,0 ms**, mais mesuré **sur batterie** : à refaire sur secteur |
| Frame-test : pied de rocher avec ombre de contact, plante, montagne à ~2 km désaturée | oui | `FrameTest.webp` : rocher CC0 avec son ombre, fougère, Pic de l'Aurore à 2,2 km ; chroma du versant lointain **0,032**, contre 0,073 au premier plan (−56 %) |
| ≥ 45 images/s en 1920 × 1080, `Jouer-U1.bat` à jour | **non prouvé** | sur **batterie** : 31,7 FPS à Capyville (fil de rendu 28 ms, GPU 20,6 ms), 27,7 FPS à la crique. La démo faisait 61 FPS sur secteur : mesure à refaire branché (`unreal/outils/captures_v3.ps1 mesures`). Le `.bat` est à jour. |
| Le relief se reconstruit de zéro depuis `unreal/relief/` | oui | `node unreal/relief/terrain_v3.mjs`, déterministe (graine fixe), 80 s ; puis `zone_v3.mjs` et `plan.cjs` ; ordre de relance dans `docs/ETAT-U1.md` |

## Zone ouverte et fermeture (pour ouvrir une région plus tard sans toucher au relief)
- **Emprise** (mètres du jeu, x vers l'est, z vers le sud ; 9,08 km²) : union des capsules `ZONE_OUVERTE` de `unreal/relief/plan_v3.mjs`.
  - disque (0, 0), r 1500
  - capsule (−1000, 250) → (−1700, 380), r 380
  - capsule (−600, 560) → (−2300, 520), r 330
  - capsule (−1950, 280) → (−2120, 170), r 260
  - capsule (−2120, 170) → (−2400, 150), r 280
  - capsule (−2400, 150) → (−3560, 60), r 320
  - disque (−3650, 60), r 380
- **Fermeture** : 344 murs invisibles `Mur_Zone_*` le long du bord, mer comprise.
  - Ce sont des cubes cachés en jeu, en collision BlockAll, avec le tag `MurZone`.
  - Ils vont de 45 m sous le sol à 80 m au-dessus.
  - Le relief et l'horizon restent visibles.
  - Les touches 1 à 8 ne mènent qu'en zone ouverte.
- **Ouvrir une région** : ajouter sa capsule dans `ZONE_OUVERTE`, puis lancer `node unreal/relief/zone_v3.mjs` et `13_scene_v3.py`. Les murs en trop sont supprimés.

## Écarts à l'ancienne carte (tous visibles sur le plan)
- **New York** passe de (2350, −1450) à (2680, −950) : le désert commence au sud de sa baie, et l'Hudson remonte au nord.
- **Le Pôle Nord** passe du sud-ouest au nord-est. Il est sur une île, au-delà d'un bras de mer de ≤ 400 m, au bout de l'Hudson.
- **Le Fuji** passe de (305, 2899) à (650, 3050), pour laisser le Japon en plaine.
- **L'accès à l'Aurore** ne passe plus par le col des Aurores, mais par une arête qui part de Capyville (−600, 560).
- **La chaîne** : une chaîne continue de 5 pics remplace les 3 massifs isolés. Londres est à plus de 1,1 km du premier contrefort.
- **Supprimés** : le Dormeur, la jungle du sud-est (le Sahara l'occupe) et le lac de l'Aurore.

## Mesures et licences
- Les mesures sont dans `docs/u1/mesures/` :
  - `controles-relief-v3.json` ;
  - `sentier-aurore.json` ;
  - `pastilles-v3.json` ;
  - `v3_fps_*.csv`, mesurés sur batterie.
- Licences : voir `docs/u1/LICENCES.md`.
  - Tous les assets sont en CC0 (Poly Haven) ou faits par le studio.
  - L'eau vient du plugin Water d'Epic.
  - Aucun asset Fab.

## Limites
- **FPS et coût de l'eau** : mesurés seulement sur batterie, les deux critères ne sont pas prouvés. Il faut les refaire sur secteur.
  Si l'eau coûte encore plus de 2 ms, resserrer la zone d'eau (8,8 km à 2048²) sur la zone ouverte.
- **Deux imports du Landscape au lieu d'un** : le premier montrait des montagnes trop lisses, en cônes. J'ai ajouté des arêtes déchiquetées, puis réimporté une fois.
- **Pas de marche automatique jusqu'au sommet** :
  - la preuve est chiffrée, sur la collision réelle, avec les règles de déplacement du capybara ;
  - la capture du sommet est prise au point d'arrivée de la touche 5 ;
  - je n'ai pas réécrit de graphe Blueprint pour la marche, parce qu'un refus d'écriture fait planter l'éditeur.
- **Rendu du sol** : herbe uniforme sans végétation et plage terne. La végétation est prévue pour les Alphas suivantes.
- **Écume autour des rochers** : faible, car les rochers de la crique sont au bord de l'eau plutôt que dedans.
- **Le menu d'aide du HUD** reste visible en haut à gauche des captures.

## Pièges (aussi notés dans l'ETAT)
- **Rendu d'un corps d'eau du plugin Water** : il ne se reconstruit qu'après la modification d'une propriété « de forme » (`max_wave_height_offset`). Sinon, les rivières restent invisibles et les lacs gardent leur forme par défaut.
- **Sauvegarde des acteurs** : un acteur existant modifié par Python n'est sauvegardé que si l'on appelle `modify()` avant. Sans lui, le jeu chargeait l'état de la veille : pyramides géantes, caméras mal placées.
- **Échelle à l'import glTF** : elle n'est pas fiable. Il faut mesurer la taille réelle du maillage importé avant de le mettre à l'échelle.

## Ce que le client doit tester en premier
1. `Jouer-U1.bat`, **sur secteur**.
2. Touche 4 (départ du sentier), puis monter à pied jusqu'au sommet de l'Aurore par l'arête (environ 2 km).
3. Touches 7 et 8 : le torrent et la crique du Loup. Nager et plonger sous l'eau.
4. Vérifier qu'on bute bien sur le bord de la zone.

## Temps passé
Environ 3 h 30, sur deux jours, coupés par le quota.

## Idées (pour le backlog)
- Marche automatique en jeu (`-sentier`, BP_Sentier déjà posé).
- Zone d'eau limitée à la zone ouverte.
- Rochers dans l'eau peu profonde pour l'écume de contact.

## Finalisation (2026-11-30, défauts vus par le producteur sur `Vue_Ile`)
Méthode : itérations hors éditeur sur `unreal/relief/terrain_v3.mjs` (vue de dessus `unreal/relief/vue_relief.mjs`), puis import dans l'éditeur.
Le relief livré (commit 62aed57) se régénère **bit à bit** par `node unreal/relief/terrain_v3.mjs --livre` (md5 du `hauteur.r16`, des masques
et de `eau_v3.json` identiques) ; le relief finalisé en recopie la zone ouverte.

| Défaut | Correction | Preuve |
| --- | --- | --- |
| 1. Pôle rectangulaire | contour de côte glacée à 33 sommets, caps et criques, 5 fjords qui se resserrent (`COTE_POLE`, `FJORDS_POLE`) | `Vue_Ile.webp` contre `Vue_Ile_avant.webp`, `Sommet_NE.webp` |
| 2. Côtes NE et E à angles droits | encoche et baie rectangulaires supprimées ; anse de l'Est, rive de Manhattan, baie de New York et pointe de Brooklyn dessinées ; caps et anses sur la côte est ; bruit de côte à deux échelles (± 80 m / 26 m) | `Vue_Ile.webp` |
| 3. Chenal droit (Hudson) | estuaire sinueux de 110 à 440 m (défilé, élargissements de Haverstraw / Tappan Zee), évasé dans la baie ; Palissades le long de la rive ouest | `Vue_Ile.webp` ; berges ≥ **0,41 m** au-dessus de l'eau (0,37 avant), niveau monotone |
| 4. Désert rectangulaire | domaine des limites déformé (bruit 750 / 230 / 60 m), transitions élargies ; cuvettes des lacs fondues avant 900 m (elles coupaient une falaise circulaire de 270 m, dont la falaise courbe Jade / désert) | `Vue_Ile.webp`, `docs/u1/plan-terrain-v3.png` |
| 5. Faces planes et rainure en U à l'ouest | arêtes « déchiquetées » au bruit ridged de 170 m retirées hors zone (cause des grandes faces et plis vifs) ; éperons et combes sur la chaîne et les parois des vallées ; érosion fluviale 5× plus forte à 8 m ; **érosion au pas de 4 m** (34 itérations, ravines dendritiques jusqu'à −85 m, éboulis au-delà de 38°) ; vallée des Clarines concave au lieu d'un V à fond plat | `Sommet_Ouest.webp` ; courbure max hors falaises **5,25 m** (12,6 avant) |
| 6. Écume autour des rochers | rochers de la crique reposés **dans** l'eau de l'embouchure (ils étaient sur le sable) | `Sol_5.webp` contre `Sol_5_avant.webp` : contact rocher / eau visible, **anneau d'écume toujours faible** (voir limites) |

**Zone ouverte** : écart de hauteur au relief livré **0 m** sur les 2 272 238 sommets de la zone (valeurs 16 bits recopiées) ; bande de raccord
de **50 m** hors du bord, écart max **1,47 m** ; les retouches s'effacent entre 50 et 250 m du bord. Murs (`zone_murs.json`) identiques.
Contrôles hors éditeur sur toute l'île (`mesures/controles-relief-v3-final.json`) : villes 4 / 11 / 11,5 / 8,2 / 14,5 m (≤ 30), 5 rivières
monotones, berges ≥ 0,41 m, 0 case de mer intérieure, sentier inchangé (40,4° max).

**FPS sur secteur** (1920×1080, jeu autonome) : Capyville **57,0 FPS** (GPU 15,2 ms), crique **53,9 FPS** ; sans le maillage d'eau 67,9 FPS.
**Coût de l'eau : 2,79 ms** (15,57 − 12,78 ms GPU) : **> 2 ms, critère non tenu**. Zone d'eau resserrée sur la zone ouverte + 500 m, puis
remesurée : 2,72 ms seulement (61,6 / 56,3 FPS), mais rivières, oasis et eau turquoise des côtes disparaissaient hors zone : essai écarté,
zone complète remise (fichiers de l'essai : `mesures/v3f_fps_*`).

**Limites**
- Les faces de l'Aurore, de l'arête et de la Brèche sont dans la zone ouverte figée : inchangées par contrainte.
- Les aiguilles (Mont des Neiges) restent pointues ; leurs faces portent des couloirs, mais restent lisses vues de loin.
- Écume : les paramètres d'écume du plugin (Foam Distance, Depth for DF Foam, Foam Boost, Foam Dpeth Min, interrupteur Enable Ocean Foam)
  n'ont produit aucun anneau visible : l'écume « champ de distance » lit une cible écrite par la simulation de fluide du plugin
  (`BP_FluidSim_01`, expérimentale, coût GPU inconnu), et l'instance de matériau sur la mer créait une marche de luminance à 4,4 km. Écarté.
  Pistes : simulation de fluide (à mesurer), ou anneau d'écume en décalque / maillage (hors du périmètre « sans maillage nouveau »).
- Coût de l'eau 2,79 ms > 2 ms : piste suivante, réglages de LOD du maillage d'eau plutôt que la taille de la zone.
- Quatre lancements de l'éditeur au lieu d'un (réimports après vérification en vue réelle, retour sur l'écume, essai puis retour de la zone d'eau).
- Côtes ouest et sud : bruit ajouté, encore assez droites (hors des défauts signalés).

**Fichiers** : `unreal/relief/plan_v3.mjs`, `terrain_v3.mjs`, `vue_relief.mjs` (nouveau) ; `unreal/py/12_eau_v3.py`, `16_ecume.py` (nouveau),
`17_cameras_fin.py` (nouveau) ; `docs/u1/terrain-v3/{Vue_Ile,Sommet_Ouest,Sommet_NE,Sol_5}.webp` (+ `_avant`), `docs/u1/plan-terrain-v3.png`.
