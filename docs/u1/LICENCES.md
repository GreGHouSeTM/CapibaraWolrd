# Alpha U1 : licences et provenance des assets (registre)

Tous les assets ci-dessous permettent la vente du jeu. Aucun asset « personnel » ou « non commercial ».

## Terrain v3 (2026-11-29, poste unreal-monde)

| Asset | Source | Licence, coût | Outil, date | Contenu | Usage | Tests |
| --- | --- | --- | --- | --- | --- | --- |
| Relief de l'île (hauteur.r16, masques) | généré par le studio : `unreal/relief/terrain_v3.mjs` + `plan_v3.mjs` | studio, 0 € | Node 26, 2026-11-29 | 4065² sommets (pas de 2 m), masques 4096² | Landscape | `controles_v3.json` (villes ≤ 30 m, fleuves, marches) |
| Pyramide provisoire | générée par le studio : `unreal/relief/zone_v3.mjs` (pyramide.glb) | studio, 0 € | Node 26 | 6 triangles, 1 matériau procédural | 3 volumes PROVISOIRES à l'échelle (160×100, 140×90, 70×45 m) | échelle mesurée dans l'éditeur |
| boulder_01 | https://polyhaven.com/a/boulder_01 (Rico Cilliers), via les sources de la preuve forêt | CC0 1.0, 0 € | import glTF Interchange UE 5.9, textures ramenées à 2K | maillage 4K de Poly Haven, 1 LOD | frame-test, rochers de la crique | contact au sol vérifié en capture |
| rock_07 | https://polyhaven.com/a/rock_07 (Jenelle van Heerden) | CC0 1.0, 0 € | idem | maillage 2K | frame-test, rochers du torrent | idem |
| rock_09 | https://polyhaven.com/a/rock_09 (Jenelle van Heerden) | CC0 1.0, 0 € | idem | maillage 2K | frame-test | idem |
| fern_02 | https://polyhaven.com/a/fern_02 (Rob Tuytel, Rico Cilliers) | CC0 1.0, 0 € | idem | maillage 2K | frame-test (plante) | idem |
| Eau | plugin Water d'Epic (moteur), matériaux par défaut du plugin | licence du moteur Unreal, 0 € | UE 5.9 | — | rivières, lacs, mer, post-process sous-marin | captures sous l'eau et à mi-eau |

Textures du sol : inchangées depuis la démo (Poly Haven et ambientCG, CC0), voir `COMPTE-RENDU.md`.
