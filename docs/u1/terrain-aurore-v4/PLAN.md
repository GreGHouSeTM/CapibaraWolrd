# Terrain v4 de la zone de l'Aurore : plan 2D (à valider par le client)

Option C du 2026-12-05. **Plan seulement** : rien n'a changé dans Unreal. Générateur déterministe : `node unreal/relief/aurore_v4_plan.mjs` (18 s). Chiffres : `donnees/gates_v4.json`.

## En bref
- **La Vallée de la Brèche** glisse de 125 à 220 m vers le nord. Le col (Brèche du Loup) ne bouge pas.
- **La Vallée des Clarines** glisse de 150 à 300 m vers le sud. On y trouve, d'amont en aval :
  - un vrai **Lac de Cristal** à 262 m ;
  - son **verrou** et la **Cascade des Clarines**, un ruban de 50 m (de 257 à 205 m) ;
  - le hameau des Clarines (170 m) ;
  - une gorge, puis la plaine.
  - Aujourd'hui, ce lac n'existe pas dans le relief : à son point noté, le sol est à 138 m.
- **L'arête est** devient un massif à dos large :
  - un versant sud à gradins, avec 7 replats : Lacs Jumeaux, Ermitage, Alpage du Chalet, Belvédère, Arolles, Refuge, Pierrier ;
  - un versant nord à éperons.
- **Le Pic se lit en pyramide depuis la place du village.**
  - En passe 1, l'arête est le cachait : son point le plus haut dépassait le Pic de 0,3°.
  - L'arête est est donc baissée de 60 à 160 m, pour rester sous la ligne de visée.
  - Du coup, le haut de la voie passe par le sud et l'ouest du Pic : Pierrier, Vire des Chocards, Brèche du Chamois sur l'arête sud, pont de neige sur la tête du glacier, Col du Névé sur l'arête ouest, puis Arête des Vents.

## Images
- `carte_avant_apres.webp` (à gauche avant, à droite après ; 1 px = 2,5 m, nord en haut, grille de 250 m, courbes tous les 50 m, en gras tous les 250 m). Légende :
  - rouge fin : zone v4 ;
  - bleu : fonds des vallées et rivière ;
  - taches bleues : lacs ;
  - ellipses vertes : replats ;
  - jaune : voie normale ;
  - carrés rouges : lieux ;
  - carrés noirs : sommets.
- `vue_place_avant_apres.webp` : vue depuis la place du Grand Cerisier, regard vers l'ouest. En haut avant, en bas après. On voit le Pic, puis la Dent à droite.

## Gates prévues (avant → après)

| Gate | Avant (passe 1) | Après (plan v4) | Tenue ? |
| --- | --- | --- | --- |
| Écart hors zone v4 et dans le village v2 (35 741 sommets) | — | **0 m** ; zone à 365 m du village | oui |
| Hauteurs | 1 250 / 1 000 / 820 m | 1 250 / 1 000 / **810 m** (Dent baissée de 10 m) | oui |
| Pic le plus haut vu de la place | non (−0,2°) | oui : +1,6° sur le reste ; chute de 2,2° à gauche et 1,6° à droite à 3° ; Dent 2,2° plus bas | **oui** |
| Largeur des versants (nord / sud) au milieu, x = −1 665 | 204 / 296 m, à 67° / 60° | 424 / 532 m, à 43° / 38° | oui |
| Largeur des versants (nord / sud) à x = −1 935 | 352 / 280 m, à 57° / 67° | 584 / 356 m, à 36° / 53° | oui |
| Part sous 30°, étages 2 et 3 (seuil 35 %) | 6 % et 3 % | **18 % et 11 %** | **non** |
| Voie normale : 3,8 à 4,5 km, médiane 14 à 20°, max 35°, 25 à 30 min | 4,2 km ; 16,8° ; 29,7° ; 24,8 min | **5,9 km** ; 13,8° ; **55,9°** ; **33 min** ; 0 mur traversé | **non** |
| Face raide continue vue du village (au plus 150 m) | 236 m | **218 m** (face sud de la Dent, au-dessus de la Brèche) | **non** |
| Sortie village → Brèche → col → crique | 4,2 km, point haut 545 m, pente médiane 15°, max 20° | le calcul ne trouve pas de chemin (le haut de la Brèche, sous le col, est trop raide) | **non** |

Ce qui reste à faire avant validation, au même générateur :
- tracer la voie plus court : le balcon des Clarines fait un détour de 1,5 km par 460 m d'altitude ;
- adoucir le haut de la Brèche sous le col ;
- élargir les replats des étages 2 et 3 ;
- découper la face sud de la Dent par deux couloirs.

## Conséquences à annoncer
- **Emprise de la zone v4** : de x = −2 965 à −955, de z = −360 à 1 640. Elle couvre :
  - la Brèche et la Dent ;
  - l'arête est ;
  - les faces est et sud du Pic, la tête du glacier ;
  - la haute vallée des Clarines, le bas du Vallon de l'Aurore, la plaine des Clarines.
- **Murs invisibles** (zone ouverte) :
  - l'arête est prolongée jusqu'au Pic et au Col du Névé ;
  - deux capsules sont ajoutées au sud : le balcon et le Lac de Cristal ;
  - il faut régénérer `zone_murs.json`.
- **Eau** :
  - la rivière des Clarines est retracée du lac jusqu'à (−1 000, 1 550), et son ancien lit est comblé ;
  - trois lacs sont ajoutés : Lac de Cristal à 262 m, et les deux Lacs Jumeaux ;
  - la cascade fait 50 m.
- **Points de vue validés** : ils sont à recapturer.
  - W2 : quasi inchangé (−0,6°).
  - V_RueMarchande : l'horizon bouge jusqu'à 5° vers le cap 266, à l'endroit où l'arête est baissée.
  - Frame-test T1 : l'horizon bouge jusqu'à 4,5°.
- **Régions voisines** :
  - la tête du glacier passe à l'ouest de l'arête sud ;
  - le pied nord-est du Mont des Neiges est taillé par la nouvelle vallée ;
  - le sommet de la Dent est baissé de 10 m ;
  - la vallée du Loup et la crique ne changent pas.
- **Lore** :
  - la Mine est placée en cul-de-sac (§4), plus sur la voie ;
  - les altitudes du Refuge et du Col du Névé sont tenues, mais leur place change.
- Neige et textures : hors périmètre. Elles sont seulement esquissées dans les vues.

## Questions au client
1. Valides-tu le principe : **le Pic en pyramide vue du village**, avec l'arête est plus basse et le haut de la voie qui tourne par le sud et l'ouest du Pic (Vire, Brèche du Chamois, glacier, Col du Névé, Arête des Vents) ?
2. Le Lac de Cristal se trouve au fond de la vallée. La voie y descend par un balcon en forêt, comme le dit le lore (« Clarines → Lac de Cristal »). **Est-ce que tu veux garder ce détour, ou faire du lac une variante ?** Sans le détour, la voie revient vers 4,3 km.
3. Avec la place dont on dispose, les étages 2 et 3 n'atteignent que 18 et 11 % sous 30°, alors que l'objectif est 35 %. Pour l'atteindre, il faut soit des replats plus grands, avec des barres plus raides entre eux, soit écarter encore les Clarines vers le sud, à travers la plaine. **Laquelle de ces deux solutions préfères-tu ?**
