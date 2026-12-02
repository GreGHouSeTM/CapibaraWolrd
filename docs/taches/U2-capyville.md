# Fiche U2 « Capyville » : le village thermal, pensé jusqu'au bout

Fiche d'Alpha rédigée le 2026-12-01 par le lead level design, avec le narrative designer. Elle est prête à confier aux postes Unreal et Blender. Les décisions du §10 sont à faire valider par le client avant la passe P1.

**Statut :** proposée, en attente des décisions D1 à D7 (§10).

**Démarre quand :**
- U1 est clôturée et l'éditeur est libre ;
- U2a a livré la planche validée et les cotes du héros. Toutes les cotes de cette fiche s'expriment en H : si H change, elles suivent.

**Moteur :** Unreal 5.9, projet `CapyWorld-UE` (hors dépôt), avec Lumen, Nanite, le plugin Water et Landmass.

**Repère :** celui du jeu. Les mètres, x vers l'est, z vers le sud, l'origine sur la place. En Unreal, X = x × 100, Y = z × 100 et Z = h × 100 (en cm).

**Ce qui fait foi :**
- pour le rendu : `docs/BIBLE-VISUELLE.md` ;
- pour le lieu : `docs/BIBLE-CAPYVILLE.md` et `src/world/zones.ts`, corrigés par le §2 ci-dessous ;
- pour le lore : `docs/BIBLE-MONDE.md` ;
- pour la méthode : `docs/PRINCIPE-DETAIL.md`.

---

## 0. Sources lues et mesures prises pour cette fiche

- **Documents lus :**
  - `PRINCIPE-DETAIL.md` ;
  - `BIBLE-VISUELLE.md`, en entier, dont les §4 (W2, W3, W4), §5, §6 et §8 ;
  - `BIBLE-CAPYVILLE.md` et `BIBLE-MONDE.md` (§1, §2, §9.3, §14) ;
  - `ETAT-U1.md`, `taches/U1-terrain-v3.md` et `taches/U2a-capybara-heros.md` ;
  - les souhaits du client (mémoire) ;
  - le manifeste et les scripts des bâtiments.
- **Relief réel mesuré** dans `CapyWorld-UE/Sources/relief/hauteur.r16`, au pas de 2 m, avec la formule h = v × 0,016 − 60. Cette lecture n'a pas eu besoin de l'éditeur. Les chiffres d'altitude, de ligne de vue et de pente de cette fiche en sortent. Le poste P0 les revérifie sur la collision réelle.
- **Inventaire :** `public/assets/models/buildings/` compte 91 entrées. Ce sont :
  - **88 ouvrages**, soit les 71 bâtiments de `BUILDINGS`, les 6 torii, la roue du moulin et les 10 ponts ;
  - `kit.glb`, qui contient les 15 pièces du kit ;
  - `manifest.json` ;
  - le dossier `tex/`.

  Tous ces modèles sont générés par `tools/blender/buildings/` : `build.py`, `build_kit.py`, `make_textures.py` et `lib/`, qui regroupe `kit`, `roof`, `town`, `bath`, `sacred`, `misc`, `bridges` et `export`.

---

## 1. Objectif, périmètre et cotes

### Objectif (une phrase)
Bâtir Capyville dans la zone ouverte de U1 : un village thermal qui fume, coule et brille, à la mesure d'un capybara de 1,00 m. Chaque source, lanterne, roue et habitant y a une fonction et cache une quête ou un secret. Ce sont les moments W2, W3 et W4, tenus à 45 images/s ou plus.

### Ce qui sera fait (5 lignes, à dire au client)
1. Le village est construit sur la plaine réelle de U1, avec ses rues, ses places, sa butte sacrée, son torrent, ses sources chaudes et son étang.
2. Les bâtiments de l'époque Three.js sont remontés au niveau de la bible : 72 remontés, 12 refaits, et les manquants créés (yubatake, rotenburo, lanternes, portes…).
3. Le village est éclairé de jour comme de nuit, sous la pluie et sous les premières neiges : vapeur, fumées, lucioles, linge et lanternes bougent avec le même vent.
4. Le décor est prêt pour la quête d'ouverture, « Le bain qui ne fume plus » : deux états du village et des pièces mobiles.
5. On livre trois tableaux « waouh » : la cuvette fumante à l'aube (W2), les lanternes après l'averse (W3) et le bain de yuzus sous la neige (W4).

### Périmètre
**Dans U2 :**
- le village dans un rayon d'environ 130 m autour de la place ;
- le torrent Yuzawa, de sa source sur la couronne jusqu'à l'étang ;
- la chaîne des sources chaudes : Source-Mère, yubatake, bains, rotenburo ;
- la butte sacrée ;
- l'étang et sa perte ;
- le nouveau Belvédère (W2) ;
- les sentiers tracés et balisés jusqu'au départ de l'arête de l'Aurore et jusqu'à la Vallée de la Brèche (vers la crique).

**Livré en deux Alphas publiables** (décision D3) :
- **U2.1 « Le cœur qui fume »** : lot A, 50 ouvrages. Place, Grand-Rue, quartier des Bains, yubatake, rotenburo, moulin, butte sacrée, ponts du centre, puis W3, W4 et le témoin T3.
- **U2.2 « Tout le village »** : lot B, 34 ouvrages. Quartiers du Col, des Cèdres et de l'Étang, étang, Belvédère et W2, chemins de sortie.

**Hors U2 :** voir le §9 (PNJ modélisés, logique de quête, son, ferme et champs, intérieurs…).

### Cotes du village tirées de H (bible visuelle §5.1, complétées)
Repère : H = 1,00 m en bipède ; garrot à 0,55 m à quatre pattes ; yeux à 0,85 H ; pas de 0,22 m.

| Élément | Cote U2 | Pourquoi | Scripts actuels |
| --- | --- | --- | --- |
| Porte | 1,70 à 1,90 H (1,85 m) | les volumes restent grands : pour lui, c'est une petite ville | 1,85 : conforme |
| Marche | **≤ 0,15 m**, giron ≥ 0,30 m | il monte sans sauter | 0,17 à 0,25 : **non conforme** |
| Plancher des maisons | +0,45 m, soit 3 marches de 0,15 | soubassement visible, accès sans saut | 0,45 : conforme |
| Seuil de porte | ≤ 0,06 m | il ne trébuche pas | non modélisé |
| Assise de banc, estrade shōgi, engawa basse | 0,35 m | il s'assied | shōgi à 0,50 : **non conforme** |
| Comptoir d'échoppe et de yatai | 0,80 m | il voit par-dessus (ses yeux sont à 0,85) | yatai à 182 triangles, sans cote |
| Rambarde et garde-corps | **≤ 0,60 m**, avec un vide d'au moins 0,12 m entre barreaux sous 0,45 m | il voit par-dessus debout, et au travers à quatre pattes | 0,70 à 0,85, barreaux de 0,22 à 0,40 : **non conforme** |
| Margelle du puits, barrière du yubatake | 0,55 m | il se penche et voit dedans | puits : à refaire |
| Bain de pieds (ashiyu) | profondeur 0,25 m, assise 0,35 m | ses pattes trempent, il reste assis | à refaire |
| Rotenburo | banquette immergée à −0,45 m (l'eau au menton quand il est assis), fosse à −0,75 m | W4 « jusqu'au cou », et il peut nager à quatre pattes | à créer |
| Bas des noren | 0,95 à 1,05 m du sol | en bipède, il les frôle des oreilles (le tissu réagit) ; à quatre pattes, il passe dessous | non coté |
| Yukimi-shōji (bas vitré) | vitrage de 0,40 à 0,90 m, au moins un par façade sur rue | il voit l'intérieur à sa hauteur | absent |
| Passage bas (tunnel, sous les vérandas) | 1,20 m en bipède, 0,75 m à quatre pattes | passages réservés au capybara | à créer |
| Foyer des lanternes de pierre (tōrō) | 0,90 à 1,10 m | la lumière à hauteur de ses yeux | à créer |
| Poignée de la corde de la cloche | 0,80 m | il sonne lui-même | à vérifier sur le shōrō |
| Rampe | ≤ 15 % | — | — |
| Escalier | ≤ 30° (0,15 sur 0,30, soit 26,6°) | dans la règle du capybara (50° et 30 cm) avec une marge | — |

---

## 2. Plan du village, reporté sur l'emprise réelle

### 2.1 L'emprise réelle de U1 (mesurée)
- **La plaine de Capyville :**
  - plate à **18,0 m (± 0,6)** jusqu'à 350 m de la place dans toutes les directions ;
  - 20 à 21 m à 400 m, 27 à 42 m à 500 m.

  Le générateur de U1 l'a aplatie (`VILLES.hub` : sol 18, r 320, raccord sur 350 m). Elle n'a **ni torrent, ni étang, ni colline** : tout le relief de l'ancienne vallée Three.js a disparu.
- **La couronne :**
  - un anneau de collines entre 550 et 1 050 m de la place, de 90 à 210 m d'altitude ;
  - les pentes y sont raides entre 500 et 650 m (33 % et plus).

  Elle est ouverte au **nord** (caps 345 à 15, vers Paris), à l'**est-sud-est** (caps 105 à 135, vers le Désert), au **sud-sud-ouest** (caps 180 à 210, vers le Japon) et à l'**ouest** (caps 255 à 300, vers la Brèche). Hors de ces ouvertures, elle forme des murs :
  - le NE (caps 30 à 90) monte jusqu'à 213 m ;
  - le SE (caps 150 à 165) jusqu'à 192 m ;
  - le SO (caps 225 à 240), qui est le pied de l'arête de l'Aurore, jusqu'à 217 m ;
  - le NO (caps 315 à 330) jusqu'à 168 m.
- **Les lignes de vue mesurées depuis la place**, avec l'œil à 19,2 m :
  - **le Pic de l'Aurore** (cap 257, à 2,36 km, 960 m) est **entièrement visible**. Il monte à 22° au-dessus de l'horizon, et tout le reste du relief dans sa direction passe au moins 13° plus bas. C'est le repère dominant du village.
  - **Le Fuji** (cap 168, à 3,1 km) : seule la pointe dépasse, de **0,75°**, soit environ 40 m de cône. C'est la même chose depuis le Grand Torii (0,78°).
  - **Le belvédère de U1** (520, −560) est **masqué** : il ne voit pas le village, car une crête se dresse 70 m devant lui.
- **Les repères de U1 qui sont dans l'emprise :**
  - le départ du joueur en (0, 0) ;
  - le frame-test T1 en (−150, 450), qui regarde l'Aurore ;
  - 5 lanternes provisoires sur l'axe ouest ;
  - les destinations 1 à 4 du menu « Aller à » ;
  - le départ du sentier de l'Aurore en (−600, 560), à 115 m.

**Schéma de situation** (1 caractère = 50 m ; nord en haut ; généré depuis `hauteur.r16`) :

```
 relief : (espace) < 20 m   · 20-30   : 30-60   + 60-100   ^ 100-160   A > 160
 @ place   P butte et pagode   M moulin   ~ torrent   S Source du Yuzawa   R rotenburo   O étang   T Grand Torii
 n e l y c  portes du Col, de l'Étang, du Levant, des Yuzus, des Cèdres   B Belvédère (W2)   a départ de l'arête de l'Aurore
 b Vallée de la Brèche (vers la crique)   f frame-test T1   . tracé des chemins

        x = -1200               -600                 0                  +600       +900
  -600  ::::+++++++^^^^AA^^+::::::::+++++++++^^^^^^
  -550  +:::+++++++^^^^B^^^+:::::::::++^^^^^^^^^^^^
  -500  ++::+::::++++^^^^^+:::·····:::+S^^^^^^^^^^^
  -450  ++::++::::++++^^^.+::·······::++^^^AAAA^^^^
  -400  +:::::+::::::++++:.···········~:+^^AAAAAA^A
  -350  ++::::::::::::::::···       ·~·::+^AAAAAAAA
  -300  ++::::::::::::::····         ···:+^^AAAAAAA
  -250  ^+:::::::::::::···  .          ··:+^AAAAAAA
  -200  ^^++:::::::::::···        ~    ··:+^^AAAAAA
  -150  ^^++::::::::::···               ·::+^AAAAAA
  -100  ^++:::::::::::···      Pn       ··:+^AA^^^^
   -50  ^++:::::::::::···     c  Ml     ··:+^^^^^^^
     0  ++::::::::::::···       @~      ··:++^^^^^^
    50  +++++::::::::::·.     e  R~     ··::+++++++
   100  +++++++::::::::··     O T y     ···::++++++
   150  +++++:::::.:::::·      ~        ···::::::::
   200  +++:::::::::::+:··             ···:::::::::
   250  +++::::::::::++::··.          ····:::::::::
   300  ++b::::++++++^++:···          ···::::::::::
   350  ++++++++^^^^^^^+::···       ····:::::::::::
   400  ++++^^^^^^^A^^^+:.:···········:::::::::::::
   450  ^^^^^AAAAAAA^^^+:::::f·····::::::::::::::::
   500  AAAAAAAAAAA^^^++:::::::··:::++++:::::::::::
   550  AAAAAAAAAAA^a+++::::::::::+++^+++::::::::::
```

Le plan coté lisible (SVG) est à régénérer en P0 depuis `zones.ts` mis à jour. Le module `plan.cjs` de U1 peut tracer les deux couches.

### 2.2 Ce qui change par rapport à `zones.ts` (que je mets à jour en tête de P0, avec `BIBLE-CAPYVILLE.md`)
Le **cœur du village garde les x, z de `zones.ts`**. Les 88 modèles en dépendent : emprises, orientations, mitoyenneté de la Grand-Rue. Il est bien dessiné : front bâti continu, trois plans en sortant de la maison, ruelles. Seul ce qui dépendait de l'ancien relief change :

| Élément | `zones.ts` (Three.js) | U2 (Unreal) | Raison |
| --- | --- | --- | --- |
| Altitude de référence | place à 6,0 | **place à 18,0** (+12 partout) | sol réel de U1 |
| Replat du village | monte vers le nord (9 à la porte du Col) | plat, 18,0 ± 0,6 ; la Rue du Col perd ses marches | on n'invente pas de relief hors des trois ouvrages du §2.6 |
| Couronne | 7 sommets de 75 à 170 m vers 300 m | couronne réelle de U1, de 550 à 1 050 m, 90 à 210 m | relief figé |
| Torrent amont | gorge du mont Tanuki, de (160, −330) à (70, −102) | **Source du Yuzawa** sur le flanc NE (365, −505, 106 m), 3 cascades, gorge du pied, plaine haute, puis le tracé ancien depuis (70, −102) | pas de gorge en plaine ; le flanc NE est le seul relief proche |
| Moulin | roue à augets nourrie par la chute de la gorge | même roue de 5,5 m, montée **en roue de poitrine** sur un seuil de 1,6 m, avec un bief court | une plaine n'a pas 5 m de chute : on garde une physique juste |
| Étang | surface à 0, seuil vers une roselière | surface à **12,5**, fond à 10,5, et **une perte** au SO à la place du seuil | lore de `BIBLE-MONDE` §1.1 : aucune rivière ne sort de la couronne, l'étang rejoint les Veines Tièdes |
| Colline de la pagode et terrasse du sanctuaire | relief du jeu | **butte locale** : sommet à 36,0 (+18) et terrasse à 24,0 (+6), mêmes x, z | décision D1 |
| Belvédère | (176, −168), à 60 m | **(−430, −570), à 165 m**, regard au cap 143 | celui de U1 ne voit pas le village, et W2 veut la vapeur à contre-jour (§2.7) |
| Passerelle des Brumes | (97, −184) | au-dessus de la cascade du Dragon (≈ 345, −480) | elle suit la gorge |
| Destinations des portes | six axes vers six villes | même position ; destinations du §2.4 | seules 4 ouvertures existent dans la couronne |
| Rizières, théiers, verger, ferme | dans la vallée | **hors U2** : des prés à leur place (§9) | priorité au cœur du village |
| Nouveaux ouvrages | — | Source-Mère, Canal des Fondateurs, regard gravé, Source du Yuzawa, perte de l'étang | chaîne de l'eau et quête d'ouverture |
| Départ du joueur | (−3, 26), regard au nord | inchangé (U1 le posait à (0, 0)) | la sortie de la maison compose la place, le cerisier, Mamie et la pagode |
| Lanternes provisoires de U1 | — | retirées en P3 | remplacées par les vraies |

### 2.3 Quartiers

| Quartier | Centre, rayon | Lot | Ce qu'on y vit |
| --- | --- | --- | --- |
| Place du Grand Cerisier | (0, 0), r 30 | A | carrefour des six chemins, cerisier sur béquilles, puits de la fondation, bain de pieds, trois yatai, tableau des ema |
| Grand-Rue | (0, 70), r 50 | A | machiya mitoyennes, noren, chōchin ; elle descend vers le Grand Torii et la pointe du Fuji |
| Quartier des Bains | (62, 20), r 55 | A | torrent entre deux murs, sentō et sa cheminée, ryokans, Pont des Lanternes, rotenburo |
| Yubatake et Source-Mère | (38, −36) | A | champ de vapeur creusé de 2 m, 7 canaux de bois, la maison de Momo |
| Butte sacrée | (−35, −95), base r 60 | A | sandō, mille torii, sanctuaire, shōrō, pagode, cèdres |
| Moulin | (48, −72) | A | seuil, bief, roue de poitrine, maison du meunier Tanzō |
| Quartier du Col | (10, −60), r 40 | B | artisans (chapelier, photographe, charpentier), maison du veilleur Gorō, porte du Col |
| Quartier des Cèdres | (−50, −30), r 30 | B | habitations, jardins, haies de bambou, forgeron |
| Quartier de l'Étang | (−50, 50), r 45 | B | jardins, maison du pêcheur, tisserande, descente vers l'étang |
| Étang aux koï | (−120, 90) | B | cuvette, cascade aux Koï, îlot et torii, Pont Vermillon, zigzag, chashitsu sur pilotis, la perte |

### 2.4 Rues, places et portes
- **Rues, ruelles et sandō :** tracés, largeurs, revêtements et espacements des lumières comme `BIBLE-CAPYVILLE` §4.2.
  - On abandonne les sentiers vers les champs, qui sont hors U2.
  - On ajoute 4 chemins de sortie (§2.8).
  - Les **marches** passent à **0,15** : l'escalier aux mille torii compte donc environ 80 marches de 0,15 au lieu de 67 de 0,18, avec un palier toutes les 12 marches.
- **Place :** 56 × 44 m, angles coupés de 8 m, strictement plate à 18,0. Elle porte au moins 60 objets. Ses dalles sont polies au centre (rugosité 0,35) et mates sur les bords (0,7).
- **Portes**, à leurs positions de `VILLAGE_GATES`. Chacune a une borne de pierre gravée, avec une plaque en français, et un poteau indicateur.

| Porte | Position | Forme | Mène à (U2) | Au-delà (fermé ou plus tard) |
| --- | --- | --- | --- | --- |
| Porte du Col | (14, −102) | portail couvert | Chemin du Nord jusqu'au bord de la zone ouverte (1,5 km) | Paris |
| Porte du Levant | (100, −40) | deux grandes lanternes de pierre | **Sentier de la Gorge** → cascades → Source du Yuzawa | crêtes NE |
| Porte des Yuzus | (106, 86) | deux grandes lanternes de pierre | prés de l'ancien verger | le Désert |
| Grand Torii | (−6, 120) | torii myōjin de 9 m | Pont de Fuji → Chemin du Sud | le Japon |
| Porte de l'Étang | (−100, 40) | portail couvert | **Chemin de l'Aurore** (SO) et **Chemin de la Brèche** (O, vers la crique) | — |
| Porte des Cèdres | (−84, −67) | portail couvert | **Sentier du Belvédère** (NO, en lacets) | Sentier des Sept Sommets (backlog) |

- Un **panneau à six flèches** se dresse au pied du cerisier. Ses flèches pointent vers les **vrais** caps des chemins.
- La **Porte de l'Étang** devient la « porte de l'aventure ». C'est là que se tient Sora (§5), et c'est par elle qu'on part vers l'Aurore et vers la crique.

### 2.5 L'eau : le torrent, les sources chaudes et l'étang
**Le torrent Yuzawa** (poste P0 : splines du plugin Water et niveaux ; le lit est creusé par le plugin, comme en U1)

| Tronçon | De → à | Eau (m) | Largeur | Caractère |
| --- | --- | --- | --- | --- |
| Source du Yuzawa | résurgence en (365, −505), sol à 106 | 104 | 2-3 m | eau qui sort d'une fente de roche moussue ; un jizō et une vasque |
| Flanc NE | (365, −505) → (300, −420) | 104 → 47 | 3-4 m | vasques et chutes en escalier : **cascade du Dragon** (8 m, avec la Passerelle des Brumes au-dessus), **Trois Marches** (3 × 2 m), **cascade des Érables** (3 m) ; ces chutes sont des maillages (méthode W7) |
| Gorge du pied | (300, −420) → (230, −330) | 47 → 17,6 | 4-5 m | lit creusé dans le pied du versant, gros blocs moussus, marches de rondins le long de la rive |
| Plaine haute | (230, −330) → (118, −222) → (70, −102) | 17,6 → 16,9 | 5-6 m | galets, berges basses de 1 à 3 m, érables penchés, un gué de pierres |
| Seuil du moulin | (61, −72) | 16,9 → 15,3 | 6 m | seuil de 1,6 m, bief en bois sur tréteaux qui fuit, roue de poitrine |
| Village | (61, −72) → (82, 62) | 15,3 → 14,9 | 6-7 m | **entre deux murs de pierres sèches** (quais à 18,0-18,5, soit des murs de 2,7 à 3,2 m), seuils de 0,1 m, escaliers d'eau |
| Sud | (82, 62) → (−80, 122) | 14,9 → 14,5 | 7-7,5 m | berges naturelles qui s'adoucissent, galets, roseaux, gué de pierres |
| Cascade aux Koï | (−93, 112) | 14,5 → 12,5 | 7,5-10 m | chute de 2 m sur des rochers, brume, koï qui sautent |
| Étang aux koï | (−120, 90), ellipse de 40 × 28 m | 12,5, fond à 10,5 | — | rives douces au nord, à l'ouest et au sud, escarpement de 5,5 m à l'est ; îlot en (−138, 78) |
| **Perte de l'étang** | (−158, 104) | 12,5 | entonnoir de 3 m | l'eau tourbillonne et disparaît sous une grille de pierre ancienne (fermée en U2) |

Profondeurs : 0,45 m dans les rapides, 0,8 m au village, 1,2 m dans les vasques.

**La chaîne des sources chaudes** (le cœur du village et de la quête) :
1. **Source-Mère** (30, −44) : l'eau sort à 62 °C, soufrée et laiteuse, au pied de la butte. Une margelle de pierre la capte, à la tête du yubatake.
2. **Yubatake** (38, −36), 18 × 8 m, **creusé de 2 m** :
   - 7 canaux de bois en escalier, de 18,3 à 16,3 m ;
   - dépôts jaunes et blancs ;
   - une barrière de pierre de 0,55 m tout autour, pour que le public regarde dedans ;
   - **une vanne de tête** en bois, mobile (quête) ;
   - un **regard** de pierre gravée qui ouvre sur le Canal des Fondateurs.
3. **Kakehi** : des conduites de bambou **visibles**. Elles vont du pied du yubatake au sentō, aux deux ryokans, à l'ashiyu et, par la Ruelle de la Vapeur, au rotenburo. Elles fuient goutte à goutte aux jointures. Le joueur les suit.
4. **Rotenburo** (60, 70), rayon 9 m :
   - eau laiteuse à 17,4 (#9adcd4) et plancher à 18,0 ;
   - banquette immergée et fosse aux cotes du §1 ;
   - bec de bambou, palissade de bambou côté chemin, auvent existant, érable rouge au-dessus ;
   - un **déversoir fumant** qui tombe de 2,5 m dans le torrent. Le matin, une brume tiède flotte donc au-dessus de l'eau froide.
5. **Canal des Fondateurs** (nouveau, sous le village) :
   - il part du regard du yubatake (32, −40) et passe sous la Rue du Col jusqu'au **puits** (9, −7), sur 45 m praticables ;
   - section de 1,0 × 1,2 m (passage bas du §1) ; eau tiède de 0,3 à 0,5 m de profondeur ;
   - un **siphon** de 4 m qu'on franchit en plongeant à quatre pattes ;
   - une **chambre** de 3 m de rayon sous la place, avec la fresque de « la première baignade » ;
   - de la mousse lumineuse (hikari-goke) ;
   - au-delà, vers l'étang, une grille fermée : ce sont les Veines Tièdes (plus tard).

   Le puits a été creusé par les Fondateurs sur cette veine. Sa margelle est à 0,55 m. Il est creux et réel, profond de 6 m, et son fond est relié au canal.
6. **Ashiyu** (22, 2) : le bassin de pied fumant de la place, aux cotes du §1.

**Règle du décor** (bible visuelle §6.3) : chaque îlot de maisons a **au moins une eau qui coule** (kakehi, chaîne de pluie, caniveau) et **au moins une source de vapeur**. Le contrôle est fait par l'intégration (P3) sur le plan.

### 2.6 Relief local, limité à trois ouvrages (décision D1)
Le relief livré n'est pas retouché. On ajoute seulement trois **calques non destructifs**, tous dans la plaine plate (r ≤ 320 m) :
- la **butte sacrée** : pinceau Landmass, base de 60 m de rayon, terrasse de 26 × 20 m à 24,0 tenue par un mur ishigaki de 3 m, sommet de 12 m de rayon à 36,0, falaise de 8 m au NO ;
- la **cuvette de l'étang**, faite par le corps d'eau Lake et un pinceau ;
- la **fosse du yubatake**, de 2 m.

Le torrent creuse son lit par le plugin Water, comme les rivières de U1. Ces calques se suppriment d'un clic et ne touchent jamais le fichier de relief.

**Contrôles de P0 :**
- aucune marche visible ;
- pentes ≤ 35 % là où l'on marche ;
- la butte se lit en silhouette depuis la place.

### 2.7 Points de vue et lignes de vue
Les caméras sont posées et versionnées en P0 (`unreal/py/2x_cameras.py`) et servent à chaque passe.

| id | Position, œil | Cap | Ce qu'on doit voir | Mesure ou contrôle |
| --- | --- | --- | --- | --- |
| **T3** Place (témoin) | (10, 22), 1,2 m | 330 | cerisier, puits, chaya, torii du sandō, butte et pagode, vapeur du yubatake | pastilles de Capyville (bible §3.2), à l'aube dorée |
| V_Depart | (−3, 26), 1,2 m | 0 | sortie de la maison : la place, le cerisier au centre-gauche, Mamie ; la pagode sur le ciel (cap −15) | pagode visible au-dessus des toits |
| **V_Aurore** (révélation) | (0, 6), 1,2 m | 257 | la Rue de l'Étang, la porte, puis l'Aurore qui monte à 22° au-dessus de la couronne | Aurore entièrement visible (mesurée) ; contrôle G5 (montagne à 2 km) |
| V_GrandRue | (0, 10), 1,2 m | 180 | front bâti continu, chōchin, Grand Torii, pointe du Fuji | si la pointe (0,75°) ne se lit pas, le Grand Torii et la colline sud boisée tiennent la fin de rue |
| V_PontLanternes | (66, 6), 1,2 m | 5 | torrent entre ses murs, roue du moulin, **les cascades blanches du flanc NE**, Grand Ryokan en bord de cadre | — |
| **W3** | culée ouest du Pont des Lanternes (60, 6), 1,2 m | 300 environ, réglé en P0 | guirlande de chōchin en diagonale vers la place, le cerisier et la pagode éclairée ; flaques au premier plan | gate W3 (§7) |
| **W4** | bord du rotenburo (54, 64), 0,9 m | réglé en P0 | le capybara dans l'eau jusqu'au cou, les yuzus, la vapeur, la lanterne de pierre, le froid bleu derrière | gate W4 |
| V_Pagode | (−38, −108), au sommet de la butte | 165 | carte postale : les toits, les colonnes de vapeur, la Grand-Rue jusqu'au torii | — |
| V_Etang | (−138, 68) | 110 | étang, chashitsu, cascade aux Koï, îlot | — |
| **W2** Belvédère | **(−430, −570), à 165 m**, œil 1,2 m au-dessus du socle du pavillon | **143** | toute la cuvette dans la brume, la pagode en silhouette devant le village, les colonnes de vapeur ; **le soleil levant (cap 110) à 33° du regard, dans le cadre** | visibilité calculée : place, cerisier, yubatake, rotenburo, pagode et sentō sont **tous visibles** (marge minimale 0,44° ; pagode 3,1° ; rotenburo 1,7°) ; repli en (−420, −560) si la caméra réelle perd une cible |
| V_AreteRetour | départ de l'arête (−600, 560) | 47 | le dernier regard sur Capyville et sa vapeur, avant la montée | — |

Pourquoi le Belvédère change de place :
- depuis (520, −560), la crête à 70 m cache tout le village ;
- et même dégagé, le regard (cap 225) y tournerait le dos au soleil levant (cap 110). La vapeur ne pourrait donc pas être « rétroéclairée » comme W2 l'exige.

Au NO, le regard fait face au soleil à 33° près : diffusion vers l'avant, rais dans la vapeur, pagode en contre-jour. La destination 2 du menu « Aller à » est déplacée en P0.

**Règles de guidage (gardées) :**
- chaque carrefour montre un repère (pagode, cerisier, vapeur, torii, cascade, Aurore) ;
- aucune rue ne finit sur un mur aveugle.

Ce qui s'ajoute avec U2 :
- **la vapeur du rotenburo se voit depuis la place** par-dessus les toits ;
- **les cascades du flanc NE** se voient depuis le Pont des Lanternes ;
- **l'Aurore se révèle dès qu'on tourne à l'ouest** sur la place : c'est la promesse de la suite.

### 2.8 Chemins de sortie (tracés sur le relief réel)
Les tracés sont calculés sur `hauteur.r16`, avec un échantillon tous les 10 m. Les temps sont donnés à plat : marche à 4,2 m/s, quatre pattes à 8,5 m/s.

| Chemin | Tracé (x, z) | Longueur | Dénivelé | Pente | Temps | En U2 |
| --- | --- | --- | --- | --- | --- | --- |
| **Chemin de l'Aurore** | Porte de l'Étang (−100, 40) → (−160, 130) → (−300, 330) → (−420, 470) → (−520, 520) → départ du sentier U1 (−600, 560, 115 m) | 738 m | +94 m | max 33 % sur 10 m ; 16 % du tracé au-dessus de 25 %, **à reprendre en 2 ou 3 lacets** sur les 250 derniers mètres | 2,9 min / 1,4 min | sentier de terre de 2 m, poteaux, cairns, un banc et un jizō au départ de l'arête ; il passe à plus de 20 m du rocher du frame-test |
| Suite vers le sommet | sentier de U1 | 2 039 m | 115 → 960 m | médiane 25,7° | — | inchangé (U1) |
| **Chemin de la Brèche** (vers la crique) | Porte de l'Étang → (−400, 60) → (−700, 140) → (−950, 230) → Vallée de la Brèche (−1100, 280, 63 m) | 1 035 m | +60 m | max 30 %, 5 % du tracé au-dessus de 25 % | 4,1 min / 2,0 min | sentier balisé ; au-delà, la vallée U1 monte à la Brèche du Loup (546 m) puis descend à la crique : environ 3,5 km depuis la place (14 min de marche, 7 à quatre pattes, à plat) |
| **Sentier du Belvédère** | Porte des Cèdres (−84, −67) → (−200, −250) → (−300, −380) → lacets → (−430, −570) | environ 850 m avec les lacets (611 m en ligne droite) | +148 m | ≤ 25 % avec les lacets ; la ligne droite a des passages à 80 % | 3,4 min / 1,7 min | sentier en lacets dans les cèdres, marches de rondins, pavillon du belvédère sur un socle de pierre |
| **Sentier de la Gorge** | Porte du Levant (100, −40) → (118, −222) → (230, −330) → escaliers de rondins le long des chutes → Source du Yuzawa (365, −505) | environ 650 m | +88 m | escaliers ≤ 30° le long des cascades | 2,6 min / 1,3 min | passerelle des Brumes, vasques, jizō de la source |

**Temps dans le village :**
- de la place au rotenburo : 95 m, soit 23 s de marche ;
- au yubatake : 52 m ;
- au moulin : 90 m ;
- à la pagode, par le sandō et les mille torii : environ 160 m ;
- à l'étang : 150 m.

On traverse le village en environ 1 min de marche : il est dense, on n'y court pas pour rien.

---

## 3. Tri des 88 ouvrages Blender

### 3.1 Ce que valent les scripts (constat commun)
**Les forces, à garder :**
- un **vrai kit d'architecture japonaise**, paramétrique : poteaux au module de 1,82 m, shōji au quadrillage de 25 × 30 cm, koshi en lattes de 3 cm, amado, mushiko-mado, engawa, chaînes de pluie, inu-yarai ;
- des **toits en vraies tuiles** : marugawara, tomoe, faîtage en couches, onigawara, chevrons en sous-face, hafu ;
- **3 variantes** alternées le long des rues ;
- des **accroches** nommées : noren, lanternes, kanban, lumières, fumées, eau, seaux, gardiens, cloches. Elles deviennent nos points de pose dans Unreal ;
- les colliders en boîtes ;
- un **lien à `zones.ts`** : aucune cote n'est recopiée.

**Les défauts, à corriger :**
- **Cotes humaines** : marches de 0,17 à 0,25, rambardes de 0,70 à 0,85, estrade à 0,50 (§1).
- **Géométrie de navigateur :**
  - 6 à 11 k triangles par machiya ou minka, 44 k pour le Grand Ryokan, 48 k pour la pagode ;
  - le chanfrein de 2 cm n'existe que sur les poteaux du LOD0 (la bible en demande 2 à 5 cm partout) ;
  - les sections ne sont pas épaissies (la bible demande +15 à 20 %).
- **Matières** : une texture grise de 1k est multipliée par la couleur des sommets. L'usure se résume à un assombrissement du pied des murs et des sous-faces. Il n'y a ni coulures, ni mousse au nord, ni lichen, ni arêtes polies, ni variation tuile à tuile.
- **Export inutilisable tel quel** : `EXT_meshopt_compression` (gltfpack) n'est pas lu par l'importeur glTF d'Unreal, et les LOD sont faits à la main alors que Nanite les remplace. **Aucun .glb n'est importé** : on relance les scripts.
- **Trop peu de variantes** : 3 par type, alors que 30 minka partagent 3 dessins. La bible veut au plus 3 lignes de toit identiques à la suite, et jamais deux façades identiques côte à côte.
- **Intérieurs** : des boîtes noires. Ce n'est pas un problème en U2 (cartes d'intérieur derrière les shōji), mais à prévoir.
- **Petits ouvrages bâclés** : yatai à 182 triangles, Dalle du Saut à 32, puits à 1 342.

### 3.2 La recette « remonter » (pour le modeleur, P1)
On **part du script**, on le fait évoluer dans `tools/blender/buildings/` (même `dump_zones.mjs`), et on le relance en local avec `.venv-blender` (bpy 5.3).
1. **Cotes H** : `kit.steps` passe à 0,15 / 0,30 ; `kit.railing` à 0,60 avec des barreaux ajourés ; `shop_open` à 0,35 ; on ajoute le seuil, le bas des noren et les yukimi-shōji (§1).
2. **Forme bible :**
   - chanfrein de 2 cm partout, et de 5 cm sur les poteaux, poutres et marches (biseau à 2 ou 3 segments, normales pondérées) ;
   - sections +15 à 20 % (poteaux de 0,15 → 0,18 m) ;
   - rives de toit relevées de 5 à 10 cm ;
   - tuiles kawara en géométrie sur toute la surface (Nanite).
3. **Variantes** : on passe de 3 à **6 par type** (machiya et minka), en jouant sur 5 axes :
   - le toit : kirizuma ou irimoya, avec un quart d'étages partiels ;
   - le côté de l'engawa ;
   - le motif des ouvertures ;
   - l'usure (3 états) ;
   - la couleur des noren (4 couleurs de la bible §6.2).
4. **Couleurs de sommets → masques.** Les couleurs de sommets ne teintent plus : elles portent les masques du matériau maître (P2) :
   - R : exposition (face sud et pluie, bois argenté) ;
   - G : pied de mur, sur 40 cm (−0,08 de L) ;
   - B : arêtes polies par l'usage (+0,06 de L, rugosité −0,15) ;
   - A : mousse (versant nord, joints).

   On ajoute un attribut par tuile pour la variation de ± 0,04 de L. UV0 en tuilage, densité de texels de 512 px/m.
5. **Export Unreal** (skill `blender-export-pipelines`) :
   - FBX, ou glTF sans meshopt, dans `unreal/import/capyville/` (hors `public/`) ;
   - **Nanite** pour tout l'opaque ;
   - maillages séparés, **non Nanite**, pour le papier des shōji (translucide et émissif la nuit), les noren (tissu animé) et les vitrages ;
   - collisions UCX simples, avec des **rampes invisibles sur les marches** pour la capsule ;
   - accroches exportées en **sockets** (`SOCKET_noren_0`…) ;
   - l'origine au sol, au centre de l'emprise.
6. **Pièces mobiles séparées**, avec leur pivot : vanne, cloche et poutre, roue, seau et poulie, regard, portes coulissantes de devanture.
7. **Budgets en triangles source** (Nanite) :

   | Ouvrage | Plafond |
   | --- | --- |
   | Machiya | 250 k |
   | Minka | 180 k |
   | Ryokan | 600 k |
   | Grand Ryokan | 1 M |
   | Pagode | 900 k |
   | Petits ouvrages | 60 k |

   Un fichier source pèse au plus 25 Mo.
8. **`blender-asset-qa` vert** pour chaque ouvrage, avec sa planche de contrôle dans `docs/u2/qa/` (rendue par le modeleur).

« **Refaire** » veut dire qu'on écrit un nouveau générateur, ou qu'on modélise à la main : le script actuel ne porte pas le bon programme (typologie fausse, ou pièce à fonction de jeu trop pauvre).

### 3.3 Le tableau du tri
**Bilan : 72 à remonter, 12 à refaire, 4 pas pour U2.** S'y ajoute le kit, gardé comme bibliothèque.

| Famille | ids | Nb | Décision | Lot | Raison et points précis |
| --- | --- | --- | --- | --- | --- |
| Machiya (échoppes) | e1, e2, e4, e5, w2, w3, w4, w5, n1, n5, n7, y2 | 12 | **remonter** | A (e, w, y2), B (n) | Bon programme : devanture ouverte, shōgi, koshi, double enseigne. À corriger : estrade à 0,35, comptoir à 0,80, cartes d'intérieur, produits posés en P3. e1 (Fumi) : 2 paniers vapeur fumants en devanture. w4 (parapluies) : parapluies qui sèchent (pluie). |
| Minka (maisons) | n3, n4, n6, n8, n9, v1, v2, e6, e8, w1, w6, w7, w8, l1, l2, l3, l4, l6, l7, p1 à p7, y1, k1, j1, j2 | 30 | **remonter** | A (e6, e8, w1, w6 à w8, v1, v2, y1, k1), B (le reste) | 3 variantes pour 30 maisons : on passe à 6. w1 (maison de Capy, départ) : engawa et potager, porte entrouverte au départ. k1 devient la maison de Momo. n9 (Gorō) : amado fermés le jour. p3 (Nina) : filets qui sèchent. |
| Ryokan, chaya, sentō | e3, grand-ryokan, ryokan-torrent, chaya, sento | 5 | **remonter** | A | Ce sont les scripts les plus riches (balcons, porche, rangées de shōji, cheminée de 14 m, claire-voie). Sentō : cheminée et claire-voie séparées pour la fumée et la vapeur ; pyramide de seaux. Grand Ryokan : ajouter un **monohoshi** (séchoir sur le toit, linge). |
| Kura (greniers) | e7, n2, l5 | 3 | **remonter** | A (e7), B | Namako réussi. e7 : inscription peinte sous l'avant-toit, lisible seulement dans la flaque (§4.12). |
| Sanctuaire | pagode, haiden, honden, temizuya, shoro | 5 | **remonter** | A | Pagode : le meilleur script (tokyō, 20 clochettes, sōrin) ; à monter en détail Nanite. Shōrō : **cloche et poutre séparées, avec pivot**, corde à 0,80. Temizuya : eau qui coule, louches. Haiden : accroches des gardiens (les statues sont à créer). |
| Torii | torii-sando-1, torii-sando-2, torii-tunnel, torii-grand-torii, torii-etang, torii-belvedere | 6 | **remonter** | A (sandō, tunnel, Grand Torii), B | 444 triangles : à épaissir et chanfreiner ; laque écaillée aux arêtes (géométrie et matériau) ; plaques gravées. Torii du tunnel : numéroté, avec un torii « manquant » (§4.10). |
| Pavillons | rotenburo-toit, belvedere | 2 | **remonter** | A (auvent), B | Belvédère : posé en (−430, −570) sur un socle de pierre qui absorbe la pente de 19 %. |
| Annexe du ryokan | ryokan-annexe | 1 | **remonter** | A | Faite comme une minka à toit de tuiles, ce que la bible demande pour l'annexe. |
| Ponts | pont-levant, pont-vapeur, pont-fuji, pont-lanternes, pont-bain, pont-vermillon, pont-zigzag, pont-brumes | 8 | **remonter** | A (Levant, Vapeur, Fuji, Lanternes, Bain), B | Rambardes à 0,60 ajourées. Accroches de lanternes gardées. Vermillon : glissant quand il est mouillé (matériau). Brumes : déplacée au-dessus de la cascade du Dragon, longueur à reprendre. |
| Maison de Mamie | honjin | 1 | **refaire** | A | Générée comme une minka « b ». La bible veut un portail couvert, un mur de clôture coiffé de tuiles, un jardin sec ratissé et une grande engawa basse (0,35). C'est le lieu des histoires de Mamie et du jeu. |
| Maison de thé de l'étang | chashitsu | 1 | **refaire** | B | Générée comme une minka à chaume. Il manque l'engawa sur pilotis au-dessus de l'eau, la porte basse nijiriguchi (un passage à 0,75 : le capybara y entre à quatre pattes), la fenêtre ronde et le bambou. |
| Vestiaire des bains | datsuijo | 1 | **refaire** | A | Généré comme une minka. Un datsuijo est une cabane ouverte avec des étagères à paniers, des serviettes et des sandales : c'est là qu'on fait le rituel du bain. |
| Moulin et roue | moulin, moulin-roue | 2 | **refaire** | A | 2,4 k et 1,8 k triangles. Pièce maîtresse mécanique : roue de poitrine à augets de 5,5 m animée, seuil, **bief qui fuit**, **vanne du bief mobile**, engrenages visibles par la porte, meules, sacs, toit de chaume praticable (§4.3). |
| Puits | puits | 1 | **refaire** | A | 1,3 k triangles, plein. Pièce de quête : margelle de 0,55, poulie animée, seau et corde **descendables**, conduit creux de 6 m relié au canal, vapeur d'état « crise ». |
| Bain de pieds | ashiyu | 1 | **refaire** | A | Cotes du capybara (profondeur 0,25, assise 0,35), eau laiteuse, vapeur. |
| Échoppes ambulantes | yatai-1, yatai-2, yatai-3 | 3 | **refaire** | A | 182 triangles chacune. Ce sont de vrais chariots : roues, brancards, auvent de tissu, comptoir à 0,80, lanterne rouge, produits ; déplaçables (positions de jour et du soir). |
| Gué et dalle | pont-gue, pont-saut | 2 | **refaire** | B | 1,2 k et 32 triangles. Ce sont des pas japonais et une dalle de granit en vraie pierre (scans CC0), posés sur le lit. |
| Ferme | gassho, ferme-kura, ferme-grange | 3 | **pas pour U2** | — | Ferme et rizières viennent avec la campagne (§9). Le gasshō (chaume à 60°, 4,5 k triangles) sera à remonter à ce moment. |
| Abri du thé | cabane-the | 1 | **pas pour U2** | — | Les théiers sont hors U2. |
| Kit | kit.glb (15 pièces) | — | **remonter** comme bibliothèque | A | Sert aux portes, aux clôtures et aux annexes. On y ajoute les pièces aux cotes H. |

**Vérification :** 12 + 30 + 5 + 3 + 5 + 6 + 2 + 1 + 8 = **72** à remonter ; 1 + 1 + 1 + 2 + 1 + 1 + 3 + 2 = **12** à refaire ; **4** pas pour U2. Total : 88.
Lot A : 50 ouvrages (U2.1). Lot B : 34 ouvrages (U2.2).

### 3.4 Ce qui manque (à créer en P1, sauf mention)
**L'eau et les sources (lot A, sauf l'étang) :**
- la Source-Mère captée, le **yubatake** (7 canaux en escalier, barrière de 0,55, panneau explicatif, **vanne de tête** mobile, **regard gravé** mobile) ;
- les **kakehi** (conduites de bambou continues, avec fuites) ;
- le **bassin du rotenburo** : rochers, banquette, fosse, bec de bambou, palissade, déversoir ;
- la fontaine d'eau chaude du quartier des Bains ;
- les **murs et quais du torrent** (pierres sèches), les escaliers d'eau, les seuils ;
- le seuil et le bief du moulin ;
- les rochers des cascades ;
- le **Canal des Fondateurs** : tunnel, siphon, chambre, fresque peinte par le studio, grille ;
- pour l'étang (lot B) : rives, ponton, barque, lanterne de l'îlot, **perte** et sa grille ;
- le jizō et la vasque de la Source du Yuzawa.

**Les ouvrages :**
- les portes : 3 portails couverts, 2 paires de grandes lanternes ;
- les bornes gravées, les poteaux indicateurs, le **panneau à six flèches** ;
- le mur ishigaki et les escaliers du sandō (marches de 0,15) ;
- les clôtures de bambou (kenninji, yotsume) et les inu-yarai ;
- les **monohoshi** et les cordes à linge ;
- le socle du Belvédère.

**Les lumières :**
- tōrō de pierre en 3 modèles (kasuga, yukimi, oki-dōrō) ;
- chōchin en 3 modèles (rouge, blanc, avec texte) ;
- andon ;
- lanterne de l'îlot.

**Les tissus :**
- noren de 2 ou 3 pans, en 4 couleurs ;
- bannières, linge (tenugui, yukata, draps), ombrelle rouge et banquettes rouges de la chaya.

**Les éléments de récit :**
- le **tableau des ema**, avec 40 plaques en décalques variés ;
- la shimenawa et ses shide ;
- les **2 capybaras de pierre gardiens** ;
- des jizō ;
- les kanban (les 12 enseignes permises par la bible, plus leur plaque en français) et les plaques de nom ;
- la table d'orientation et la longue-vue de la pagode.

**La vie de tous les jours** (au moins 300 objets visibles ; ids CC0 de Poly Haven dans `BIBLE-CAPYVILLE` §8.2, plus des modèles du studio) :
- seaux, pyramide de seaux, bouilloire géante ;
- sandales de bois, serviettes pliées, paniers vapeur ;
- cagettes de yuzus, tonneaux, vélos, charrettes à bras ;
- parapluies de papier, poteries, jouets de bois, bocaux d'herbes ;
- sacs de riz, meules, bois empilé, pots, bonsaï, balais, coussins ;
- bancs à 0,35.

**Pour la quête (lot A) :**
- le râtelier et **6 planches à yumomi**, dont une détachable ;
- le thermomètre de bois de Momo ;
- le seau et la corde du puits ;
- la vanne du bief ;
- le panier vapeur de Fumi ;
- **7 cachettes à Squishy**, des niches de décor (§4, tableau final).

**La végétation** (passe P1b, poste `vegetation-artist`, dans le même créneau Blender) :
- le **Grand Cerisier pleureur** de 13 m, sur 4 béquilles, ceint d'une corde : c'est le repère n° 2, il est indispensable à T3 ;
- les érables en **champs de couleur** ;
- les saules de la Promenade des Bains, les pins taillés, la bambouseraie ;
- les cèdres de la butte ;
- les iris, roseaux et nénuphars ;
- la mousse.

Pour la nature, on prend des espèces CC0 ou Fab (accord du client), sinon des modèles du studio.

**Hors P1** (§9) : les PNJ, le tenugui et le Squishy témoin (poste `personnages-animation`).

---

## 4. Tables « jusqu'au bout » (PRINCIPE-DETAIL)
Chaque élément a sa fonction, au moins une quête ou un secret, et la ligne « En U2 / reporté ». Un maillon reporté est écrit ici et au §9, jamais oublié.

### 4.1 Sources chaudes et vapeur
| Maillon | Contenu |
| --- | --- |
| Ce que c'est | La Source-Mère : de l'eau à 62 °C, soufrée et laiteuse, refroidie au yubatake, puis distribuée par les kakehi au sentō, aux ryokans, à l'ashiyu et au rotenburo (42 °C). Des dépôts jaunes (yu-no-hana) et une odeur d'œuf. C'est la vapeur des Veines Tièdes, la signature du village. |
| Comportement | La vapeur est permanente, et **deux fois plus haute quand l'air est froid** (aube, nuit, neige). Elle se voit à peine à midi. Elle **penche avec le vent global**, elle est rétroéclairée à l'aube et éclairée par-dessous la nuit. La neige fond en la traversant. Le débit peut baisser : c'est l'état « source coupée ». |
| Réaction au héros | Le bain le réchauffe : le froid retombe à zéro et il garde la chaleur 3 min de jeu. En sortant, la vapeur monte de son dos pendant 20 s et sa fourrure est mouillée (U2a). Dans une nappe de vapeur, on ne voit qu'à 2 m. L'eau du yubatake est trop chaude : il retire la patte (« Aïe ! »), sans dégât. |
| Ce qu'on en fait | Se baigner (soin, chaleur, détente). Cuire un **œuf de source** dans un panier posé au canal (repas chaud). **Lire le vent**. Brasser l'eau au **yumomi** pour la refroidir (jeu de rythme). Plus tard, dégeler avec le tenugui trempé. |
| Ce que ça ouvre | Une vapeur qui file à l'horizontale vers une fente trahit un courant d'air, donc un passage. Une vapeur qui faiblit est le premier signe du mal de l'île (fil rouge). Les Squishy naissent de la vapeur. |
| Quête ou secret | **Quête d'ouverture « Le bain qui ne fume plus »** (§6). Secret **« la fente qui respire »** : derrière le yubatake, la vapeur aspirée par le regard des Fondateurs. |
| En U2 / reporté | U2 : yubatake et chaîne complète, 8 à 12 colonnes de vapeur, état « source coupée » (paramètre de MPC), vent global. Reporté : jauge de froid, œuf de source, yumomi (gameplay). |

### 4.2 Lanternes
| Maillon | Contenu |
| --- | --- |
| Ce que c'est | Trois familles : les **chōchin** de papier sous les avant-toits (tous les 8 à 10 m), les **tōrō** de pierre aux carrefours, au sandō et dans les jardins (3 modèles, foyer à 0,9-1,1 m), les **andon** de bois dans les ruelles (tous les 6 à 7 m). Le papier est jauni, la lumière à 2 700 K. |
| Comportement | **Gorō les allume à 18 h en tournée** : Grand-Rue, puis place, puis sandō, en 6 min de jeu, dans l'ordre de son trajet (jamais toutes d'un coup). Il les éteint à 6 h. Elles se balancent de ± 3° au vent, et les ombres bougent avec elles. Des papillons de nuit tournent autour. |
| Réaction au héros | Une tache de lumière de 2 à 3 m au sol. S'il heurte un poteau, la lanterne oscille de ± 10° pendant 4 s. À quatre pattes, il passe sous les andon. Sa fourrure prend la lumière chaude (pastille fourrure de nuit : 0,48 / 0,10 / 62). |
| Ce qu'on en fait | Se guider la nuit : les guirlandes mènent aux lieux importants. Faire la tournée avec Gorō. Plus tard, porter une chōchin pour éclairer les secrets. |
| Ce que ça ouvre | **La lanterne percée** du sandō (la 9ᵉ) : son papier est troué en forme de constellation-capybara. La nuit, son ombre dessine sur l'ishigaki une flèche vers une cachette. |
| Quête ou secret | Quête **« La tournée de Gorō »** (le soir où il est enrhumé, on allume avec lui). Secret de la lanterne percée. |
| En U2 / reporté | U2 : les 3 familles modélisées, l'allumage dans l'ordre de la tournée (Blueprint horaire), au plus 8 lumières à ombres, le reste en émissif avec une tache au sol. Reporté : porter une lanterne. |

### 4.3 Moulin et roue
| Maillon | Contenu |
| --- | --- |
| Ce que c'est | Le moulin du tanuki Tanzō. Une roue de poitrine à augets de 5,5 m sur un seuil de 1,6 m, des engrenages de bois, des meules qui font la farine de riz des manjū de Fumi. Le bief sur tréteaux fuit. |
| Comportement | La roue fait 3 à 4 tours par minute, 1,5 fois plus vite après la pluie. Elle s'arrête quand Tanzō ferme la vanne du bief (à midi pour sa sieste, et à 18 h). Elle grince et goutte, la mousse pousse sur les augets. Pendant la crise, **elle tourne une minute à l'envers**. |
| Réaction au héros | Les embruns mouillent sa fourrure. Roue arrêtée, il peut **s'asseoir dans un auget**. Quand elle repart, elle le monte doucement jusqu'au toit, à 5 m (jamais de chute : il est déposé). |
| Ce qu'on en fait | Ouvrir ou fermer la vanne du bief (levier en bipède) : la roue tourne ou s'arrête, et le torrent en aval baisse de 0,2 m pendant 1 min. Monter sur le toit par la roue. Moudre du riz. |
| Ce que ça ouvre | Le toit du moulin : une vue sur la gorge et une cachette. La farine pour Fumi. Un indice de la quête d'ouverture. Fermer le bief fait venir Tanzō (solution « entraide »). |
| Quête ou secret | Piste **« La roue à l'envers »** et solution S3 de la quête d'ouverture. Quête **« La farine de la lune »** (Fumi et Tanzō). |
| En U2 / reporté | U2 : roue animée (vitesse pilotée), vanne du bief mobile, eau du bief, intérieur vu par la porte. Reporté : le tour dans l'auget, la mouture. |

### 4.4 Puits
| Maillon | Contenu |
| --- | --- |
| Ce que c'est | Le **puits couvert de la fondation**, le plus vieil ouvrage du village. Margelle ronde de granit à 0,55 m, toit à deux pans, poulie, seau, corde ; eau fraîche à 6 m. Les Fondateurs l'ont creusé sur une Veine Tiède. |
| Comportement | Son eau est froide. **L'écho renvoie les voix 0,6 s plus tard**. Pendant la crise, il **souffle de la vapeur comme une théière**, et son niveau monte de 2 m. |
| Réaction au héros | Il se penche sur la margelle et voit son reflet. S'il crie, l'écho répond, parfois avec une autre voix si quelqu'un est dans le canal. Le seau renversé le mouille. |
| Ce qu'on en fait | Tirer de l'eau pour boire, pour le rituel du bain (kakeyu) ou pour mouiller les dalles le matin (reflets). **Descendre à la corde** quand le niveau le permet. |
| Ce que ça ouvre | Le **Canal des Fondateurs** : un raccourci vers le yubatake, la fresque, un Squishy ambre. |
| Quête ou secret | Solution S2 « par en dessous » de la quête d'ouverture. Secret **« l'écho qui répond »**. |
| En U2 / reporté | U2 : puits refait, creux et relié au canal, poulie animée, corde praticable, vapeur d'état « crise ». Reporté : la descente à la corde. |

### 4.5 Torrent Yuzawa
| Maillon | Contenu |
| --- | --- |
| Ce que c'est | Il naît d'une résurgence sur le flanc NE, descend par 3 cascades et une gorge, passe entre des murs au village et entre des berges naturelles au sud, puis tombe dans l'étang par la cascade aux Koï. Il finit dans la perte. Eau claire et froide (11 °C) sur galets. |
| Comportement | Un courant de 0,8 à 1,5 m/s pousse le nageur vers l'aval à 0,5 m/s. Après la pluie, il monte de 0,3 m et le gué est noyé 20 min. Une brume tiède monte le matin sous le déversoir du rotenburo. Il y a de l'écume aux seuils et aux rochers, des feuilles d'érable qui dérivent, des koï qui sautent. |
| Réaction au héros | Il se mouille, et le froid contraste avec le bain chaud. Il se secoue en sortant (gouttes). Le courant l'emporte doucement ; il remonte par les berges. Le bruit de l'eau couvre ses pas (discrétion). |
| Ce qu'on en fait | Nager à quatre pattes. Traverser au gué ou par les ponts. **Se laisser porter** de la gorge jusqu'au village (raccourci). Mettre à l'eau un bateau de bois qui suit le courant. Plonger dans les vasques. |
| Ce que ça ouvre | Le gué noyé oblige à changer de chemin. Les objets qui descendent de l'amont sont des indices (une sandale venue de la gorge : qui est là-haut ?). La perte mène aux Veines Tièdes. |
| Quête ou secret | Quête **« La course des bateaux de bois »** (l'atelier de jouets e5 et Nina). Secret **« ce que la rivière apporte »**. |
| En U2 / reporté | U2 : splines Water aux niveaux du §2.5, murs, seuils, gués, chutes en maillage, écume en décalques et maillages (pas en champ de distance, qui a échoué en U1), koï en particules maillées. Reporté : la physique du courant pour la nage, la course de bateaux. |

### 4.6 Échoppes (yatai)
| Maillon | Contenu |
| --- | --- |
| Ce que c'est | Trois chariots-échoppes : patates douces grillées, masques et moulinets, œufs cuits à la source. Comptoir à 0,80, auvent de tissu, lanterne rouge, roues. Ils sont tenus par des figurants (un hérisson, une renarde, un vieux héron). |
| Comportement | Ils ouvrent à 7 h (les masques à 10 h) et ferment à 21 h. **Le yatai des patates se déplace** : sur la place le jour, au Pont des Lanternes le soir. Fumée de cuisson. Les moulinets tournent au vent. |
| Réaction au héros | Il **renifle** et tourne la tête quand il passe à moins de 4 m (animation de repos). On lui offre une bouchée s'il a rendu service. |
| Ce qu'on en fait | **Troquer** : pas de monnaie, on échange un service ou un objet (D7). Manger chaud. Recevoir le **moulinet**, un petit outil qui tourne plus vite dans un courant d'air et trouve les passages. Découvrir les **6 masques des Voyageurs**, qui racontent la légende. |
| Ce que ça ouvre | Les passages cachés grâce au moulinet. Six pages de légende dans le journal. Les masques deviendront un équipement de tête, et les habitants réagiront à celui qu'on porte. |
| Quête ou secret | Quête **« Les six masques »** (lore). Le moulinet, récompense d'une petite aide. |
| En U2 / reporté | U2 : les 3 yatai refaits, déplaçables (2 positions), avec leurs produits. Reporté : le troc, le moulinet-outil, les masques. |

### 4.7 Linge
| Maillon | Contenu |
| --- | --- |
| Ce que c'est | Des cordes de bambou, une pour 3 maisons, avec des tenugui, des yukata et des couvertures. Les draps du Grand Ryokan sèchent sur le **monohoshi**, le séchoir posé sur le toit. |
| Comportement | Ils flottent au **même vent** que les fumées et la vapeur. Mouillés le matin (sombres, lourds, immobiles), secs l'après-midi (clairs, légers). Les habitants courent les rentrer quand la pluie arrive. Par fort vent, une pièce s'envole. |
| Réaction au héros | Il disparaît derrière un drap. Le tissu se colle à lui s'il le traverse. Un tenugui mouillé lui goutte dessus. |
| Ce qu'on en fait | Se cacher (cache-cache avec les enfants). **Poursuivre un yukata envolé** de toit en toit : on découvre le chemin des toits. |
| Ce que ça ouvre | Le **chemin des toits**, du monohoshi au Grand Ryokan, et une cachette. Sur une corde, un tenugui porte **le même motif que celui de Mamie** : un morceau de carte. |
| Quête ou secret | Quête **« Le yukata envolé »**. Secret **« le motif sur la corde »**. |
| En U2 / reporté | U2 : cordes et linge animés par le vent global (animation par sommets), état mouillé ou sec, monohoshi. Reporté : la poursuite, le linge qui s'envole. |

### 4.8 Fumées
| Maillon | Contenu |
| --- | --- |
| Ce que c'est | La cheminée de briques du sentō (14 m), les foyers des minka (par le pignon), le four du potier (e8), la cuisine de soba (w2) et les yatai : 6 à 10 panaches. Une fumée de bois gris-bleu, différente de la vapeur blanche (deux matériaux). |
| Comportement | Plus fortes à l'heure des repas (6-8 h et 17-19 h), faibles la nuit, **absentes quand l'habitant n'est pas chez lui**. Elles penchent selon le vent global. |
| Réaction au héros | Il renifle au passage d'une fumée de cuisine. Il les voit de loin : ce sont des repères. |
| Ce qu'on en fait | Lire l'heure. **Lire le vent** avant de monter l'arête (vent fort, embruns de neige). **Savoir qui est chez soi** : la maison de Gorō ne fume qu'après 17 h 45. |
| Ce que ça ouvre | **« La fumée sur la crête »** : à l'aube, un panache isolé sur la couronne, c'est le campement d'un colporteur voyageur. Il ouvre le Sentier des Sept Sommets. |
| Quête ou secret | Secret **« qui est à la maison ? »**. Quête future du colporteur. |
| En U2 / reporté | U2 : 6 à 10 fumées Niagara, liées aux horaires des maisons et au vent global, le panache de la crête posé à l'aube. Reporté : le colporteur. |

### 4.9 Cloche du shōrō
| Maillon | Contenu |
| --- | --- |
| Ce que c'est | Une cloche de bronze de 1,2 m (bonshō) dans le pavillon de la butte, frappée par une poutre suspendue (shumoku) qu'on tire par une corde. Vert-de-gris, inscriptions. |
| Comportement | **Gorō sonne 6 h et 18 h** : un coup lourd et trois légers. Le son porte sur 2 km et revient en écho de la couronne 2,4 s plus tard. La poutre oscille. La vibration fait tomber la rosée des branches proches, envole les oiseaux de la pagode et fait monter les koï. |
| Réaction au héros | En bipède, il tire la corde trois fois pour prendre l'élan, puis la cloche sonne. Sa fourrure frémit et ses oreilles vibrent. Si on sonne hors des heures, les habitants se tournent vers la butte : « Qui sonne à cette heure ? » |
| Ce qu'on en fait | Appeler et rassembler. Marquer un événement. **Réveiller un instant les Pierres-Vapeur endormies** : chacune lâche un « pouf » de vapeur, visible depuis la pagode, ce qui permet de la situer. |
| Ce que ça ouvre | La recherche des Pierres-Vapeur (fil rouge principal). Les inscriptions de la cloche : sept noms (lore). |
| Quête ou secret | Fin de la quête d'ouverture (le coup de 18 h). Quête suivante **« La pierre qui a éternué »**. |
| En U2 / reporté | U2 : cloche et poutre séparées sur pivot, oscillation pilotable. Reporté : le son (poste `sound-designer`), la réponse des Pierres. |

### 4.10 Sanctuaire et torii
| Maillon | Contenu |
| --- | --- |
| Ce que c'est | Le sanctuaire de l'esprit de la source, sur la butte : haiden, honden, temizuya, mur ishigaki, sandō bordé de tōrō, **escalier aux mille torii** (14 torii vermillon), deux **capybaras de pierre gardiens**, **tableau des ema** (les plaques des enfants), shimenawa. Le Grand Torii au sud, le torii de l'îlot. |
| Comportement | Chaque jour de jeu, de nouveaux ema apparaissent, et les vœux réalisés sont retournés. La laque s'écaille aux arêtes. Le matin, les feuilles sont balayées en tas. L'eau du temizuya coule sans arrêt. La nuit, la mousse des gardiens luit faiblement. |
| Réaction au héros | Il se lave les pattes au temizuya, ce qui **efface le sable et la boue** de sa fourrure. Sous chaque torii, un petit souffle passe dans sa fourrure. |
| Ce qu'on en fait | **Lire les ema : c'est le tableau des quêtes du village.** Les vœux des habitants sont des quêtes secondaires, et cela remplace un panneau générique. Laver sa fourrure. Viser un repère à travers un torii (chaque torii en encadre un). Déposer une offrande. |
| Ce que ça ouvre | **Il manque un torii** : le 7ᵉ porte un numéro barré. Au crépuscule, l'ombre de son voisin tombe sur une dalle descellée, et dessous se trouve une cachette. **Les deux gardiens regardent dans deux directions** : vers les deux premières Pierres-Vapeur. |
| Quête ou secret | Cadre des quêtes **« Les vœux des ema »**. Secrets **« le torii qui manque »** et **« le regard des gardiens »**. |
| En U2 / reporté | U2 : sanctuaire remonté, tableau de 40 ema, gardiens, temizuya qui coule, dalle descellable. Reporté : le système des vœux. |

### 4.11 Ponts
| Maillon | Contenu |
| --- | --- |
| Ce que c'est | Dix passages : 3 ponts-route sur culées (Levant, Vapeur, Fuji), 2 arches de bois (Lanternes, Bain), le taikobashi vermillon, les planches en zigzag aux iris, la Dalle du Saut, le gué et la Passerelle des Brumes (cordes). |
| Comportement | Chaque pont sonne à sa façon sous les pas. L'arche vermillon devient glissante quand elle est mouillée. La passerelle oscille de ± 0,15 m. Mousse dessous, lanternes reflétées dans l'eau. |
| Réaction au héros | Sur l'arche mouillée, il glisse en arrière s'il marche ; à quatre pattes, il passe. La passerelle tangue (équilibre). **Le zigzag** : si l'on court tout droit, on tombe à l'eau. C'est la tradition : « les mauvais esprits ne savent pas tourner ». |
| Ce qu'on en fait | Traverser. **Se cacher dessous** (cachettes, `BIBLE-MONDE` §8.3). Plonger depuis la Dalle du Saut dans la vasque, à 3 m. Observer les koï. |
| Ce que ça ouvre | La **pierre d'offrande des koï**, sous le Pont des Lanternes. **Le cercle de lune** : les nuits de pleine lune, le Pont Vermillon et son reflet forment un cercle parfait, et en son centre apparaît un Squishy. |
| Quête ou secret | Secrets **« Le cercle de lune »** et **« l'œil du zigzag »**. |
| En U2 / reporté | U2 : ponts aux cotes H, matériau mouillé, Passerelle des Brumes déplacée. Reporté : la glisse et le tangage (gameplay), les phases de lune. |

### 4.12 Pluie et flaques
| Maillon | Contenu |
| --- | --- |
| Ce que c'est | Des averses de montagne (10 à 20 min) et de la bruine. Des flaques dans les creux des dalles, des chaînes de pluie qui chantent, des caniveaux qui coulent. |
| Comportement | Le sol s'assombrit et se lisse en 2 à 3 min (rugosité 0,05 dans les creux, bible W3). Les flaques se remplissent en 5 min et sèchent en 20 min. Un rideau de gouttes tombe au bord des avant-toits. Le torrent monte (gué noyé). Les habitants rentrent le linge et ouvrent des **parapluies de papier** (ceux de l'échoppe w4). Grenouilles et escargots sortent. |
| Réaction au héros | Fourrure mouillée (U2a). Il se secoue à l'abri. Sous un avant-toit (débord de 0,9 m), une **ligne sèche** reste visible au sol. Chaque pas dans une flaque fait une gerbe. |
| Ce qu'on en fait | S'abriter. **Lire ce qui n'apparaît que dans le reflet d'une flaque.** Remplir un seau. Sauter dans les flaques (les enfants rient). Plus tard, le parapluie (équipement) gardera la fourrure sèche. |
| Ce que ça ouvre | Une inscription peinte **sous l'avant-toit du grenier blanc (e7)**, invisible d'en bas, se lit à l'endroit dans la flaque du dessous. Le gué noyé change les chemins. |
| Quête ou secret | Secret **« Ce que dit la flaque »**. Quête **« Le parapluie de papier »** (w4, une pièce d'équipement). |
| En U2 / reporté | U2 : météo pluie forcée, paramètre « mouillé » du sol et des bâtiments, masque des flaques, gouttes d'avant-toit, chaînes de pluie animées. Reporté : l'arc-en-ciel du soir, le parapluie, la faune de pluie. |

### 4.13 Nuit
| Maillon | Contenu |
| --- | --- |
| Ce que c'est | La nuit bleue et lisible de la bible (colonne Nuit du §3.1), de 20 h à 5 h : lune, lanternes, shōji éclairés, vapeur éclairée par-dessous (l'endroit le plus lumineux du village), lucioles sur l'eau, étoiles. |
| Comportement | Le village s'allume par étapes : les lanternes à 18 h, puis les shōji un par un de 18 h à 20 h. **Une silhouette passe derrière un shōji toutes les 20 à 40 s dans chaque rue.** La mousse lumineuse brille dans les lieux humides et ombreux. Les lucioles volent de 20 h à 23 h, puis s'endorment. |
| Réaction au héros | Ses yeux gardent leur reflet. Sa fourrure est chaude près des lanternes et bleue loin d'elles. **S'il reste immobile 5 s, des lucioles se posent sur ses oreilles.** Il bâille après minuit. |
| Ce qu'on en fait | Voir ce que le jour cache : mousse, symboles, ombre de la lanterne percée. **Suivre les lucioles**, qui mènent à l'eau la plus pure. Rencontrer Gorō. Dormir chez soi pour passer à l'aube. |
| Ce que ça ouvre | Les secrets nocturnes : sur l'ishigaki nord, la mousse lumineuse dessine le plan du canal. Les Squishy de nuit, qui luisent. La nuit n'est jamais une punition. |
| Quête ou secret | Secret **« La lumière qui pousse »**. La piste Gorō de la quête d'ouverture. |
| En U2 / reporté | U2 : lumière de nuit complète (P4), lucioles (P5), shōji et silhouettes (cartes animées), mousse émissive. Reporté : les phases de lune, le sommeil. |

### 4.14 Habitants
| Maillon | Contenu |
| --- | --- |
| Ce que c'est | 8 habitants nommés (§5) et des figurants. **Tous sont des animaux, et Mamie est la seule capybara.** Les figurants : marchands, baigneurs, enfants, le chat du meunier, les koï, les hérons, les oiseaux. |
| Comportement | Ils suivent des **routines horaires**. Leur maison s'allume quand ils rentrent et fume quand ils cuisinent. Ils se parlent, s'abritent de la pluie, dorment. |
| Réaction au héros | Ils **remarquent son état** : mouillé (« Sèche-toi, tu vas t'enrhumer ! »), plein de sable (Momo refuse l'entrée des bains tant qu'il ne s'est pas lavé au temizuya). Ils se souviennent de la solution qu'il a choisie, saluent à moins de 3 m et remarquent ce qu'il porte. |
| Ce qu'on en fait | Parler, demander de l'aide (chacun a un talent : force, creuser, nager, voir la nuit, cuisiner, chaleur, chemins), troquer, recevoir des vœux, apprendre (yumomi, plongée, lire le vent). |
| Ce que ça ouvre | Une ligne de quêtes par habitant, l'équipement (Basile le façonne), la légende (Mamie), les Squishy (Fumi), les chemins de l'île (Sora). |
| Quête ou secret | Toutes, à commencer par la quête d'ouverture. |
| En U2 / reporté | U2 : emplacements, maisons pilotées par l'horaire (portes, lumières, fumées), splines des routines. Reporté : modèles, animations et dialogues jouables (§9). |

### Les cachettes à Squishy préparées en U2
Ce sont des niches de décor éclairées : 7 cachettes, et autant de raisons de revenir. Les matières de Capyville sont proposées au client (D6).

| # | Cachette | Comment on la trouve | Matière proposée |
| --- | --- | --- | --- |
| 1 | Le panier vapeur de Fumi | fin de la quête d'ouverture (offert) | lait de vapeur (commun) |
| 2 | Derrière la vapeur du yubatake | la vapeur penche, ou on l'écarte avec le tenugui | lait de vapeur (commun) |
| 3 | Le creux du Grand Cerisier, sous les pétales | un jour de grand vent, les pétales s'envolent | yuzu translucide (peu commun) |
| 4 | Le toit du moulin | en montant par la roue | yuzu translucide (peu commun) |
| 5 | La chambre du Canal des Fondateurs | par le puits et le siphon | ambre des Fondateurs (rare) |
| 6 | Sous la dalle du torii manquant | l'ombre du crépuscule | ambre des Fondateurs (rare) |
| 7 | Au centre du cercle de lune | sous le Pont Vermillon, une nuit de pleine lune | lune nacrée (très rare) |

---

## 5. Les habitants de Capyville
Règle : **pas de capybaras clones.** Chaque silhouette doit se reconnaître en noir à 30 m :

| Habitant | Signes distinctifs |
| --- | --- |
| Mamie | petite, dos rond |
| Momo | serviette sur la tête |
| Tanzō | ventre rond, chapeau de paille |
| Fumi | longues oreilles, tablier |
| Gorō | aigrettes |
| Nina | longue et fine |
| Basile | masque rayé, lunettes |
| Sora | 1,5 m, calotte rouge |

Les tailles sont données en H.

| Habitant | Espèce, taille | Rôle, maison | Caractère et tic de langage | Talent | Jour | Nuit | Lien avec une quête |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Mamie Capy** | capybara âgée, museau blanchi, 0,85 H | doyenne, descendante des Fondateurs ; honjin (−41, −1) | sereine, malicieuse, parle en souvenirs ; termine par « … et voilà tout. » | la mémoire, la légende | 6 h 30 bain de pieds à l'ashiyu ; 9-12 h sous le cerisier ; 14 h sieste sur l'engawa ; 17 h rotenburo | 20 h histoire sur l'engawa, à la lanterne ; 21 h dort | **donneuse de la quête d'ouverture** ; offre son tenugui ; légende des Six Voyageurs |
| **Momo** | macaque du Japon, 0,9 H | gardienne des bains (sentō, rotenburo, yubatake) ; maison du gardien des sources k1 (34, −54) | stricte sur le rituel, frileuse, au cœur tendre ; annonce la température : « Quarante-deux. Parfait. » | la chaleur, le rituel, le yumomi | 5 h 30 brasse le yubatake ; 7-20 h au sentō ; elle chasse les pattes sales | 21 h seule dans le rotenburo, sa récompense ; 23 h dort | constat de la crise, rituel du kakeyu, enseigne le yumomi (S1) ; le thermomètre de la fin |
| **Tanzō** | tanuki, 1,1 H, ventre rond | meunier ; moulin (48, −72) | jovial, gourmand, distrait ; rate ses proverbes : « Qui dort dîne… et qui dîne dort encore mieux ! » | la force | 6 h ouvre le bief ; 12-14 h sieste sous l'érable (roue arrêtée) ; 18 h ferme le bief | 19-21 h au yatai des patates ; ronfle derrière ses volets | piste « La roue à l'envers » ; solution S3 (entraide) ; « La farine de la lune » |
| **Fumi** | lapine, 0,8 H (oreilles en plus) | confiseuse de manjū ; e1 (9,8 ; 26,2) | vive, parle vite, rêveuse : « La lune aussi fait des gâteaux, tu savais ? » | cuisiner à la vapeur | 7 h premiers manjū (paniers fumants) ; 15 h livraisons aux ryokans | 4 h pétrit, seule lumière de la Grand-Rue ; 21 h dort | **fil rouge des Squishy** (le premier naît dans son panier) ; « La farine de la lune » |
| **Gorō** | hibou grand-duc, 0,75 H, souvent perché | veilleur de nuit, allumeur de lanternes, sonneur ; n9 (−1,5 ; −71,5) | grave, lent, très poli, lit les étoiles ; « Hou… » avant chaque phrase | voir la nuit | dort, amado fermés, cheminée froide ; si on frappe, il grogne mais répond | 17 h 45 se lève ; 18 h cloche et tournée ; rondes, puis veille au balcon de la pagode ; 6 h cloche, il éteint | piste « Le puits a soufflé à 3 h » ; « La tournée de Gorō » ; la cloche et les Pierres-Vapeur |
| **Nina** | loutre, 0,9 H | pêcheuse et plongeuse ; maison du pêcheur p3 (−57,7 ; 32,8) | espiègle, sportive, lance des défis : « Cap ou pas cap ? » | nager et plonger | aube : pêche en barque ; jour : plonge à l'étang et au torrent, soigne les koï | dort dans sa barque sous un parapluie | apprend la plongée ; « La course des bateaux de bois » ; le secret de la perte |
| **Basile** | blaireau, 0,85 H, lunettes | chapelier-tailleur ; chapellerie n1 (−8,1 ; −27,9) | minutieux, ronchon au premier abord, fier ; mesure tout : « Tour de tête : 41 cm. Je l'aurais parié. » | creuser (il connaît les galeries) et coudre | 8 h ouvre ; 13 h creuse son potager | coud à la lanterne : son ombre passe derrière le shōji | ajuste le tenugui ; façonnera l'équipement ; aide de rechange de S3 (il creuse autour de la vanne) |
| **Sora** | grue du Japon (tanchō), 1,5 H | gardienne des chemins ; porte de l'Étang (−100, 40) | calme, solennelle ; a vu les sept pays ; parle peu, en images | les chemins, la météo | à l'aube, **danse sur le pré** de l'étang ; le jour, à la porte, elle annonce le temps | au crépuscule, vol visible vers l'étang ; dort sur une patte dans les roseaux | ouvre la suite : arête de l'Aurore, crique, première Pierre-Vapeur |

**Lore** (cohérent avec `BIBLE-MONDE` §1.1-1.2) :
- Mamie descend de la famille de capybaras qui a fondé Capyville. Les **Six Voyageurs** ont pris leur premier bain avec elle, et le **Canal des Fondateurs** en garde la fresque.
- La source tiédit parce que les **Pierres-Vapeur** s'endorment. Momo le mesure, Gorō l'entend dans la cloche, Sora sait où sont les chemins.
- Les **Squishy** sont de petits esprits de vapeur nés dans les paniers de manjū.

**Ton** : doux, drôle, jamais menaçant.

---

## 6. La quête d'ouverture : « Le bain qui ne fume plus »

### Enjeu (une phrase)
Ce matin, pour la première fois en trois cents ans, le bain du torrent ne fume plus : il faut trouver pourquoi avant le bain du soir.

**Donneuse :** Mamie, sous le Grand Cerisier, à 6 h 45 (l'heure de départ du jeu).
**Le héros :** il commence nu, sans aucun équipement.
**Durée visée :** 20 à 30 min. Le parcours minimal fait environ 900 m et fait visiter 9 lieux du village.
**Aucun échec possible :** au bout de 10 min sans progrès, la vapeur penche vers la bonne piste et Mamie passe donner un conseil.

### Acte 1 : le constat (environ 5 min)
- Le joueur sort de la maison (w1) dans la Grand-Rue. Il voit la place, le cerisier, Mamie et la pagode.
- **Au-dessus des toits, au sud-est, la colonne de vapeur du rotenburo manque.** Le joueur voit ce trou dans le ciel.
- Mamie : « Ce matin, le bain du torrent ne fume pas. Trois cents ans qu'il fume, mon petit. Trois cents ans ! Va voir ce qui se passe… et voilà tout. »
- Au yatai des œufs, sur la place, la marchande soupire : « Mes œufs ne cuisent plus. Ils sont tout surpris. »

### Acte 2 : l'enquête (environ 10 min)
Il y a quatre pistes, dans n'importe quel ordre. **Deux suffisent.**

| Piste | Où | Ce qu'on apprend |
| --- | --- | --- |
| A. Momo | rotenburo et sentō | « Quarante-deux degrés, d'habitude. Là ? Vingt-huit. Même un concombre aurait froid. » L'eau n'arrive plus qu'en filet par le **kakehi**. En suivant le bambou le long de la Ruelle de la Vapeur, on remonte jusqu'au yubatake. |
| B. Tanzō | moulin | « Cette nuit, ma roue a tourné à l'envers. Une minute. Et ça sentait l'œuf cuit… Qui sent l'œuf… euh… a faim ! » L'eau chaude est passée ailleurs, sous la Rue du Col. |
| C. Observer (sans personne) | dalles entre le yubatake et la place | Avant 9 h, à l'air froid, **de la vapeur sort des joints des dalles** en une ligne qui mène au **puits**. Le puits fume comme une théière. |
| D. Gorō | n9 (on frappe le jour, ou on le voit la nuit) | « Hou… À trois heures, le puits a soufflé. Les puits ne soufflent pas, d'ordinaire. » |

**Ce qu'on en conclut** : l'eau chaude ne va plus aux bains, elle coule *sous* le village, du yubatake vers le puits.

### Acte 3 : le yubatake, avec trois solutions
- **Le constat :** la vanne de tête est coincée en position fermée. Basile ou le panneau explique : « Du bois qui a bu toute la nuit. Il a gonflé. »
- **La conséquence :** l'eau déborde par le vieux **regard gravé d'un capybara**, dans le **Canal des Fondateurs**.

| Solution | Ce que fait le joueur | Ce qu'elle laisse derrière elle |
| --- | --- | --- |
| **S1. Le levier** (outil, en bipède) | Il prend une **planche à yumomi** au râtelier (Momo la prête si on la lui demande). Il la glisse sous la vanne, puis pousse trois fois en rythme pendant que Momo chante l'air du yumomi. | Momo lui apprend le yumomi (refroidir les bains plus tard, jeu de rythme). |
| **S2. Par en dessous** (exploration, nage) | Il descend dans le puits par la corde. Il nage à quatre pattes dans le canal tiède, plonge sous le siphon, trouve la **chambre à la fresque**, puis passe derrière la vanne et retire la cheville de bois : la pression fait le reste. | Le canal reste ouvert : c'est un raccourci entre le puits et le yubatake. Le journal reçoit la page de « la première baignade », et il gagne un **Squishy ambre** (rare). **Surprise : sur la fresque, ils sont sept.** |
| **S3. L'entraide** (habitants) | Tanzō, très fort, ne quitte pas son moulin tant que la roue tourne. Le joueur ferme lui-même la vanne du bief. La roue s'arrête et Tanzō arrive : « Qui a arrêté ma roue ? Ah, c'est toi. Bon, puisque j'ai une pause… » Il soulève la vanne. Si Tanzō fait la sieste (12-14 h), Basile vient creuser autour du cadre. | Tanzō devient un ami (quêtes du moulin). Ou bien Basile prend les mesures du héros pour ses futurs équipements. |

### Acte 4 : le bain (environ 5 min)
- L'eau revient. **Les colonnes de vapeur du village se rallument l'une après l'autre en 40 s** : yubatake, sentō, ashiyu, rotenburo. C'est le moment le plus satisfaisant de la quête.
- Momo exige le **kakeyu** : on se verse un seau d'eau sur le dos avant d'entrer, et la fourrure se mouille.
- Puis vient le bain au rotenburo, avec les yuzus. Mamie arrive et lui pose sur la tête **son vieux tenugui** : « Il a voyagé plus que moi. »
- À 18 h, Gorō sonne la cloche. Les lanternes s'allument dans l'ordre de sa tournée.
- **Surprise :** le tenugui mouillé laisse apparaître un **motif bleu caché**. C'est la carte de la vallée, avec les lignes des Veines Tièdes et un point sur la couronne : la première Pierre-Vapeur endormie.
- **L'accroche :** Momo trempe son thermomètre. « Quarante et un. Hier, c'était quarante-deux. » La source tiédit vraiment.
- Fumi accourt : « Mon panier ! Il y a quelque chose dans mon panier ! » **Le premier Squishy** est né de la vapeur revenue (lait de vapeur, commun). Le fil rouge commence.

### Récompenses
- **Le tenugui de Mamie.** C'est la première pièce d'équipement, à l'emplacement tête. Ses usages :
  1. porté sur la tête, il **garde la chaleur du bain** : la résistance au froid dure plus longtemps, ce qui ouvre la montée de l'arête de l'Aurore au-delà de la neige ;
  2. **mouillé, il révèle des motifs cachés** : la carte, et les morceaux de carte sur d'autres tenugui ;
  3. **trempé dans l'eau chaude, il dégèle** une vanne, une serrure ou une cloche prise par le gel (pour l'Aurore) ;
  4. **agité, il écarte la vapeur** sur 2 m, ce qui révèle ce qu'elle cache (cachette 2).
- Le premier Squishy.
- Deux pages de légende dans le journal.
- Une récompense propre à la solution choisie (yumomi, raccourci et Squishy ambre, ou un ami).

### Ce que la quête fait découvrir
Maison, Grand-Rue, place, Ruelle de la Vapeur, rotenburo, sentō, yubatake, Rue du Col, puits. Selon la solution : moulin, Canal des Fondateurs, chapellerie. À la fin : le son de la cloche sur la butte et l'allumage des lanternes.

Les états du héros apparaissent dans la quête :
- mouillé au kakeyu, à la nage ou au bain ;
- s'il arrive aux bains couvert de sable, Momo l'envoie au temizuya, ce qui lui apprend la fontaine.

### Ce que U2 doit préparer dans le décor (la quête est jouable dans l'Alpha suivante, décision D4)
- **Deux états du village**, pilotés par un paramètre de MPC (`SourceCoupee`, 0 ou 1) :
  - en crise : rotenburo sans vapeur et eau qui ne bouge pas, kakehi presque à sec, yubatake qui déborde par le regard, vapeur qui sort des joints de la Rue du Col (Niagara le long d'une spline), puits qui fume ;
  - en temps normal : tout l'inverse, plus l'enchaînement de 40 s où les colonnes se rallument.
- **Les pièces mobiles**, posées avec leur pivot et leur collision :
  - la vanne de tête (fermée ou ouverte) ;
  - le regard ;
  - la planche détachable ;
  - le seau, la corde et la poulie ;
  - la vanne du bief ;
  - la cheville de la vanne, vue depuis le canal.
- **Le Canal des Fondateurs** praticable, siphon compris, avec sa fresque originale : six voyageurs et un capybara à leur taille, peints par le studio et copiés d'aucune référence.
- **Des emplacements nommés** : points d'arrêt des PNJ et splines de leurs routines, le thermomètre, le panier de Fumi, le tenugui (emplacement de tête de U2a).

### Ce que le jeu devra savoir faire (backlog des postes `gameplay-programmer` et `systemes-programmer`)
- Parler.
- Prendre et porter un objet, en bipède.
- Faire levier, pousser, tirer.
- Descendre à la corde.
- Nager et plonger à quatre pattes.
- Se secouer, s'asseoir dans le bain.
- Une quête à états, un journal, un emplacement d'équipement tête, un album de Squishy.

**Le test de la quête (Alpha suivante) :**
- les 3 solutions sont finies par un testeur, chacune en moins de 30 min ;
- la fille du client la termine sans aide en moins de 35 min.

---

## 7. Critères d'acceptation chiffrés
Les captures se font en jeu autonome, en 1920 × 1080 Épique, **sur secteur**, carte NVIDIA, HUD masqué, heure et météo forcées. La mesure se fait avec `image.cjs pastilles` et les zones versionnées dans `unreal/outils/pastilles/`. Le DA coche chaque gate avec sa preuve dans `docs/u2/COMPTE-RENDU-U2.md`.

### 7.1 Gates de la bible (§8) qui s'appliquent
- [ ] **G1. Pastilles du moment** sur T3, à l'aube (6 h 45), en plein jour (13 h), à l'heure dorée (18 h 15) et de nuit (23 h). Au moins 7 sur 8 dans la tolérance, aucune au-delà de 2 fois.
- [ ] **G2. Pastilles de Capyville** (bible §3.2) sur T3 à l'aube dorée : enduit 0,88 / 0,05 / 80, bois patiné 0,50 / 0,07 / 58, bois sous l'avant-toit 0,25 / 0,03 / 50, tuile 0,42 / 0,015 / 250, laque 0,58 / 0,17 / 32, vapeur 0,86 / 0,06 / 70, mousse 0,45 / 0,08 / 118, eau 0,50 / 0,05 / 195. Même règle : au moins 7 sur 8, aucune au-delà de 2 fois.
- [ ] **G3. Étendue des valeurs** : de jour, la pastille la plus claire ≥ 0,85 et la plus sombre ≤ 0,40. De nuit, la plus claire ≥ 0,80, et le sol hors lumière entre 0,09 et 0,18.
- [ ] **G4. Le ciel est plus clair que le relief** : ≥ +0,10 de jour et ≥ +0,08 de nuit, sur V_Aurore et sur W2.
- [ ] **G5. Perspective atmosphérique** sur V_Aurore : la montagne à 2 km (l'Aurore) vaut L ≥ herbe du premier plan + 0,04, avec h entre 225 et 265 et C ≤ 0,5 × celle de l'herbe.
- [ ] **G6. Le frame-test T1** reste tenu : le village ne doit pas le dégrader.
- [ ] **G7. Ombres teintées** sur la place : la teinte se décale d'au moins 60° vers le bleu, et l'écart de L reste entre 0,18 et 0,26.
- [ ] **G8. Saturation tenue** :
  - la laque vermillon occupe **au plus 3 %** de chaque vue du village (bible §6.1) ;
  - les accents (C ≥ 0,15) occupent au plus 5 % de l'image, avec un seul foyer par plan ;
  - le post-traitement reste entre 1,00 et 1,05.
- [ ] **G9. Aucun tuilage visible** (dalles, kawara, enduit, bois), contrôlé à 1, 10 et 100 m : au plus 2 répétitions identiques lisibles par image.
- [ ] **G10. Rien ne flotte** : 0 défaut au sol sur les 12 vues, et `blender-asset-qa` vert (§7.3).
- [ ] **G11. Silhouettes** : à 480 px et en noir et blanc, la pagode, le cerisier, le Grand Torii et la cheminée du sentō se reconnaissent. Jamais plus de 3 lignes de toit identiques à la suite (contrôlé sur V_Pagode et sur W2).
- [ ] **G12. À l'échelle du capybara** : 3 captures à 1,2 m, avec le capybara dans le cadre (place, Grand-Rue, rotenburo).
  - Au moins 4 familles de détails au sol dans les 3 premiers mètres.
  - Les **cotes du §1 sont mesurées** par un script de P0 et P3 sur les collisions et les maillages : marches ≤ 0,15, rambardes ≤ 0,60, bancs à 0,35, comptoirs à 0,80, bas des noren entre 0,95 et 1,05, avec **0 écart**.
- [ ] **G13. Le monde bouge** : sur chaque vue, au moins 3 éléments bougent entre 2 captures prises à 2 s d'écart.
- [ ] **G14. La nuit est lisible** : sol jamais sous 0,09, ciel plus clair que les toits, exposition stable à ± 0,03 en passant sous un auvent.
- [ ] **G15. Moments waouh** : W2, W3 et W4 verts (§7.2), puis validés par le client sur planche.
- [ ] **G16. Planche de revue** pour chaque vue clé (T3, V_Aurore, V_GrandRue, V_Pagode, W2, W3, W4) : « avant | après | 2 références ». Notes ≥ 4/5 sur les 5 axes, puisque U2 clôt le village de la région Capyville.
- [ ] **G17. Performance** (§7.4).
- [ ] **G18. Conditions de capture** respectées et zones de pastilles versionnées.
- [ ] **G19. Originalité et licences** : registre `docs/u2/LICENCES.md` complet (§7.3).

### 7.2 Les moments atteints
- [ ] **W2. La cuvette fumante**, depuis le Belvédère (−430, −570), à 6 h 45, soleil au cap 110, brume de vallée sous 20 m au-dessus de la plaine (Local Fog Volume posé à 18 + 20 m) :
  - nappe de brume entre 0,75 et 0,85 de L, h entre 60 et 80 ;
  - colonnes de vapeur rétroéclairées, plus claires que la brume d'au moins 0,08 de L ;
  - **au moins 6 colonnes visibles** ;
  - pagode reconnaissable en silhouette ;
  - lanternes encore allumées, en points chauds ;
  - au moins 45 images/s.
- [ ] **W3. Les lanternes après l'averse**, depuis la culée ouest du Pont des Lanternes, à 21 h, fin d'averse, avec la lune :
  - toute la colonne Nuit du §3.1 ;
  - **au moins 4 reflets de lanternes lisibles** (L ≥ 0,55) dans les flaques et le torrent ;
  - halo d'une lanterne dans la brume plus clair que le ciel d'au moins 0,10 ;
  - sol hors lumière entre 0,09 et 0,18 ;
  - aucun pompage de l'exposition sous les auvents ;
  - lucioles au-dessus du torrent ;
  - au moins 45 images/s.
- [ ] **W4. Le bain de yuzus sous la neige**, au rotenburo, à 17 h 30, premières neiges sans vent (D5) :
  - eau du bain entre 0,70 et 0,80 de L, h entre 180 et 195 ;
  - vapeur ≥ 0,80 ;
  - neige alentour entre 0,60 et 0,70, h entre 245 et 260 ;
  - yuzus à 0,75 / ≥ 0,15 / 85-100 ;
  - les flocons meurent dans la vapeur ;
  - fourrure mouillée plus sombre que sèche d'au moins 0,10 de L.

  Ce dernier point dépend de U2a : si le héros définitif n'est pas livré, on capture W4 avec le capybara provisoire, et ce sous-critère passe à l'intégration de U2a. C'est écrit dans le compte rendu.
- [ ] **T3 (témoin de la place)** : sa caméra et ses zones de pastilles sont créées et versionnées. Elles servent à toutes les Alphas suivantes.

### 7.3 Assets et provenance
- [ ] **`blender-asset-qa` vert sur 100 % des ouvrages et des objets livrés** : aucune pièce flottante, normales justes, aucun n-gon déformant, échelle appliquée, pivot au sol, UV propres. Planches dans `docs/u2/qa/`.
- [ ] Budgets en triangles du §3.2 tenus. Chaque fichier source pèse au plus 25 Mo.
- [ ] **Registre de provenance `docs/u2/LICENCES.md`** : une ligne par asset, avec le nom, la source (script du studio et son chemin, identifiant CC0 de Poly Haven ou ambientCG, ou Fab avec l'accord du client), la licence, la date et l'emplacement dans le projet. Les assets Fab ne vont jamais dans le dépôt public.
- [ ] Références réelles : 3 à 6 par élément, réunies et regardées avant de produire, rangées dans `docs/references/prive/u2-capyville/` et listées dans `docs/u2/REFERENCES.md`. Lieux réels à étudier pour la méthode, sans rien en copier :
  - le yubatake de Kusatsu ;
  - Ginzan Onsen (lanternes sur la rivière, la nuit) ;
  - Kinosaki (canal, saules, ponts) ;
  - Magome et Tsumago (machiya, roue à eau) ;
  - Fushimi Inari (torii en tunnel) ;
  - Jigokudani (macaques au bain) ;
  - Kurokawa (rotenburo de rochers).
- [ ] **Tout se reconstruit depuis le dépôt** : `tools/blender/buildings/` relancé de zéro, puis `unreal/py/2x_*.py` dans l'ordre écrit dans `docs/ETAT-U2.md`.

### 7.4 Performance
- [ ] **Au moins 45 images/s de jour et de nuit** sur T3, V_GrandRue, V_PontLanternes, W2, W3 et W4, ainsi que sur un **parcours de 3 min** : départ, place, Grand-Rue, bains, rotenburo, yubatake, butte, étang. Ce parcours compte aussi 1 % des images les plus lentes au-dessus de 35 images/s, et aucune image au-delà de 50 ms (aucune saccade de streaming).
- [ ] **Le coût de chaque effet est mesuré en ms GPU et noté** (G17).

  Point de départ mesuré en U1 : 57,0 images/s à Capyville, soit 15,2 ms GPU. Il reste donc environ 7 ms pour arriver à 22,2 ms.

  | Effet | Budget indicatif (ms GPU) |
  | --- | --- |
  | Bâtiments et décor (Nanite) | 2,5 |
  | Eau du village (torrent, étang, rotenburo) | 1,0 |
  | Niagara (vapeur, fumées, lucioles, pétales, pluie) | 1,2 |
  | Brouillard volumétrique local | 1,0 |
  | Lumières de nuit (au plus 8 à ombres) | 1,5 |

  Si une ligne dépasse, on teste MegaLights, ou un éclairage en émissif avec des taches au sol, avant de baisser quoi que ce soit.
- [ ] Mémoire vidéo ≤ 7,0 Go sur le parcours (RTX 5060, 8 Go).

### 7.5 Plan, parcours et principe du détail
- [ ] **Parcours sans blocage** (QA, en bipède puis à quatre pattes) :
  - les 12 vues ;
  - les 6 portes ;
  - les 4 chemins de sortie jusqu'à leur bout ;
  - les escaliers du sandō et des mille torii ;
  - les ponts ;
  - le canal (à quatre pattes, siphon compris) ;
  - le passage sous les noren.

  Ni chute ni mur traversé.
- [ ] **Lignes de vue** vérifiées sur capture : l'Aurore depuis V_Aurore, la pagode depuis V_Depart, au moins 6 cibles depuis W2, au moins un repère depuis chaque carrefour.
- [ ] **Densités** (bible §6.3 et `BIBLE-CAPYVILLE` §6) :
  - 1 objet par 1,5 m de façade ;
  - au moins 60 objets sur la place ;
  - au moins 300 objets visibles dans le village ;
  - 1 corde à linge pour 3 maisons ;
  - 6 à 10 fumées, 8 à 12 vapeurs ;
  - une eau qui coule et une vapeur par îlot ;
  - 50 à 200 pétales par vue près du cerisier.
- [ ] **Matières** (bible §6.1) :
  - bois argenté au sud et brun sous les avant-toits ;
  - bas des murs plus sombre de 0,08 sur 40 cm ;
  - arêtes polies plus claires de 0,06 ;
  - tuiles variées de ± 0,04 de L ;
  - mousse au nord et lichen sur 5 à 10 % des tuiles ;
  - 1 à 3 carreaux de shōji rapiécés par cloison ;
  - laque écaillée aux arêtes.
- [ ] **Nuit** (bible §6.4) :
  - lanternes à 2 700 K, avec une tache de 2 à 3 m au sol (L entre 0,35 et 0,50) ;
  - balancement de ± 3° ;
  - shōji entre 0,75 et 0,85 ;
  - une silhouette par rue toutes les 20 à 40 s ;
  - la vapeur des bains est l'endroit le plus lumineux.
- [ ] **Vent global unique** : fumées, vapeur, linge, noren, lanternes et pétales penchent dans la même direction. On le vérifie en changeant la direction du vent sur 2 captures.
- [ ] **Deux états du village** (`SourceCoupee` à 0 et à 1) capturés sur T3, au rotenburo et au yubatake. L'enchaînement de 40 s du retour de la vapeur est enregistré en vidéo.
- [ ] **Les 14 tables « jusqu'au bout » vérifiées par le DA et le QA** : chaque ligne « En U2 » est livrée et visible, chaque ligne « reporté » se retrouve au §9.

---

## 8. Le relais de passes
**Règles du relais :**
- **Une seule personne dans l'éditeur à la fois.** Blender et l'éditeur ne tournent **jamais ensemble**, à cause de la mémoire vive du portable.
- Chaque passe commence par lire la section « Reprise » de `docs/ETAT-U2.md` et finit en la réécrivant : fait, reste, pièges, ordre de reconstruction. Entre-temps, l'éditeur est sauvegardé puis fermé.
- Chaque passe travaille par **scripts versionnés** (`tools/blender/…`, `unreal/py/2x_*.py`). On ne fait aucun clic qu'on ne saurait pas refaire.
- On regroupe les redémarrages et les captures par lot.
- Une passe ne retouche jamais les assets d'une autre. Une gate rouge renvoie à la passe propriétaire.
- Le producteur pousse lui-même.
- Avant de produire chaque élément, chaque poste visuel réunit 3 à 6 références réelles, les regarde, puis compare ses captures avec elles côte à côte.

**Ordre :**
- P0 est fait une seule fois.
- **U2.1** : P1 et P2 à P6 sur le lot A, puis publication.
- **U2.2** : P1 et P2 à P6 sur le lot B, puis publication.

| Passe | Poste | Outil | Entrée | Sortie | Gate de sortie | Durée visée |
| --- | --- | --- | --- | --- | --- | --- |
| **P0. Plan, blockout et eau** | `lead-level-design` (mise à jour de `zones.ts`, de `BIBLE-CAPYVILLE` et du plan SVG), puis `unreal-monde` | éditeur | cette fiche, `zones.ts`, `hauteur.r16`, scripts de U1 | les 3 calques de relief (§2.6) ; splines Water (torrent, étang, perte, niveaux du §2.5) ; **blockout gris** des 84 ouvrages à leurs emprises et hauteurs, avec collisions ; splines des chemins ; départ du joueur ; destinations « Aller à » mises à jour ; caméras du §2.7 et zones de pastilles de T3 ; paramètres de MPC `SourceCoupee`, `Vent` et `Mouille` ; script de mesure des cotes | parcours gris sans blocage ; lignes de vue du §2.7 confirmées par caméra ; aucune marche sur les calques ; au moins 60 images/s en gris ; **plan validé par le client** (D1 à D7) | 3 h |
| **P1a. Modeleur environnement** | `modeleur-environnement` | Blender (`.venv-blender` en local) | scripts, tri du §3.3, recette du §3.2, manquants du §3.4, cotes du §1 | ouvrages du lot, remontés ou refaits ; manquants ; pièces mobiles ; export Nanite, UCX et sockets dans `unreal/import/capyville/` ; `LICENCES.md` | `blender-asset-qa` vert à 100 % ; budgets tenus ; cotes mesurées par script ; planches dans `docs/u2/qa/` | lot A : 6 h, lot B : 4 h |
| **P1b. Végétation du village** | `vegetation-artist` | Blender, ou Fab avec accord | §3.4 (Grand Cerisier, érables, saules, pins taillés, bambous, cèdres, plantes d'eau, mousse) | espèces prêtes pour Nanite, avec un masque de vent lu par le vent global | `blender-asset-qa` vert ; le cerisier se lit en silhouette à 480 px | 3 h |
| **P2. Matériaux** | `materiaux-textures` | éditeur, plus des scripts de textures | imports de P1 ; bible §3.2 et §6.1 ; masques des couleurs de sommets (§3.2, point 4) | **matériau maître du village** (bois, enduit, tuile, pierre, laque, papier, tissu), lu par les masques ; décalques (coulures, fissures, lichen) ; eaux (torrent clair, rotenburo #9adcd4, yubatake turquoise, étang) ; état « mouillé » de tous les matériaux ; papier émissif la nuit | pastilles G2 sur T3 ; G9 ; G8 (laque ≤ 3 %) ; état mouillé visible au premier coup d'œil | 3 h par lot |
| **P3. Intégration et level art** | `integrateur-decor`, puis `routes-ouvrages` pour les dalles, escaliers, caniveaux et bordures | éditeur | blockout de P0 ; assets de P1 et P2 | ouvrages posés (le gris est remplacé) ; rues et transitions (§4.3 de `BIBLE-CAPYVILLE`) ; décor aux densités du §7.5 ; noren, kanban et produits sur les sockets ; linge ; cachettes ; deux états de la quête ; Blueprints horaires des maisons (lumière, fumée, porte) ; retrait des lanternes provisoires de U1 | G10, G11, G12 (cotes à 0 écart) ; densités ; parcours sans blocage ; au moins 50 images/s de jour avant la lumière | 4 h par lot |
| **P4. Lumière et nuit** | `lighting-rendu` (brief Unreal), avec `unreal-monde` | éditeur | `07_lumiere.py` et `18_nuit.py` de U1 ; bible §3.1 et §6.4 | aube, jour, heure dorée, nuit et pluie réglés aux pastilles ; lanternes (au plus 8 à ombres, puis MegaLights à l'essai, sinon émissif et taches) ; tournée d'allumage ; shōji et silhouettes ; Local Fog Volumes (cuvette, vapeur) ; exposition sans pompage | G1, G3, G4, G5, G7, G14 ; le coût des lumières de nuit noté | 3 h |
| **P5. VFX** | `vfx-artist` | éditeur (Niagara) | §4 (tables), bible §6.5 | vapeur (8 à 12 colonnes, joints des dalles en crise, dos du héros) ; fumées (6 à 10) ; lucioles ; pétales ; pluie et gouttes d'avant-toit ; neige qui meurt dans la vapeur ; embruns des cascades ; écume de contact ; koï en particules ; vent global branché partout | G13 ; W2 (au moins 6 colonnes) ; W3 (lucioles, gouttes) ; W4 (neige et vapeur) ; coût Niagara ≤ 1,2 ms | 3 h |
| **P6. Captures, DA puis QA** | `unreal-monde` (empaquetage, captures par lot et mesures), `directeur-artistique`, puis `qa-testeur` | jeu autonome | tout | captures des 12 vues × 4 moments ; planches « avant \| après \| 2 références » ; mesures de performance ; compte rendu ; `Jouer-U2.bat` | **toutes les gates du §7** ; verdict du QA ; bugs dans `BUGS.md` ; tables « jusqu'au bout » cochées | 2 h |

---

## 9. Hors périmètre et backlog

### Hors périmètre de U2 (à ne pas faire pendant l'Alpha)
- **Les PNJ** modélisés, riggés et animés, le tenugui et le Squishy témoin (`personnages-animation`).
- **La logique de la quête d'ouverture** : journal, inventaire, équipement, interactions. Le décor est livré prêt, la quête est jouable dans l'Alpha suivante (D4).
- **Le son** : ambiances, cloche, torrent, shishi-odoshi, pas selon le sol.
- **La ferme, les rizières, les théiers et le verger** : le gasshō, le kura et la remise de la ferme, l'abri du thé (D7).
- **Les intérieurs** explorables : seulement des cartes d'intérieur derrière les shōji et l'entrée de w1.
- La forêt de la couronne et le Sentier des Sept Sommets (U3).
- Les Pierres-Vapeur, les Grignoteurs et le combat, les véhicules.
- Toute retouche du relief livré en dehors des trois calques du §2.6.

### Backlog (à reporter dans `docs/BACKLOG.md` au lancement)

| Idée | Quand | Poste |
| --- | --- | --- |
| **U2q « Le bain qui ne fume plus » jouable** : PNJ, interactions, quête à états, tenugui, premier Squishy, journal | juste après U2.2 | narratif, systèmes, gameplay, personnages |
| Son de Capyville : cloche (écho de la couronne à 2,4 s), torrent, cascades, sentō, marché, grenouilles, pas selon le sol | avec U2q | sound-designer |
| Jauge de froid et chaleur du bain (3 min) ; œuf de source ; yumomi en jeu de rythme | U2q, puis l'Alpha de l'Aurore | gameplay, systèmes |
| Monter par l'auget de la roue ; la vanne du bief abaisse le torrent ; mouture | après U2q | gameplay |
| Nage dans le courant (0,5 m/s), gué noyé après la pluie, course de bateaux de bois | après U2q | gameplay, eau |
| Le moulinet-outil (courants d'air) ; les six masques des Voyageurs (équipement de tête, réactions des PNJ) | après U2q | systèmes, personnages |
| Troc sans monnaie | avec l'économie | systèmes |
| Poursuite du yukata envolé ; chemin des toits | après U2q | gameplay |
| Colporteur de la crête ; Sentier des Sept Sommets | U3 | narratif, level design |
| Les vœux des ema (cadre des quêtes secondaires, rotation quotidienne) | après U2q | narratif, systèmes |
| La cloche réveille les Pierres-Vapeur ; quête « La pierre qui a éternué » | l'Alpha des Pierres-Vapeur | narratif, systèmes, VFX |
| Phases de lune (cercle de lune, cachette 7) ; dormir pour passer à l'aube | système de temps | systèmes |
| Glisse sur l'arche mouillée, tangage de la passerelle, chute au zigzag | après U2q | gameplay |
| Arc-en-ciel du soir après l'averse ; grenouilles et escargots ; parapluie de papier (équipement) | météo | VFX, personnages |
| Lanterne portée (chōchin, équipement) pour éclairer les secrets | après U2q | personnages, systèmes |
| Grille de la perte et Veines Tièdes souterraines | l'Alpha des Veines | level design, eau |
| La fresque : le « septième voyageur » (c'est l'ancêtre capybara), à révéler au chapitre 2 | narratif | narrative-designer |
| La campagne : ferme gasshō (remontée), rizières, théiers, verger des yuzus, prés | avec U3 (végétation) | modeleur, végétation |
| Intérieurs explorables : honjin, chapellerie, confiserie, sentō | 0.7+ (backlog existant) | modeleur, intégration |
| Mesure automatique de la surface d'accent (G8) | outillage | outils-build |
| Faire ouvrir le Fuji davantage (la pointe ne dépasse que de 0,75°) : à ne faire que si le client le demande, le relief étant figé | si demandé | — |

---

## 10. Décisions à faire prendre au client (avec ma recommandation)

1. **D1. Un relief local pour trois ouvrages.** Sur la plaine plate, on ajouterait la butte sacrée (+18 m), la cuvette de l'étang (−5,5 m) et la fosse du yubatake (−2 m). Ce sont des calques non destructifs, qui ne touchent pas au relief livré.
   - *Recommandation : oui.* La légende dit « une source au pied d'une colline », et la pagode à 125 m de la place est le repère du village. Le coût est d'environ une demi-heure, et c'est réversible.
   - *Autre choix :* la pagode sur le vrai flanc NO, à 450 m de la place, sans aucune retouche. Mais la vue de départ (cerisier, torii, pagode) disparaît, et le sandō fait 400 m.
2. **D2. Déplacer le Belvédère du moment W2 au nord-ouest**, en (−430, −570) à 165 m.
   - *Recommandation : oui.* Celui de U1 ne voit pas le village (une crête à 70 m). Au NO, on voit les 6 cibles, et le soleil levant entre dans le cadre : la vapeur est vraiment rétroéclairée.
3. **D3. Livrer U2 en deux Alphas** : U2.1 « Le cœur qui fume » (place, Grand-Rue, bains, butte, moulin ; W3 et W4), puis U2.2 « Tout le village » (quartiers, étang, Belvédère et W2, chemins).
   - *Recommandation : oui.* On avance par petits bouts, et chaque Alpha est publiable.
4. **D4. La quête d'ouverture jouable dans l'Alpha qui suit (U2q)**, avec ses postes (PNJ, quête, équipement). U2 livre le décor prêt pour elle.
   - *Recommandation : oui.* Aucun PNJ n'est modélisé à ce jour, et le héros U2a est en cours.
   - *Autre choix :* une version provisoire dans U2, avec des PNJ en silhouettes. C'est plus vite jouable, mais moins beau.
5. **D5. Les premières neiges à Capyville.** W4 demande de la neige, alors que la vallée vit un automne permanent. Ce serait une météo rare, quelques soirs.
   - *Recommandation : oui.* Elle devient un événement que l'enfant attend.
6. **D6. Le casting et la première pièce d'équipement.**
   - 8 habitants, tous animaux, avec Mamie seule capybara : Momo le macaque, Tanzō le tanuki, Fumi la lapine, Gorō le hibou, Nina la loutre, Basile le blaireau, Sora la grue.
   - La première pièce est **le tenugui de Mamie**, qui révèle une carte quand il est mouillé.
   - Les matières de Squishy de Capyville : lait de vapeur, yuzu, ambre, lune.
   - *Recommandation : oui.* Le tenugui est le plus « Capyville » des objets, et il sert à 4 choses.
   - *Autre choix :* un sac furoshiki pour porter des objets.
7. **D7. Pas de monnaie au village** : on troque et on rend service. Et la ferme, les rizières, les théiers et le verger sortent de U2 pour venir avec la végétation (U3).
   - *Recommandation : oui pour les deux.* C'est cohérent avec « jamais de ramasser des pièces », et ça garde U2 sur le cœur du village.

## Décisions du client (2026-12-02)
Le client a validé « ok pour tout » les décisions D1 à D7 du §10, avec les recommandations du producteur :
- D1 : relief local par calques non destructifs dans la plaine (butte sacrée +18 m, cuvette de l'étang, fosse du yubatake). C'est une exception, limitée au village, à la règle « on ne retouche plus le terrain ».
- D2 : le belvédère est déplacé au nord-ouest, en (−430, −570).
- D3 : deux Alphas, U2.1 « Le cœur qui fume », puis U2.2 « Tout le village ».
- D4 : la quête est jouable dans l'Alpha suivante, U2q.
- D5 : neige rare, « les premières neiges ».
- D6 : casting des 8 habitants, tenugui comme première pièce, matières des Squishy.
- D7 : pas de monnaie (troc et services) ; ferme, rizières, théiers et verger reportés en U3.

## Générateur d'assets (demande du client, 2026-12-02)
Le client veut beaucoup de modèles différents, obtenus facilement. On procède ainsi :
- **Bâtiments, passe P1, avant le modelage à la main.** On fait évoluer les scripts `tools/blender/buildings/` (build.py, build_kit.py) en un générateur paramétrique avec graine.
  - Paramètres : type (machiya, minka, kura, échoppe…), emprise, nombre de niveaux, forme et pente du toit, avancées, engawa, ouvertures, matières, **âge et usure** (mousse, bois grisé, tuiles réparées), annexes (appentis, réservoir, linge, pots).
  - Tout est à l'échelle du capybara.
  - Sorties : Nanite et LODs, `blender-asset-qa` vert, une ligne au registre de provenance.
  - **D'abord une planche 2D de 12 variantes, validée par le client et le DA.**
  - Le plan du village (JSON) indique pour chaque parcelle le type, l'âge et la graine, et le générateur fabrique la maison qui lui correspond : chaque maison raconte l'histoire de son quartier.
- **Détails dans Unreal** : on utilise le framework PCG, intégré à Unreal, pour semer les props, la végétation de bord, les pierres et les murets selon des règles, sans grille.
- **PNJ, plus tard (U2q).** Une base par espèce, avec des variations de morphologie, de pelage, de taille et d'âge (les bébés en style « peluche »), et des accessoires modulaires. Là aussi, une planche 2D vient en premier.
