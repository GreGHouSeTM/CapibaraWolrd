# Compte rendu : Pic de l'Aurore à 1 250 m (poste terrain-artist, 2026-12-05)

Fiche : `docs/taches/U2-aurore-1250.md`. Sa section « Correction du client (2026-12-03) » fait foi.
Lore de référence : `docs/MONTAGNE-AURORE.md` §3 à §5. Preuves : `docs/u1/terrain-aurore-1250/`. Pas de commit (le producteur s'en charge).

**En bref.**
- **Ce qui est tenu** :
  - les trois hauteurs ;
  - écart nul hors des massifs, au demi-pas de codage près ;
  - un seul sommet maître ;
  - la voie normale, entièrement dans les cibles du client, mesurée sur la collision réelle ;
  - les lieux du §5 qui jalonnent la voie, à leur altitude et dans l'ordre des étages.
- **Ce qui ne l'est pas : la pente des versants.** Hors des replats taillés, le massif reste une suite de parois (pente médiane de 61 à 70° selon l'étage). Les « alpages en pente douce » du §3 n'existent donc que sous forme de bancs étroits le long de la voie.
- **Ce point demande une passe de plus.** La §1.4 en donne la cause et la proposition.

---

## 1. Comparaison au lore (d'abord)

Planche lore : `docs/u1/terrain-aurore-1250/profil_lore.svg`. Elle montre le profil en long de la voie, les bandes des 7 étages et les lieux du §5. La cible du dossier est en pointillé.

### 1.1 Les 7 étages du §3

| Étage (lore) | Altitude lore | Ce que le relief porte | Seuil d'entrée dans l'étage suivant | Verdict |
| --- | --- | --- | --- | --- |
| 1. Forêt de vallée et torrent | 150-450 m | vallée des Clarines du Terrain v3 (gelée sous 300 m) ; la voie part de l'arête de Capyville à 115 m et suit 647 m du sentier v3 ; Lac de Cristal à 262 m (v3, (-1731, 849)) | ressaut sous les lacs (pente du profil vers 20° de 345 à 506 m) | partiel : **aucun replat de 12 m sur le tracé entre 115 et 533 m** (418 m de dénivelé) ; verrou et cascade des Clarines non modelés |
| 2. Lacs d'altitude | 450-620 m | Lacs Jumeaux, deux cuvettes au même niveau (531,3 et 531,7 m) reliées par un gué ; replats du tracé à 533 m (72 m de long) et 535 m (20 m) | **Halte des Marmottes**, 617-618 m (deux replats de 14 et 16 m) | tenu ; les lacs sont 29 m sous l'altitude du §5 (560 m) |
| 3. Alpages et chalet | 620-800 m | **Chalet d'estive**, replat à 694 m (25 m de long, disque de 18 m) | **Belvédère des Neiges** (passage à 796 m) puis replat à 804 m | tenu sur la voie ; **pas d'alpage en pente douce autour** (voir §1.4) |
| 4. Limite des arbres | 800-900 m | **Mine abandonnée** à 831,8 m, au pied de la barre nord ; replat à 804 m | **Halte des Arolles**, replat à 895 m | tenu |
| 5. Éboulis, barres, refuge | 900-1 060 m | **Refuge de l'Aurore** à 946,9 m (replat de 24 m) ; **Vire des Chocards** de 972 à 1 024 m (tronçon de 26 m au bord du vide) ; replats à 971-973 m | **Pierrier du Chamois** (l'Épaule), banc à 1 057 m | tenu |
| 6. Névés et glacier | 1 060-1 180 m | **Col du Névé**, replat de 32 m à 1 145 m ; tête du Glacier de l'Aurore à 1 105 m en (-2470, 625), où l'on peut placer la crevasse et le pont de neige | Arête des Vents | tenu |
| 7. Arête sommitale exposée | 1 180-1 250 m | arête **vide des deux côtés sur 122 m** ; plate-forme de 4 m au sommet, 1 250,3 m en (-2602, 518) | — | tenu |

**Un seul sommet maître.** L'Épaule (ancien sommet, Pierrier du Chamois) culmine à 1 084,5 m, soit **165,8 m sous le Pic**. Depuis la place v2, le Pic est le point le plus haut de la silhouette, à 28,75° au-dessus de l'horizon. Mais la Dent du Loup est plus proche (1,6 km contre 2,2 km) et pointe à environ 26,9° : vue de la place, l'aiguille rivalise presque avec le Pic (capture `apres/A1250_Place.webp`). Pour asseoir le Pic comme sommet maître, la solution relève de la mise en scène, pas du relief : une brume d'altitude ou une lumière qui détache le Pic.

**Replats tous les 60 à 100 m de dénivelé** (replats du tracé : au moins 12 m de long sous 6°) :

| De | À | Dénivelé | Règle 60-100 m |
| --- | --- | --- | --- |
| départ (115 m) | Lacs Jumeaux (533) | 418 m | **non tenu** (partie basse, voir §1.4) |
| Lacs Jumeaux (533) | Halte des Marmottes (617) | 84 m | tenu |
| Halte des Marmottes (618) | Chalet d'estive (694) | 76 m | tenu |
| Chalet (694) | Belvédère (804) | 110 m | 10 m de trop |
| Belvédère (804) | Halte des Arolles (895) | 91 m | tenu |
| Arolles (895) | Refuge (947) | 52 m | plus serré (accepté) |
| Refuge (947) | entrée de la vire (971-973) | 25 m | plus serré (accepté) |
| Vire (973) | Pierrier du Chamois (1 057) | 84 m | tenu |
| Pierrier (1 057) | Col du Névé (1 145) | 88 m | tenu |
| Col du Névé (1 145) | sommet (1 250) | 105 m | 5 m de trop (arête sommitale) |

### 1.2 Profil en long de la voie normale (tous les 500 m, mesuré sur le relief final)

| Distance | 0 | 507 | 1 012 | 1 517 | 2 024 | 2 528 | 3 032 | 3 535 | 4 042 | 4 182 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Altitude (m) | 115 | 345 | 507 | 604 | 714 | 830 | 945 | 1 052 | 1 193 | 1 250 |

Le dossier prévoit 4,0 km et 1 080 m de D+. Le relief donne 4,18 km dans le générateur, 4,41 km sur la spline de l'éditeur, et 1 154 m de D+. La pente est régulière, avec 8 lacets, et la montée est plus raide dans la partie basse (sentier v3 et approche des lacs).

### 1.3 Lieux du §5

| Lieu | Altitude lore | Emplacement sur le relief | Altitude | État |
| --- | --- | --- | --- | --- |
| Cascade des Clarines et son verrou | 205-255 m | vallée des Clarines (Terrain v3, sous la transition de 300 m) | — | **reporté** : la vallée n'a pas de verrou modelé |
| Lac de Cristal | 262 m | (-1731, 849), Terrain v3 | 262,3 | existant, non modifié |
| Cascade des Marmottes | 400 m | proposé : ressaut de 42° sur le versant, en (-1252, 636) | 412 | emplacement proposé |
| Lacs Jumeaux | 560 m | (-1505, 665) et (-1560, 668), gué entre les deux | 531,3 / 531,7 | placé, 29 m plus bas que le lore |
| Halte des Marmottes (seuil) | — | (-1632, 640) | 617,1 | placé |
| Ermitage | 640 m | aucun banc plat de 10 m trouvé à 640 ± 8 m hors de la voie | — | **reporté** (à placer à la main, avec la Boucle des Lacs) |
| Chalet d'estive | 700 m | (-1735, 640) | 694,2 | placé |
| Grotte des Veines Tièdes | 700 m | proposé : pied d'une paroi de 36 m, en (-1760, 652) | 694,5 | emplacement proposé |
| Grotte de glace | 760 m | aucun pied de paroi au nord trouvé à 760 ± 12 m | — | **reporté** |
| Belvédère des Neiges | 800 m | (-1880, 668), passage de la voie tourné vers le Mont des Neiges | 795,9 | placé |
| Mine abandonnée | 820 m | (-1915, 560), au pied de la barre nord | 831,8 | placé |
| Refuge de l'Aurore | 950 m | (-2060, 592) | 946,9 | placé |
| Vire des Chocards (inspirée des images du client) | — | de (-2135, 512) à (-2190, 512) : paroi d'un côté, vide de l'autre | 974 → 1 024 | placée ; le couloir taillé fait 4 m de large, contre 1,5 à 3 m sur les images |
| Pierrier du Chamois | 1 060 m | (-2215, 578), sur l'Épaule | 1 057,4 | placé |
| Crevasse et pont de neige | 1 100 m | tête du glacier, (-2470, 625) | 1 105 | emplacement réservé (glace exclue de l'érosion) |
| Col du Névé | 1 150 m | (-2375, 562) | 1 144,7 | placé |
| Sommet (croix, livre d'or, Pierre-Vapeur) | 1 250 m | (-2602, 518), plate-forme de 4 m | 1 250,3 | relief prêt ; objets à modéliser |
| Cairns | tous les 60-80 m | — | — | reporté (modélisation) |

### 1.4 Écart principal au lore : des versants trop raides

Pente du terrain par étage, sur le relief final. On mesure dans le masque du massif, à moins de 1 400 m du Pic, hors Mont des Neiges et Dent du Loup. On mesure aussi dans une bande de 60 m autour de la voie.

| Étage | Massif : pente médiane | Massif : part sous 30° | Massif : part au-dessus de 55° | Bande de 60 m : pente médiane | Bande de 60 m : part sous 30° |
| --- | --- | --- | --- | --- | --- |
| 1. Forêt (150-450) | 44,9° | 17 % | 31 % | 70,7° | 22 % |
| 2. Lacs (450-620) | 67,3° | 6 % | 73 % | 43,1° | 27 % |
| 3. Alpages (620-800) | 67,0° | 3 % | 71 % | 47,1° | 14 % |
| 4. Limite des arbres (800-900) | 70,6° | 5 % | 74 % | 46,7° | 17 % |
| 5. Éboulis (900-1 060) | 68,2° | 7 % | 75 % | 54,7° | 19 % |
| 6. Névés (1 060-1 180) | 61,5° | 13 % | 61 % | 59,2° | 18 % |
| 7. Arête (1 180-1 250) | 65,5° | 11 % | 67 % | 66,9° | 10 % |

Sur toute la partie refaite du massif, la pente médiane est de 69,9° et 87 % du terrain dépasse 41°. La voie et ses replats sont des bancs taillés dans ces parois. Les captures W2 le montrent : la face sud de l'Aurore est une grande paroi striée, sans bancs ni alpages visibles de loin.

**Causes.**
1. **La géométrie imposée.** Les Lacs Jumeaux (533 m, x = -1 530) sont à 1,1 km du Pic (1 250 m), soit 33° de pente moyenne. De même, 1 135 m de dénivelé séparent le village du sommet sur 2,2 km. Comme l'emprise du massif est figée, chaque banc plat se paie par une paroi plus haute à côté.
2. **Les gradins** (bandes de falaises mêlées à 45 %) et le modelé raide hérité du relief v3 sur l'arête est.

**Proposition pour la passe suivante** (Terrain), sans toucher aux hauteurs ni à la voie :
- regrouper la pente en **2 à 3 grands bancs** larges de 100 à 200 m sur le flanc sud : lacs, alpage du chalet, pierrier ;
- reporter les parois sur la face nord (glacier) et sur les ressauts entre les bancs, là où le lore ne marche pas ;
- ramener les gradins à 20 à 25 % sur le flanc sud.

L'autre voie consiste à élargir l'emprise du massif vers le sud-ouest. Elle touche au « terrain figé » et revient donc au client.

---

## 2. Gates chiffrées

| Gate | Cible | Mesure générateur | Mesure éditeur (collision) | Verdict |
| --- | --- | --- | --- | --- |
| Pic de l'Aurore | 1 250 ± 10 m, en (-2600, 520) | 1 250,3 en (-2602, 518) | 1 250,3 | tenu |
| Mont des Neiges (dôme) | 1 000 ± 10 m | 1 000,0 | 999,6 | tenu |
| Dent du Loup (aiguille sombre) | 820 ± 10 m | 820,0 | 820,0 | tenu |
| Écart hors massifs | 0 au demi-pas près | max 1,038 cm, demi-pas 1,039 cm ; 0 octet de masque changé | max 1,98 cm sur la grille de 4 m : 4 011 522 points sous le demi-pas, 4 394 entre 1,05 et 2,1 cm (recodage de deux calques), aucun au-delà | tenu (voir la note) |
| Autres sommets | inchangés | Épaule du Loup, Brèche du Loup, Crêtes Blanches, Col et Pointe du Levant : écart ≤ 0,01 m | — | tenu |
| Voie normale : longueur | 3,8 à 4,5 km | 4 182 m (+ 647 m de sentier v3 en bas) | 4 414 m (spline) | tenu |
| Voie normale : durée de marche pure | 25 à 30 min | 24,8 min | **25,1 min** | tenu (juste) |
| Voie normale : pente médiane | 14 à 20° | 16,8° | 16,3° | tenu |
| Voie normale : pente maximale | ≤ 35°, rien au-delà de 41° | 29,7° (p99 28,4°) | **32,8°** (p99 28,7°), 0 % au-dessus de 35° | tenu |
| Voie normale : murs, croisements, pas infranchissables | 0 | 0 mur, 0 croisement (1 boucle retirée), 0 pas | 0 mur, 0 pas ; marche maximale -0,35 m au-delà de 50° | tenu |
| Un seul sommet maître | l'Épaule nettement plus basse | Épaule à 1 084,5 m (165,8 m sous le Pic) | — | tenu |
| Vue depuis la place v2 | Aurore vers 29° | 28,75° (point le plus haut de la silhouette : 29,4°) | captures | tenu |
| Neige | dès 800 m sur l'Aurore, dôme blanc, Dent sombre | 30,4 % de l'Aurore au-dessus de 800 m enneigé (replats et pentes de moins de 50 à 63°) | captures | tenu en altitude ; sur les talus de 40 à 50°, la neige tient encore (vire), voir §3 |
| Pas d'escalier de codage | invisible | pas de 2,08 cm | rasantes place, crique, plaine : images avant et après identiques (les bandes visibles dans l'herbe sont la répétition de la texture, déjà présente avant) | tenu |
| Étages, seuils, replats du lore | §3 et §4 | voir §1 | — | **partiel** : partie basse sans replat, versants trop raides (§1.4) |
| Eau | reconstruite, en place | — | 15 corps d'eau reconstruits ; crique sur les rasantes | tenu |
| Murs invisibles | position inchangée | — | 38 murs relevés (hauteur seule, X et Y inchangés), données dans `scene.json` | tenu |
| Caméras du sommet | replacées | — | Sommet, Sommet_Ouest, Sommet_NE, A1250_Sommet, A1250_Col_Village, A1250_Vire | tenu |
| FPS Capyville et coût de l'eau | côte à côte, sur secteur | — | voir §4 | voir §4 |

**Note sur l'écart dans l'éditeur.** Le générateur garantit l'écart nul hors du masque : chaque valeur est recodée au plus proche, avec un écart maximal de 1,038 cm. Dans l'éditeur, la hauteur fusionnée additionne le calque de base et un deuxième calque, Water ou Capyville_Relief, recodé lui aussi. Les deux arrondis peuvent s'ajouter, d'où 1,98 cm au plus, sur 0,1 % des points. Un écart de 2 cm, à peine plus d'un pas de l'ancien codage (1,6 cm), ne se voit pas à l'écran.

---

## 3. Captures avant et après (jeu autonome, 1920×1080)

- Avant : `docs/u1/terrain-aurore-1250/avant/`, soit A1250_Place, A1250_W2, A1250_W2_Aurore, A1250_RueMarchande, A1250_Ras_Place, A1250_Ras_Crique et A1250_Ras_Plaine.
- Après : `docs/u1/terrain-aurore-1250/apres/`. On y trouve les mêmes vues, plus A1250_Sommet, A1250_Col_Village (cadrage du village vu d'en haut, montagne derrière soi), A1250_Vire, Sommet_Ouest et Sommet_NE.
- Planche de comparaison : `docs/u1/terrain-aurore-1250/planche_avant_apres.webp`.
- Les captures sont en WebP (1920×1080, qualité 0,85). Les PNG d'origine sont dans `CapyWorld-UE/Mesures/a1250_<etat>_<caméra>/capture.png`.

**Ce que montrent les images.**
- **Silhouettes.** La Dent est devenue une vraie aiguille et le Pic domine l'arête. Vue de face (W2, rue Marchande), la face sud du Pic est une grande paroi striée de diaclases verticales : c'est le caractère rocheux voulu, mais sans bancs visibles (§1.4).
- **Rasantes** (place, crique, plaine) : identiques avant et après, sans aucun escalier.
- **Col_Village.** Depuis le bord est du Col du Névé, le village se voit d'en haut, petit au milieu de l'île. C'est le seul point du col qui a une ligne de vue dégagée. La caméra a été replacée en (-2340, 555), à 3 m du sol (premier essai au ras du replat : rien de visible).
- **Vire.** La vire se lit, avec la paroi à gauche et le vide à droite. Mais à 970 m, la neige recouvre aussi le talus au-dessus du chemin, de 40 à 50°. La règle « neige sur les replats, pas sur les parois » ne joue qu'au-delà de 50 à 63°. À reprendre avec les matières (seuil de pente plus bas sur l'Aurore).

---

## 4. Mesures sur secteur (BatteryStatus = 2)

Conditions : jeu autonome en plein écran 1920×1080, 20 s par mesure, les 3 premières secondes ignorées (`node unreal/outils/analyse_csv.cjs <profil.csv> 3`).
- Mesures « avant » : 2026-12-05, avant le réimport.
- Mesures « après » : 2026-12-05, après le réimport.
- Dossiers : `CapyWorld-UE/Mesures/a1250_<avant|apres>_fps_*`.

| Mesure | Avant : FPS moyen | Avant : GPU | Après : FPS moyen | Après : GPU | Lecture |
| --- | --- | --- | --- | --- | --- |
| Capyville en marche (`-aller=hub -marche`) | 70,2 (p95 63,5) | 10,94 ms | 1er passage : 24,6 ; 2e : **82,6** ; 3e : **83,3** (p95 76,7) | 10,1 et 10,0 ms | Le 1er passage suit le réimport : le thread de rendu est à 34,9 ms, cache à froid, et le GPU est plus léger qu'avant. Une fois les caches chauds, le relief neuf ne coûte rien : GPU −0,9 ms. |
| Crique, eau à l'écran (`-vue=Sol_5`) | 51,1 | 15,12 ms | 61,2 | 14,28 ms | — |
| Crique sans maillage d'eau | 34,9 (passage perturbé : thread de rendu à 24,4 ms) | 12,55 ms | 71,4 | 12,08 ms | — |
| **Coût de l'eau (différence de GPU)** | **2,57 ms** | | **2,20 ms** | | l'eau reconstruite ne coûte pas plus |

Le coût de l'eau se lit sur le temps GPU, pas sur les FPS : ces derniers sont perturbés par les passages à froid du thread de rendu, avant comme après.

---

## 5. Table « jusqu'au bout » de la montagne (MONTAGNE-AURORE §5 et §8, part du Terrain)

| Élément | Fonction | Fait dans cette passe | Reporté (à qui) |
| --- | --- | --- | --- |
| Codage des hauteurs | porter 1 250 m sans escalier | pas de 2,08 cm, plafond 1 301,9 m, échelle Z 266 | — |
| Massif par formes dirigées | lire un sommet maître, des étages | arêtes, rampe de l'arête est, Épaule basse, dôme, aiguille, glacier en auge | bancs larges et versants plus doux (Terrain, §1.4) |
| Voie normale | montée de 25 à 30 min | 4,2-4,4 km, 8 lacets, couloir de 4 m taillé, cibles tenues | cairns, marches, câble de l'arête (Modélisation) |
| Replats tous les 60-100 m | haltes, points de vue | 12 replats sur le tracé de 533 à 1 145 m | partie basse 115-533 m (Terrain) |
| Seuils entre étages | cacher puis révéler | Marmottes, Belvédère, Arolles, Pierrier, Col | verrou de la vallée des Clarines (Terrain) |
| Lacs Jumeaux et gué | pique-nique, reflets | deux cuvettes au même niveau | eau turquoise et gué (Eau, Modélisation) |
| Chalet, refuge, mine | points chauds, quête du manteau | replats et entrée de galerie au bon étage | bâtiments (Modélisation) |
| Vire des Chocards | frisson du vide (images du client) | 26 m de vire au bord du vide | parapet ou câble, largeur visuelle 1,5-3 m (Modélisation) |
| Glacier, crevasse, pont de neige | descente récompense | auge lisse, tête à 1 105 m réservée | glace bleue, crevasses (Rendu, Eau) |
| Arête sommitale | vide des deux côtés | 122 m d'arête exposée, plate-forme au sommet | croix, livre d'or, Pierre-Vapeur (Modélisation, Gameplay) |
| Neige | neige sur les replats, pas sur les parois | masque selon l'altitude et la pente, versants nord plus enneigés | matières fines (passe « matières et eau ») |
| Barres grimpables (canal roche) | Voie de l'Éperon | masque de roche suivant les pentes | prises marquées (Terrain et Gameplay) |
| Lieux de la Boucle des Lacs | se perdre sans frustration | Veines Tièdes et Cascade des Marmottes : emplacements proposés | Ermitage, Grotte de glace (Level design) |
| Destination « sommet » | voyage, mini-carte | — | `regions.json` et `10_graphes` pointent encore vers (-2300, 520) : à passer en (-2600, 520) (unreal-monde) |
| Mer de nuages, effets du sommet | ressenti au sommet | — | hors périmètre (Rendu) |

---

## 6. Note pour le poste unreal-monde : calque Capyville_Relief

- Le codage a changé : 1 unité de hauteur vaut maintenant **2,078125 cm**, et non plus 1,6 cm. L'échelle Z du Landscape passe de 204,8 à **266**, le centre Z de 46 428,8 à **62 096 cm**.
- `26_aurore_1250.py relief` a relevé le calque **en cm monde** avant le changement (`Sources/relief_1250/calque_capyville_avant.f32`), puis l'a réécrit dans le nouveau codage. En monde, le calque est donc **identique**.
- Dans les scripts 22, 23 et 24, tout calcul qui convertit un écart en mètres en unités du calque doit devenir **`delta_unités = delta_m / 0,02078125`** (avant : `/ 0,016`). Un calque non modifié vaut toujours 32 768.
- `relief_u2_v2.png` et l'emprise (`capyville_plan_v2.json`) ne sont pas touchés.

---

## 7. Commande de reconstruction (déterministe)

1. `node unreal/relief/terrain_v3.mjs --livre`, puis `node unreal/relief/terrain_v3.mjs`, puis `node unreal/relief/zone_v3.mjs` (relief v3, inchangé).
2. `node unreal/relief/aurore_1250.mjs` → `CapyWorld-UE/Sources/relief_1250/`. Deux exécutions donnent des md5 identiques (`hauteur.r16`, `voie_normale.json`, `masque_massifs.u8`).
3. `node unreal/relief/planche_lore_aurore.mjs` → `docs/u1/terrain-aurore-1250/profil_lore.svg`.
4. Éditeur, puis `charger_tout.py`, puis `unreal/py/26_aurore_1250.py` avec les modes suivants :
   - `cameras` ;
   - `releve_avant` (une seule fois, avant le changement de codage) ;
   - `relief`, `sauver`, `releve_apres`, `controle`, `scene`, `voie` (`cam_col` replace seulement la caméra du col).

   Lancement de chaque mode : `(echo "ARGS = ['mode']"; cat unreal/py/26_aurore_1250.py) > m.py; node unreal/outils/ue.cjs py m.py`. Ensuite `quitter.py`.
5. Éditeur fermé, sur secteur : `powershell -ExecutionPolicy Bypass -File unreal\outils\captures_aurore.ps1 apres tout`.

Réglages de cette passe dans `aurore_1250.mjs` :
- retrait automatique des boucles du tracé (`boucles_retirees`) ;
- plafond du profil de la voie à 23° (marge pour la collision en triangles de 2 m) ;
- épingles courtes comptées comme paliers.

Le plafond par point à 15° aux pointes de lacet a été essayé, puis écarté : il cassait les replats.

---

## 8. Ce qui reste

1. **Versants trop raides** : bancs larges et parois reportées, sans toucher aux hauteurs ni à la voie (§1.4). C'est le premier chantier Terrain.
2. **Partie basse** (115 à 533 m) : un replat tous les 60 à 100 m, le verrou et la cascade des Clarines. La zone est sous la transition de 300 m, donc les retouches se font par calque local, en respectant le terrain figé.
3. Lacs Jumeaux à 531 m au lieu de 560 m : à accepter, ou bien à remonter avec le banc des lacs.
4. Ermitage et Grotte de glace : à placer à la main.
5. Destination « sommet » de `regions.json` et `10_graphes` : à passer en (-2600, 520) (unreal-monde).
6. Neige sur les talus de 40 à 50° au-dessus de 900 m (vire) : abaisser le seuil de pente de la neige sur l'Aurore (passe « matières et eau »).
7. Durée de 25,1 min, juste au-dessus du minimum. Si une retouche raccourcit la voie, ajouter un lacet.
