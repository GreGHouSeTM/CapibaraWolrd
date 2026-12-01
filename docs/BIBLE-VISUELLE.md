# Bible visuelle de Capy World

Document du directeur artistique, daté du 2026-12-01, demandé par le client le même jour :
« La preuve forêt n'est qu'une base de travail […]. Maintenant, il faut NOTRE style, et viser plus haut : un rendu et une ambiance waouh. »

**Statut** : ce document fait foi pour **toutes les Alphas visuelles** (Unreal 5.9 : Lumen, Nanite, plugin Water, groom).
- Pour le **lieu** (plan, cotes, essences, bâtiments), `BIBLE-MONDE.md` et `BIBLE-CAPYVILLE.md` restent la référence.
- Pour le **rendu** (couleur, lumière, matière, forme, saturation), c'est cette bible qui l'emporte.
  - Les couleurs hexadécimales de `BIBLE-CAPYVILLE.md` §9 restent des **albédos** de matériaux.
  - Les cibles de ce document sont des valeurs **rendues** et mesurées à l'écran.
- Les jeux et films cités servent de leçons. On ne copie aucun nom, personnage, lieu, décor ni design (`CLAUDE.md`, Interdits).

Public : une enfant de 9 à 12 ans. Héros : un capybara « entre réaliste et cartoon », sans aucun équipement au départ.

---

## 0. Comment on mesure (à lire avant toute gate)

- **Outil** : `node unreal/outils/image.cjs pastilles <capture> <zones.json>`. Il rend trois valeurs **OKLab** par zone :
  - **L**, la luminance perçue, de 0 (noir) à 1 (blanc) ;
  - **C**, la chroma (saturation perçue) : 0 pour un gris ; 0,10 pour une couleur franche ; 0,17 et plus pour une couleur vive ;
  - **h**, la teinte en degrés.
- **Repères de teinte OKLab** :

  | Teinte | h |
  | --- | --- |
  | rouge | 25-30 |
  | orange | 50-65 |
  | jaune | 95-110 |
  | vert-jaune | 115-125 |
  | vert | 135-145 |
  | turquoise | 180-195 |
  | bleu ciel | 235-250 |
  | bleu | 255-265 |
  | violet | 290-310 |
  | rose | 350-10 |

  Le jaune pur vaut h 110, le vert pur h 142, le bleu pur h 264.
- **Tolérances par défaut** :
  - L ± 0,05 ;
  - C ± 0,02 ;
  - h ± 10°, élargi à ± 20° quand C < 0,04, parce que la teinte d'une couleur presque grise est instable.
- **Conditions de capture** :
  - jeu autonome, 1920 × 1080, qualité Épique, **sur secteur**, carte NVIDIA ;
  - **HUD masqué** ;
  - heure et météo forcées par la commande de capture ;
  - zones de 3 à 6 % de la largeur de l'image, posées sur une matière homogène (jamais à cheval sur deux matières).
- **Plans témoins**. Les mêmes caméras servent à chaque Alpha. Leurs zones sont versionnées par le poste `unreal-monde` dans `unreal/outils/pastilles/<témoin>.json`, à créer.
  - **T1 FrameTest** : prairie, rocher et Pic de l'Aurore à 2,2 km.
  - **T2 Crique** : la vue `Sol_5`.
  - **T3 Place de Capyville**.
  - **T4 Sommet de l'Aurore**.
  - **T5 Sous-bois**, à poser en U3.
- **Une gate de pastilles est tenue si** :
  - au moins 7 pastilles sur 8 sont dans la tolérance ;
  - aucune n'est au-delà de deux fois la tolérance.
- **Les valeurs du moteur sont des points de départ ; seules les pastilles font foi.** Les réglages Unreal donnés ici sont exprimés dans l'échelle actuelle du projet (`unreal/py/07_lumiere.py` : soleil à 10, exposition fixe EV 1,5).

---

## 1. L'identité

> **Capy World, c'est le monde réel vu à hauteur de capybara et réchauffé par la vapeur : des matières vraies, des formes douces, une lumière tiède.**

Pour l'équipe : *vrai à toucher, doux à regarder, tiède à habiter.*

### Les 5 piliers

**Pilier 1. Matière vraie, forme douce.**
- **Environnement** : 80 % de réalisme dans la matière, 20 % de stylisation dans la forme.
  - Les albédos, rugosités et normales sont physiquement crédibles : scans CC0, Megaplants, textures du studio.
  - Les formes sont adoucies et un peu épaissies.
- **Personnages et Squishy** : 40 % de réalisme dans la matière (fourrure crédible), 60 % de stylisation dans les proportions.
- **Règles de forme chiffrées** :
  - chanfrein d'au moins 2 cm sur tout objet fabriqué ; au moins 5 cm sur les poutres, poteaux et marches ;
  - sections des poteaux, chevrons et tuiles épaissies de 15 à 20 % par rapport au réel, pour qu'ils se lisent à 30 m ;
  - aucune face plane de plus de 1 m² visible sur une roche ;
  - houppiers des arbres en 3 à 5 masses lisibles, jamais en « plumeau » ;
  - rives de toit relevées de 5 à 10 cm.
- **Règles de matière** :
  - albédo sRGB entre 30 et 240, sauf la neige (jusqu'à 245) et le charbon ou le yakisugi (jusqu'à 20) ;
  - aucune texture qui se répète visiblement : au plus 2 répétitions identiques lisibles dans une image, contrôlées à 1 m, 10 m et 100 m.

**Pilier 2. Une saturation tenue, une seule note vive par plan.** La chroma baisse avec la distance et les couleurs vives restent rares.

| Plan | Chroma (C) |
| --- | --- |
| Premier plan (moins de 30 m) | 0,08 à 0,14 |
| Plan moyen (30 à 300 m) | 0,05 à 0,10 |
| Lointain (plus de 1 km) | 0,025 à 0,055 |

- **Accents** (C ≥ 0,15 : laque vermillon, érable rouge, lanternes, Squishy, fleurs) : au plus 5 % de la surface de l'image, et un seul foyer d'accent par plan.
- **Aucun gris neutre** :
  - toute surface éclairée qui mesure C < 0,015 doit recevoir une teinte : roche chaude au soleil (h 55-85), bleue à l'ombre (h 240-265) ;
  - **une ombre est toujours plus bleue que la lumière** : sa teinte se décale d'au moins 60° vers le bleu.
- **Saturation globale** : le post-traitement reste à 1,00, ou au plus 1,05. Aujourd'hui il est à 0,92 et désature tout. La couleur se règle dans les albédos et la lumière, jamais par un curseur global.

**Pilier 3. Des silhouettes rondes en haut et ancrées en bas.**
- **Rond = ami, pointu = lointain.**
  - Courbes et ellipses pour tout ce qui est proche et habité : capybara, toits galbés, buissons taillés, galets, Squishy.
  - Triangles et arêtes vives réservés aux montagnes et aux falaises, c'est-à-dire aux promesses lointaines.
- **Lisibilité à trois distances** :
  - **à 300 m**, la silhouette seule (toits, arbres, repères) ;
  - **à 30 m**, les masses claires et sombres (façades, noren, rochers) ;
  - **à 1 m**, la matière (fibres, mousse, usure).
- **Ancrage** : tout objet posé a une ombre de contact. Dans les 15 cm autour de son pied, la luminance baisse d'au moins 0,10. Aucun objet ne flotte.
- **Repères** : chaque grand repère (Pic de l'Aurore, pagode, tour Eiffel, pyramides) doit se reconnaître en silhouette noire seuillée, à 2 km, dans une image réduite à 480 px de large.

**Pilier 4. Une lumière tiède et rasante, des ombres bleues, un contre-jour sur la vapeur.**
- **Le soleil n'est jamais blanc neutre** :

  | Moment | Température |
  | --- | --- |
  | Jour | 5 200 à 5 600 K |
  | Aube | 3 300 à 3 600 K |
  | Heure dorée | 2 900 à 3 200 K |
  | Lanternes | 2 700 K |
  | Lune | 7 500 à 8 500 K |

- **Écart soleil / ombre** (pastille « herbe au soleil » moins pastille « herbe à l'ombre ») : 0,18 à 0,26 de L. En dessous, l'image est plate ; au-dessus, elle est dure pour une enfant.
- **Signature** : de la vapeur ou de la brume **rétroéclairée** dans chaque lieu habité.
  - Ce sont les Veines Tièdes de la bible du monde ; le lore justifie l'effet.
  - Brouillard volumétrique local, diffusion vers l'avant 0,6 à 0,75.
- **Le jour se vit surtout aux heures dorées.** Recommandation à valider par le client : dans le cycle, les plages 5 h 30-8 h et 16 h 30-19 h 30 durent 1,5 fois plus longtemps en temps de jeu que le plein jour.

**Pilier 5. Le monde à 55 cm.**
- **L'œil de la caméra** est vers 1,2 m (`BIBLE-MONDE` §0) et le héros mesure 0,55 m au garrot. Le détail le plus dense va donc entre 0 et 1,5 m du sol :
  - herbes et fleurs en géométrie ;
  - galets, feuilles, brindilles ;
  - fibres du bois au bas des murs ;
  - mousse dans les joints.
- **Grand et petit dans le même cadre** : chaque vue composée associe un détail à moins de 2 m (une fleur, une flaque, un galet) et un repère à plus de 1 km. Le capybara est petit, le monde est grand, et l'image le dit.
- **Échelle du village** : le mobilier et les seuils de Capyville sont faits pour le capybara (§5.1), mais les volumes restent grands. Pour lui, le village est une petite ville.

---

## 2. Notre style face aux autres

On prend une leçon de méthode à chacune de ces œuvres, jamais un contenu.

| Œuvre | Ce qu'on prend | Ce qu'on ne prend pas, et ce qui nous distingue |
| --- | --- | --- |
| **Kena: Bridge of Spirits** (Ember Lab, 2021, Unreal) | L'alliance qui est exactement notre problème : des **décors quasi photoréels** (mousse, pierre, rayons dans la brume) avec des **personnages de film d'animation**, sans que l'un écrase l'autre. Les petites créatures à collectionner rendues attachantes par la forme et le comportement, plus que par la couleur. | Son ton mélancolique (la corruption, la mort). Notre monde est **habité et tiède**, jamais menaçant : la nuit y est bleue et lisible, pas noire. |
| **Ratchet & Clank: Rift Apart** (Insomniac, 2021) | La **fourrure d'un héros stylisé au niveau du cinéma en temps réel** : mèches lisibles, reflet doux, contre-jour sur le pelage. Les **matières lues au premier coup d'œil** (fourrure, métal, tissu), et l'animation expressive des oreilles et des yeux. | Sa saturation partout et son univers de science-fiction. Chez nous, la saturation est **réservée aux accents** (pilier 2), et la nature reste crédible. |
| **Ghost of Tsushima** (Sucker Punch, 2020) | La **couleur par champ** : une prairie entière de susuki argentés, un bois entier d'érables rouges, plutôt qu'un saupoudrage. Le **vent** comme vie et comme guide (herbes, pétales, feuilles). Des heures dorées assumées, la vapeur des sources chaudes. | La violence, le cinémascope du samouraï, la mélancolie des ruines. Notre Japon est **un village thermal vivant, à hauteur d'enfant** ; on prend la méthode (champs de couleur, vent), pas les lieux. |
| **Studio Ghibli** (*Le Voyage de Chihiro*, *Mon voisin Totoro*) | Le **bain comme cœur de la vie** : la vapeur, les lanternes qui s'allument, le soir qui tombe sur les toits. Les **gros cumulus lumineux**, le **quotidien usé et détaillé** (linge, seaux, objets réparés). Le **gros animal doux et rassurant** comme modèle d'attachement. | La peinture 2D, les esprits et les personnages. Nous sommes en **3D aux matières vraies** ; la douceur vient de la forme et de la lumière, pas du trait. |

En complément, sans en faire des sources de style :
- *Zelda : Breath of the Wild* et *Tears of the Kingdom* : le rythme « je vois un repère, j'y vais », et des repères qui se reconnaissent de loin ;
- *Sky: Children of the Light* : la mer de nuages comme récompense d'ascension.

**Ce qui n'appartient qu'à nous** :
1. **L'échelle capybara** : un monde vu de 55 cm à 1 m de haut, avec un sol riche et des repères immenses.
2. **La vapeur des Veines Tièdes**, fil visuel de toute l'île : chaque région a sa source fumante, et chaque Pierre-Vapeur réveillée allume un filet blanc visible de loin.
3. **Le monde réel en pays de conte** : Paris, Londres, New York, le Japon, les pyramides et le Pôle, réconciliés par **une même lumière tiède et une même règle de saturation**. On ne fait pas sept jeux différents.
4. **Les Squishy**, seule matière « magique » du monde : gelée nacrée, translucide, et la seule chose qui brille d'elle-même en plein jour.

---

## 3. Palette et lumière

### 3.1 Les 8 pastilles par moment

Elles se mesurent sur le témoin T1 FrameTest. Les pastilles d'eau se prennent sur T2, et la fourrure sur le capybara posé dans T1 au soleil. Les valeurs sont données en L / C / h.

| Pastille | Aube (6 h 45) | Jour (13 h) | Heure dorée (18 h 15) | Nuit (23 h, lune) |
| --- | --- | --- | --- | --- |
| 1. Herbe au soleil (ou à la lune) | 0,56 / 0,10 / 100 | **0,62 / 0,115 / 125** | 0,54 / 0,11 / 92 | 0,24 / 0,03 / 215 |
| 2. Herbe à l'ombre (la nuit : sol hors lumière) | 0,34 / 0,04 / 175 | 0,40 / 0,06 / 150 | 0,32 / 0,035 / 230 | 0,13 / 0,02 / 255 (jamais sous 0,09) |
| 3. Ciel près du soleil (la nuit : horizon côté lune) | 0,88 / 0,09 / 65 | 0,90 / 0,025 / 240 | 0,86 / 0,10 / 65 | 0,32 / 0,05 / 262 |
| 4. Eau proche | 0,58 / 0,06 / 70 | 0,70 / 0,10 / 182 | 0,62 / 0,08 / 62 | 0,62 / 0,11 / 65 (reflet de lanterne) |
| 5. Eau lointaine | 0,72 / 0,07 / 60 | 0,48 / 0,08 / 245 | 0,75 / 0,09 / 62 (chemin de soleil) | 0,26 / 0,04 / 255 |
| 6. Roche au soleil | 0,58 / 0,06 / 55 | 0,66 / 0,02 / 75 | 0,56 / 0,07 / 50 | 0,25 / 0,02 / 250 |
| 7. Montagne à 2 km | 0,58 / 0,045 / 285 | **0,68 / 0,045 / 235** | 0,55 / 0,05 / 300 (dos au soleil) | 0,20 / 0,03 / 262 |
| 8. Fourrure au soleil (la nuit : sous la lanterne) | 0,64 / 0,10 / 60 | 0,60 / 0,085 / 60 | 0,62 / 0,12 / 55 | 0,48 / 0,10 / 62 |

**D'où viennent ces cibles**, mesurées le 2026-12-01 avec le même outil :
- `ref-8` (vue de jour) donne les collines à 2 km à **0,683 / 0,053 / 233**, et la neige lointaine à 0,825 / 0,029 / 229 ;
- `ref-1` (aube dorée à Capyville) donne le ciel près du soleil à **0,854 / 0,101 / 68**, la végétation au soleil à 0,477 / 0,081 / 82 et les shōji à 0,726 / 0,12 / 62 ;
- la référence de la veille `image1` (sentier, lanterne, cascade au couchant) donne la lanterne à 0,768 / 0,091 / 59.

Nos cibles sont un peu **plus claires et plus vertes** dans l'herbe que ces images. C'est voulu : le public est une enfant, et l'herbe est le décor qu'on voit le plus.

**Écarts obligatoires dans chaque image** (gates de contraste) :

| Écart | Aube et heure dorée | Jour | Nuit |
| --- | --- | --- | --- |
| Pastille la plus claire | ≥ 0,85 | ≥ 0,85 | ≥ 0,80 (lanterne) |
| Pastille la plus sombre | ≤ 0,34 | ≤ 0,40 | ≤ 0,15 |
| Herbe au soleil − herbe à l'ombre | 0,20 à 0,28 | 0,18 à 0,26 | — |
| Montagne à 2 km − herbe au premier plan | ≥ 0 | **+0,04 à +0,10** (plus claire) | ≤ −0,02 (silhouette sur le ciel) |
| Chroma de la montagne / chroma de l'herbe au premier plan | ≤ 0,6 | ≤ 0,5 | — |
| Ciel près de l'horizon − montagne | ≥ +0,10 | ≥ +0,12 | ≥ +0,08 (le ciel est plus clair que le relief) |

**Points de départ Unreal** (échelle actuelle : soleil à 10, exposition fixe par ambiance, interpolée avec le cycle à vitesse bornée) :

| Réglage | Aube | Jour | Heure dorée | Nuit |
| --- | --- | --- | --- | --- |
| Soleil : élévation et cap | 6-10°, cap 110° | 50-55°, cap 180° | 5-8°, cap 250° | lune 35° |
| Soleil : intensité et température | 6 ; 3 400 K | 10 ; 5 400 K | 7 ; 3 000 K | lune 0,6 ; 8 000 K |
| Sky Light (intensité) | 0,7 | **0,75** (aujourd'hui 1,0 : il bouche les ombres) | 0,6 | 1,0, teinte bleu nuit |
| Exposition (EV fixe) | 0,8 | 1,5 | 1,0 | −1,0 |
| Brume de hauteur : densité et chute | 0,006 et 0,2, plus une nappe de vallée sous 20 m (Local Fog Volume) | 0,002 et 0,02 ; inscattering bleu (0,42 ; 0,55 ; 0,75) | 0,003 et 0,05 ; inscattering directionnel orangé | 0,0025 ; inscattering très bas, bleu |
| Brouillard volumétrique | oui (vallée et vapeur) | volumes locaux seulement | oui | volumes locaux (lanternes, vapeur) |
| Post-traitement | saturation 1,0, contraste local des ombres 1,0 | saturation **1,0 à 1,05**, contraste local 1,0 (aujourd'hui 0,92 et 0,85) | saturation 1,05 | saturation 0,85, bloom 0,5 |

Partout :
- aucune aberration chromatique ni grain ;
- vignettage d'au plus 0,2 ;
- aucune LUT qui écrase les noirs.

### 3.2 Les régions

Chaque région a sa signature en trois couleurs, ses matières, son moment-témoin et ses 8 pastilles. Valeurs en L / C / h.

**Capyville : thermal japonais.** Témoin T3, à l'aube dorée.
- Couleurs : dominante bois patiné et papier ; secondaire tuile anthracite et mousse ; accent laque vermillon et lanternes.

| Enduit ou papier au soleil | Bois patiné au soleil | Bois sous l'avant-toit | Tuile kawara | Laque vermillon | Vapeur rétroéclairée | Mousse des joints | Eau de l'étang |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0,88 / 0,05 / 80 | 0,50 / 0,07 / 58 | 0,25 / 0,03 / 50 | 0,42 / 0,015 / 250 | 0,58 / 0,17 / 32 | 0,86 / 0,06 / 70 | 0,45 / 0,08 / 118 | 0,50 / 0,05 / 195 |

**Forêt : la Couronne, puis la Forêt des Mousses en U3.** Témoin T5, à 7 h 30, brume du matin.
- Couleurs : dominante vert mousse ; secondaire brun d'écorce et de feuilles mortes ; accent rais de lumière dorés.
- Le sous-bois est **assombri de 0,20 à 0,30 de L** sous le couvert, par rapport à la clairière.

| Mousse en tache de soleil | Mousse à l'ombre | Rai de lumière dans la brume | Fond de forêt à 80 m | Tronc à l'ombre | Feuilles mortes | Fougère en contre-jour | Ciel à travers la canopée |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0,62 / 0,12 / 118 | 0,33 / 0,06 / 135 | 0,80 / 0,06 / 80 | 0,55 / 0,03 / 200 | 0,24 / 0,02 / 50 | 0,42 / 0,08 / 55 | 0,60 / 0,13 / 120 | 0,92 / 0,03 / 90 |

**Aurore et neige.** Témoin T4, à 7 h, soleil bas.
- Couleurs : dominante blanc chaud et bleu d'ombre ; secondaire roche brun-gris ; accent alpenglow rose.
- **La neige n'est jamais grise** : elle est chaude au soleil et bleue à l'ombre. Elle porte des paillettes (glints) et se pose selon la pente (au-delà de 40°, pas de neige) et l'orientation (plus épaisse au nord et sur les replats).

| Neige au soleil | Neige à l'ombre | Neige rosée sur un pic lointain | Roche au soleil | Roche à l'ombre | Ciel près du soleil | Mer de nuages à l'ombre | Montagne à 2 km |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0,92 / 0,035 / 70 | 0,66 / 0,05 / 255 | 0,82 / 0,06 / 20 | 0,52 / 0,03 / 60 | 0,28 / 0,02 / 255 | 0,88 / 0,08 / 70 | 0,62 / 0,04 / 275 | 0,66 / 0,05 / 265 |

**Côte et crique.** Témoin T2, à 14 h, soleil derrière la caméra.
- Couleurs : dominante turquoise et sable clair ; secondaire bleu profond ; accent écume blanche.
- L'eau suit un **dégradé obligatoire en trois paliers** (pastilles 3, 4 et 5) ; l'écume entoure tout rocher émergé.

| Sable sec | Sable mouillé | Eau peu profonde (< 1 m) | Eau de 3 à 6 m | Eau lointaine (> 20 m) | Écume | Rocher mouillé | Ciel à l'horizon |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0,80 / 0,05 / 82 | 0,58 / 0,05 / 70 | 0,70 / 0,10 / 182 | 0,55 / 0,10 / 210 | 0,48 / 0,08 / 245 | 0,92 / ≤ 0,02 / — | 0,35 / 0,02 / 60 | 0,85 / 0,03 / 235 |

**Désert et pyramides.** Témoin à poser à l'Alpha du désert, à 18 h.
- Couleurs : dominante sable doré ; secondaire grès ocre-rouge ; accent ombres violettes et vert de l'oasis.
- Le contraste **crête éclairée / flanc à l'ombre est d'au moins 0,30 de L**. Les dunes ont une crête vive, pas une bosse ronde.

| Crête de dune au soleil | Flanc à l'ombre | Reg et plateau | Grès ocre-rouge | Pierre des pyramides | Ciel près du soleil | Ciel opposé (rose) | Eau de l'oasis |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0,78 / 0,10 / 65 | 0,45 / 0,05 / 295 | 0,66 / 0,07 / 70 | 0,58 / 0,12 / 45 | 0,74 / 0,08 / 75 | 0,88 / 0,11 / 62 | 0,72 / 0,05 / 340 | 0,45 / 0,08 / 190 |

**Pôle.** Témoin à poser à l'Alpha du Pôle, à 23 h, aurore boréale.
- Couleurs : dominante bleu nuit et neige bleutée ; secondaire glace turquoise ; accent aurore verte et violette, fenêtres chaudes.
- Le jour : neige au soleil 0,94 / 0,02 / 250, à l'ombre 0,72 / 0,06 / 255.

| Aurore (cœur vert) | Aurore (frange violette) | Ciel autour | Neige sous la lune | Neige sous l'aurore | Iceberg | Eau calme (reflet) | Fenêtre de la station |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0,68 / 0,16 / 155 | 0,45 / 0,12 / 320 | 0,18 / 0,04 / 265 | 0,42 / 0,04 / 250 | 0,45 / 0,05 / 170 | 0,50 / 0,07 / 220 | 0,40 / 0,10 / 155 | 0,82 / 0,12 / 70 |

**Villes.** Chaque ville a une seule couleur-signature, et la même règle de saturation pour toutes.
- **Paris**, à l'heure bleue (19 h 30), où la tour s'illumine. Couleurs : calcaire crème, zinc bleu-gris, laiton des réverbères.

  | Ciel à l'heure bleue | Calcaire sous un réverbère | Calcaire à l'ombre | Toit de zinc | Pavé mouillé (reflet) | Seine | Verre du réverbère | Tour illuminée |
  | --- | --- | --- | --- | --- | --- | --- | --- |
  | 0,50 / 0,09 / 265 | 0,70 / 0,08 / 75 | 0,35 / 0,03 / 260 | 0,42 / 0,02 / 250 | 0,62 / 0,10 / 68 | 0,38 / 0,06 / 262 | 0,90 / 0,10 / 75 | 0,78 / 0,14 / 70 |

- **Londres**, en ciel changeant et averses : brique 0,45 / 0,10 / 40, pierre de Portland 0,78 / 0,03 / 85, ciel couvert 0,80 / 0,02 / 240, et arc-en-ciel après l'averse.
- **New York**, en plein jour et à contre-jour : brique brune 0,42 / 0,07 / 45, verre des tours qui reflète le ciel 0,62 / 0,06 / 245, faisceaux de soleil entre les tours.
- **Japon (ville du Lac)**, au matin : cerisier 0,84 / 0,07 / 357, eau des rizières en miroir du ciel, Fuji à 2 km 0,72 / 0,05 / 240.

---

## 4. Les moments « waouh »

Dix tableaux. Chacun est **une caméra posée** (`unreal-monde`), une **heure et une météo forcées**, et une **gate**.
- La gate se mesure sur la capture.
- Puis on présente la planche « capture | 2 références » au client.
- Le moment est atteint quand la gate est verte **et** que le client le valide.

**W1. La mer de nuages au sommet de l'Aurore**
- **Lieu et heure** : sommet de l'Aurore (960 m), 6 h 30, soleil à 3° au cap 110°.
- **Météo** : inversion ; une mer de nuages entre 400 et 560 m, ciel pur au-dessus.
- **Composition** :
  - le capybara de dos, au tiers inférieur gauche, sur le dernier rocher ;
  - le Mont des Neiges et la Dent du Loup émergent comme des îles ;
  - le soleil se lève au tiers droit.
- **Ce qui fait l'effet** :
  - l'**ombre triangulaire du Pic projetée sur les nuages**, à l'opposé du soleil ;
  - la neige du sommet rose et or contre la mer de nuages bleu-violet ;
  - des embruns de neige soufflés de l'arête, en contre-jour.
- **Technique** :
  - Volumetric Cloud en couche basse (sol des nuages à 0,40 km, épaisseur 0,16 km, profil plat de stratus) ;
  - Sky Atmosphere, avec une anisotropie de Mie de 0,8 ;
  - neige avec diffusion sous la surface et paillettes ;
  - Niagara pour les embruns sur l'arête ;
  - exposition fixe à EV 0,8.
- **Gate** :
  - nuage éclairé L ≥ 0,85, h 55-80 ;
  - nuage à l'ombre 0,55-0,65, h 260-290 ;
  - neige rosée h 10-45, C ≥ 0,05 ;
  - ombre du Pic visible : écart de L avec le nuage éclairé voisin ≥ 0,10 ;
  - ≥ 45 FPS.

**W2. La cuvette fumante, vue du Belvédère de la Couronne**
- **Lieu et heure** : Belvédère, 6 h 45, soleil rasant au cap 110°.
- **Météo** : brume de vallée sous 20 m, ciel clair.
- **Composition** :
  - Capyville dans sa cuvette, noyée dans la brume ;
  - les **colonnes de vapeur** des bains, la pagode et la cheminée du sentō percent la nappe ;
  - les sept sommets de la Couronne au soleil.
- **Ce qui fait l'effet** :
  - des rais de soleil qui traversent la vapeur ;
  - les lanternes encore allumées, en points chauds sous la brume.
- **Technique** :
  - Local Fog Volume sur la cuvette ;
  - Niagara pour la vapeur (8 à 12 colonnes, sprites éclairés) ;
  - brouillard volumétrique avec une diffusion de 0,7 ;
  - lanternes en émissif, avec bloom.
- **Gate** :
  - nappe de brume L 0,75-0,85, h 60-80 ;
  - colonnes de vapeur rétroéclairées : écart de L ≥ 0,08 avec la brume ;
  - au moins 6 colonnes de vapeur visibles ;
  - pagode reconnaissable en silhouette.

**W3. Capyville la nuit : lanternes et reflets après l'averse**
- **Lieu et heure** : le pont sur le torrent Yuzawa, regard vers la Grand-Rue et la pagode, 21 h.
- **Météo** : fin d'averse, ciel qui se dégage, lune.
- **Composition** :
  - une guirlande de lanternes en diagonale mène l'œil à la pagode éclairée ;
  - flaques au premier plan ;
  - shōji lumineux ;
  - lucioles au-dessus du torrent.
- **Ce qui fait l'effet** :
  - chaque lanterne a **son reflet tremblant** dans les flaques et le torrent, et son halo dans la vapeur ;
  - le ciel reste plus clair que les toits.
- **Technique** :
  - lanternes : au plus 8 lumières ponctuelles à ombres, plus de l'émissif (MegaLights si la mesure le permet) ;
  - réflexions Lumen ;
  - paramètre « mouillé » du sol (assombrissement, rugosité 0,05 dans les creux) ;
  - Local Fog Volumes ;
  - Niagara pour les lucioles et les gouttes des avant-toits.
- **Gate** : la colonne Nuit du §3.1, et en plus :
  - au moins 4 reflets de lanternes lisibles (L ≥ 0,55) ;
  - halo d'une lanterne dans la brume : écart de L ≥ 0,10 avec le ciel ;
  - sol hors lumière entre 0,09 et 0,18 ;
  - aucun pompage de l'exposition en passant sous un auvent.

**W4. Le bain de yuzus sous la neige**
- **Lieu et heure** : le rotenburo de Capyville au bord du torrent, ou plus tard l'Onsen des Neiges ; 17 h 30.
- **Météo** : neige légère, sans vent.
- **Composition** :
  - le capybara dans l'eau laiteuse jusqu'au cou, des yuzus qui flottent autour de lui ;
  - la vapeur monte, les flocons fondent en la traversant ;
  - une lanterne de pierre allumée.
- **Ce qui fait l'effet** :
  - le froid bleu tout autour, et le seul îlot chaud orangé ;
  - la fourrure mouillée du héros (son état « mouillé »).
- **Technique** :
  - eau du rotenburo (lac Water ou maillage dédié) laiteuse, 0,85 / 0,068 / 187 en albédo, `#9adcd4` de la bible ;
  - Niagara pour la neige, qui meurt dans la vapeur ;
  - groom en état mouillé ;
  - yuzus en physique de flottaison.
- **Gate** :
  - eau du bain L 0,70-0,80, h 180-195 ;
  - vapeur ≥ 0,80 ;
  - neige environnante 0,60-0,70, h 245-260 ;
  - yuzus 0,75 / ≥ 0,15 / 85-100 ;
  - fourrure mouillée plus sombre d'au moins 0,10 de L que sèche.

**W5. La crique turquoise du Loup**
- **Lieu et heure** : la crique du Loup (touche 8), 14 h, soleil haut dans le dos.
- **Météo** : beau temps, petite houle.
- **Composition** :
  - premier plan de sable mouillé avec un liseré d'écume qui avance et recule ;
  - trois rochers ceints d'écume ;
  - le dégradé turquoise puis bleu profond ;
  - le capybara qui nage, la tête hors de l'eau.
- **Ce qui fait l'effet** :
  - on **voit le fond** jusqu'à 3 m, avec des caustiques qui dansent ;
  - l'eau devient bleu profond d'un coup au tombant.
- **Technique** :
  - absorption et diffusion du plugin Water réglées sur les trois paliers ;
  - caustiques par light function ou décalque animé sur le fond immergé ;
  - **anneau d'écume en maillage ou décalque animé** autour des rochers (l'écume « champ de distance » a échoué, voir Terrain v3) ;
  - masque d'humidité du sable.
- **Gate** :
  - pastilles « Côte » du §3.2 ;
  - écart de L entre l'eau peu profonde et l'eau lointaine ≥ 0,15 ;
  - anneau d'écume (L ≥ 0,85) autour de 100 % des rochers émergés ;
  - coût de l'eau ≤ 2 ms.

**W6. La forêt aux rayons**
- **Lieu et heure** : forêt de la Couronne, puis Forêt des Mousses (U3) ; 7 h 30.
- **Météo** : brume légère après la pluie.
- **Composition** :
  - un sentier de pierres moussues qui s'enfonce ;
  - des rais de lumière obliques entre les troncs ;
  - pollen et poussière qui flottent dans les rais ;
  - **un Squishy** qui luit doucement au pied d'un arbre.
- **Ce qui fait l'effet** : les rais **solides**, la mousse qui s'allume dans les taches de soleil, et le seul point magique dans le vert.
- **Technique** :
  - brouillard volumétrique, avec une diffusion de 0,7 ;
  - Megaplants en Nanite ;
  - Niagara pour les particules (≤ 2 000) ;
  - matériau Squishy : diffusion sous la surface, émissif faible, Fresnel nacré.
- **Gate** :
  - pastilles « Forêt » du §3.2 ;
  - rai de lumière : écart de L ≥ 0,15 avec le fond à 80 m ;
  - au moins 3 taches de soleil au sol dans le cadre ;
  - Squishy : seule zone de C ≥ 0,15 du cadre.

**W7. La cascade et son arc-en-ciel**
- **Lieu et heure** : torrent du Loup (touche 7), 15 h 30, soleil dans le dos de la caméra.
- **Météo** : beau temps.
- **Composition** :
  - une chute en contre-plongée ;
  - un nuage d'embruns au pied ;
  - **un arc-en-ciel dans les embruns** ;
  - rochers moussus, passerelle de bois.
- **Ce qui fait l'effet** : l'arc n'apparaît que si on se place bien, à 42° de l'antisoleil. Une enfant le découvre en bougeant.
- **Technique** :
  - Niagara pour les embruns ;
  - matériau d'arc translucide, orienté par la direction du soleil, visible seulement dans le volume d'embruns ;
  - maillage de chute à flux animé, avec écume au pied.
- **Gate** :
  - les 6 bandes de l'arc se distinguent (h de 30 à 290, C ≥ 0,06 chacune) ;
  - embruns L ≥ 0,80 ;
  - mousse au soleil 0,62 / 0,12 / 118.

**W8. Les pyramides au couchant**
- **Lieu et heure** : plateau des pyramides, 18 h 30, soleil à 4° derrière la grande pyramide.
- **Météo** : air sec, brume de chaleur au ras du sable.
- **Composition** :
  - les trois pyramides en silhouette, en diagonale ;
  - au premier plan, des **rides de sable** qui accrochent la lumière rasante ;
  - une crête de dune vive qui coupe l'image en deux.
- **Ce qui fait l'effet** : la ligne de crête nette entre l'or et le violet, et les paillettes du sable.
- **Technique** :
  - matériau de sable avec normale de rides et paillettes ;
  - Sky Atmosphere ;
  - distorsion locale de brume de chaleur en post-traitement (masque sous 2 m) ;
  - ombres longues des pyramides (distance d'ombre ≥ 2 km, ou ombres de champ de distance).
- **Gate** :
  - pastilles « Désert » du §3.2 ;
  - écart crête / flanc ≥ 0,30 ;
  - pyramides reconnaissables en silhouette dans l'image de 480 px.

**W9. L'aurore boréale au Pôle**
- **Lieu et heure** : fond d'un fjord du Pôle, 23 h.
- **Météo** : ciel clair, froid sec, eau sans un souffle.
- **Composition** :
  - des rideaux verts et violets ondulent sur un tiers du ciel ;
  - **reflétés dans l'eau calme** entre deux icebergs ;
  - la fenêtre chaude de la station dans un coin.
- **Ce qui fait l'effet** : le mouvement lent des rideaux, leur reflet, et le silence.
- **Technique** :
  - maillages de rubans émissifs translucides à haute altitude (panner et bruit) ou Niagara Ribbons ;
  - étoiles dans le ciel ;
  - réflexions Lumen sur l'eau calme (plugin Water sans vagues) ;
  - neige bleutée.
- **Gate** :
  - pastilles « Pôle » du §3.2 ;
  - reflet de l'aurore dans l'eau : C ≥ 0,08, h 145-165 ;
  - ciel autour ≤ 0,20 ;
  - les rideaux bougent (2 captures à 2 s d'écart diffèrent).

**W10. Paris à l'heure bleue, quand la tour s'allume**
- **Lieu et heure** : quai de la Seine, 19 h 30.
- **Météo** : après la pluie.
- **Composition** :
  - le quai mouillé en diagonale ;
  - les réverbères en rangée ;
  - la tour au bout de la Seine, qui **s'illumine à 19 h 30 pile** (un scintillement de 10 s, puis la lumière dorée) ;
  - le ciel encore bleu.
- **Ce qui fait l'effet** : la bascule bleu / or et les reflets doublés dans la Seine et les pavés.
- **Technique** :
  - émissif animé de la tour ;
  - lumières des réverbères ;
  - sol mouillé ;
  - réflexions Lumen.
- **Gate** :
  - pastilles « Paris » du §3.2 ;
  - reflet de la tour dans la Seine lisible (L ≥ 0,50).

Les moments W2 à W5 et W7 sont **dans la zone ouverte actuelle**, et sont donc à viser dès les prochaines Alphas.

---

## 5. Direction du capybara, sans aucun équipement

### 5.1 Cotes et proportions (cibles, à confirmer par la planche choisie par le client)

**Les deux postures**

| Cote | Bipède | Quatre pattes |
| --- | --- | --- |
| Hauteur totale, sans les oreilles (= **H**) | **1,00 m** | 0,55 m au garrot, 0,62 m au sommet du crâne |
| Hauteur de la tête | 1/2,8 de H, soit 0,36 m (environ 2,8 têtes de haut ; le vrai animal debout en ferait environ 4) | — |
| Longueur du museau à la croupe | — | 1,05 m, soit 1,9 fois le garrot (2,1 dans la nature : on raccourcit le corps) |
| Longueur de la tête | — | 30 % de la longueur du corps (environ 25 % dans la nature) |
| Largeur maximale du corps | 0,58 H, au ventre, à 0,42 H du sol | — |
| Jambes (de la hanche au sol) | 0,24 H (pattes courtes, pieds larges et palmés) | pattes avant et arrière visibles sur 0,20 m sous le ventre |
| Bras | pendants, la main arrive à 0,45 H du sol (au milieu du ventre) | — |
| Largeur d'épaules | 0,40 H | — |
| Longueur d'un pas | 0,22 m | — |

**Œil, oreille, museau**

| Élément | Cible | Nature, pour comparer |
| --- | --- | --- |
| Diamètre de l'œil | **11 à 13 %** de la largeur de la tête | environ 6 % |
| Iris | 70 % de l'œil visible, pupille large, 1 reflet net obligatoire | — |
| Position des yeux | haute, aux deux tiers de la tête, un peu vers l'avant | — |
| Oreilles | 12 à 14 % de la hauteur de la tête, rondes, mobiles | — |
| Museau | rectangulaire et arrondi, 40 % de la longueur de la tête (c'est l'identité du capybara : on le garde) | 50 % |

**Cotes du village tirées de H** (`BIBLE-CAPYVILLE`, à reprendre en U2) :

| Élément | Cote |
| --- | --- |
| Marche | ≤ 0,15 H |
| Assise de banc | 0,35 H |
| Comptoir d'échoppe | 0,80 H |
| Rambarde | ≤ 0,60 H (il doit voir par-dessus, ses yeux sont à 0,85 H) |
| Bassin de pied | 0,25 H de profondeur |
| Porte | 1,7 à 1,9 H |

**Silhouette lisible à 30 m**
- Avec une caméra de 90° de champ horizontal en 1920 × 1080, le capybara bipède mesure **environ 32 px** de haut à 30 m, et 17 px à quatre pattes.
- **Test** : sa silhouette noire réduite à 32 px doit se lire comme un capybara, grâce à trois signes :
  - le bloc de la tête, rectangulaire et plus haut que large au museau ;
  - le corps en œuf ;
  - les deux encoches des oreilles.
- **Contre l'herbe** : écart de teinte d'au moins 50° (la fourrure est vers h 60, l'herbe de jour vers h 125), ou écart de L d'au moins 0,08.
- Un liseré de contre-jour naturel sur la fourrure, avec un lobe spéculaire secondaire, détache le héros du décor.

### 5.2 La fourrure
- **Plus dense que nature.** Un vrai capybara a un poil rare et rêche ; le client veut une fourrure dense et chaude (références 1 et 3).

  | Zone | Longueur des mèches |
  | --- | --- |
  | Dos | 20 à 25 mm |
  | Flancs | 12 à 15 mm |
  | Face | 5 à 8 mm |
  | Sommet du crâne | une **mèche-épi** de 30 à 40 mm (selon la piste C) |

- **Couleur** (en L / C / h, au soleil de jour) :
  - **dos** caramel roux : 0,58 / 0,09 / 58 ;
  - **ventre, museau et tour des yeux** plus clairs (contre-ombrage, référence 3) : 0,70 / 0,06 / 72 ;
  - **racines** plus sombres de 0,10 de L ;
  - **pointes** plus claires de 0,06 de L : c'est ce qui donne l'effet velours en contre-jour.
- **Brillance** : rugosité de 0,45 à 0,55, deux lobes (primaire blanc chaud, secondaire teinté), rétrodiffusion visible sur les oreilles en contre-jour.
- **Peau dessous** de même teinte que la fourrure, plus sombre de 0,15, pour que les trous du groom ne se voient pas.
- **Nez et pattes** : coussinets brun-gris, 0,35 / 0,03 / 40, rugosité 0,6. Un nez à peine luisant, jamais une truffe de chien mouillée.
- **États** (fiche U2a) :
  - **mouillé** : L −0,10 à −0,15, rugosité 0,25, mèches regroupées par paquets de 5 à 8 ;
  - **neige** : flocons collés sur le dos et la tête, L +0,15 par plaques ;
  - **sable** : poudre dorée sur les pattes et le ventre, C +0,02 vers h 80.

### 5.3 Ce qui le rend attachant
1. **Le calme du capybara** : paupières mi-closes au repos, un léger sourire sur le museau, une posture tranquille. C'est l'animal le plus serein du monde ; il n'a pas peur.
2. **Le regard qui s'allume** : les paupières s'ouvrent grand dès qu'il découvre quelque chose (un Squishy, un paysage). Le contraste entre « zen » et « émerveillé » fait sa personnalité.
3. **Les joues et le menton doux**, en masses rondes.
4. **Les oreilles qui bougent indépendamment**, chaque oreille seule toutes les 3 à 6 s au repos.
5. **Les gestes d'animal** : il se secoue après l'eau, renifle, s'assied sur son derrière.

À proscrire :
- les dents visibles (sauf les incisives, à peine, quand il croque) ;
- les sourcils humains ;
- les doigts humains (4 doigts à l'avant et 3 à l'arrière, courts, palmés) ;
- l'œil sans reflet ;
- le regard fixe.

### 5.4 Les 3 pistes de la planche de design
Chaque piste se présente :
- sans équipement ;
- de face, de profil et de trois-quarts ;
- debout et à quatre pattes ;
- en silhouette noire à 32 px ;
- à côté d'une porte et d'une marche aux cotes du §5.1 ;
- avec ses pastilles de fourrure.

Aucune ne reprend un design des références du client.

| Piste | Proportions | Yeux | Fourrure | Pour | Risque |
| --- | --- | --- | --- | --- | --- |
| **A. « La peluche »** | 2,5 têtes, corps très rond, museau raccourci à 35 % de la tête | 13 %, reflets doubles | très dense, 20 à 25 mm, contre-ombrage fort | le câlin immédiat, la plus « jouet » | perd l'identité du capybara et devient un ours générique ; moins crédible dans un décor réaliste |
| **B. « Le vrai capybara, en plus doux »** | 3,2 têtes, tête rectangulaire, museau long à 45 % | 9 à 10 %, paupières lourdes | plus courte (10 à 15 mm), un peu rêche, roux profond | colle aux décors réalistes, la plus « documentaire », la plus zen | moins expressive à 30 m ; un attachement plus lent pour une enfant de 9 ans |
| **C. « Le petit aventurier »** | 2,8 têtes, buste légèrement penché vers l'avant, avant-bras un peu plus longs pour les gestes | 11 à 12 %, sclère visible sur les côtés pour lire le regard | dense, 15 à 20 mm, **mèche-épi** au sommet du crâne et **croissant clair** sur le poitrail comme signature | le meilleur compromis entre réaliste et cartoon ; lisible de loin grâce à l'épi et au croissant | la piste la plus difficile à réussir en groom (l'épi doit tenir en mouvement) |

**Recommandation du DA : la piste C**, en gardant le calme de la piste B pour le visage au repos. C'est le client qui choisit.

---

## 6. Direction de Capyville

**L'idée** : un village qui **fume, coule et brille**. Pas un décor japonais de carte postale, mais un village thermal **où l'on vit depuis 300 ans**, à la mesure d'un capybara.

### 6.1 Matières et usure
- **Bois**
  - **Il change de couleur selon son exposition** :
    - argenté et grisé (0,55 / 0,02 / 70) sur les faces exposées au sud et à la pluie ;
    - brun chaud (0,42 / 0,07 / 55) sous les avant-toits ;
    - presque noir pour le yakisugi des soubassements.
  - **Les 40 cm du bas des murs** sont plus sombres de 0,08 de L, à cause des éclaboussures.
  - **Les arêtes polies** par l'usage (poignées, marches, rambardes) sont plus claires de 0,06 et plus lisses (rugosité −0,15).
- **Tuiles kawara**
  - anthracite, avec des **variations de ± 0,04 de L d'une tuile à l'autre** (jamais un aplat) ;
  - mousse sur le versant nord et lichen jaune (0,70 / 0,09 / 100) sur 5 à 10 % des tuiles ;
  - onigawara aux bouts de faîtage.
- **Enduit et papier**
  - **Enduit** : coulures verticales sous chaque appui de fenêtre et sous l'avant-toit, fissures fines aux angles.
  - **Papier des shōji** : légèrement jauni (0,88 / 0,05 / 85), avec 1 à 3 carreaux rapiécés par cloison, plus blancs.
- **Pierre**
  - granite clair moucheté ;
  - dalles de la place **polies au centre** (rugosité 0,35) et mates sur les bords (0,7) ;
  - mousse dans les joints sur 30 à 60 % des joints à l'ombre.
- **Laque vermillon**
  - **Rare et sacrée** : seulement au sanctuaire, à la pagode, aux torii et au pont du sanctuaire, soit **au plus 3 % de la surface** d'une vue du village. C'est l'accent du pilier 2.
  - Elle s'écaille aux arêtes et laisse voir le bois.

### 6.2 Couleurs du village
- **Base** : bois, papier, tuile, pierre, mousse. Ce sont les albédos de la bible de Capyville §9, gardés.
- **Noren** (rideaux des boutiques) : 4 couleurs seulement, délavées par le soleil (moins 0,03 de chroma en haut) :

  | Couleur | L / C / h |
  | --- | --- |
  | Indigo | 0,38 / 0,08 / 265 |
  | Terre cuite | 0,55 / 0,11 / 45 |
  | Vert mousse | 0,50 / 0,08 / 130 |
  | Safran | 0,75 / 0,12 / 85 |

- **Saison** :
  - un **automne permanent** dans la vallée (érables rouges et or, cerisier pleureur en fleur par exception, comme arbre sacré qui fleurit toute l'année ; c'est le lore) ;
  - les érables forment **des champs de couleur** (un bosquet entier rouge), pas des taches isolées.

### 6.3 Densité de détails
- **Trois niveaux de lecture**, contrôlés sur T3 :
  - **à 50 m**, les toits se découpent, et **jamais plus de 3 lignes de toit identiques à la suite** ;
  - **à 10 m**, chaque façade montre noren, lanterne, enseigne et soubassement ;
  - **à 1 m**, les objets se lisent : seaux, balai, pots, bois empilé, sandales devant les portes, vélo, chat de pierre.
- **Densités** de la bible de Capyville §6, gardées :
  - 1 objet par 1,5 m de façade ;
  - au moins 60 objets sur la place.
- **Ajouts** :
  - **chaque îlot a au moins une source d'eau qui coule** : bambou kakehi, chaîne de pluie, canal du yubatake ;
  - **chaque îlot a au moins une source de vapeur**.
- **Objets à l'échelle du capybara** (§5.1) : petits bancs, bassins de pied, paniers de yuzus, coussins devant les portes.

### 6.4 La lumière de nuit
- **Lanternes à 2 700 K** :
  - papier 0,86 / 0,12 / 72 ;
  - **une tache de lumière au sol sous chaque lanterne** (rayon de 2 à 3 m, L 0,35-0,50) ;
  - un léger balancement au vent (± 3°), qui fait bouger les ombres.
- **Shōji** éclairés de l'intérieur à 0,75-0,85, avec des **ombres de PNJ** qui passent derrière, une silhouette par rue toutes les 20 à 40 s.
- **Vapeur éclairée par en dessous** au yubatake et aux bains : l'endroit le plus lumineux du village la nuit.
- **Lune et ciel** : le ciel reste plus clair que les toits (écart ≥ 0,08) ; tout le reste suit la colonne Nuit du §3.1.

### 6.5 La vie
| Élément | Quantité | Mouvement |
| --- | --- | --- |
| Fumées de cheminée (sentō, foyers, gasshō) | 6 à 10 panaches | penchés selon le vent global, plus forts le matin et le soir |
| Vapeur des bains et du yubatake | 8 à 12 sources | continue, rétroéclairée à l'aube (W2) |
| Linge et tenugui qui sèchent | 1 corde par 3 maisons | vent (simulation de tissu ou animation par sommets) |
| Lanternes et noren | toutes | balancement, ondulation |
| Eau | torrent, canaux, chaînes de pluie, bambous, étang aux koï | écoulement, koï qui nagent, gouttes |
| Pétales et feuilles | 50 à 200 particules par vue | tourbillons près du Grand Cerisier |
| Oiseaux | 1 vol de 5 à 10 oiseaux par minute à l'aube et au crépuscule | trajets entre la pagode et les forêts |

---

## 7. Ce que l'état actuel ne tient pas (terrain v3, mesuré le 2026-12-01)

Ces mesures ont été prises avec `image.cjs pastilles` sur `docs/u1/terrain-v3/*.webp`, et comparées à `ref-1`, `ref-8` et `image1` (veille).
- Il s'agit de captures de jour par ciel couvert léger.
- **Note d'ensemble du DA : 2/5.** Le relief est crédible, mais le rendu est celui d'un éditeur, pas d'un jeu.

### Priorité 1 : ce qui tue l'image tout de suite
1. **Des valeurs écrasées : tout est gris moyen.**
   - **Sur FrameTest, toutes les pastilles tiennent entre L 0,41 et 0,54**, soit une étendue de **0,13** :
     - herbe 0,517 ;
     - herbe lointaine 0,541 ;
     - rocher 0,481 ;
     - montagne 0,504 ;
     - ciel 0,41.
   - Les références couvrent une étendue de **0,54 à 0,60** : `ref-1` va de 0,31 à 0,85, `ref-8` de 0,37 à 0,97, `image1` de 0,23 à 0,84.
   - **Le ciel (0,41) est plus sombre que l'herbe (0,52).** L'image est inversée, et c'est ce qui donne l'impression de temps gris.
   - **Causes probables** (`07_lumiere.py`) :
     - Sky Light à 1,0, qui bouche les ombres ;
     - saturation à 0,92 ;
     - contraste local des ombres à 0,85 ;
     - soleil figé à 42° sans heure dorée ;
     - nuages trop denses et gris (pas un seul sommet de nuage blanc à L ≥ 0,9).
   - **Objectif** : la colonne Jour du §3.1, avec la pastille la plus claire ≥ 0,85 et la plus sombre ≤ 0,40.
2. **Une herbe olive, unie et plate.**
   - Mesures :
     - h 93 et C 0,073 sur FrameTest ;
     - h 105 et C 0,061 sur Sol_1 ;
     - cible du jour : **h 125, C 0,115**.
   - L'herbe tire sur le kaki, à 30° du vert.
   - **La chroma ne baisse pas avec la distance** : 0,073 au premier plan, 0,074 à 500 m.
   - **Bandes de tuilage** visibles en diagonale sur Sol_1 et Sol_6.
   - Aucune herbe en géométrie, aucune fleur, aucune zone sèche, aucune variation de macro-texture sur des centaines de mètres.
   - **À corriger** :
     - albédo vers h 125 ;
     - variation macro à 3 échelles (5 m, 40 m, 300 m) ;
     - herbe et fleurs instanciées (Landscape Grass Type ou PCG) dans les 60 premiers mètres.
3. **Une neige de plâtre.**
   - Mesures :
     - neige du sommet à **0,698 / 0,020 / 78** au premier plan, 0,614 et 0,650 sur Sommet_Ouest ;
     - cible au soleil : **0,92 / 0,035 / 70** ; à l'ombre : **0,66 / 0,05 / 255**.
   - La neige est donc beige-gris, 0,22 trop sombre, et **sans ombre bleue**.
   - Des **traits sombres en « virgules »** se répètent environ tous les 3 m : un motif de texture visible.
   - Aucune paillette, aucune forme de vent (corniches, sastrugi).
   - Sur les pics, la neige forme une coulée sur une seule face, au lieu de suivre pente et orientation.
4. **Une roche uniforme, et des montagnes en pâte à modeler.**
   - Mesures :
     - versants de roche à 0,49 / 0,020 / 67 ;
     - montagne à 2 km sur FrameTest à **0,504 / 0,006 / 41**, un gris neutre.
   - Il n'y a qu'une seule matière, étirée sur les pentes raides (pas de projection triplanaire) : ni strates, ni éboulis au pied des parois, ni accumulation d'herbe ou de neige sur les replats.
   - Les plaques d'herbe sur la roche de Sommet_Ouest sont des **taches jaune moutarde aux bords mous**, qui ne suivent pas le relief.
   - **Deux géologies incompatibles** : la roche CC0 orange-brun des rochers posés (0,48 / 0,054 / 70) contre le gris des montagnes. Règle : **une seule famille de roche par région**.

### Priorité 2 : ce qui empêche la profondeur et le « waouh »
5. **Aucune perspective atmosphérique en luminance ni en teinte.**
   - Mesures :
     - montagne à 2 km : 0,504, au même L que l'herbe du premier plan (0,517) ;
     - sa teinte est h 41, c'est-à-dire grise ;
     - cible : **0,68 / 0,045 / 235**, soit +0,04 à +0,10 de L et une teinte bleue.
   - Le compte rendu de Terrain v3 notait une baisse de chroma de −56 %. C'est vrai, mais insuffisant : **c'est la luminance et la teinte qui font la distance**, et elles ne bougent pas.
   - **À corriger** :
     - inscattering de la brume bleu (au lieu de 0,38 ; 0,47 ; 0,62, vers 0,42 ; 0,55 ; 0,75) ;
     - densité de la perspective aérienne de la Sky Atmosphere augmentée ;
     - Sky Light baissé.
6. **Un ciel terne.**
   - Mesures :
     - ciel de FrameTest à 0,41, ciel de Sol_1 à l'horizon à 0,618, ciel du Sommet à 0,586 ;
     - cible près de l'horizon : 0,85 à 0,90.
   - Les cumulus volumétriques sont bien formés, mais **gris sur gris**, sans face éclairée ni bord lumineux.
   - On ne voit jamais le soleil, et il n'y a ni heure dorée ni lumière rasante.
7. **Une eau juste en teinte, faible en valeur.**
   - Mesures sur la crique :
     - eau peu profonde : 0,494 / 0,069 / 178, contre une cible de **0,70 / 0,10 / 182** ;
     - eau lointaine : 0,503 / 0,038 / 230, contre une cible de 0,48 / 0,08 / 245.
   - **L'eau peu profonde et l'eau lointaine ont le même L** (écart de 0,009 pour une cible ≥ 0,15) : l'œil ne lit pas la profondeur.
   - Il n'y a pas de palier intermédiaire de 3 à 6 m, ni de caustiques.
   - **Écume** : aucun anneau autour des rochers ; c'est un défaut connu (W5).
   - Sous l'eau : couleur juste, mais ni rais de lumière ni particules.
8. **Un sable sale.**
   - Mesures : sable de la crique à 0,448 / 0,051 / 78, contre une cible de sable sec à **0,80 / 0,05 / 82**.
   - Le sable est 0,35 trop sombre.
   - Sur Sol_6, la texture de la plage est étirée en grandes plaques.

### Priorité 3 : à reprendre au passage
9. **Le sentier de l'Aurore** est un ruban beige à bords nets, sans ornière, sans cailloux de bordure, sans herbe qui le mange. Il faut des bords fondus sur 0,5 à 1 m.
10. **La plante de FrameTest** est seule et sombre (presque noire à contre-jour), sans translucidité. Le frame-test demande une plante **éclairée**, en touffe.
11. **Le HUD** est visible sur toutes les captures. Il doit être masqué pour toute capture de revue.
12. **Les pyramides provisoires** apparaissent en damier sur Vue_Ile. Elles ne doivent pas apparaître dans les captures de revue tant qu'elles sont provisoires.

**Ordre de traitement conseillé** :
1. Lumière et post-traitement (points 1, 5, 6) : réglages seuls, sans asset neuf. C'est le meilleur rapport gain / effort.
2. Matériaux du sol : herbe, sable, neige, roche (points 2, 3, 4, 8).
3. Eau (point 7).
4. Détails (points 9 à 12).

---

## 8. Gates de la bible : la liste que chaque Alpha visuelle doit passer

Le DA coche chaque gate sur capture, avec la preuve chiffrée, dans le compte rendu de l'Alpha.
- Une gate « non applicable » se justifie en une ligne.
- **Une Alpha visuelle n'est pas finie tant qu'une gate applicable est rouge.**

| # | Gate | Mesure | Seuil |
| --- | --- | --- | --- |
| G1 | **Pastilles du moment** (§3.1) sur les témoins concernés | `image.cjs pastilles` | ≥ 7/8 dans la tolérance, aucune au-delà de 2× |
| G2 | **Pastilles de la région** (§3.2) | idem | idem |
| G3 | **Étendue des valeurs** | pastilles extrêmes | jour : max ≥ 0,85 et min ≤ 0,40 ; nuit : max ≥ 0,80, sol hors lumière entre 0,09 et 0,18 |
| G4 | **Ciel plus clair que le relief** | pastille de ciel près de l'horizon contre montagne | ≥ +0,10 de jour, ≥ +0,08 de nuit |
| G5 | **Perspective atmosphérique** (montagne à 2 km) | pastille | de jour : L ≥ herbe du premier plan + 0,04, h 225-265, C ≤ 0,5 × herbe du premier plan |
| G6 | **Frame-test** : pied de rocher, plante, montagne à 2 km | capture T1 et pastilles | ombre de contact (L −0,10 dans les 15 cm), plante éclairée et translucide, G5 tenue |
| G7 | **Ombres teintées** | pastilles herbe ou roche au soleil et à l'ombre | décalage de teinte ≥ 60° vers le bleu ; écart de L entre 0,18 et 0,26 |
| G8 | **Saturation tenue** | planche annotée par le DA (en attendant une mesure automatique de la surface de chroma, idée au backlog) | accents C ≥ 0,15 sur ≤ 5 % de l'image, un foyer par plan ; saturation du post-traitement entre 1,00 et 1,05 |
| G9 | **Aucun tuilage visible** | captures à 1 m, 10 m et 100 m | au plus 2 répétitions identiques lisibles par image |
| G10 | **Aucun objet flottant, aucune pièce sans contact** | captures au sol et `blender-asset-qa` pour les assets | 0 défaut |
| G11 | **Silhouettes** | image réduite à 480 px, seuillée en noir et blanc | les repères de la vue sont reconnaissables ; pas plus de 3 lignes de toit identiques à la suite |
| G12 | **Échelle capybara** | capture à hauteur d'œil (1,2 m), capybara dans le cadre | au moins 4 familles de détails au sol dans les 3 premiers mètres (herbe, fleur, galet, feuille ou mousse) ; cotes du §5.1 respectées |
| G13 | **Le monde bouge** | 2 captures à 2 s d'écart | au moins 3 éléments en mouvement par plan (vent, eau, vapeur, particules, animaux) |
| G14 | **Nuit lisible** | colonne Nuit du §3.1 | sol jamais sous 0,09, ciel plus clair que les toits, exposition sans pompage (L stable à ± 0,03 en passant sous un auvent) |
| G15 | **Moment waouh** (si l'Alpha en touche un) | gate du §4 | verte, puis validée par le client sur planche |
| G16 | **Planche de revue** | « avant \| après \| 2 références », notes /5 sur 5 axes (forme, valeurs, couleur, détail à hauteur de capybara, lumière) | chaque axe ≥ 3,5 pour une Alpha intermédiaire, ≥ 4 pour une Alpha qui clôt une région |
| G17 | **Performance du rendu** | `captures_v3.ps1 mesures`, sur secteur | ≥ 45 FPS en 1920 × 1080 Épique ; coût de chaque effet ajouté (brouillard volumétrique, eau, Niagara, groom) mesuré en ms GPU et noté |
| G18 | **Conditions de capture** | — | HUD masqué, sur secteur, carte NVIDIA, heure et météo forcées, zones de pastilles versionnées |
| G19 | **Originalité et licences** | registre `LICENCES.md` | aucun élément copié d'une référence ; chaque asset est CC0, Fab accepté par le client, ou fait par le studio |

**Pour le poste `unreal-monde` et l'outillage** :
- les cibles des §3 et §4 sont à recopier dans un fichier de cibles lu par l'outil de pastilles, par exemple `unreal/outils/pastilles/cibles.json` ;
- l'outil doit rendre « tenu / non tenu » par pastille et l'écart chiffré ;
- l'erreur est enregistrée dans le dépôt à chaque Alpha (veille 2026-11, §1).
