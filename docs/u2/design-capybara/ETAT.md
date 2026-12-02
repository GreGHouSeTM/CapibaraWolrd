# État du chantier « planche de design du capybara » (U2a, étape 1)

Poste `personnages-animation`, arrêt demandé par le producteur le 2026-12-02 (le client éteint le poste). Rien n'est livré au client pour l'instant.

## Outillage (constaté)
- **Le venv `.venv-blender` n'existe pas** sur ce poste. On utilise Blender 5.3 installé : `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe -b --factory-startup` (même bpy 5.3, rien installé). Son Python pour les petits scripts : `...\Blender 5.3\5.3\python\bin\python.exe`.
- GPU : la RTX 5060 est vue par Cycles (OptiX). Un rendu de contrôle 640 px à 48 échantillons prend 1 à 3 s.
- `openvdb` (fourni avec Blender) sert à transformer le sculpt en maillage ; on n'a ni PIL ni scipy, d'où `montage.py` et `pastilles.py` en numpy pur.

## Fait
- **Méthode** : chaque capybara est sculpté comme un champ de distance signé (SDF) : formes douces fusionnées, puis creusées (orbites, narines en virgule, bouche en sourire, intérieur des oreilles). Le maillage de la peau (quads, 4 mm en contrôle, 3 mm prévus en final) sort d'openvdb. Les formes sont attachées à des os : les mêmes formes donnent la pose bipède ou la pose à quatre pattes.
- **Scripts** dans `tools/blender/capybara/` :
  - `capy_sdf.py` : formes, union lisse, paupières arquées, grille, maillage ;
  - `pistes.py` : cotes des pistes A, B et C, os des deux poses, tête, détails du visage, pattes palmées (4 doigts devant, 3 derrière, ongles émoussés) ;
  - `capy_fur.py` : fourrure en hair curves, avec zones (museau, joues, gorge, tour des yeux, nuque dense, dos, flancs, ventre), flux par os, touffes, frisure, collision, racines sombres et pointes claires, mèche-épi et croissant (piste C) ;
  - `capy_mat.py` : peau (couleur par zone : truffe et coussinets brun-gris, tour de l'œil sombre, intérieur d'oreille translucide), Principled Hair, œil procédural (iris strié, anneau limbal, pupille, vernis qui donne le reflet) ;
  - `capy_mesh.py` : peau et globes oculaires ;
  - `capy_studio.py` : Cycles GPU, studio trois points sur platine (fond chaud courbe et lumières qui tournent avec la caméra) ;
  - `construire.py` : construit une piste, la mesure, enregistre le .blend et rend les vues ;
  - `montage.py`, `pastilles.py` (OKLab, bible §0), `apercu_argile.py` (forme sans fourrure), `controle.sh` (contrôle réduit + planche).
- **Piste C**, pose bipède, mesurée sur le modèle : H = 1,002 m ; tête de 0,351 m (2,85 têtes ; cible 2,8) ; ventre de 0,579 m (0,58 H) à 0,39 H du sol ; épaules 0,41 H ; jambe 0,25 H ; œil = 11,4 % de la largeur de tête ; museau 40 % ; oreille 14 %. Avec la fourrure et les oreilles, le sommet est à 1,023 m. Il reste un écart : le bas de la main est à 0,39 H, pour une cible de 0,45 H.
- Les contrôles de la piste C (640 px) donnent déjà un capybara lisible et attachant : museau large et rectangulaire, joues, sourire, ventre plus clair, oreilles rosées en transparence. Les défauts vus ont été corrigés dans les scripts (patch 9), mais **ces corrections ne sont pas encore vérifiées par un rendu** :
  - paupières arquées, avec la paupière basse relevée pour un œil qui sourit (avant : regard en coin et méfiant) ;
  - truffe plus petite, en velours sombre à bord fondu (avant : effet groin chauve) ;
  - bouche plus fine (avant : trait trop noir) ;
  - épi moins orange, plus en avant ;
  - poil court du front moins éclairci.
- **Fichier de travail** : `C:\Users\greg7\Documents\CLAUDE\CapyWorld-UE\Sources\capybara\capy_C_travail.blend` (piste C bipède, fourrure d'aperçu à 0,3), avec ses mesures dans `capy_C_mesures.json`.

## Changement de plan du producteur (2026-12-02) : le choix se fait en deux temps
1. **D'abord, des esquisses rapides des 3 pistes**, pour que le client choisisse sur **une seule planche de comparaison** :
   - formes sculptées et couleurs ;
   - fourrure simplifiée par un shader, sans hair curves ;
   - rendu EEVEE ;
   - sur la planche : face et trois-quarts debout, plus une vue à quatre pattes, à côté de la porte de Capyville (1,8 m) et d'une marche (0,15 m).
2. **Ensuite seulement**, le modèle abouti avec la vraie fourrure en hair curves, **pour la piste choisie uniquement**. C'est la liste « Reste à faire » ci-dessous, réduite à une piste.

Ce que l'existant fournit déjà pour l'étape 1 :
- le sculpt SDF des 3 pistes et des 2 poses (`pistes.py`) ;
- la peau colorée par zones (`capy_mat.skin_attributes` : ventre, museau et gorge plus clairs, truffe, coussinets) ;
- les yeux ;
- `construire.py --fourrure 0`, qui construit sans hair curves.

Ce qu'il faut écrire pour l'étape 1 :
- un shader de fourrure simplifiée dans `capy_mat.py`. La couleur de zone `peau_col` doit être portée à la teinte de la fourrure (aujourd'hui elle est plus sombre de 0,15), avec un bruit de mèches en bump ou en normale et un liseré velours (sheen ou couche de fresnel) ;
- un réglage EEVEE dans `capy_studio.setup_render`, avec une option de moteur ;
- `planche_esquisses.py` : les 3 pistes côte à côte, face et trois-quarts debout, une vue à quatre pattes, la porte et la marche, et les cotes écrites.

## Reste à faire (étape 2, piste choisie seulement)
1. Vérifier le patch 9 (piste C, visage et trois-quarts), puis régler l'exposition par pastilles. Le flanc mesure L 0,50 ; la cible du dos est 0,58, et le ventre doit être nettement plus clair.
2. Faire monter la main à 0,45 H. Pose à quatre pattes : premier rendu, puis calage du garrot à 0,55 m, du crâne à 0,62 m et de la longueur à 1,05 m (os dans `pistes.bones_for` et `limbs_for`, encore jamais rendus).
3. Pistes A et B : premiers rendus et réglages. Leurs cotes sont dans `PISTES`.
4. Fourrure pleine (`--fourrure 1.0`, environ 0,5 à 0,8 million de mèches), voxel 0,003, puis rendus finaux 1920×1080 en WebP dans ce dossier :
   - face, profil, trois-quarts debout, trois-quarts à quatre pattes et gros plan du visage, pour chaque piste ;
   - planche de comparaison avec une porte de 1,8 m et une marche de 0,15 m : **script à écrire** ;
   - test de lisibilité à 30 m : **script à écrire**.
5. `blender-asset-qa` (`qa_check.py`) sur chaque peau et ses yeux, avec `--max-tris` relevé (environ 300 000 tris en maillage de 3 mm).
6. Comparer côte à côte avec les références du client, corriger, puis rédiger `PLANCHE.md`.

## Reprise
**Reprise (nouveau plan)** :
1. Lancer `blender -b --factory-startup -P tools/blender/capybara/apercu_argile.py -- --piste A --out <dossier>`, puis la même chose pour B et C, et ajouter `--pose quadrupede` pour la pose à quatre pattes. Cela vérifie les formes des 3 pistes en argile ; A, B et la pose à quatre pattes n'ont encore jamais été vues.
2. Écrire le shader de fourrure simplifiée et l'option EEVEE, puis `planche_esquisses.py` (voir le changement de plan ci-dessus).
3. Rendre la planche unique dans `docs/u2/design-capybara/`, la comparer aux références du client, corriger, et la présenter au client pour le choix.
4. Seulement après le choix, passer à l'étape 2 avec la reprise détaillée ci-dessous, pour la piste choisie.

**Reprise de l'étape 2 (après le choix)** : depuis Git Bash, `CAPY_CTRL=<scratchpad> bash tools/blender/capybara/controle.sh C bipede visage,tq t3`, puis lire `<scratchpad>/ctrl/m_t3.png` pour valider le patch 9 (regard, truffe, bouche, épi). Ensuite `controle.sh C quadrupede tq4,profil4 q1` pour la pose à quatre pattes, puis A et B (`controle.sh A bipede visage,tq a1`). Une fois les trois validées en contrôle, lancer pour chaque piste : `blender -b --factory-startup -P construire.py -- --piste X --voxel 0.003 --fourrure 1.0 --save ...\Sources\capybara\capy_X.blend --mesures ...\capy_X_mesures.json --vues face,profil,tq,tq4,visage --res 1920x1080 --spp 256 --out docs/u2/design-capybara`.

## Consigne du client (2026-12-02, au moment d'éteindre)
« Donne-moi simplement des planches d'images de design, ensuite on fait le modèle. » On procède comme un studio : d'abord des planches 2D et des esquisses, ensuite le modèle.
- **Reprise : planches de design seulement, pas de modèle fini.** Pour chaque piste A, B et C : face, profil, trois-quarts debout, à quatre pattes, 3 expressions du visage, et la silhouette à 30 m. Plus une planche de comparaison à côté de la porte.
- Rendu en style d'esquisse 2D : Blender EEVEE avec Line Art, aplats de couleur et ombrage simple, à partir des volumes déjà codés. Pas de hair curves, pas de Cycles. On vise 20 à 30 min.
- Le modèle abouti, avec sa fourrure, ne vient qu'APRÈS le choix du client.

## 2026-12-02 : le choix est FAIT, les esquisses sont annulées
Le client a choisi le « MAIN CHARACTER » sur ses propres planches 2D (voir la section « Choix du client » de la fiche U2a). **Reprise : modéliser le héros abouti** (piste B adaptée à ces planches : 3,2 têtes, debout droit, museau long, yeux calmes), avec la vraie fourrure en hair curves, à partir de `pistes.py` et `capy_sdf.py`. Les variantes peluche et aventurier sont gardées pour les PNJ.
