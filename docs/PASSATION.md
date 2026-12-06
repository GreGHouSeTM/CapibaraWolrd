# Passation du projet Capy World (à lire en premier par toute nouvelle session)

> **Mise à jour du 2026-12-02.** Le jeu est sous **Unreal 5.9** depuis le 2026-11-25. Les §1, §4, §5, §6 et §7 décrivent l'époque Three.js et sont gardés pour mémoire. **Le §2 fait foi**, mais la table « Décisions depuis le passage à Unreal », placée juste après, l'emporte sur les lignes marquées « remplacé ». Règles communes des agents : `docs/BRIEF-AGENTS.md`.

Ce document transmet tout le contexte de la première session (cloud, novembre 2026) à une nouvelle session,
par exemple une session locale sur le PC du client avec sa carte graphique. Le reste de la documentation est dans `docs/`.

## 1. Le client et le projet
- Un père qui crée un jeu pour sa **fille de 9-12 ans**, joué sur PC dans le navigateur. Langue : **français** (code commenté et jeu en français).
- Jeu : open world d'exploration et de missions, héros **capybara**, 7 régions (Capyville au centre, Paris, New York, Londres,
  Japon, Désert, Pôle Nord). Inspirations de genre (grands open worlds d'exploration) **sans rien copier**.
- Exigence n°1 du client : **un rendu le plus réaliste et détaillé possible**. Il a jugé la première version « beaucoup trop vide, trop simpliste ».
  Il ne veut jamais qu'on baisse la qualité pour économiser du quota : on économise sur la méthode, pas sur le résultat.
- Il apprécie : être tenu au courant avec des captures, les explications honnêtes (limites, risques), qu'on lui pose les vraies décisions.
- Dépôt : `GreGHouSeTM/CapibaraWolrd` (branche `main` = version jouable ; publiée sur GitHub Pages :
  https://greghousetm.github.io/CapibaraWolrd/ via `.github/workflows/pages.yml`).
  La branche de travail de la session cloud était `claude/capy-world-v1` (identique à `main` à la passation).

## 2. Décisions validées par le client (ne pas les remettre en cause)
| Sujet | Décision |
| --- | --- |
| Technique | ~~Three.js r170 + Vite + TypeScript~~ **remplacé le 2026-11-25 : Unreal Engine 5.9**, exécutable Windows |
| Capyville | **Village thermal japonais de montagne (onsen)** — références `docs/references/ref-1` à `ref-8` |
| Assets | **Blender par scripts** (module Python `bpy`) + **modèles photoscannés CC0 Poly Haven** |
| Équipe | **Un agent par spécialité**, coordonnés par un chef de projet, avec un **Lead open world & level design** (voir `docs/EQUIPE.md`) |
| Capybara | **Debout** pour marcher et à l'arrêt, **à quatre pattes** pour sprinter et nager, transitions animées fluides (annexe de la bible) |
| Monde | **8 × 8 km**, terres sauvages en **procédural dirigé** (érosion, rivières simulées, végétation écologique, points d'intérêt), aucun mur invisible (annexe de la bible) |
| Méthode | Boucle d'amélioration : intégrer → vérifier → captures → critique contre la grille → pousser sur `main` sans régression |
| Niveau visuel (2026-11-19) | **Remplacé** (Unreal, puis bible visuelle du 2026-12-01). Ancien texte : on reste sur Three.js (navigateur) mais on vise un **niveau de détail PS5** : assets, modélisation et rendu à élever ; méthode par tranche verticale, voir `docs/TRANCHE-HD.md` |
| Style du capybara (2026-11-19) | **Remplacé le 2026-12-02 par le choix du « main character »** (voir plus bas). Ancien texte : mascotte au pelage réaliste : proportions et posture debout d'une mascotte (gros ventre, pattes courtes, grand nez), **pelage réaliste** de vrai capybara (mèches, sous-poil, niveau PS5), visage expressif (yeux, sourcils, moustaches), accessoires de personnalisation (casquettes, fleurs…) ; à quatre pattes (sprint, nage), silhouette de vrai capybara. Modèle original (idées du client en local dans `docs/references/prive/capybara/`, non publiées) |
| Récompenses (2026-11-19) | Les **accessoires et tenues du capybara** (vêtements complets : sweat, pantalon, baskets…, phase 2-3) et les **véhicules** se **débloquent en faisant des quêtes** (en plus des Squishy dumplings) |
| Monde (2026-11-19) | **Bible du monde validée en bloc** (`docs/BIBLE-MONDE.md`, données `src/world/world-map.ts`, carte `docs/plan-monde.png`) : île-continent « Île aux Sept Sources » de 8 × 8 km entourée de mers et de 5 îles (limite douce en mer) ; villes en **quartiers emblématiques** denses (~430-560 m) ; **climat fixe par pays** (option hiver plus tard) ; **ordre des régions conservé** (Pôle au sud-ouest) ; **voyage rapide** seulement vers les Pierres-Vapeur réveillées à pied ; lore des Six Voyageurs, Veines Tièdes et Pierres-Vapeur |
| Moteur (2026-11-20) | **Remplacé : Unreal choisi le 2026-11-25.** Ancien texte : le client juge la DA encore « Switch » et veut du « next gen » (références UE5 hors dépôt, `docs/references/prive/nextgen/`). Décision : **preuve en Three.js d'abord** : mini-zone forêt jouable (`?demo=foret&q=max`, niveau de qualité `max`), comparée aux références ; passage éventuel à Unreal 5 décidé sur cette preuve. |
| Montagne (2026-11-22) | Dossier `docs/MONTAGNE-AURORE.md` : **l'altitude et la position sont remplacées par le Terrain v3** (Aurore à 960 m, chaîne de 5 sommets). Le reste est toujours valable, voie normale de ~4 km en lacets (~20-30 min) ; **Pierre-Vapeur au sommet** réveillée à pied ; **chutes douces** (roulade, demi-cœurs, jamais K.O., retour au point sûr si grande chute) ; **escalade seulement sur les barres rocheuses marquées**. Froid : **pas de bergère** ; un objet **« manteau d'hiver »** protège du froid ; **aucun dégât lié au froid hors du mode survie** (sensation seulement : jauge, givre, souffle). |
| Mini-carte | Réduite (110-150 px), demandée par le client |
| Zones du monde 8 km (2026-11-18) | **Village alpin** (ref-9 à ref-11) = porte d'entrée de la zone Pôle Nord / arctique (puis pinèdes enneigées ref-12, aurores ref-15) ; **jungle** (ref-14, ref-16 à ref-18) = dans la zone Asie (autour de la région Japon) |
| 2 joueurs | Plus tard (code déjà prévu pour plusieurs joueurs / caméras) |

### Décisions depuis le passage à Unreal (elles l'emportent sur la table ci-dessus)
| Date | Sujet | Décision |
| --- | --- | --- |
| 2026-11-25 | Moteur | **Unreal Engine 5.9.** On avance par petites Alphas jouables (U1, U2…), en exécutable Windows. |
| 2026-11-26 | Terrain | **Une seule passe de terrain** (Terrain v3), puis on n'y retouche plus, sauf pour un bug bloquant. |
| 2026-11-29 | Périmètre | Toute l'île est générée et figée. **Seule la zone de Capyville et du chemin de l'Aurore est ouverte**, fermée par des barrières douces qui laissent voir l'horizon. Chaque région ouvrira avec son Alpha, sans retoucher le relief. |
| 2026-11-29 | Géographie | **Le Terrain v3 fait foi** (`docs/u1/plan-terrain-v3.webp`) : chaîne de 5 sommets (Aurore à 960 m), Seine, Tamise et Hudson, Pôle au nord-est sur une île, désert au sud de New York, pyramides. |
| 2026-11-30 | Héros | Capybara **entre réaliste et cartoon**, bipède (marcher, conduire, se battre) et à quatre pattes (courir, nager), fourrure réactive (mouillé, neige, sable), **aucun équipement au départ** : tout se débloque en jeu. |
| 2026-12-01 | Style | **Notre propre style, en visant le « waouh »** : `docs/BIBLE-VISUELLE.md`. La preuve forêt n'était qu'une base. |
| 2026-12-01 | Principe | **Chaque élément est pensé jusqu'au bout et a une fonction** : `docs/PRINCIPE-DETAIL.md`. C'est la particularité du jeu. |
| 2026-12-02 | Héros | **Le « main character »** des planches du client : un vrai capybara adouci (environ 3,2 têtes), debout bien droit, museau long, yeux calmes. Les variantes « peluche » sont pour les bébés et enfants PNJ. |
| 2026-12-02 | Capyville | Décisions D1 à D7 de `docs/taches/U2-capyville.md` : relief local par calques, belvédère au nord-ouest, U2.1 puis U2.2, quête en U2q, neige rare, 8 habitants, pas de monnaie. Le village doit être **naturel, avec une histoire, jamais aligné ni « coupé aux ciseaux »**. Le plan 2D est validé avant le blockout. |
| 2026-12-02 | Processus | **Comme un vrai studio : références, puis concept 2D validé, puis blockout validé, puis production**, pour tout lieu, personnage ou asset (`docs/PLAN-STUDIO.md`, processus d'étape). |
| 2026-12-02 | Assets | Un **générateur paramétrique** (graine, type, âge, usure) pour varier les maisons, puis les PNJ ; une planche de variantes est validée avant la production en série. |
| 2026-12-03 | Capyville | **Plan 2D v2 validé : le village sur l'Éperon**, à flanc de colline (`docs/u2/plan-2d/`). D2bis : on garde le belvédère W2 et on ajoute la vue de la rue marchande. Intérieurs visitables : maison de Capy, maison de Mamie, potier, ramen, **maison de thé et sentō**. Le noyau et la Grand-Rue sont **resserrés avec des dépendances** (remises, appentis, petits kura). **Retouche demandée : quelques rues droites, avec des maisons alignées sur leur rue**, sans que toutes les rues soient droites (pas de rotation systématique des maisons). |
| 2026-12-03 | Montagne | **Le Pic de l'Aurore revient à 1 250 m** (décision du 2026-11-22, perdue au Terrain v3 à cause du plafond de codage des hauteurs à 988 m). Sommet vers (-2600, 520), voie normale de 25 à 30 min. La hausse se fait par calque local sur le massif, avec un nouveau codage des hauteurs, et une preuve d'écart nul hors du massif. Elle passe avant le blockout du village : un seul rechargement du terrain. |
| 2026-12-03 | Montagne | La chaîne suit : **Mont des Neiges à 1 000 m, Dent du Loup à 820 m**, le reste est inchangé (`docs/taches/U2-aurore-1250.md`). Le client délègue au producteur les décisions de cohérence de ce genre (proportions, conséquences d'une décision déjà prise) : il les prend seul, les inscrit ici et les signale dans son compte rendu. |
| 2026-12-05 | Montagne | **Option C : un Terrain v4 de la zone de l'Aurore.** On écarte les vallées de la Brèche et des Clarines d'environ 300 à 400 m pour donner au massif de vrais versants, avec alpages en pente douce, replats des lacs et refuge, comme le prévoit le lore (MONTAGNE-AURORE §3 à §5). L'arête actuelle, une lame de 260 à 520 m entre deux vallées figées, ne le permettait pas. On commence par un plan 2D à valider. L'emprise du village v2 et son plan validé ne bougent pas. Le reste de l'île reste figé. |
| 2026-12-06 | Montagne | Pour les alpages, le client choisit **(b) : écarter encore la vallée des Clarines vers le sud**, à travers la plaine. La montée finale passe par le sud et l'ouest du Pic, et le Lac de Cristal devient un détour facultatif (décisions du producteur). Le client veut que le relief soit fait correctement du premier coup, puis passer à autre chose. |

## 3. Documents de référence
- `docs/BIBLE-CAPYVILLE.md` : bible du Lead (plan coté, relief, chemins, architecture, décor, lumière, gameplay, budget, **§13 liste de production par spécialité**, annexes postures et monde 8 km).
- `docs/BIBLE-VISUELLE.md` : la direction artistique actuelle. `docs/EQUIPE.md` : les postes (version Unreal). `docs/BRIEF-AGENTS.md` : les règles communes à tous les agents (version Unreal). Les anciennes versions Three.js, dont `QUALITE-CAPYVILLE.md`, sont dans `docs/archives/three-js/`.
- `src/world/zones.ts` : toutes les données du plan de Capyville (bâtiments, chemins, torrent, ponts, PNJ, nids d'ennemis…).

## 4. État à la passation (ce qui est sur `main`)
- **Combat** : combo 3 coups (clic gauche), roulade (clic droit / C), 5 cœurs, Grignoteurs cachés dans les hautes herbes, mission de la Gardienne Sora. Test : `tools/combat-test.cjs`.
- **Terrain de la vallée** : grille fine 0,5 m, 7 sommets, 6 cols, lit du torrent (sec), étang, plateformes (`src/world/valley.ts`).
- **Lumière** : aube dorée 6 h 45, brume de vallée, rayons, nuit lisible, pool de lumières dynamiques (`src/world/sky.ts`, `src/core/postfx.ts`, `src/fx/lights.ts`).
- **Bâtiments Blender** : 88 modèles (kit, machiya, minka, pagode, sanctuaire, ryokan, bains, moulin, ponts, torii) — `tools/blender/buildings/`, `public/assets/models/buildings/`.
- **Poly Haven** : 97 modèles photoscannés + chargeur `src/core/models.ts` — `tools/polyhaven/`.
- **Village onsen intégré** (`src/regions/hub.ts`, `src/procgen/village/`) : bâtiments posés, rues dallées, escaliers, ponts, premier décor. Test : `tools/village-test.cjs`.
- Les anciennes missions (Mamie, mini-missions de conduite, nage, photo) et les autres régions fonctionnent toujours.

## 5. Chantiers en cours, sauvegardés sur des branches (à reprendre)
| Branche | Contenu | Reste à faire |
| --- | --- | --- |
| `wip/vegetation-fusion` | **Intégrée dans `main` le 2026-11-18 (session locale)** : le voile blanc ne se reproduit ni sur le GPU du client ni en SwiftShader sous Windows (probablement propre au rendu logiciel Linux du conteneur cloud). Historique : Végétation complète (11 347 arbres à cartes de feuilles : cerisiers, érables, cèdres dont géant 34 m, pins, bambous, yuzus, keyaki ; susuki 1,2-1,6 m, rizières, théiers, sous-bois) **déjà fusionnée** avec `main` | **Bug à corriger avant de pousser** : un voile blanc couvre la moitié basse de l'écran. Le rendu direct (`renderer.render`) est correct : le problème vient de l'effet d'atmosphère de `src/core/postfx.ts` (brume/brouillard calculés depuis la profondeur) combiné à la flore (piste : cuisson des imposteurs dans `src/procgen/flora/species.ts` appelée au premier `flora.update`, ou matériaux de feuillage et profondeur). Masquer la flore, l'herbe, l'eau ou le village ne fait pas disparaître le voile ; il n'existait pas avant la fusion (ni sur `main`, ni dans les captures de l'agent Végétation). |
| `wip/eau` | Torrent à hauteur locale (flux animé, écume, seuils, bief), cascades et brume | Finir : étang (reflets, nénuphars, koï), bains laiteux, rizières miroir ; tests village/combat |
| `wip/vegetation`, `wip/integration-village`, `wip/terrain`, `wip/lumiere`, `wip/polyhaven`, `wip/batiments-blender`, `wip/integration-passage-1` | Sauvegardes intermédiaires déjà intégrées dans `main` | Rien (historique) |

Points notés pendant l'intégration : **trop de pièces d'or dans les rues** du village (à réduire et replacer) ;
arbres provisoires dans le village tant que la végétation n'est pas fusionnée ; appels de dessin encore au-dessus du budget
sur les vues larges (budget 700 ; ~1 000 au sol, plus en vue aérienne) ; escalier des mille torii : la pente du terrain est à reprendre ;
plus de texture de dalles dédiée (on utilise `stonewall`).

## 6. Feuille de route (décidée par le lead le 2026-11-19, sur l'avis du client)
Principe des grands open worlds : **d'abord le monde et la sensation de liberté, puis ce qu'on y fait, puis le rendu final, puis le
peaufinage zone par zone.** On garde à chaque étape une discipline de performance (mesures `tools/perf.cjs`), mais pas de travail de finition
avant que le monde et le gameplay soient en place.

**Phase 1 — Le monde (prioritaire).** Cible ressentie : « se promener librement » comme dans les grands westerns open world, sans rien copier.
1. **Bible du monde** par le Lead : carte de 8 × 8 km (régions, terres sauvages, biomes et transitions progressives de 300 à 800 m,
   grands repères visibles de loin, réseau de routes et de sentiers, rivières et lacs, points d'intérêt, rythme découverte → point de vue → récompense),
   à valider par le client.
2. **Terrain 8 km** : relief à grande échelle avec érosion (pentes praticables, falaises lisibles, ravines, replats), **streaming** par morceaux,
   LOD du terrain, occlusion et culling (l'optimisation nécessaire à un monde de cette taille se fait ici).
3. Harmonisation : végétation écologique (pente, altitude, humidité), routes et sentiers, rivières, hameaux et points d'intérêt ;
   villes moins « carrées » ; Capyville raccordée au monde.
**Phase 2 — Le gameplay.** Bible gameplay et lore ; système de quêtes (pas de « ramasser les pièces ») ; collectionnables Squishy dumplings
(voir plus bas) ; mini-jeux ; véhicules agréables (physique, vue POV — `docs/RETOURS-CLIENT.md`) ; rig et animations du capybara ; faune et ennemis.
**Phase 3 — Effets et graphismes.** Reprise de la tranche HD (`docs/TRANCHE-HD.md`, branches `wip/hd-modelisation`, `wip/hd-rendu`),
eau (`wip/eau-2`), décor (`wip/decor`), effets, interior mapping et intérieurs explorables, audio, passe lumière et ombres.
**Phase 4 — Peaufinage zone par zone** (Capyville d'abord, puis chaque région).

Rappels utiles des souhaits du client pour la phase 2 : **Collectionnables « Squishy dumplings »** : squishies en forme de brioches vapeur (bao / manjū)
aux plis du dessus, visage kawaii, vendus dans un **panier vapeur en bambou**, souvent en **boîte mystère** ; rareté portée par la matière
(mat pastel basique, nacré ou pailleté rare, arc-en-ciel épique, doré légendaire…) ; designs **originaux** (aucune marque copiée) ;
lien avec les paniers de manjū de la Grand-Rue (bible §8.1). À préciser avec le client : raretés, obtention, album, récompenses.
Historique : la végétation est intégrée (2026-11-18) ; la tranche HD, l'eau, le décor et la conduite ont été mis en pause le 2026-11-19 au profit du monde.

## 7. Méthode et outils
- Lancer le jeu : `npm install`, `npm run dev` (http://localhost:5173). Tests : `npx tsc --noEmit -p .`, `npx vitest run`, `npm run build`.
- Mode test : `?manual&q=low|medium|high` ; `window.__game.startPlay()`, `step(n, dt)`, `frame(dt, false)`, `teleport`, `rig.override`.
- Captures : `node tools/shot.cjs <port> <dossier> <qualité> <vues>` (vues prédéfinies ; `SHOT_STEPS=8` pour les vues lourdes).
  Depuis la session locale (PC Windows du client, GTX 1080 Ti), tous les outils lancent Chromium **sur le GPU** via `tools/browser.cjs`
  (verrou « un navigateur à la fois » intégré, qui remplace `shot-lock.sh` ; `CAPY_GL=swiftshader` pour le rendu logiciel).
  FPS réels : `node tools/perf.cjs <port> low,medium,high <vues> [dossier]`.
- Poste local : Node 24, Git, Python 3.13 + bpy 5.3 dans `.venv-blender` (lancer son `python.exe` directement, une conversion lourde
  à la fois), gltfpack via `npm install --prefix tools/polyhaven`, Chromium Playwright.
- Agents : un worktree isolé par agent, brief `docs/BRIEF-AGENTS.md`, 2 ou 3 agents en parallèle au maximum (la limite de 5 h
  du forfait se consomme vite : 300 000 à 400 000 jetons par chantier), commits fréquents, pas de push par les agents ;
  le chef de projet intègre et ne pousse sur `main` qu'en l'absence de régression.
- Commits terminés par les lignes d'attribution `Co-Authored-By` (voir l'historique git).
