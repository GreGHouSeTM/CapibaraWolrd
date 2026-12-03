# Backlog : idées notées, à faire plus tard (voir `docs/archives/three-js/PROCESSUS.md`)

Chaque idée a une Alpha visée (feuille de route dans `docs/archives/three-js/PROCESSUS.md`). Elle ne part en chantier que lorsque cette Alpha est en cours.

| Idée | Quand | Source |
| --- | --- | --- |
| Projection de boue sur la caméra (voiture dans la boue) | finitions | client 2026-11-22 |
| Gouttes de pluie sur la caméra en voiture | finitions | client 2026-11-22 |
| Lens flare (soleil, phares, lanternes) | finitions | client 2026-11-19 et 2026-11-22 |
| Secousses de caméra en voiture et en chute | secousse de chute faite (0.1), le reste en finitions | client 2026-11-22 |
| Effets de post-traitement (à développer : flou de mouvement, aberration chromatique légère, vignettage, grain, profondeur de champ…) | finitions | client 2026-11-22 |
| Météo : pluie, flaques, boue, brouillard volumétrique, ombres des nuages, vent | finitions (le vent existe déjà) | RETOURS §9 |
| Traces de pas et de roues (sable, neige, boue) | finitions | RETOURS §9 |
| Simulation de conduite : boîte manuelle, compteur, 4x4, dégâts adaptés à l'âge | 0.7+ (base), finitions (détail) | RETOURS §9 |
| Vue conducteur (POV) | 0.7+ (avec la physique de la voiture) | RETOURS §1 |
| PNJ bipèdes | 0.7+ | RETOURS §9 |
| Mode survie (faim, soif, vie, inventaire, magasins, cueillette ; froid qui blesse) | 0.7+ (option) | RETOURS §9, décision montagne |
| Panneaux et marquage des routes | 0.3 (panneaux de la voie normale), puis par région | RETOURS §9 |
| Interior mapping et intérieurs explorables | 0.7+ (par région) | RETOURS §5 |
| Villes organiques (pas de quadrillage) | 0.7+ (blockout puis habillage, par ville) | RETOURS §4 |
| Capybara HD (pelage réaliste, ventre qui rebondit), tenues, manteau d'hiver | 0.4 (manteau), modèle HD après 0.6 | décisions validées, RETOURS §12 |
| Véhicules au niveau « voiture GTA » (modélisation, reflets) | 0.7+ (par région) | client 2026-11-22 |
| Flore AAA (géométrie opaque, LOD, transmission, vent, atlas) | 0.5 | RETOURS §12 bis |
| Désert de qualité (rides, traces, brume de sable) | 0.7+ (par région) | RETOURS §12 |
| Lumière WebGPU (SSGI, sondes cuites) | r187 en 0.2, WebGPU en 0.6 | en cours (`wip/lumiere-v2`) |
| Lumière de jour trop fade, ombres trop noires (démo forêt) : remplissage du ciel dans les ombres, contraste, couleur | étape 6 (0.7) — statut : planifiée (choix du client) ; estimation 0,5 session (lighting-rendu) | client 2026-11-24 (RETOURS §13) |

## 2026-11-26 — retours du client sur la démo U1 (Unreal)
- Au sommet du pic de l'Aurore : vent, particules de neige et de poussière, givre sur la caméra (« ça peut rendre super bien »).
- La pente du pic est trop raide pour monter au sommet : prévoir un chemin praticable.

## 2026-11-29 — veille IA du client (voir `docs/veille/VEILLE-2026-11-IA-JEU.md` §2)
| Idée | Quand | Statut |
| --- | --- | --- |
| Atlas (World Labs) : reconstruire un lieu d'après photo, pour du blocking seulement | sur demande du client | payant au crédit, compte nécessaire |
| Image vers 3D pour les props secondaires : comparer Meshy T2.5 et Hunyuan3D-2.1 sur une même référence | après U2 | API payantes, accord du client requis |
| Photo vers plantes (atlas, LODs, masque de vent) | U3, si Fab ne suffit pas | — |
| Optique du sommet de l'Aurore : givre, saleté de lentille, aberration légère | avec les effets du sommet | post-process Unreal |
| Calibration du look par pastilles, outil commun pour le DA | U2 | à outiller dans `unreal/outils/` |
| Gouttes et coulures sur l'objectif au sortir de l'eau (captures du client du 2026-11-29) | avec les effets du sommet de l'Aurore | post-process Unreal |
| Saisons : forêt d'automne, neige poudrée sur les berges (captures du client du 2026-11-29) | après U3 | — |
| Mer d'orage (ciel couvert, crêtes d'écume) | météo, après U3 | — |

## 2026-12-01 — bible visuelle (DA)
- Mesure automatique de la part de l'image occupée par les couleurs vives (gate G8 de la bible visuelle), vérifiée à l'œil en attendant.
- Fichiers de zones des plans témoins (`unreal/outils/pastilles/<témoin>.json`) et fichier de cibles, pour que l'outil de pastilles rende « tenu / non tenu » (poste `unreal-monde`).

## 2026-12-03 — vidéo de référence du client (forêt, neige, dunes, plage)
- **Traces de pas qui déforment le sol** (neige, sable, sable mouillé, boue), qui restent puis s'effacent (vent, marée). Technique Unreal à mesurer. Visée : passe « matières et eau », puis le désert. Note : `docs/veille/VIDEO-NATURE-2026-12-03.md`.
- **Faune légère** (lapins, oiseaux) qui fuit à l'approche. Visée : U3.
- **Sable mouillé réfléchissant et écume de bord qui va et vient** sur la crique. Visée : passe « eau ».

## 2026-12-03 — références d'ambiance du client pour Capyville (privées : `docs/references/prive/capyville-ambiance-2026-12-03/`)
- Ruelle étagée (murs de pierres sèches moussues, escaliers usés, maisons à plusieurs niveaux) et rue marchande (dalles au centre d'un chemin de terre mouillée, étals, repère au bout d'un grand escalier) : transmises au plan 2D U2.1.
- **Intérieurs visitables** (maison, échoppe de poterie, restaurant de ramen avec vapeur) : référence pour la ligne « Interior mapping et intérieurs explorables » ci-dessus. En U2, le plan marque seulement les bâtiments qui en auront un.
- **Les mêmes intérieurs avec des capybaras** (`4-interieurs-capybaras.webp`) : c'est la référence de ton pour les PNJ. Ils se tiennent debout, en vêtements du quotidien, avec une tête naturelle adoucie comme le héros, et chacun a son métier (potier âgé au pelage gris, cuisinier de ramen au bandeau). Ce n'est pas un équipement du héros. À reprendre dans la planche des PNJ (U2a, variantes) et dans le générateur de PNJ.

## 2026-12-03 — références montagne du client (privées : `docs/references/prive/aurore-client-2026-12-03/`)
- Relief (massif à plusieurs pointes, falaises à diaclases, vire au bord du vide, neige selon la pente) : transmis à la fiche `U2-aurore-1250.md`.
- **Nuage chapeau** (lenticulaire) accroché au sommet de l'Aurore : effets du sommet et météo.
- **Pins tordus accrochés aux vires et aux corniches**, givre sur la végétation et sur le sentier : passe végétation de la montagne.
- **Rapaces qui planent** sous le sommet : faune légère (U3).
- Rizières en terrasses saupoudrées de neige, fumée des cheminées du village vue d'en haut : saisons et vie du village.
