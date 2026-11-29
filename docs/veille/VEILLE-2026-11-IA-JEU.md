# Veille IA et jeu vidéo de novembre 2026 : ce que Capy World applique

**Sources.** Deux documents du client, lus en entier le 2026-11-29 :
- « Notes pour Claude Code » : techniques temps réel ;
- « Dossier IA & création de jeux vidéo » : outils et workflows.

Leurs images sont rangées dans `docs/references/prive/veille-2026-11/`, hors dépôt à cause des droits. Elles servent de références de lumière, de matière et de cadrage. On n'en copie jamais le contenu : ni HUD, ni véhicules, ni décors.

**Cadre.** Le jeu est sous **Unreal 5.9** depuis le 2026-11-25. Le dossier conseille de garder le moteur choisi, sauf comparaison mesurée, et c'est ce que la preuve forêt a fait. Les techniques écrites pour three.js sont donc traduites en leur équivalent Unreal. On ne les réécrit pas.

## 1. Appliqué dès maintenant

| Leçon | Où | Ce que ça change |
| --- | --- | --- |
| **Chaque élément a une gate chiffrée** : sans le chiffre, ce n'est pas fini. On ne demande jamais « plus beau », on donne des nombres et des papiers. | fiches `docs/taches/`, carte `unreal-monde` | Ce principe était déjà le nôtre ; il devient une règle écrite pour tous les postes. |
| **Calibration du look par pastilles.** Sur 8 à 12 frames de référence choisies à la main, on mesure 7 à 8 pastilles par frame (luminance, chroma, teinte), par exemple : herbe au soleil, herbe à l'ombre, ciel près du soleil, eau lointaine. On mesure les mêmes sur nos captures. L'erreur est enregistrée dans le dépôt. | DA, `unreal/outils/` | Une régression de look devient un test qui échoue, pas un avis. Les références sont des frames de jeux ou de films, pas des photos brutes, car l'éclairage d'un jeu n'est pas celui d'une photo. |
| **Frame-test de chaque scène livrée** : un pied de rocher, une plante, une montagne à 2 km. | toutes les fiches visuelles | Si l'un des trois est plat (sans ombre de contact, sans perspective atmosphérique), la scène n'est pas finie. |
| **Ce qui casse le réalisme** : aucune ombre de contact, une lumière indirecte uniforme, des montagnes lointaines sans désaturation, un arbre répété jusqu'à la caméra, de la neige posée comme une coque. | Lumen, Exponential Height Fog, Sky Atmosphere, Nanite foliage | On le vérifie sur chaque capture, côte à côte avec les références. |
| **Eau à deux régimes** : en eau peu profonde on voit le fond et l'écume accroche les rochers ; en eau profonde l'absorption passe du vert au bleu. On ajoute Fresnel, une rugosité qui croît avec la distance et de l'écume de contact sur les rives. | plugin Water (Terrain v3) | Les gates eau entrent dans la fiche Terrain v3. Le coût de l'eau est mesuré, pas estimé. |
| **Nuit** : brouillard en hauteur et en distance ; lampes pratiques avec contribution volumétrique ; flaques qui reflètent les lampes ; sol sombre hors des lumières ; **auto-exposition à vitesse bornée** (pas de pompage sous un auvent). | U1 (nuit lisible) et U2 (lanternes de Capyville) | Ces règles viennent compléter le critère « nuit lisible » du DA. |
| **Forêt à 2 m du sol** : feuilles mortes, jeunes plants, taches de lumière, assombrissement sous le couvert ; un budget de triangles par zone, tenu par un test. | U3 La forêt | Les gates sont à recopier dans la fiche U3. |
| **Assets Blender** : on suit les skills `blender-*` déjà installés, et **`blender-asset-qa` est obligatoire**. Règles d'assemblage : un cube de `size=2`, pour que l'échelle soit la vraie demi-arête ; tuyaux et rails construits en bmesh entre deux points ; plan des contacts entre les pièces ; aucune pièce flottante. Ensuite : LODs, pivot au sol, hauteur réelle. | tous les postes Blender | Le capybara, les maisons et Squishy sont modélisés par le studio. |
| **Provenance de chaque asset** : source, outil et version, paramètres, date, licence, coût, nombre de triangles, textures, LODs, résultat des tests. | `docs/<alpha>/LICENCES.md` | Le registre des licences devient aussi un registre de provenance. |
| **Une seule brique à la fois**, avec une scène de test. On n'installe aucun dépôt « pour faire AAA ». | producteur | — |

## 2. Gardé pour plus tard (noté au backlog)

| Piste | Quand | Pourquoi pas maintenant |
| --- | --- | --- |
| Atlas (World Labs) : photo vers monde, splats vers mesh et colliders | Si le client veut un lieu reconstruit d'après photo | Payant au crédit, il faut un compte. On n'en a jamais un splat comme géométrie jouable, seulement du blocking. Marble ferme le 2027-01-08 : on ne s'y engage pas. |
| Image vers 3D : Meshy T2.5, Hunyuan3D-2.1, TRELLIS.2 | Props secondaires, après U2 | API payantes. TRELLIS.2 demande Linux et 24 Go de VRAM, et la RTX 5060 en a 8. On comparera deux générateurs sur une même référence avant d'en choisir un. |
| Photo vers plantes (atlas, LODs, masque de vent) | U3, si la végétation Fab ne suffit pas | Fab (Megaplants) couvre déjà le besoin. |
| Bodycam : grand-angle, aberration, saleté de lentille | Effets du sommet de l'Aurore (givre, vent, neige : idée du client au backlog) | Un post-process Unreal suffira. Il n'y aura jamais de faux HUD. |
| Bake de lumière par vertex (cathédrale) | Intérieurs de Capyville | Lumen fait la lumière indirecte en temps réel ; on n'y reviendra que si les mesures l'exigent. |

## 3. Écarté, avec la raison

- **Neural Texture Compression en WebGPU** : c'est une technique web, alors qu'Unreal a son propre streaming de textures, ses formats BC et Nanite.
- **Océan FFT écrit à la main, ciel Hillaire, GTAO écrits en code** : Unreal les fournit (Water, Sky Atmosphere, Lumen). On règle avec des nombres, on ne réécrit pas.
- **Jolt, Recast, ozz, The Forge, Terrain3D, Voxel Tools, meshoptimizer** : Unreal a déjà sa physique (Chaos), sa navigation (Recast intégré), ses animations, Nanite et ses LODs. Terrain3D et Voxel Tools sont pour Godot.
- **Effekseer** : Niagara couvre les particules.
- **Flesh Dynamics** : c'est de la chair molle réaliste, inutile pour un capybara stylisé et un public de 9-12 ans.
- **Planète à l'échelle de la Terre** : le jeu est une île de 8 km.
- **Comparatifs de prix en vidéo** : ce ne sont pas des pipelines de jeu.

## 4. Captures envoyées par le client le 2026-11-29 (12 images)
Elles sont rangées dans `docs/references/prive/client-2026-11-29/`, hors dépôt. Ce sont des captures de démos vidéo : une côte tropicale en three.js (« Water Pro v4 »), des forêts et des rivières au rendu de type Unreal, et une mer d'orage filmée au ras de l'eau. On en retient la qualité visée, sans rien en copier.

| Captures (heure du nom de fichier) | Ce qu'on en retient | Où |
| --- | --- | --- |
| 141343, 141414, 141526 : côte tropicale, rochers dans l'eau | L'eau est turquoise sur le sable, plus sombre là où la roche ou la profondeur l'imposent. L'écume entoure chaque rocher. On voit le fond près du bord. Le sable mouillé est plus sombre, avec un liseré d'écume qui avance et recule. Les îles au loin sont bleutées par la brume. | Terrain v3 : côtes et eau |
| 141436 : caméra coupée par la ligne d'eau | La ligne de flottaison coupe l'image : au-dessus, la surface vue par-dessous, argentée ; en dessous, l'eau trouble vert-bleu avec des particules et des rais de lumière. | Terrain v3 : effet sous l'eau du plugin Water |
| 141601 : gouttes sur l'objectif | Au sortir de l'eau, des gouttes et des coulures sur l'objectif déforment l'image, puis s'écoulent. | Backlog : même post-process que le givre du sommet de l'Aurore |
| 163542 : chemin, rocher, montagne enneigée au loin | Un sentier de terre et de pierre avec des flaques, des herbes sèches dorées, et la montagne lointaine voilée de brume. C'est exactement notre frame-test. | Terrain v3 et U3 |
| 163608, 163628, 163728, 163748 : forêts d'automne et d'hiver, ruisseau, cascade | Des taches de soleil au sol, des feuilles mortes partout. De la neige poudrée sur les berges et les rochers, mais pas sur l'eau. La cascade a une brume au pied, de la mousse sur les rochers et une passerelle en bois. Des rayons de lumière filtrent dans le sous-bois. | U3 La forêt, et saisons au backlog |
| 005724, 005756 : mer d'orage au ras de l'eau | Une mer sombre sous un ciel couvert, des crêtes d'écume, une caméra qui plonge sous la vague puis ressort. | Mer de l'Océan, météo au backlog |
