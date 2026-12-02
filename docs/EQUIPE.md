# L'équipe de Capy World (version Unreal, 2026-12-02)

Le **client** est le directeur du jeu. La **session locale** est le producteur : elle écrit les fiches, lance le bon agent, vérifie les preuves, intègre et rend compte. Elle ne produit pas elle-même. Chaque poste a sa carte dans `.claude/agents/` ; les règles communes sont dans `docs/BRIEF-AGENTS.md`.

**Règle de la machine** : un seul agent à la fois dans l'éditeur Unreal (relais), et jamais Unreal en même temps que Blender. En parallèle, on ne lance que des postes qui produisent des documents ou des données (DA, level design, narration, systèmes sur papier).

| Équipe | Poste | Outil principal | Ce qu'il possède |
| --- | --- | --- | --- |
| Direction | `directeur-artistique` | images, pastilles | `docs/BIBLE-VISUELLE.md`, revues `docs/<alpha>/revue-da*.md` |
| Direction | `lead-level-design` | plans 2D, relief (lecture) | plans `docs/<alpha>/plan-2d/`, données de plan `unreal/donnees/*_plan*.json`, `docs/BIBLE-*.md` (lieux) |
| Direction | `narrative-designer` | texte | lore, quêtes, dialogues : `docs/narration/`, sections narratives des fiches |
| Monde | `unreal-monde` | Unreal | intégration et relais dans l'éditeur, Landscape, World Partition, empaquetage, scripts `unreal/py/` |
| Monde | `terrain-artist` | Node (générateur), Unreal | `unreal/relief/` ; les calques de relief locaux (le relief général est figé) |
| Monde | `water-artist` | Unreal (plugin Water) | eau, berges, écume, sous l'eau : `unreal/py/*eau*.py` |
| Monde | `vegetation-artist` | Unreal (PCG, Fab Megaplants) | flore, PCG de végétation |
| Monde | `routes-ouvrages` | Blender, Unreal | chemins, ponts, murets, escaliers, quais |
| Art | `modeleur-environnement` | Blender | bâtiments et props, générateur paramétrique `tools/blender/buildings/` |
| Art | `materiaux-textures` | Unreal (matériaux), Blender | matériaux de paysage et d'assets, triplanaire, usure |
| Art | `lighting-rendu` | Unreal | lumière jour et nuit, ciel, brouillard, post-traitement, pastilles de look |
| Art | `vfx-artist` | Unreal (Niagara) | vapeur, fumées, lucioles, pluie, neige, effets de fourrure |
| Art | `integrateur-decor` | Unreal (PCG, placement) | habillage des lieux, densité à hauteur de capybara |
| Personnages | `personnages-animation` | Blender, Unreal | capybara, PNJ, faune : modèles, groom, rigs, animations, équipement modulaire (`tools/blender/capybara/`) |
| Jeu | `gameplay-programmer` | Unreal (Blueprint, C++) | déplacement bipède et à quatre pattes, nage, caméra, interactions |
| Jeu | `systemes-programmer` | Unreal (Blueprint, C++) | quêtes, sauvegarde, inventaire, équipement, Squishy |
| Jeu | `ui-ux-designer` | Unreal (UMG) | HUD, menus, carte, journal, lisibilité |
| Jeu | `sound-designer` | Unreal (MetaSounds) | ambiances, pas selon le sol, eau, vent, musique |
| Technique | `moteur-performance` | Unreal (profileur) | FPS, mémoire, LOD et HLOD, streaming, coût de l'eau |
| Technique | `outils-build` | PowerShell, Node | outils de `unreal/outils/`, empaquetage, reproductibilité |
| Qualité | `qa-testeur` | jeu autonome | scénarios, parcours, `docs/BUGS.md` ; ne corrige jamais |

L'ancienne répartition Three.js est archivée dans `docs/archives/three-js/EQUIPE.md`.
