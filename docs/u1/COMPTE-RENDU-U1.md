# Alpha U1 « Le monde » : compte rendu de clôture (poste unreal-monde, 2026-12-01 → 02)

Fiche : `docs/taches/U1-le-monde.md`. Le terrain est celui du Terrain v3, figé (`COMPTE-RENDU-terrain-v3.md`) : le relief n'a pas bougé.
La lumière de jour a été re-réglée à la demande du producteur, d'après `docs/BIBLE-VISUELLE.md` §3, §7 et §8.
État et reprise : `docs/ETAT-U1.md`.

## Jouer
`C:\Users\greg7\Documents\CLAUDE\CapyWorld-UE\Jouer-U1.bat` (double-clic, éditeur fermé) lance la **version empaquetée**. Si elle manque, il se replie sur le jeu non cuit par l'éditeur.

| Touche | Action |
| --- | --- |
| ZQSD/WASD + souris | marcher |
| Maj | courir |
| Espace | sauter |
| **N** | jour ↔ nuit, transition de 4 s |
| 1 à 8 | lieux de la zone ouverte |
| Tab | liste des lieux |
| Alt+F4 | quitter |

L'aide en haut à gauche disparaît après 20 s. Le nom de la région apparaît en fondu à chaque entrée dans une région.

## Critères de la fiche U1
| Critère | Tenu ? | Preuve |
| --- | --- | --- |
| Relief fidèle au Three.js (≤ 0,5 m sur 20 points) | **caduc** | Remplacé par le Terrain v3, sur décision du client (2026-11-26, puis périmètre réduit le 2026-11-29) : recopier fidèlement le relief Three.js en recopiait aussi les défauts. Critère qui le remplace : régions et sommets à ± 5 m, sans marche ni dent. Il est tenu, voir `COMPTE-RENDU-terrain-v3.md` (courbure max hors falaises 5,25 m, villes ≤ 30 m, sentier ≤ 40,8°). L'ancienne preuve à 0,128 m reste dans `points-controle.md`, pour l'ancien relief. |
| Toute l'île à pied, « Aller à » vers chaque région, captures de 8 régions | **oui, sur le périmètre du client** (zone ouverte) | Fermeture par 344 murs invisibles. Les touches 1 à 8 mènent aux 8 lieux, posés par lancer de rayon. Filet anti-chute sous −60 m. Captures : `terrain-v3/*.webp` et `finales/*.webp`. Limite : pas de parcours automatique (voir les limites). |
| Nuit lisible hors lanterne, lune froide, ≥ 3,5/5 « valeurs » du DA | **oui en mesures ; note du DA à donner** | Voir « Nuit » plus bas. Gates G3, G4 et G14 tenues. Pastilles 4/7 : les 3 écarts sont expliqués plus bas. |
| ≥ 45 FPS de moyenne et ≥ 35 en p95, de jour comme de nuit, 1920 × 1080, sur secteur | **oui** | Voir le tableau des mesures : 57,5 à 65,9 FPS de moyenne, p95 de 39,0 à 57,3. |
| Éditeur sous 16 Go | oui | Relevé de la démo : pic de 5,6 Go (`mesures/memoire-editeur.csv`). Cette session : une seule opération lourde à la fois, éditeur fermé pendant la cuisson et les mesures. |
| Exécutable Windows lancé d'un double-clic | **oui** | Version Development, **1 158 Mo** sur disque. **3,6 s** du lancement à la carte chargée (`mesures/u1f_demarrage.json`), première image dans la foulée. Le jeu non cuit en demandait environ 14. |
| Reconstruction depuis `unreal/` | **oui en scripts, pas rejouée de zéro** | Chaque étape est un script versionné. L'ordre de relance complet est dans l'ETAT. |
| Licences | oui | `LICENCES.md` : CC0, moteur, ou fait par le studio. Aucun asset Fab. |

## 1. Nuit lisible (touche N)
**Méthode robuste, sans réécrire de gros graphe à l'aveugle :**
- Un **Blueprint neuf au nom unique**, `BP_AmbianceJN` (Actor), est posé une fois dans la carte (acteur `Ambiance`, non spatialisé).
- Il est créé et sauvegardé dans un appel (`18_nuit.py`). Son graphe est écrit dans un **autre** appel (`19_graphes_nuit.py`).
- Tous les nœuds ont été vérifiés avant l'écriture avec l'outil Schema.
- Le graphe est **généré depuis `Sources/ambiances.json`**, que `07_lumiere.py` écrit. L'éditeur et le jeu partagent donc une seule source de valeurs.
- Deux écritures ont été refusées pendant la mise au point (épingle de poids, `elif` mal imbriqué). L'outil DSL est désormais transactionnel : aucun plantage.

**Ce que fait la bascule :**
- Mix suit Cible à vitesse constante (0,25/s), adoucie par un ease-in-out : la transition dure **4 s**.
- Ce qui change à chaque image :
  - le soleil devient la lune (cap, élévation, intensité en échelle logarithmique, couleur) ;
  - le Sky Light et la luminance du ciel ;
  - la brume : densité, inscattering, inscattering directionnel ;
  - le **brouillard volumétrique**, allumé la nuit seulement ;
  - le poids du volume `Etalonnage_Nuit` ;
  - les lanternes (0 → 4,5 cd) et le verre des lanternes (`MPC_Ambiance.Nuit`).
- L'option `-nuit` fait tomber la nuit dès le lancement (captures et mesures).

**Les réglages de nuit (`07_lumiere.py`) :**
- **Lune froide** :
  - 0,22, couleur (160, 185, 255) ;
  - 35° d'élévation, venant du nord-ouest : lumière rasante sur la face nord de l'arête et sur les montagnes à l'ouest de Capyville.
- **Auto-exposition bornée** :
  - plage étroite, de −0,1 à +0,4 IL ;
  - vitesse de 1,5 IL/s à la hausse et 1,0 IL/s à la baisse ;
  - l'écart maximal (0,5 IL) vaut ± 0,03 de L : c'est le seuil de la gate G14, tenu par construction.
- **Brouillard de hauteur et de distance** :
  - densité 0,0025, chute 0,02 ;
  - inscattering bleu nuit très bas ;
  - le brouillard volumétrique sert au halo des lanternes.
- **Sol sombre hors des lumières**, mais relief et silhouettes lisibles :
  - Sky Light à 0,3 ;
  - luminance du ciel ×7,2 (le ciel reste plus clair que le relief) ;
  - saturation 0,72, et saturation des ombres 0,45 (l'herbe hors lumière passe au gris-bleu) ;
  - bloom 0,5.
- **5 lanternes PROVISOIRES** à Capyville, en allée dans l'axe de la vue d'arrivée :
  - poteau, potence, papier émissif, toit ;
  - lumière 2 700 K, 4,5 cd, rayon 7,5 m, contribution volumétrique ×4, ombres du poteau ;
  - la lanterne pend au bout d'une potence : posée au-dessus du poteau, la lumière faisait un disque d'ombre de 1,5 m sous chaque lanterne.

**Références regardées avant de régler** (veille `image24`, `image26`, `image27`, `ref-15`, `foret-nuit-lanterne` du client) :
- leurs pastilles : ciel ou brume 0,26 à 0,42, sol hors lumière 0,08 à 0,19, halo de lanterne 0,47 ;
- puis les cibles de la colonne Nuit de la bible (§3.1).

**Pastilles de nuit** (version empaquetée, `finales/Nuit_Capyville.webp`, `mesures/pastilles-jour-nuit.json`) :

| Pastille | Mesure L / C / h | Cible | Tenue |
| --- | --- | --- | --- |
| Ciel à l'horizon | 0,323 / 0,037 / 247 | 0,32 / 0,05 / 262 | oui |
| Montagne à 2 km | 0,212 / 0,024 / 259 | 0,20 / 0,03 / 262 | oui |
| Montagne à la lune | 0,176 / 0,024 / 259 | 0,20 / 0,03 / 262 | oui |
| Tache sous la lanterne | 0,467 / 0,075 / 64 | 0,35 à 0,50 | oui |
| Herbe à la lune | 0,178 / 0,013 / 246 | 0,24 / 0,03 / 215 | non (L −0,06) |
| Sol hors lumière | 0,178 / 0,007 / 202 | 0,13 / 0,02 / 255 | non |
| Papier de lanterne | 0,850 / 0,044 / 76 | 0,86 / 0,12 / 72 | non (chroma) |

Précisions sur les trois écarts :
- **Sol hors lumière** : sa L est **dans la gate G3** (0,09-0,18). L'écart vient de la teinte, illisible à C 0,007.
- **Papier de lanterne** : sa L est juste. Le tonemapper blanchit l'émissif orangé, et il faudra une vraie lanterne en papier, avec de la translucidité (U2).

**Gates de nuit :**

| Gate | Seuil | Mesure | Tenue |
| --- | --- | --- | --- |
| G3 | pastille max ≥ 0,80, sol entre 0,09 et 0,18 | 0,85 ; 0,178 | oui |
| G4 | ciel − montagne ≥ 0,08 | 0,11 | oui |
| G14 | sol jamais sous 0,09 ; ciel plus clair que le relief ; exposition bornée | voir plus haut | oui |

**Arête de nuit** (`finales/Nuit_Arete.webp`) :
- ciel 0,269, face de l'arête à la lune 0,192, sommet 0,139, sol 0,193 ;
- le relief se lit par la silhouette et par la face rasée ;
- l'écart ciel − face (0,077) est juste sous la gate de 0,08.

## 2. Nom de la région à l'écran
- C'est le HUD (`BP_HUDMonde`, `19_graphes_nuit.py`), sans PrintString : il fonctionne en Development comme en Shipping.
- L'affichage :
  - le nom en Roboto, centré au tiers haut ;
  - au-dessus, une petite ligne du pays (« Pays du Givre », « Pays de la Couronne ») ; en dessous, un filet doré ;
  - fondu de 0,6 s à l'entrée, 2 s lisibles, 0,9 s de sortie.
- **9 régions**, définies par des disques et testées dans l'ordre :
  - Sommet de l'Aurore, Crique du Loup, Brèche du Loup, Vallée du Loup ;
  - Arête de l'Aurore (au-dessus de 180 m seulement, sinon c'est la vallée en contrebas) ;
  - Vallée de la Brèche, Belvédère de la Couronne, Capyville, Monts de la Couronne.
- Les PrintString de la téléportation ont été retirés (`10_graphes.py`).
- Preuve : `finales/Nom_Region.webp`, au sommet de l'Aurore.
- Le design est le nôtre : ni cadre ni bannière copiés d'un autre jeu.

## 3. Empaquetage Windows
- Commande : `powershell -File unreal\empaqueter.ps1` (BuildCookRun, Win64, cuit, pak et IoStore, compressé), en **48 min**. La compilation des shaders SM5 et SM6 du sol HLSL en prend l'essentiel.
- Sortie : `CapyWorld-UE\Empaquete\Windows\`, **1 158 Mo**, dont `UnrealGame.exe` (347 Mo, signé par Epic) et les redistribuables VC (29 Mo).
- **Development plutôt que Shipping**, pour trois raisons :
  - Development garde le profileur CSV, HighResShot et les options de ligne de commande (`-vue`, `-nuit`, `-duree`) dont toutes les preuves ont besoin ; Shipping les retire ;
  - l'écart de performance est de quelques pour cent en faveur de Shipping : nos FPS sont donc une borne basse ;
  - Shipping est prévu pour la version publiée au client final.
- **Smart App Control (Windows)** :
  - Il a bloqué la DLL non signée du plugin **Fab** : l'éditeur quittait au démarrage. Fab est désactivé dans le projet (`.uproject` et `creer_projet.ps1`), car il est inutile ici. La sécurité Windows n'a pas été touchée.
  - Il a bloqué une fois `CapyWorld.exe`, le petit lanceur non signé du paquet. `Jouer-U1.bat` démarre donc directement `UnrealGame.exe` (signé) avec le projet. C'est testé : la carte se charge en 0,56 s.
- `Jouer-U1.bat` : la copie versionnée est `unreal/Jouer-U1.bat`, recopiée dans `CapyWorld-UE`.

## 4. Mesures finales (version empaquetée, 1920 × 1080 plein écran, Épique, sur secteur : BatteryStatus = 2)
Commande : `unreal\outils\captures_u1.ps1 mesures`. Profils de 20 s, dont les 2 premières secondes sont ignorées. Les fichiers sont `mesures/u1f_fps_*.csv` et `mesures/mesures-finales-u1.json`.

| Lieu | Moment | FPS moyen | FPS p95 | GPU moyen | Images > 50 ms |
| --- | --- | --- | --- | --- | --- |
| Capyville (marche) | jour | **65,9** | **57,3** | 13,88 ms | 1 |
| Capyville (marche) | nuit | **58,9** | **53,3** | 15,56 ms | 1 |
| Crique (vue Sol_5, eau à l'écran) | jour | **61,1** | **41,5** | 15,11 ms | 1 |
| Crique (vue Sol_5) | nuit | **57,5** | **39,0** | 15,99 ms | 1 |
| Crique sans maillage d'eau | jour | 73,4 | 51,1 | 12,47 ms | 1 |

- Coût de la nuit à Capyville : **+1,68 ms GPU** (brouillard volumétrique et 5 lanternes à ombres).
- Toutes les cases tiennent ≥ 45 de moyenne et ≥ 35 en p95.
- L'image > 50 ms est la même partout : c'est la première après le chargement.

## 5. Coût de l'eau (un seul essai)
- **Essai** : densité du maillage d'eau, `tessellation_factor` de `Zone_Eau` passé de 6 à 5, soit quatre fois moins de sommets au niveau le plus fin (`20_eau_lod.py 5`).
- **Résultat** :
  - **2,40 ms** en jeu non cuit, mesuré côte à côte (15,44 contre 13,04 ms GPU), contre 2,79 ms avant ;
  - **2,64 ms** en version empaquetée (15,11 contre 12,47 ms).
- **Aucune perte visible** (comparaison côte à côte sur la crique). Le réglage est **gardé**.
- **Critère ≤ 2 ms non tenu.** Je n'ai pas fait d'autre essai, comme demandé.
- Les pistes suivantes sont pour la passe « eau » : `lod_scale`, et une zone d'eau par région au lieu d'une zone de 8,8 km.

## 6. Lumière de jour (demande du producteur, bible visuelle §3 et §7)
**Réglages seuls, sans asset ni relief** (`07_lumiere.py`) :
- soleil à 52°, plein sud (derrière les caméras de FrameTest et de la crique) ;
- **exposition +1 IL** (EV 0,5) ;
- **luminance du ciel ×3,6** ;
- Sky Light 0,3 au lieu de 1,0 (le ciel plus lumineux le recharge) ;
- brume 0,005, d'inscattering bleu ciel (0,36 ; 0,56 ; 0,82) ;
- saturation 1,02, contraste local 1,0, vignettage 0,2.

**Outil** : `unreal/outils/pastilles.cjs`. Il lit les zones versionnées (`unreal/outils/pastilles/*.json`) et les cibles de la bible (`cibles.json`), puis rend pour chaque pastille « tenue » ou l'écart chiffré.

**Avant / après, T1 FrameTest** (`mesures/pastilles-jour-nuit.json`) :

| Pastille | Avant (Terrain v3) | Après (U1, version empaquetée) | Cible |
| --- | --- | --- | --- |
| Herbe au soleil | 0,504 / 0,072 / 95 | **0,657** / 0,098 / 96 | 0,62 / 0,115 / 125 |
| Montagne à 2 km | 0,490 / 0,005 / 31 | **0,717 / 0,027 / 260** | 0,68 / 0,045 / 235 |
| Ciel à l'horizon | 0,517 / 0,033 / 251 | **0,832** / 0,033 / 238 | 0,90 / 0,025 / 240 |
| Neige au soleil | 0,669 / 0,010 / 63 | 0,790 / 0,011 / 267 | 0,92 / 0,035 / 70 |
| Roche au soleil (bloc CC0) | 0,465 / 0,053 / 69 | 0,560 / 0,063 / 72 | 0,66 / 0,02 / 75 |
| Étendue des valeurs | 0,10 | 0,27 | ≥ 0,45 (max ≥ 0,85, min ≤ 0,40) |

**Ce qui est corrigé :**
- **Le ciel est maintenant plus clair que l'herbe** (+0,18 ; il était au même niveau).
- **G5, perspective atmosphérique, tenue** :
  - montagne = herbe + 0,06 (seuil ≥ 0,04) ;
  - teinte h 260 (dans la plage 225-265) ;
  - chroma 0,027 (seuil ≤ 0,5 × 0,098) ;
  - avant : gris neutre, h 31.
- **G4 tenue** : ciel − montagne = 0,115 (seuil ≥ 0,10).

**Ce qui reste, et relève de la passe « matières »** (écarts notés, pas corrigés ici) :
- Herbe : teinte h 96, contre 125 visés. C'est l'albédo de la texture.
- Neige : 0,79 au lieu de 0,92, sans ombre bleue.
- Roche posée : CC0 orangée, soit deux géologies.
- Max de l'image à 0,83, et aucune ombre dans le cadre de FrameTest pour la pastille sombre (G3 et G7 non mesurables sur ce témoin).

**T2 crique** :
- ciel 0,62 → **0,84** (cible 0,85) ;
- sable 0,51 → 0,65 (cible 0,80) ;
- eau peu profonde 0,52 → 0,73 (cible 0,70 : **L tenue**) ;
- **eau lointaine 0,53 → 0,75**, contre une cible de 0,48 : le reflet du ciel plus clair l'éclaircit. L'ordre « peu profonde plus claire que lointaine » reste inversé, ce qui relève du matériau d'eau (passe « eau »).

## Preuves (`docs/u1/finales/`, WebP 1920 × 1080, version empaquetée, HUD d'aide masqué)
| Preuve | Fichiers |
| --- | --- |
| Nuit à Capyville, avec les lanternes | `Nuit_Capyville.webp` |
| Même point de vue, de jour | `Jour_Capyville.webp` |
| Nuit sur l'arête, relief lisible | `Nuit_Arete.webp`, et de jour : `Jour_Arete.webp` |
| Nom de région affiché | `Nom_Region.webp` (« Sommet de l'Aurore », « Pays du Givre ») |
| Témoins de jour | `FrameTest_Jour.webp`, `Crique_Jour.webp` |

Le capybara provisoire est dans le cadre des vues prises au point d'arrivée.

## Limites
- **Note du DA** à donner sur les valeurs de nuit (≥ 3,5/5). Les pastilles et les gates G3, G4 et G14 sont fournies.
- **Pas de parcours automatique** de la zone ouverte : l'écriture d'un graphe de marche était risquée. La preuve du sentier reste chiffrée sur la collision réelle (Terrain v3).
- **Reconstruction de zéro** jamais rejouée : les scripts et l'ordre existent.
- **Eau** : 2,64 ms en version empaquetée, au-dessus de la cible de 2 ms.
- **Nom de région** : lisible mais discret. Sur un ciel de jour très clair, le blanc manque de contraste : on pourra durcir l'ombre portée ou ajouter un voile sombre léger (une ligne dans `19_graphes_nuit.py`).
- **Mémoire du jeu** : `mesure.ps1` relève le processus lanceur, soit 7 Mo, au lieu de `UnrealGame.exe`. Le chiffre de RAM du jeu empaqueté n'est donc pas mesuré.
- Le premier lancement de `CapyWorld.exe` a été bloqué par Smart App Control : voir l'empaquetage.
- **Lanternes et capybara provisoires** : formes simples, signalées.

## Ce que le client doit tester (sur secteur, éditeur fermé)
1. Double-clic sur `CapyWorld-UE\Jouer-U1.bat`. Le jeu démarre en quelques secondes en plein écran, et « Capyville » apparaît en fondu.
2. Appuyer sur **N** à Capyville : la nuit tombe en 4 s, les lanternes s'allument, le halo est visible dans le brouillard. Réappuyer : le jour revient. Appuyer pendant la transition : elle repart en douceur.
3. De nuit, marcher hors des lanternes : le sol est sombre, mais les montagnes se découpent sur le ciel.
4. Touches 4 et 5 (sentier, puis sommet de l'Aurore), puis 7 et 8 (torrent, crique) : le nom de chaque région apparaît, et la crique se joue de jour comme de nuit.
5. Dire si les valeurs de nuit et la taille du nom de région conviennent.

## Temps passé
Environ 4 h 30 actives :
- 1 h 30 pour la nuit, ses graphes et le HUD ;
- 1 h pour la lumière de jour et l'outil de pastilles ;
- 48 min de cuisson ;
- 40 min de mesures, de captures et de compte rendu.

## Fichiers
- **Scripts nouveaux** : `unreal/py/18_nuit.py`, `19_graphes_nuit.py`, `20_eau_lod.py`, `apercu_lanternes.py` ; `unreal/empaqueter.ps1` ; `unreal/outils/captures_u1.ps1`, `pastilles.cjs`, `pastilles/*.json`.
- **Scripts modifiés** : `unreal/py/07_lumiere.py`, `10_graphes.py` ; `unreal/outils/mesure.ps1` (version empaquetée) ; `unreal/Jouer-U1.bat`, `unreal/creer_projet.ps1` (Fab désactivé).
- **Docs** : `docs/u1/finales/*.webp`, `docs/u1/mesures/{mesures-finales-u1.json, pastilles-jour-nuit.json, u1f_fps_*.csv, u1f_demarrage.json}`, `LICENCES.md`.

## Idées (pour le backlog)
- Les pastilles en gate automatique dans `captures_u1.ps1`, avec un verdict par témoin.
- Une heure dorée et une aube : la bible les définit ; le Blueprint d'ambiance accepte déjà d'autres ambiances dans `ambiances.json`.
- Une version Shipping pour le client, quand les preuves n'auront plus besoin du profileur.
- Une zone d'eau par région, pour le coût de l'eau.
