# Fiche U2a « Le héros » : le capybara jouable (demandée par le client le 2026-11-30)

## Objectif (une phrase)
Créer le capybara héros du jeu, entre réaliste et cartoon. Il se déplace en bipède ou à quatre pattes, sa fourrure réagit à l'eau, à la neige et au sable, et on l'habille avec l'équipement trouvé. On le livre avant Capyville, parce que sa taille fixe celle du village.

## Ce que veut le client (ses mots, résumés)
- **Style** : entre réaliste et cartoon. Fourrure crédible, proportions attachantes, regard expressif. Public : une enfant de 9-12 ans.
- **Au départ, le capybara ne porte AUCUN équipement** : il est nu, seulement avec sa fourrure. Tout équipement (vêtements, chapeaux, lunettes…) se débloque au fil des missions et des explorations. Le design de base est donc jugé sans aucun accessoire.
- **Références** du client dans `docs/references/prive/capybara-heros-2026-11-30/` (hors dépôt, on ne copie aucun de ces designs) :
  1. l'expression douce et maligne, la fourrure dense et chaude (les lunettes et l'écharpe montrent seulement le genre d'équipement à débloquer) ;
  2. sweat à capuche, pantalon, baskets : une silhouette debout, les vêtements portés comme un enfant ;
  3. face « peluche réaliste » : de grands yeux brillants, la fourrure qui s'éclaircit sur le museau et le ventre ;
  4. combinaison, casque audio, petit oiseau sur la tête : l'équipement est un vrai volume, qui épouse le corps.
- **Deux postures** :
  - **bipède** pour marcher, conduire et se battre ;
  - **quatre pattes** pour courir et nager.
  - On passe de l'une à l'autre par une transition animée, jamais par un saut d'image.
- **Fourrure réactive** :
  - **mouillée** après l'eau ou la pluie : plus sombre, en mèches collées, plus luisante, puis elle sèche peu à peu ;
  - **flocons collés** quand il neige ;
  - **sable** dans le désert ;
  - chaque état se dépose et s'en va progressivement.
- **Personnalisation** avec l'équipement trouvé en jeu : vêtements, chapeaux, lunettes, écharpes, sacs, chaussures…

## Postes
- `personnages-animation` : modèle, rig, animations, équipement (Blender, avec les skills `blender-*`).
- `unreal-monde` : intégration dans Unreal (fourrure, matériaux d'état, caméra, emplacements d'équipement, transitions).
- `directeur-artistique` : valide le design avant le modelage final. `qa-testeur` : valide avant l'intégration.

## Comment
1. **Le design d'abord** :
   - planche de 3 propositions originales, **toutes sans équipement** (face, profil, trois-quarts, debout et à quatre pattes), nourries des références sans en copier aucune ;
   - **le client choisit**, puis le DA valide les proportions ;
   - la hauteur bipède et la hauteur à quatre pattes sont chiffrées, et deviennent les cotes de Capyville (portes, marches, rambardes, caméra).
2. **Le modèle** (Blender 5.3) : modelage et sculpture, retopologie pour l'animation, UV, textures. **`blender-asset-qa` obligatoire.**
3. **La fourrure** :
   - groom Unreal (mèches) pour les plans proches, cartes ou coques de fourrure pour les LODs ;
   - on choisit la technique par une mesure côte à côte sur la RTX 5060 (8 Go), jamais au jugé.
4. **Le rig et les animations** (rig de jeu compatible avec Unreal) :
   - bipède : repos, marche, course courte, saut, attaque, coup reçu, conduite assise ;
   - quatre pattes : marche, course, saut, nage en surface, nage sous l'eau ;
   - transitions bipède ↔ quatre pattes ;
   - repos « vivants » : il cligne des yeux, bouge les oreilles et se secoue après l'eau.
5. **États de la fourrure** : un paramètre par état (mouillé, neige, sable), piloté par le jeu, qui agit sur la couleur, la rugosité et le regroupement des mèches. On peut y ajouter Niagara (gouttes, flocons, grains qui tombent quand il se secoue).
6. **Équipement modulaire** :
   - au moins 6 emplacements : tête, yeux, cou, torse, jambes, pieds, plus un dos (sac) ;
   - chaque pièce suit le squelette dans les deux postures ;
   - livrer 5 pièces de démonstration originales (des lunettes, une écharpe, un sweat, un chapeau, des baskets) ;
   - la fourrure s'écrase ou se masque sous les vêtements, sans traverser.

## Critères d'acceptation (gates chiffrées)
- [ ] Planche de design validée par le client, cotes chiffrées (hauteur bipède, hauteur à quatre pattes, largeur d'épaules, longueur du pas).
- [ ] `blender-asset-qa` vert : aucune pièce flottante, normales justes, aucun n-gon déformant, échelle appliquée, pivot au sol.
- [ ] LODs avec budgets écrits (triangles du corps, de la fourrure et de chaque pièce d'équipement) ; registre de provenance dans `docs/u2/LICENCES.md`.
- [ ] Toutes les animations de la liste, en boucle sans à-coup (contrôle des sauts de pose), et des transitions bipède ↔ quatre pattes de 0,3 à 0,6 s.
- [ ] **Fourrure** : un gros plan en jeu autonome où l'on distingue les mèches ; la fourrure ne traverse ni le sol ni l'équipement.
- [ ] **États** : 4 captures dans la même pose (sec, mouillé, neige, sable), où chaque état se distingue au premier coup d'œil. Temps de séchage chiffré, de 20 à 40 s.
- [ ] **Équipement** : les 5 pièces portées ensemble, en bipède et à quatre pattes, sur toutes les animations, avec 0 traversée sur une planche de contrôle de chaque animation.
- [ ] **Performances** : le capybara habillé et mouillé en gros plan dans la zone ouverte, ≥ 45 images/s en 1920×1080 sur secteur ; coût du personnage mesuré en ms GPU.
- [ ] Tout se reconstruit depuis les scripts du dépôt (`tools/blender/capybara/`, `unreal/`).

## Hors-périmètre
- Le système d'inventaire et la récolte en jeu : on livre seulement les emplacements et les pièces de démonstration, l'inventaire viendra avec le gameplay.
- La conduite de véhicules (seulement l'animation assise ici) et le combat complet.
- Les PNJ et la faune.

## Table « jusqu'au bout » (docs/PRINCIPE-DETAIL.md)
| Maillon | Le capybara |
| --- | --- |
| Ce que c'est | Un capybara entre réaliste et cartoon, à la fourrure dense, sans équipement au départ |
| Comportement | Fourrure qui se mouille, sèche, se couvre de neige ou de sable ; il a froid ou chaud selon la région |
| Réaction au monde | Il se secoue en sortant de l'eau (gouttes), laisse des traces dans le sable, la neige et la boue, et s'abrite de la pluie |
| Ce qu'on en fait | Bipède (marcher, conduire, se battre, utiliser un outil) ou à quatre pattes (courir, nager) ; l'équipement débloqué change ce qu'il peut faire |
| Ce que ça ouvre | Passages réservés à la nage ou aux quatre pattes ; un équipement débloque des régions (manteau pour le Pôle, lunettes contre la tempête de sable) |

## Choix du client (2026-12-02)
Le client a généré deux planches 2D avec son outil d'images (`docs/references/prive/capybara-heros-2026-11-30/5-*` et `6-*`, hors dépôt).
- **Le héros retenu est le « MAIN CHARACTER » de la planche 5**, la forme « naturelle » de la planche 6 :
  - proportions proches du vrai capybara, environ 3,2 têtes ;
  - debout bien droit sur deux pattes, et silhouette en tonneau trapue à quatre pattes ;
  - long museau rectangulaire, truffe sombre, petits yeux calmes et bienveillants, petites oreilles rondes ;
  - fourrure courte et dense, brun-roux chaud, plus claire sur le ventre ;
  - mains et pieds sombres à doigts ;
  - ni mèche ni croissant.
- Ses expressions viennent des visages 1 à 3 du « main character ».
- C'est donc la piste B du DA, « le vrai capybara, en plus doux », qui devient le héros. Les cotes de la bible restent valables : H bipède 1,00 m, garrot 0,55 m.
- **Les autres variantes servent aux PNJ et personnages secondaires.** La « peluche » est réservée aux **bébés et enfants capybaras**, le « petit aventurier » est un PNJ possible.
- Les planches d'esquisses Blender ne sont plus nécessaires. **Prochaine étape du poste `personnages-animation` : le modèle abouti du héros**, avec sa vraie fourrure, d'après ces planches, puis le rig et les animations.
