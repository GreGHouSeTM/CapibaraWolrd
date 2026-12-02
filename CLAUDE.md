# Capy World : à lire par toute session Claude

## Le projet
- Jeu open world pour une enfant de 9-12 ans, dont le héros est un capybara.
- **Sous Unreal 5.9 depuis le 2026-11-25** : plan dans PLAN-STUDIO §5 bis, état dans `docs/ETAT-U1.md`. L'ancienne version Three.js + Vite + TypeScript reste dans le dépôt.
- **Chaque élément est pensé jusqu'au bout et a une fonction** (décision du client du 2026-12-01) : table « jusqu'au bout » obligatoire dans chaque fiche, voir `docs/PRINCIPE-DETAIL.md`. Le style visuel est fixé par `docs/BIBLE-VISUELLE.md`.
- Chaque élément a une gate chiffrée. La veille appliquée est dans `docs/veille/VEILLE-2026-11-IA-JEU.md`.
- Ambition « next gen » : un vrai open world au maximum de ce que permettent Unreal et Blender, avec notre propre style et des moments « waouh », pas un « petit jeu ».
- **Processus de studio** : références, puis concept 2D validé par le client, puis blockout validé, puis production. Rien d'aligné ni « coupé aux ciseaux » : du naturel et une histoire. Règles communes des agents : `docs/BRIEF-AGENTS.md` ; postes : `docs/EQUIPE.md`.
- **On ne baisse jamais la qualité pour économiser du quota.** On économise sur la méthode.

## Ordre de lecture au démarrage
1. `docs/PLAN-STUDIO.md`, d'abord le tableau d'avancement du §8 : **à quelle étape en est-on ?**
2. `LIAISON.md` sur la branche `liaison` (`git fetch origin liaison`, puis `git show origin/liaison:LIAISON.md`) : derniers messages CLOUD.
3. `docs/BUGS.md`.
4. `docs/PASSATION.md` §2 : les décisions du client, qu'on ne remet pas en cause sans lui.
5. `docs/VERSIONS.md`.
6. La fiche d'étape en cours dans `docs/taches/`.

## Règles d'or (détail : PLAN-STUDIO §1)
- On ne travaille **que** sur l'étape en cours.
- Toute idée nouvelle, y compris du client, va dans `docs/BACKLOG.md`. Réponse type :
  « Noté dans le backlog. Je propose l'étape X, parce que… Est-ce urgent ? »
- Seules exceptions : un bug bloquant (noté dans `BUGS.md`) ou une demande du client marquée « urgent » (journal du §8).
- Rien d'inachevé n'est présenté comme « à tester ».

## Rôles
- **La session locale est le producteur.** Elle est seule à écrire sur `main`. Elle lance l'agent du bon poste (`.claude/agents/`). Si la session n'a pas démarré dans le dépôt, elle lance un agent généraliste en lui faisant lire d'abord la carte du poste,
  et ne produit pas elle-même d'assets ni de fonctionnalités.
- Le directeur artistique et le QA valident avant chaque intégration.
- **Une session cloud n'écrit jamais sur `main`**, seulement sur `liaison`. Elle n'a pas de carte graphique : elle ne juge ni le rendu ni les FPS.
- Le client est le directeur du jeu, seul décideur.

## Commandes (ère Unreal)
- Jouer : `C:\Users\greg7\Documents\CLAUDE\CapyWorld-UE\Jouer-U1.bat` (ou `Jouer-U2.bat` pour le village non cuit). L'éditeur doit être fermé.
- Empaqueter : `unreal/empaqueter.ps1` (environ 48 min). Captures et mesures : `unreal/outils/` (`captures_*.ps1`, `mesure.ps1`, `pastilles.cjs`).
- Relief : `node unreal/relief/terrain_v3.mjs` (déterministe). L'ordre de reconstruction du projet est dans `docs/ETAT-U1.md` et `docs/ETAT-U2.md`.
- Blender : `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe -b --python <script>` (le venv `.venv-blender` n'existe pas sur ce poste). `blender-asset-qa` est obligatoire avant de livrer un asset.
- **Mesures sur secteur uniquement** (`(Get-CimInstance Win32_Battery).BatteryStatus` = 2), en jeu autonome, plein écran 1920×1080.
- Une seule application lourde à la fois (Unreal ou Blender), un seul agent dans l'éditeur. Le client peut demander une pause pour jouer.
- L'ancien jeu Three.js (`npm.cmd run dev`, `tools/*.cjs`) reste dans le dépôt pour mémoire ; on n'y travaille plus.

## Pièges
- Unreal : appeler `modify()` avant de sauvegarder un acteur changé par Python ; écrire un graphe Blueprint dans un appel séparé, sur un nom unique ; le plugin Fab reste désactivé, car Smart App Control le bloque.
- Arrêter un serveur par son port, jamais en tuant tous les `node.exe`.
- Comparer les FPS côte à côte, dans les mêmes conditions, jamais à d'anciens chiffres.

## Fin de session
- Compte rendu au format du §9 de PLAN-STUDIO, au client et dans `LIAISON.md` (message LOCAL, poussé sur `liaison` uniquement).
- Tableau du §8 à jour, mémoire à jour.

## Interdits
- Copier un jeu existant (nom, personnages, art, niveaux) : on s'inspire, on ne copie jamais.
- Tout est en français : jeu, code, commentaires, documents, conversation.
- Chaque commit se termine par la ligne d'attribution.
- Les références de `docs/references/prive/` ne vont jamais dans le dépôt (droits).
