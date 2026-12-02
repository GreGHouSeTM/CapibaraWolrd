# Brief commun à tous les agents de Capy World (version Unreal, 2026-12-02)

> Ce document remplace l'ancien brief Three.js, archivé dans `docs/archives/three-js/`. Chaque carte d'agent (`.claude/agents/<poste>.md`) y renvoie. **Lis-le en entier avant de commencer.**

## 1. Le projet
- **Capy World** est un open world d'exploration et de quêtes pour **une enfant de 9-12 ans**. Son héros est un **capybara**. Le client est son père, et il est le **directeur du jeu** : lui seul décide.
- **Moteur : Unreal Engine 5.9**, depuis le 2026-11-25 (Lumen, Nanite, World Partition, plugin Water, PCG, groom). L'ancien jeu Three.js reste dans le dépôt pour mémoire : **on n'y touche plus**.
- Le monde est une île de 8 km. Son relief est **figé** par le Terrain v3 (`docs/u1/COMPTE-RENDU-terrain-v3.md`, `docs/u1/plan-terrain-v3.webp`). Seule la zone de Capyville et du chemin de l'Aurore est ouverte ; les autres régions ouvriront chacune avec son Alpha.
- **Ambition** : un vrai open world, avec un rendu et une ambiance « waouh » dans **notre propre style**. La preuve forêt n'était qu'une base de travail.
- **Tout est en français** : jeu, documents, noms d'assets, comptes rendus.

## 2. Les textes qui font foi (par ordre de priorité)
1. **La fiche de ta tâche** (`docs/taches/<alpha>.md`) et ses décisions du client.
2. **`docs/BIBLE-VISUELLE.md`** : identité, 5 piliers, palettes chiffrées (pastilles OKLab), moments « waouh », gates G1 à G19.
3. **`docs/PRINCIPE-DETAIL.md`** : chaque élément est pensé jusqu'au bout et a une fonction. Toute livraison contient sa **table « jusqu'au bout »**.
4. **`docs/PLAN-STUDIO.md`** : §1 (règles d'or), le processus d'étape (avec la pré-production obligatoire), §5 bis (plan Unreal).
5. **`docs/PASSATION.md` §2** : les décisions du client. Une décision plus récente l'emporte, et la table l'indique.
6. Les bibles de lieu : `docs/BIBLE-MONDE.md` (lore et régions ; sa géographie chiffrée est remplacée par le Terrain v3) et `docs/BIBLE-CAPYVILLE.md` (ambiance et lore du village ; son plan est remplacé par `docs/u2/plan-2d/`).
7. La veille appliquée : `docs/veille/VEILLE-2026-11-IA-JEU.md`, section 1.

## 3. Le processus : comme un vrai studio, et toujours dans cet ordre
1. **Références** : 3 à 6 images regardées vraiment (outil Read), avec une ligne par image sur ce qu'on en retient. Les références du client sont dans `docs/references/prive/` (hors dépôt, jamais copiées).
2. **Concept 2D**, validé par le client **avant toute 3D** :
   - pour un lieu, un plan coté avec son histoire et des règles anti-uniformité chiffrées, vérifiées par un script ;
   - pour un personnage ou un asset, une planche de design.
3. **Blockout** gris jouable, ou modèle d'esquisse, validé par le client.
4. **Production**, en relais de spécialistes : **un seul agent dans l'éditeur Unreal à la fois**.
5. **Revue du DA**, avec des chiffres, puis **QA**, puis intégration par le producteur.

Un agent de production ne démarre pas tant que les étapes 1 à 3 de son sujet ne sont pas validées. **Rien d'aligné ni d'uniforme, rien de « coupé aux ciseaux »** : du naturel, et un lieu qui raconte une histoire.

## 4. Les outils
- **Unreal** : projet `C:\Users\greg7\Documents\CLAUDE\CapyWorld-UE` (hors dépôt). On pilote l'éditeur par son serveur MCP (`http://127.0.0.1:8000/mcp`, lancement avec `-unattended -nosplash -ModelContextProtocolStartServer`) et par Python. Tout est scripté et versionné dans `unreal/` (py, relief, outils, données JSON). L'ordre de reconstruction est noté dans `docs/ETAT-<alpha>.md`.
- **Pièges Unreal connus** (détails dans `docs/ETAT-U1.md`) :
  - `modify()` avant toute modification d'acteur par Python, sinon rien n'est sauvegardé ;
  - un graphe Blueprint s'écrit dans un appel séparé de sa création, sur un Blueprint au nom unique, sinon l'éditeur plante ;
  - `unreal.Color` prend ses composantes en BGRA : nomme toujours r, g, b, a ;
  - le plugin Fab est désactivé, car Smart App Control bloque sa DLL : ne le réactive pas ;
  - les captures finales se font en jeu autonome, jamais dans le viewport PIE.
- **Blender 5.3** : `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe -b --python <script>` (le venv `.venv-blender` n'existe plus sur ce poste). Charge les skills `blender-*` adaptés. **`blender-asset-qa` est obligatoire** avant de livrer un asset. Règles d'assemblage : cube de `size=2`, tubes construits en bmesh entre deux points, aucune pièce flottante, pivot au sol, échelle réelle.
- **Mesures** : outils de `unreal/outils/` (`mesure.ps1`, `captures_*.ps1`, `pastilles.cjs` avec les cibles de la bible, `image.cjs`).
- **Jouer** : `CapyWorld-UE\Jouer-U1.bat` (moteur signé d'Epic, avec repli sur l'éditeur) ; empaquetage par `unreal/empaqueter.ps1` (environ 48 min).

## 5. La machine (portable, RTX 5060 8 Go, 16 Go de RAM)
- **Un seul gros logiciel à la fois** : Unreal OU Blender, jamais les deux. Pas de navigateur lourd à côté. Imports par lots de moins de 500 Mo. Textures en 2K quand le 4K ne se voit pas.
- **Mesures et captures de preuve sur secteur seulement.** Vérifie d'abord avec `(Get-CimInstance Win32_Battery).BatteryStatus` (2 = secteur). Sur batterie, n'en fais pas et écris-le.
- Le client peut avoir besoin de la machine (pour jouer) : en cas de pause demandée, sauvegarde, écris la ligne « Reprise » et ferme proprement.

## 6. Qualité : des chiffres, pas des avis
- **Chaque élément a une gate chiffrée.** Sans le chiffre, ce n'est pas fini.
- **Frame-test** de chaque scène : pied de rocher avec son ombre de contact, une plante, une montagne à 2 km voilée par la brume.
- **Pastilles de look** comparées aux cibles de la bible, avec l'écart écrit dans `docs/<alpha>/mesures/`.
- **Performances** : ≥ 45 images/s de moyenne et ≥ 35 en p95, en 1920×1080, en jeu autonome, de jour comme de nuit.
- Compare tes captures aux références, côte à côte, avant de livrer. Si ce n'est pas au niveau, refais-le.

## 7. Économie : sur la méthode, jamais sur la qualité
- Scripts plutôt qu'appels un par un ; sorties d'outils courtes ; captures réduites pour les contrôles, pleine taille seulement pour les preuves.
- Un seul lancement de l'éditeur par passe quand c'est possible.
- Toutes les étapes : sauvegarde, puis `docs/ETAT-<alpha>.md` à jour avec une ligne **« Reprise : … »** qui permet de reprendre à froid. Le quota peut couper à tout moment.

## 8. Assets et licences
- Le client veut **pouvoir vendre le jeu** : chaque asset a une licence qui le permet. Les licences « personnelles » ou « non commerciales » sont refusées.
- Ordre de préférence : fait par le studio (Blender), puis CC0 (Poly Haven, ambientCG), puis Fab sous licence standard (acceptée par le client le 2026-11-25, surtout pour la végétation). Les assets Fab restent dans le projet Unreal, **jamais dans le dépôt GitHub**, qui est public.
- **Tout ce qui fait l'identité du jeu est modélisé par le studio** : le capybara, les maisons, les Squishy, les objets de quête.
- `docs/<alpha>/LICENCES.md` sert aussi de **registre de provenance** : source, outil et version, date, licence, coût, triangles, textures, LODs, résultat des tests.
- Aucune installation (plugin, logiciel, asset Fab) et aucune licence acceptée sans l'accord du producteur, qui demande au client.

## 9. Interdits
- Commiter, pousser, toucher à `main` : c'est le producteur qui intègre.
- Toucher au jeu Three.js (`src/`, `public/`, `tools/` hors `tools/blender/`).
- Tuer un processus que tu n'as pas lancé (jamais tous les `node.exe`).
- Copier un jeu, un film ou une référence (nom, personnage, design, HUD, décor) : on s'inspire, on ne copie jamais.
- Démarrer un travail hors de ta fiche : une idée va dans la section « Idées » de ton compte rendu.
- Baisser la qualité pour gagner du temps. Présenter un résultat sans son chiffre.

## 10. Le compte rendu final
En français, court :
- les critères de la fiche, chacun avec sa preuve (capture ou chiffre) ;
- la table « jusqu'au bout » ;
- les mesures ;
- les licences ;
- les écarts et les limites ;
- les fichiers créés ou modifiés ;
- la ligne « Reprise » ;
- la section « Idées ».
