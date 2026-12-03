# Capyville : plan 2D v2, « le village de l'Éperon »

> Lead level design, 2026-12-03. **À valider par le client avant toute 3D.** Le blockout v1 (« trop linéaire, trop uniforme, aligné », des quais « coupés aux ciseaux ») est remplacé.
>
> Images :
> - [`plan-capyville.webp`](plan-capyville.webp) : le plan, vu de dessus.
> - [`comparaison-sites.webp`](comparaison-sites.webp) : les deux sites, avec les chiffres.
>
> Données pour Unreal : `unreal/donnees/capyville_plan_v2.json`, plus le calque `CapyWorld-UE/Sources/capyville/relief_u2_v2.png`.
>
> Contrôle chiffré : `docs/u2/plan-2d/donnees/controle_plan.json`.

## 0. En bref

- **Site :** le pied et le nez de l'éperon nord du massif de l'Aurore, sur le flanc ouest de la cuvette, à 380–620 m de l'ancienne place. Le client acceptait la colline « si elle s'y prête ». Elle s'y prête, et ses références du 2026-12-03 la confirment (§3 bis).
- **Forme générale :**
  - un noyau ancien au bord de l'eau, autour de deux sources ;
  - une butte sacrée sur le nez de l'éperon ;
  - des terrasses en arc qui tournent autour de la butte ;
  - une rue marchande qui descend vers la plaine ;
  - un torrent qui naît d'une résurgence et va se perdre dans les rizières.
- **Nombre d'éléments :**
  - 67 ouvrages (le programme complet de U2-capyville §3) ;
  - 11 rues et ruelles courbes ;
  - 2 places irrégulières et 8 terrasses ;
  - 37 volées d'escalier (300 marches de 0,15 m), 10 ponts de 8 types ;
  - 47 murets et haies, 369 pans d'ishigaki ;
  - 332 arbres semés.
- **Les 8 règles anti-uniformité sont tenues** et vérifiées par un script. Le v1 en ratait la plupart (§4).

## 1. Histoire du village (en 10 lignes)

1. **An 0.** Des capybaras remontent le torrent depuis la plaine. Au pied de l'éperon, ils trouvent deux eaux côte à côte : une **source chaude** (la Source-Mère) et la **résurgence froide** du Yuzawa, qui sort de la roche. Ils s'y arrêtent.
2. **An 1.** Sur le nez de l'éperon, d'où l'on voit l'Aurore se lever, ils posent un autel pour l'esprit de la source. C'est l'origine de la **Butte sacrée**. On y monte par le **sandō**, plus tard par l'**escalier aux mille torii**.
3. **An 0 à 60, le Noyau des Sources.** Les maisons se serrent entre les deux eaux, sur deux niveaux de place : le **Parvis des Sources** (24,1 m) et la **Place du Grand Cerisier** (21,85 m). Il y a le **puits des Fondateurs**, et la maison de Mamie Capy (le honjin). C'est le seul endroit où l'on a bâti des **quais de pierre**, avec des marches pour puiser.
4. **La Ruelle des Seaux** est le premier chemin né d'un usage : celui des porteurs d'eau, des sources vers les champs du nord.
5. **An 60 à 140, la Rive des Bains.** On canalise l'eau chaude dans des kakehi jusqu'au torrent. Le **yubatake** est creusé dans la pente. Puis viennent le **sentō**, la **Promenade des Bains** sous les saules, le **rotenburo**, et enfin les ryokans de la rive est.
6. **An 60.** La **pagode aux cinq toits** est élevée sur le nez de l'éperon. Elle devient le repère qu'on voit depuis la plaine et depuis la Grand-Rue.
7. **An 120 à 200, la Grand-Rue du Torii.** Les voyageurs arrivent par la plaine, et le marché s'installe le long du chemin qui descend au **Grand Torii**. Les machiya s'y serrent en front continu, avec des étals qui débordent sur la rue.
8. **An 150 à 230, le Quartier du Moulin.** Sous la résurgence, la chute est assez forte pour une **roue à augets alimentée par-dessus**. Les artisans viennent s'installer autour, dans des ateliers avec cour : forge, potier, charpentier, vannier.
9. **An 180 à 260, le Creux de l'Étang.** Derrière la butte, l'eau dort dans une doline et se perd sous terre (la « perte »). Pêcheurs et tisserande s'y installent. La maison de thé est sur pilotis.
10. **De l'an 200 à aujourd'hui, Les Terrasses.** Les maisons récentes montent en lisière, sur des terrasses en arc tenues par des ishigaki moussus, avec potagers, bambous et pruniers.
    - Les chemins de **l'Aurore** (par le sud) et de **la Brèche** (vers la crique) sont nés des troupeaux et des pèlerins.
    - Le **chemin des Rizières** et le **Gué** sont nés des moissons.

**Ce qui en découle sur le plan :**
- Chaque quartier a sa couleur, son âge et sa densité :
  - le noyau est serré (ruelles de 2 à 3,2 m) ;
  - la Grand-Rue est en front continu ;
  - le Moulin est fait de cours ;
  - les Terrasses sont faites de grappes séparées par des jardins ;
  - la butte et l'étang sont presque vides.
- Les rues suivent les usages et les courbes de niveau : la Ruelle des Seaux va de l'eau aux champs, le sandō va au sanctuaire, le chemin des Rizières va aux champs.

## 2. Le site : comparaison et choix

Image : [`comparaison-sites.webp`](comparaison-sites.webp). Script : `node unreal/relief/capyville_comparaison_sites.cjs`.

Les chiffres sont calculés sur le relief d'origine Terrain v3, qui est figé, et sur les deux calques.

| Critère | (a) Plaine, plan v1 | (b) Éperon, plan v2 | Meilleur |
|---|---|---|---|
| Relief de l'emprise (écart entre les centiles 5 et 95) | 0,5 m, plat à 100 % | 34,6 m, dont 57 % en pente de 5 à 30 % (terrasses naturelles) | b |
| Niveaux lisibles | 1 (17,5 à 18,4 m) | 6 : place 21,85, parvis 24,1, terrasses 29–32, chemin haut 36,6, pagode 44,6, sanctuaire 46 | b |
| Vue de l'Aurore depuis la place | 21,8°, dégagée de 4,5°, à 2,4 km | 25,9°, dégagée de 4,7°, à 1,9 km | b |
| Belvédère W2 (−430, −570), soleil au cap 110 | village au cap 143, à 33° du soleil | village au cap 179, à 69° du soleil : lumière latérale, voir D2bis | **a** |
| Chute d'eau dans le village | 4,8 m, quais continus | 9,4 m : résurgence, cascades, roue à augets, étang de doline | b |
| Méandres (sinuosité max sur 60 m) ; part de quais | 1,14 ; 21 % des rives | 1,34 ; 15 % (noyau ancien seulement) | b |
| Chemin de l'Aurore | 738 m, dont 16 % au-dessus de 25 %, lacets à faire | 694 m en lacets, 1 % au-dessus de 25 % | b |
| Chemin de la Brèche (vers la crique) | 1 035 m | 619 m | b |
| Relief ajouté par le calque | 121 300 m³ | **18 200 m³**, 0 hors emprise : le village suit la pente au lieu de la raboter | b |
| Frame-test T1 | aucun ouvrage visible | aucun ouvrage visible (ligne de vue calculée) | égal |
| Coût | plan à refaire de toute façon | scripts 22, 23 et 24 à adapter (§9) ; départ du joueur et Aller-à déplacés | a |

**Choix : (b) l'Éperon.** Il gagne sur 9 critères sur 11. Il porte naturellement ce que le client demande : des terrasses, une butte sacrée, de l'eau vive, de l'histoire. Il demande 7 fois moins de relief rapporté.

La bande de 550 à 1 050 m demandée a été balayée. Presque tout y est à plus de 33 % de pente, tourné au nord, ou caché de l'Aurore. L'éperon en est le seul morceau qui « s'y prête ».

## 3. Images du client du 2026-12-02 : ce que j'en retiens

| Image | Ce que j'en retiens | Où sur le plan |
|---|---|---|
| 1. Plan en terrasses, vu de dessus | Terrasses concentriques autour d'une colline, sanctuaire au sommet, route principale sinueuse, grappes de maisons séparées par des jardins | Terrasses en arc autour du nez de l'éperon, sanctuaire à 46 m, haies et jardins entre les grappes (R6) |
| 2. Rue en escaliers à l'aube | Rue en escalier, ishigaki, petite arche de bois sur un ruisseau rocheux, rizières et brume | Escalier des Pruniers, Rue des Terrasses, Passerelle du Moulin, rizières en terrasses du Creux (U3) |
| 3. Rue des lanternes dans la brume | Rue à plusieurs niveaux, ruisseau dans un lit de roche le long de la rue, petits ponts | Promenade des Bains le long du torrent, Ruelle de la Vapeur (kakehi), rapides sous la résurgence |
| 4. Vue aérienne, rivière et pagode | Noyau au pied, quartier haut en terrasses, temple et pagode, rivière courbe avec plusieurs ponts en arche | C'est la composition d'ensemble du v2 |
| 5. Plaine, rivière et champs | Village de plaine, plus régulier, champs tout autour, rivière à arches | Seulement pour les champs : rizières et vergers autour (U3) ; la régularité, on la refuse |

Mon plan et ces images ont été comparés côte à côte. La planche reste privée et n'entre pas dans le dépôt.
- **Écart restant : la densité.** Les images montrent des villages plus serrés que nos 67 ouvrages répartis sur 14 ha. Je propose de la combler sans toucher au programme, avec des dépendances : remises, bûchers, petits kura, auvents, appentis. Elles seraient ajoutées au blockout. Question 4, au §11.

## 3 bis. Références du client du 2026-12-03

Les personnages de ces images sont des humains. Chez nous, ce sont des capybaras : hauteur de 1 m, marches de 0,15 m au plus.

| Référence | Ce que j'en retiens, sans copier | Où ça apparaît sur le plan |
|---|---|---|
| 1. Ruelle en escaliers | Village étagé à flanc de colline. Terrasses tenues par des pierres sèches moussues. Escaliers de pierre usés et irréguliers avec une rampe en bois. Maisons à des hauteurs différentes, avec balcons et avancées. Ruelle pavée courbe avec des flaques, qui monte vers des toits étagés dans la brume. **C'est la direction : la colline.** | Le site même (§2). Les 37 volées : `rampe` « bois, main courante à 0,55 m, côté vide » et `pierre` « usée, marches irrégulières, mousse aux joints ». Les 369 pans d'ishigaki. 10 ouvrages avec `avancees` (balcons, galerie sur poteaux de la forge, butai du haiden), calculées là où le sol tombe de plus de 1,2 m à 3 m du mur. Rues `flaques: true`. |
| 2. Rue marchande | Rue principale légèrement courbe, en pente douce. Bande de dalles au centre d'un chemin de terre mouillée, avec des flaques. Étals qui débordent devant les boutiques. Tonneaux, jarres et lanternes qui rythment la rue. Cerisiers et bambous entre les maisons. Grand escalier vers un repère au fond. | La **Grand-Rue du Torii** : `surface: terre-bande-dalles`, bande de 1,6 m. Courbe : tronçon droit de 31 m au plus. Pente ≤ 8 %. 8 **étals** qui débordent de 0,6 à 1,4 m, et 12 tonneaux, jarres ou lanternes sur pied (clé `mobilier`). Clôtures de bambou entre les maisons, cerisiers. **Point de vue `V_RueMarchande`** (−358,6 ; 147,6), cap 280, champ de 60° : la pagode, le toit du haiden et le haut des mille torii se voient au bout de la rue (ligne de vue calculée sur le relief et les volumes). C'est le point le plus bas de la Grand-Rue d'où ce cadrage tient. |
| 3. Intérieurs | Une maison, une échoppe de poterie, un restaurant de ramen avec comptoir et vapeur | Clé `interieur` des ouvrages, pastille ⌂ sur le plan. **Visitables :** maison de Capy (w1), maison de Mamie (honjin), échoppe du potier (e8), restaurant de ramen (w2, renommé « Restaurant de ramen et de soba »). **À confirmer :** maison de thé (chaya), sentō. Les intérieurs eux-mêmes viendront plus tard. |

## 4. Règles anti-uniformité : chiffres v1 contre v2

Script : `node unreal/relief/capyville_controle_plan.mjs`.
- Il applique les mêmes mesures, par la géométrie seule, au v1 (`capyville_blockout.json` et `relief_u2.png`) et au v2.
- Il écrit le détail dans `donnees/controle_plan.json`.
- Les pentes, les berges et les rues sont mesurées sur le **relief final**, calque compris.

| Règle | v1 rejeté | v2 | Cible |
|---|---|---|---|
| **R1** Plus long tronçon de rue droit (points à 0,5 m au plus de la corde) | 80 m (rue-levant), 9 rues sur 14 au-dessus de 38 m | **38 m** (ruelle des Seaux), toutes les autres ≤ 33 m | ≤ 38 m |
| **R1b** Rues qui suivent les courbes de niveau, hors escaliers et ponts : part à ≤ 8 % ; pente maximale | 0,96 ; 23 % | **0,95 ; 10 %** (21 m de dénivelé, 37 volées) | ≥ 0,85 ; ≤ 12,5 %, au-delà des marches |
| **R2** Largeurs : rues à largeur variable ; valeurs distinctes | 0 sur 14 ; 7 valeurs | **11 sur 11** ; 49 valeurs, de 2 à 6,8 m | toutes |
| **R2** Places : rectangularité (1 = rectangle) | 0,95 (octogone, 8 angles « droits ») | **0,78 et 0,76** (11 et 12 sommets) | ≤ 0,85 |
| **R3** Voisins à 8 m ou moins orientés à moins de 8° l'un de l'autre (modulo 90°), hors alignement voulu | 20 paires sur 57 | **0 sur 39** | 0 |
| **R4** Retraits sur rue : étendue (CV) ; part des angles dans les 2 classes de 5° dominantes | 1 à 5,4 m (0,70) ; 0,52 | 0,5 à 5,6 m (0,51) ; **0,25** | CV ≥ 0,5 ; ≤ 0,25 |
| **R5** Parcelles de Voronoï : étendue (CV) ; emprises distinctes | 0 à 1 426 m² (0,72), certaines d'aire nulle ; 22 | 9 à 1 287 m² (0,55) ; **37** | CV ≥ 0,4 |
| **R6** Grappes voisines séparées par une rue, l'eau ou un jardin ; et, hors rue, par un jardin, des bambous, un muret, un rocher ou un arbre | 0,69 ; **0,16** | **1,00 ; 1,00** | ≥ 0,9 ; ≥ 0,8 |
| **R7** Hauteurs d'égout distinctes ; combinaisons toit × étages ; plus longue suite de toits identiques le long d'une rue | 13 ; 8 ; 3 | 13 ; 8 ; **2** | suite ≤ 3 |
| **R8** Largeur du torrent : variation locale autour de sa tendance | −1 % à +2 % (canal) | **−19 % à +22 %** | ±10 à ±30 % |
| **R8** Pente des berges naturelles : min, médiane, max | 0,06 ; 0,29 ; 1,45 | 0,04 ; 0,12 ; 0,60 | variée |
| **R8** Rugosité du tracé des berges (écart au tracé lissé, gauche et droite) | 0,31 et 0,34 m | 0,44 et 0,40 m | ≥ 0,2 m |
| **R8** Plus long biseau régulier (même pente et même bord) | 16 m | **4 m** | ≤ 10 m |
| **R8** Sinuosité maximale sur 60 m ; part des rives en quai | 1,14 ; 0,21 | **1,34 ; 0,15** | méandres ; ≤ 0,25 |

**Deux règles sont appliquées par le générateur lui-même**, et donc tenues si on modifie le plan :
- **R3.** Un ouvrage trop parallèle à un voisin est tourné du plus petit angle qui suffit, de 3° à 18°. Son recul est corrigé pour qu'aucun coin ne morde la rue. Rotations faites : n5 −9°, v2 +3°, y2 −5°, ryokan-annexe +7°, w2 −3°, w3 +7°, w4 +7°, temizuya +9°, p1 +5°.
  - Alignements voulus : même rue, même côté, à moins de 20 m. Le haiden et le honden sont déclarés sur « l'axe du sanctuaire ».
- **R6.** Entre deux grappes voisines que rien ne sépare, le générateur pose un « entre-deux » selon le caractère du quartier :
  - Sources et Bains : haie de bambous ;
  - Grand-Rue : clôture de bambou tressé ;
  - Moulin : haie de théiers ;
  - Butte : tamagaki ;
  - Terrasses : muret de pierres sèches.
  
  Le tracé du séparateur a toujours un coude. Un arbre est ajouté si l'écart dépasse 6 m. Il y a 15 entre-deux, listés dans `controles.entre_deux_regle_R6`.

Le v1 fait mieux sur deux CV (retraits 0,70, parcelles 0,72). Mais ses retraits variaient sur une grille (R4, part 0,52), et certaines de ses parcelles étaient d'aire nulle. Le v2 tient toutes les cibles.

## 5. Berges naturelles et ponts

Le torrent Yuzawa mesure 348 m, de 28,4 m (résurgence) à 16,0 m (les Bouches).

Il change de genre de l'amont vers l'aval :
- vasque de la résurgence ;
- cascades ;
- rapides (largeur de 3,5 à 6,2 m) ;
- **quais du noyau ancien**, et là seulement (5,5 à 8,2 m) ;
- berges naturelles (6,3 à 9,8 m) ;
- méandres de plaine (5,9 à 9,2 m) ;
- roselière (9,2 à 10,4 m) ;
- les Bouches, où l'eau se perd.

Le torrent s'élargit vers l'aval comme une vraie rivière. Autour de cette tendance, sa largeur respire de −19 % à +22 %.

| Berge | Où | Chiffres |
|---|---|---|
| Quai de pierre (ishigaki irrégulier, marches à l'eau, mousse, pans courbes) | Noyau ancien seulement, entre le Pont de Pierre et la Promenade des Bains | 96 m de murs (15 % des rives). Bord ondulé de ±0,18 m. 3 escaliers d'eau. |
| Pente douce (`pente:p`) | Rapides et tronçon naturel | p de 0,18 à 0,55 |
| Plage de galets (`plage:p`) | Intérieur des méandres | p de 0,08 à 0,10 |
| Rochers | Sous la résurgence | p de 0,7 |
| Roseaux (`roseaux:p`) | Plaine, roselière | p de 0,07 à 0,12 |

Dans le calque, chaque berge naturelle a un bord ondulé de ±0,45 m (±0,6 m pour les rochers). Résultat :
- rugosité de 0,40 à 0,44 m ;
- pentes mesurées de 0,04 à 0,60 (médiane 0,12) ;
- aucun biseau régulier de plus de 4 m.

| Pont | Type | Largeur | Rôle |
|---|---|---|---|
| Pont des Lanternes | arche de bois | 2,6 m | relie la place à la Grand-Rue ; vue W3 depuis sa culée ouest |
| Pont de Pierre des Fondateurs | arche de pierre | 3,2 m | le plus vieux : la place → la Rue du Moulin |
| Pont de la Vapeur | pont-route en bois | 4,2 m | Promenade des Bains → jardin du Grand Ryokan |
| Pont du Bain | arche de bois | 2,2 m | rotenburo → rizières |
| Passerelle du Moulin | planches | 1,6 m | raccourci de la Source au moulin, sous les embruns |
| Dalle du Saut | dalle de pierre | 1,8 m | au-dessus de la cascade de la Résurgence ; plongeon dans la vasque |
| Gué des Rizières | pierres de gué | 1,2 m | noyé 20 min après la pluie |
| Pont Vermillon | taikobashi | 2,2 m | vers l'îlot et son torii ; cercle de lune |
| Planches aux iris | zigzag | 1,2 m | « les mauvais esprits ne savent pas tourner » |
| Passerelle des Brumes | cordes | 1,4 m | au-dessus de la cascade du Dragon |

## 6. Le programme sur le plan

Les 8 habitants sont en gras.

| Quartier (âge, densité) | Ouvrages |
|---|---|
| **Noyau des Sources** (an 0 à 60, forte) | Puits des Fondateurs ; bain de pieds (ashiyu) ; maison de thé du Cerisier ⌂? ; **maison de Mamie Capy (honjin)** ⌂, balcons ; 3 yatai (patates douces, masques, œufs cuits à la source) ; **maison de Momo** (gardienne des sources), balcons ; **chapellerie de Basile** ; maison du lettré ; maison aux pruniers ; maison des porteurs d'eau ; grenier des Sources (kura) ; studio du photographe ; maison de la sage-femme ; maison du baigneur. Également : Source-Mère, yubatake (7 canaux en escalier), Grand Cerisier (13 m, sur béquilles). |
| **Butte sacrée** (an 1, très faible) | Haiden, avec butai sur pilotis ; honden (avec tamagaki) ; temizuya ; shōrō ; pagode aux cinq toits ; **maison de Gorō** (veilleur), balcon. On y monte par le sandō et l'escalier aux mille torii, jusqu'à 46 m. |
| **Rive des Bains** (an 60 à 140, moyenne) | Sentō ⌂? ; petit ryokan Momiji ; boutique de serviettes et de savons ; maison du masseur ; datsuijo ; auvent du rotenburo ; Grand Ryokan Yuzu-no-Yado (3 niveaux) ; pavillon du jardin ; Ryokan du Torrent. Rotenburo : plancher à 18,5 m, eau à 17,9 m, banquette à −0,45 m, fosse à −0,75 m. |
| **Grand-Rue du Torii** (an 120 à 200, front continu) | **Confiserie de Fumi (manjū)** ; échoppe des lanternes ; marchand de yuzus ; jouets en bois ; grenier blanc ; maison aux glycines ; **maison de Capy (départ)** ⌂ ; restaurant de ramen et de soba ⌂ ; dango ; parapluies ; herboristerie ; maison du gardien du torii. 8 étals. |
| **Quartier du Moulin** (an 150 à 230, en cours) | **Moulin de Tanzō** (roue à augets de 5,5 m, bief depuis la vasque) ; forge, avec galerie sur poteaux ; charpentier ; grenier à riz ; vannier ; maison de la lisière sud ; **échoppe du potier** ⌂ ; maison aux kakis ; teinturier ; sabotier. |
| **Les Terrasses** (an 200 à aujourd'hui, en grappes) | Calligraphe ; bonsaïs ; sonneur de flûte ; glycines blanches ; cueilleur de thé ; jumeaux ; conteuse ; apiculteur ; maison neuve de la lisière. Il y a 6 terrasses en arc, de 24,5 à 36,6 m. |
| **Creux de l'Étang** (an 180 à 260, très faible) | Maison de thé sur pilotis ; **maison de Nina** (pêcheuse) ; tisserande ; vieux pêcheur. Étang aux koï (eau à 31,5 m, contour réel de la doline), îlot et son torii, perte. |
| Portes | **Grand Torii** (arrivée de la plaine) ; **Porte de la Brèche, gardée par Sora** ; Porte de l'Aurore ; Porte du Nord. |
| Belvédère | Pavillon du belvédère W2 à (−430, −570), en attente de D2bis (§8). |
| Chemins de sortie | Chemin de l'Aurore : 694 m en lacets, +85 m. Chemin de la Brèche, vers la crique : 619 m. Chemin du Nord, vers la plaine : 182 m. Sentier de la Source, vers la cascade du Dragon : 246 m, avec des marches de pierre au-delà de 25 %. |
| Champs (plantés en U3) | Rizières de la plaine et du nord ; rizières en terrasses du Creux ; verger de yuzus ; potagers du Moulin, de Capy, des Terrasses et de la Rue Haute ; pré de Sora. |

⌂ : intérieur visitable. ⌂? : intérieur à confirmer.

## 7. Échelle du capybara

Un capybara mesure 1 m de haut.

| Élément | Valeur dans le plan |
|---|---|
| Marches | 300 marches de **0,15 m** au plus. Giron ≥ 0,30 m. Palier de 1,2 m toutes les 12 marches. |
| Largeur des volées | ≥ 1,3 m |
| Rampe | 0,55 m, sous la limite de rambarde de 0,60 m |
| Ruelles | ≥ 1,9 m |
| Grand-Rue | de 4,6 à 7 m |
| Pente des rues hors escaliers | ≤ 10 %. 95 % du linéaire est à ≤ 8 %. |
| Étals | 0,80 m de haut, la hauteur d'un comptoir |
| Rotenburo | banquette à −0,45 m |

## 8. Les vues

- **W2, à décider (D2bis).** Depuis (−430, −570), on voit le village v2 au cap 179, avec le soleil du matin au cap 110 : lumière latérale. Deux possibilités :
  - garder W2 : lumière rasante sur les toits étagés, la pagode en silhouette ;
  - ajouter le **Belvédère de la Brèche** (−1000, 92, à 72 m), avec le soleil dans le dos, mais le noyau y est caché par le nez de l'éperon.
  
  **Ma proposition :** garder W2 et ajouter `V_RueMarchande`.
- **`V_RueMarchande`**, nouvelle vue (référence 2) : la pagode et le sanctuaire au bout de la Grand-Rue.
- **T1, frame-test :** aucun ouvrage visible, ligne de vue calculée.
- **Autres vues cadrées dans les données :** V_Depart, V_Aurore, V_GrandRue, V_PontLanternes, W3, W4, V_Pagode, V_Etang, V_AreteRetour, et les vues U2_* pour les captures.

## 9. Données pour Unreal : ce qui change dans le format

`unreal/donnees/capyville_plan_v2.json` garde **toutes les clés du v1**. Le poste Unreal n'a donc qu'à relancer, mais 22, 23 et 24 doivent d'abord apprendre les nouveautés listées ci-dessous.

Commande :

```
node unreal/relief/capyville_plan_v2.mjs --installer
```

`--installer` copie le JSON et le calque sur les noms fixes que lisent 22, 23 et 24 : `capyville_blockout.json`, `relief_u2.png`, `relief_u2_info.json`. **Pas encore lancé.**

Après l'installation, l'ordre de reconstruction est 22 → 23 → 24, comme dans ETAT-U2.

**Clés nouvelles :**
- `rues` :
  - `pts` et `largeurs` tous les 2 m ;
  - `profil` des hauteurs ;
  - `surface`, `bande_dalles`, `flaques`, `bord`, `lumiere`.
- `places` : polygones avec cote. `place` reste là pour la compatibilité, avec des demi-tailles à 0.
- `terrasses` : polygones avec cote et bord (ishigaki ou talus).
- `murets` : segments avec `genre` (haie-bambou, haie-theiers, cloture-bambou, tamagaki, muret-pierre, haie-basse).
- `zones`, `rochers`, `arbres`, `arbres_epars` (la graine de la passe végétation).
- `mobilier` (étals, tonneaux, jarres, lanternes sur pied).
- `quartiers`, `chemins` (tracés en lacets).
- `ouvrages[].interieur`, `avancees`, `alignement`, `s_rue`.
- `escaliers[].rampe` et `pierre`.
- `cascade_dragon`, `torrent[].berge_g` et `berge_d`.

**Patches à faire, en dur dans le v1 :**

| Script | Ce qui est en dur | Ce qu'il doit lire à la place |
|---|---|---|
| 22_relief_capyville.py | `relief_u2.png` et `relief_u2_info.json` | inchangé si l'on passe `--installer` |
| 23_blockout_capyville.py | boîtes de la place en (0, 0) | `places[].poly` |
| | trous de la barrière du yubatake en x 44,1 et 45,9, canaux en x 36,5 | `relief.yubatake.canaux`, `escalier_x` |
| | bief du moulin à 16,75–17,15 m, lacet 90 | `relief.roue.bief` |
| | palier du rotenburo à 16,8 m, déversoir à 16,0–17,45 m | `relief.rotenburo` et `relief.roue.deversoir_rotenburo` |
| | poteaux du tunnel en x ±1,55 (escalier nord-sud supposé) | `tunnel[].lacet` |
| | rien pour les murets, les terrasses, le mobilier et les avancées | à ajouter, en blocs simples |
| 24_eau_capyville.py | étang en ellipse ; grille de la perte à 12,2 m | `relief.etang.contour`, `relief.perte.fond` |
| capyville_controle.mjs | rayon de 318 m autour de l'origine | `relief.emprise_poly` |

## 10. Jusqu'au bout : chaque élément a une fonction

| Élément | Fonction (jeu, histoire) | Détail poussé jusqu'au bout | Gate chiffrée |
|---|---|---|---|
| Grand-Rue du Torii | Arrivée et marché ; le joueur part de chez Capy | Bande de dalles sur terre mouillée, flaques, 8 étals qui débordent, tonneaux et jarres, clôtures de bambou, cerisiers ; la pagode se voit au bout | Tronçon droit ≤ 31 m ; pente ≤ 8 % ; `V_RueMarchande` : pagode et haiden vus |
| Ruelle des Seaux | Premier chemin de l'histoire : de l'eau aux champs | Largeur de 2 à 3,2 m, mousse, andon | Tronçon droit ≤ 38 m |
| Escaliers | Relient les niveaux et rythment la montée | Pierre usée et irrégulière, mousse aux joints, rampe de bois côté vide, paliers | Contremarche ≤ 0,15 m ; palier toutes les 12 marches |
| Terrasses et ishigaki | Lisent l'âge du quartier et portent les maisons récentes | Bord extérieur ondulé de ±1,2 m, épaisseur du mur proportionnelle à sa hauteur | 369 pans ; aucun bord droit |
| Quais | Le noyau ancien puise l'eau | Pierres sèches, marches à l'eau, mousse, pans courbes | 15 % des rives seulement |
| Berges naturelles | Méandres, jeux d'eau, plongeons | Galets à l'intérieur des courbes, roseaux, rochers sous la résurgence | Rugosité ≥ 0,4 m ; biseau ≤ 4 m ; largeur de −19 à +22 % |
| 10 ponts | Chacun a son histoire et son passage | 8 types, du gué au taikobashi | Aucun pont pareil à son voisin |
| Entre-deux | Séparent les grappes (images 1 et 2 du client) | Genre selon le quartier, coude dans le tracé, arbre si l'écart dépasse 6 m | R6 = 1,00 |
| Balcons et galeries | Maisons posées sur la pente (référence 1) | Calculés là où le sol tombe de plus de 1,2 m ; galerie sur poteaux au-delà de 3 m ; butai pour le haiden | 10 ouvrages |
| Intérieurs | Maison, poterie, ramen (référence 3) | Marqués seulement, à faire plus tard | 4 visitables, 2 à confirmer |
| Moulin | Quête de Tanzō ; l'eau au travail | Roue à augets alimentée par-dessus, bief en bois qui fuit, canal de fuite | Bief à 28,05 m, axe de la roue à 24,95 m, fosse à 21,8 m |
| Étang de doline | Lore : aucune rivière ne quitte la couronne | Perte en entonnoir, îlot et son torii, pont vermillon, planches aux iris | Eau à 31,5 m ; fond à 29,5 m |
| Yubatake | Vapeur visible de loin, repère olfactif | Creusé dans la pente, 7 canaux en escalier | Tête à 30,2 m, pied à 26,6 m |
| Chemin de l'Aurore | Vers l'arête et le départ du sentier U1 | Lacets calculés sur le relief | 694 m ; 1 % au-dessus de 25 % |

## 11. Questions au client

1. **Site :** valides-tu l'Éperon, à flanc de colline ? Tes références du 2026-12-03 vont dans ce sens.
2. **D2bis :** garder W2 (lumière latérale) et ajouter la vue de la rue marchande, ou ajouter le Belvédère de la Brèche ?
3. **Intérieurs :** maison de Capy, maison de Mamie, potier et ramen. Ajoute-t-on la maison de thé et le sentō ?
4. **Densité :** peut-on serrer davantage le noyau et la Grand-Rue avec des dépendances (remises, appentis, petits kura) en plus des 67 ouvrages du programme ?

## 12. Refaire tout

```
node unreal/relief/capyville_plan_v2.mjs          # plan v2 : JSON, calque, fond du plan (≈ 20 s)
node unreal/relief/capyville_controle_plan.mjs    # règles R1 à R8, v1 contre v2
node unreal/relief/capyville_plan_image.cjs       # plan-capyville.webp
node unreal/relief/capyville_comparaison_sites.cjs  # comparaison-sites.webp
```
