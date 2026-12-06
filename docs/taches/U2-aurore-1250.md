# U2 — Pic de l'Aurore à 1 250 m (poste terrain-artist)

> Fiche du producteur, 2026-12-03. Elle fait foi. Décisions du client : `docs/PASSATION.md` §2, lignes du 2026-12-03.

## Pourquoi
- Le 2026-11-22, le client avait validé **1 250 m** pour le Pic de l'Aurore (`docs/MONTAGNE-AURORE.md` §2.3, option B).
- Le Terrain v3 l'a livré à 960 m, parce que le codage des hauteurs plafonne à 988 m (`h = v × 0,016 − 60`, dans `unreal/relief/terrain_v3.mjs`).
- Le client confirme 1 250 m le 2026-12-03, et il valide que le reste de la chaîne suive :

| Sommet | Terrain v3 | Cible | Forme à garder |
|---|---|---|---|
| Pic de l'Aurore | 960 m en (-2300, 520) | **1 250 m ± 10**, sommet vers (-2600, 520) | une vraie pyramide : arêtes, faces, couloirs, arête sommitale de 2 à 5 m, glacier vers le fjord |
| Mont des Neiges | 830 m | **1 000 m ± 10** | dôme neigeux, névé |
| Dent du Loup | 723 m | **820 m ± 10** | aiguille sombre, face nord en falaise |
| Crêtes Blanches, Pointe du Levant, Fuji, tout le reste | — | **inchangés** | — |

## Correction du client (2026-12-03, après la première passe) : elle fait foi
- **Les références d'images inspirent, elles ne se copient pas.** On respecte d'abord **notre lore et notre travail** : `docs/MONTAGNE-AURORE.md` §3 à §5 et `docs/BIBLE-MONDE.md`.
- Ce que le relief doit porter :
  - **Le Pic de l'Aurore reste UN sommet maître lisible.** On ne veut pas d'un massif à plusieurs pointes égales. L'« Épaule » (l'ancien sommet) est acceptable comme épaulement nettement plus bas, mais pas comme une deuxième pointe concurrente.
  - **La Dent du Loup reste une aiguille sombre**, et le Mont des Neiges un dôme neigeux.
  - **Les 7 étages du §3**, dans cet ordre :
    1. forêt et torrent ;
    2. replats des lacs d'altitude (Lac de Cristal, Lacs Jumeaux reliés par un gué) ;
    3. **alpages en pente douce** pour le chalet d'estive ;
    4. limite des arbres ;
    5. pierrier, barres et refuge vers 950 m ;
    6. névés et glacier, avec le Col du Névé vers 1 150 m ;
    7. **arête sommitale de 2 à 5 m, vide des deux côtés**, puis le sommet (croix, Pierre-Vapeur).
  - Un **seuil** (verrou, ressaut ou col) à chaque changement d'étage, et un **replat tous les 60 à 100 m de dénivelé**. Ces replats et ces bancs de terrain priment sur les faces raides : les falaises vont là où le lore n'a pas besoin de marcher.
  - Les lieux du §5 doivent avoir un emplacement plausible, même s'ils ne sont pas construits : verrou et cascade, mine, grottes, belvédère des neiges, pierrier, crevasse.
- **Voie normale plus longue : le client la préfère longue.** Cibles :
  - **3,8 à 4,5 km** et **25 à 30 min de marche pure** ;
  - pente médiane de **14 à 20°** ;
  - plus de lacets, des traversées et des replats ;
  - jamais plus de 35° sur le tracé, rien au-delà de 41°.
- Ce qu'on garde des images du client : le caractère de la roche (falaises à diaclases, avancées ocre), la neige qui tient sur les replats et pas sur les parois, une vire au bord du vide sur un tronçon, et le cadrage du village vu d'en haut avec la montagne derrière.
- Ta planche finale compare d'abord le relief **au lore** : étages, profil en long et lieux. Les images ne viennent qu'ensuite.

## Décision du client du 2026-12-05 : option C, Terrain v4 de la zone (elle fait foi)
La passe 1 a montré que l'arête de la voie est une lame de 260 à 520 m de large, entre la Brèche et les Clarines figées. Le client choisit d'écarter ces vallées pour obtenir de vrais versants. Cette décision lève le gel du terrain **dans la zone de l'Aurore seulement**. Le processus de studio s'applique :
1. **Plan 2D d'abord**, soumis au client : carte des courbes de la zone v4 avant et après, tracé des vallées déplacées et de leurs torrents, emprise des alpages, des replats des lacs, du refuge, du col, du glacier, des lieux du §5 et de la voie normale, une coupe en travers par étage, le profil en long, et une vue oblique simple depuis la place du village.
2. Validation du client, puis production dans le générateur et dans Unreal.
**Ce qui ne bouge pas :**
- l'emprise et le relief du village v2, avec un écart nul prouvé ;
- le reste de l'île hors de la zone v4 ;
- les hauteurs de 1 250, 1 000 et 820 m.

**Ce qu'il faut garantir :**
- la sortie du village vers la Vallée de la Brèche et la crique, avec distance et pente annoncées ;
- la Cascade des Clarines (ruban de 50 m) et son verrou ;
- un Lac de Cristal crédible ;
- les cibles de la voie normale (3,8 à 4,5 km, 27 min environ, pente médiane de 14 à 20°, max 35°) ;
- au moins 35 % du terrain sous 30° aux étages 2 et 3 ;
- un Pic lisible comme une pyramide maîtresse vu du village, la Dent du Loup en second plan ;
- aucune face continue de plus de 150 m de large vue du village.

**Ce que le plan doit annoncer :** l'emprise de la zone v4, l'effet sur les murs invisibles, l'eau (rivières et lacs), les points de vue validés (W2, V_RueMarchande, frame-test T1) et les régions voisines.

## Dernière passe du plan 2D (2026-12-06) : tout doit être tenu avant de rendre
Choix du client : **(b), la vallée des Clarines est écartée vers le sud**. La montée finale passe par le sud et l'ouest du Pic. Le Lac de Cristal est un détour facultatif.

**Modèle réel à suivre : la vallée glaciaire alpine.**
- Un fond en U, avec des parois raides de 35 à 50°.
- Au-dessus, des **épaulements glaciaires** : de larges replats à mi-hauteur. C'est là que sont les alpages, les chalets et les lacs.
- Au-dessus encore, les arêtes et le pic.
- Des verrous avec leurs cascades dans les vallées suspendues.

Prends des références réelles avant de modeler : profils en travers de vallées alpines en U, avec leurs épaulements. Cite-les dans PLAN.md, en t'inspirant d'elles sans les copier.

**Gates, toutes vertes avant de rendre** (sinon, explique pourquoi c'est impossible AVANT de produire) :
- étages 2 et 3 : au moins 35 % sous 30° ;
- voie normale : 3,8 à 4,5 km, environ 27 min, pente médiane de 14 à 20°, au plus 35° ;
- sortie du village vers la crique praticable, pente au plus 35° ;
- Pic maître vu de la place, Dent en second plan nettement plus bas, et aucune face continue de plus de 150 m de large vue du village ;
- **aucun bord droit ni rectangle** dans la zone modifiée : transition organique, et une carte des écarts qui le montre ;
- écart nul sur le village et hors de la zone v4 ;
- coupes en travers et profil en long rendus en images.

## Méthode
1. **Codage des hauteurs.**
   - Choisir le pas le plus fin qui couvre au moins 1 300 m, par exemple `OFFSET −60`, et un pas d'environ 0,021 m. L'échelle Z du Landscape suit ce choix.
   - Prouver qu'il n'y a **aucun escalier visible** : il faut une capture rasante de la place de Capyville, de la plage de la crique et d'une pente douce de la plaine, avant et après.
2. **Hausse par un masque de massif, dans le générateur** (`unreal/relief/`, déterministe).
   - Seuls les trois massifs bougent, avec une transition douce vers 300 m d'altitude.
   - Les vallées en U, les cols et les rivières gardent leur tracé.
   - Hors du masque, on recopie bit à bit, comme pour la zone ouverte du Terrain v3. Une fois décodé en mètres, **l'écart doit être de 0 m** au demi-pas de codage près.
   - Ce n'est pas un simple étirement vertical (ça ferait un cône lisse). Le massif est refait avec vallons, replats, crêtes, barres rocheuses, couloirs et éboulis. Il est érodé avec la même loi que le reste de l'île.
3. **Voie normale de l'Aurore**, depuis l'arête de Capyville (§2.2 de MONTAGNE-AURORE) :
   - 3,8 à 4,5 km en lacets, avec des traversées et des replats (correction du client) ;
   - pente médiane de 14 à 20 °, jamais plus de 35 ° sur l'itinéraire, rien au-delà de 41 ° ;
   - durée de marche pure de 25 à 30 min selon le modèle de vitesse ;
   - mesures sur la collision réelle (`unreal/py/14_sentier_mesure.py` à adapter).
4. **Neige et matières.**
   - Le masque de neige du générateur monte avec le relief : neige dès 800 m environ sur l'Aurore, dôme du Mont des Neiges blanc, Dent du Loup sombre et peu enneigée.
   - Le masque de roche suit les nouvelles pentes.
5. **Le village n'est pas concerné.**
   - L'emprise de Capyville v2 (`unreal/donnees/capyville_plan_v2.json`) et `relief_u2_v2.png` ne bougent pas.
   - **Si le nouveau codage change la façon dont ce calque est lu, documente-le** pour le poste unreal-monde. C'est lui qui adapte ensuite les scripts 22, 23 et 24.
6. **Dans Unreal** :
   - réimport selon l'ordre de reconstruction de `docs/ETAT-U1.md` ;
   - eau, glacier et fjord vérifiés ;
   - murs invisibles inchangés ;
   - caméras `Sommet_Ouest` et `Sommet_NE` replacées sur le nouveau sommet.

## Gates chiffrées
- Hauteurs des trois sommets dans la tolérance. Mesure dans le générateur et dans l'éditeur.
- Écart nul hors du masque des massifs : carte des écarts et maximum en mètres.
- Voie normale : longueur, pentes, durée, et aucun mur traversé.
- Vue depuis la place v2 (21,85 m) : Aurore à environ 29 ° au-dessus de l'horizon. Captures avant et après depuis la place, depuis le belvédère W2 et depuis `V_RueMarchande`.
- Silhouettes : la Dent se lit comme une dent, le Mont des Neiges comme un dôme, l'Aurore comme le sommet maître.
- Aucun escalier de codage visible (captures rasantes).
- FPS à Capyville et eau en ms : mesures côte à côte, avant et après, **sur secteur uniquement**. Sur batterie, rien n'est mesuré et on le note.
- Table « jusqu'au bout » de la montagne : reprendre celle de MONTAGNE-AURORE et dire ce qui est fait et ce qui est reporté.

## Hors périmètre
- Le blockout du village (poste unreal-monde, après toi).
- Les matières fines : texture des falaises, herbe, neige poudrée. Elles relèvent de la passe « matières et eau ».
- La mer de nuages et les effets du sommet.
- Le plan 2D est mis à jour par le producteur.

## Livrables
- Générateur mis à jour et déterministe, avec la commande de reconstruction.
- Captures et mesures dans `docs/u1/terrain-aurore-1250/`.
- Compte rendu dans `docs/u1/COMPTE-RENDU-aurore-1250.md`.
- Ligne « Reprise » dans `docs/ETAT-U2.md`.
