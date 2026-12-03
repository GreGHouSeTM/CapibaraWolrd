// U2, plan 2D v2 de Capyville (lead level design, 2026-12-03) : le village organique de l'Éperon.
// Remplace le plan masse de zones.ts (blockout v1 rejeté : « trop linéaire, trop uniforme, aligné »).
// Site : pied et nez de l'éperon nord du massif de l'Aurore, à l'ouest de la cuvette (place vers (−410, 125)).
// Entrées : CapyWorld-UE/Sources/relief/hauteur.r16 (relief livré, h = v × 0,016 − 60) ; src/world/zones.ts (programme :
//           ids, types, emprises, étages, toits et noms des 67 ouvrages, que les scripts Blender lisent).
// Sorties :
//   unreal/donnees/capyville_plan_v2.json               même format que capyville_blockout.json (lu par 23 et 24), plus les clés
//                                                        nouvelles décrites dans docs/u2/plan-2d/PLAN.md §8 (rues, places, terrasses,
//                                                        murets, berges, zones, quartiers, histoire)
//   CapyWorld-UE/Sources/capyville/relief_u2_v2.png     calque « Capyville_Relief » (4065², R<<8|G, 32768 = rien, 1 unité = 1,6 cm)
//   CapyWorld-UE/Sources/capyville/relief_u2_v2_info.json  contrôles et pixels témoins (format de relief_u2_info.json)
//   docs/u2/plan-2d/donnees/fond_relief.png             relief final ombré pour l'image du plan (capyville_plan_image.cjs)
// Option --installer : copie les trois sorties sur les noms lus aujourd'hui par 22, 23 et 24 (capyville_blockout.json,
//   relief_u2.png, relief_u2_info.json). À ne lancer qu'après validation du plan par le client.
// Repère du jeu : x est, z sud, m. Unreal : X = x × 100, Y = z × 100, Z = h × 100. Cap : 0 = nord, sens horaire.
// Usage : node unreal/relief/capyville_plan_v2.mjs [--installer]
import { DEPOT } from './charger_jeu.mjs';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import zlib from 'node:zlib';
import path from 'node:path';

const Zs = await import(pathToFileURL(path.join(DEPOT, 'src/world/zones.ts')).href);
const UE = 'C:/Users/greg7/Documents/CLAUDE/CapyWorld-UE';
const OUT_UE = path.join(UE, 'Sources/capyville');
const OUT_DOC = path.join(DEPOT, 'docs/u2/plan-2d/donnees');
mkdirSync(OUT_UE, { recursive: true }); mkdirSync(OUT_DOC, { recursive: true });

// ================================================================== relief livré et calque
const NV = 4065, ORG = -4064, PAS = 2;
const r16 = new Uint16Array(readFileSync(path.join(UE, 'Sources/relief/hauteur.r16')).buffer.slice(0));
const B = (i, j) => r16[j * NV + i] * 0.016 - 60;
const X = (i) => ORG + PAS * i;
const I = (x) => Math.round((x - ORG) / PAS);
// fenêtre de calcul : x −760..−180, z −160..320
const I0 = I(-760), I1 = I(-180), J0 = I(-160), J1 = I(320), WI = I1 - I0 + 1, WJ = J1 - J0 + 1;
const H = new Float64Array(WI * WJ);
for (let j = J0; j <= J1; j++) for (let i = I0; i <= I1; i++) H[(j - J0) * WI + (i - I0)] = B(i, j);
const k_ = (i, j) => (j - J0) * WI + (i - I0);
function hb(x, z) { const fi = (x - ORG) / PAS, fj = (z - ORG) / PAS, i = Math.floor(fi), j = Math.floor(fj), a = fi - i, b = fj - j; return (1 - a) * (1 - b) * B(i, j) + a * (1 - b) * B(i + 1, j) + (1 - a) * b * B(i, j + 1) + a * b * B(i + 1, j + 1); }
function hf(x, z) {
  const fi = (x - ORG) / PAS, fj = (z - ORG) / PAS, i = Math.floor(fi), j = Math.floor(fj), a = fi - i, b = fj - j;
  const g = (ii, jj) => (ii >= I0 && ii <= I1 && jj >= J0 && jj <= J1) ? H[k_(ii, jj)] : B(ii, jj);
  return (1 - a) * (1 - b) * g(i, j) + a * (1 - b) * g(i + 1, j) + (1 - a) * b * g(i, j + 1) + a * b * g(i + 1, j + 1);
}

// ================================================================== outils
const r2 = (v) => Math.round(v * 100) / 100;
const r1 = (v) => Math.round(v * 10) / 10;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sstep = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const capVers = (x0, z0, x1, z1) => (Math.atan2(x1 - x0, -(z1 - z0)) * 180 / Math.PI + 360) % 360;
const lacetUE = (cap) => r2(((cap - 90 + 540) % 360) - 180);
// bruit de valeur déterministe (bords naturels)
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const bruit1 = (t, graine = 0) => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return lerp(hash(i + graine * 101), hash(i + 1 + graine * 101), u) * 2 - 1; };
const fbm = (t, g) => bruit1(t, g) * 0.6 + bruit1(t * 2.3, g + 7) * 0.3 + bruit1(t * 5.1, g + 13) * 0.1;
function polyInfo(pts) { const s = [0]; for (let k = 1; k < pts.length; k++) s.push(s[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])); return s; }
function proj(pts, S, x, z) {
  let best = { d: Infinity, s: 0, k: 0, side: 1 };
  for (let k = 0; k < pts.length - 1; k++) {
    const [ax, az] = pts[k], [bx, bz] = pts[k + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1e-9;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
    // côté : + à gauche du sens de parcours (gauche = (dz, −dx) avec x est, z sud)
    if (d < best.d) best = { d, s: S[k] + t * Math.sqrt(l2), k, t, side: ((x - ax) * dz - (z - az) * dx) > 0 ? 1 : -1 };
  }
  return best;
}
function at(pts, S, s) { s = clamp(s, 0, S[S.length - 1]); let k = 0; while (k < pts.length - 2 && S[k + 1] < s) k++; const t = (s - S[k]) / (S[k + 1] - S[k] || 1); const [ax, az] = pts[k], [bx, bz] = pts[k + 1]; const l = Math.hypot(bx - ax, bz - az) || 1; return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, dx: (bx - ax) / l, dz: (bz - az) / l, k, t }; }
// Catmull-Rom centripète échantillonnée tous les « pas » m (courbes douces passant par les points de contrôle)
function courbe(ctrl, pas = 1) {
  const P = [ctrl[0], ...ctrl, ctrl[ctrl.length - 1]], out = [];
  for (let k = 1; k < P.length - 2; k++) {
    const [p0, p1, p2, p3] = [P[k - 1], P[k], P[k + 1], P[k + 2]];
    const L = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), n = Math.max(1, Math.ceil(L / pas));
    for (let q = 0; q < n; q++) {
      const t = q / n, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(ctrl[ctrl.length - 1]);
  return out;
}
// interpolation d'une valeur donnée aux points de contrôle, le long de la courbe échantillonnée
function valeursLe(ctrl, vals, pts) {
  const Sc = polyInfo(ctrl), S = polyInfo(pts), out = [];
  for (let q = 0; q < pts.length; q++) { const p = proj(ctrl, Sc, pts[q][0], pts[q][1]); const k = p.k; out.push(lerp(vals[k], vals[k + 1], p.t)); }
  return out;
}
function dansPoly(x, z, P) { let c = false; for (let a = 0, b = P.length - 1; a < P.length; b = a++) { const [xa, za] = P[a], [xb, zb] = P[b]; if ((za > z) !== (zb > z) && x < (xb - xa) * (z - za) / (zb - za) + xa) c = !c; } return c; }
function distPoly(x, z, P) { const Q = [...P, P[0]]; return proj(Q, polyInfo(Q), x, z).d; }
function airePoly(P) { let a = 0; for (let k = 0, l = P.length - 1; k < P.length; l = k++) a += (P[l][0] + P[k][0]) * (P[l][1] - P[k][1]); return Math.abs(a / 2); }
// rectangle orienté d'un ouvrage : façade vers f = (sin yaw, cos yaw), u = (cos yaw, −sin yaw) le long de la largeur
function coins(o) { const th = o.yaw, ux = Math.cos(th), uz = -Math.sin(th), vx = Math.sin(th), vz = Math.cos(th); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, c]) => [o.x + ux * a * o.w / 2 + vx * c * o.d / 2, o.z + uz * a * o.w / 2 + vz * c * o.d / 2]); }
function dansRectO(x, z, o, m = 0) { const th = o.yaw, dx = x - o.x, dz = z - o.z, a = dx * Math.cos(th) - dz * Math.sin(th), c = dx * Math.sin(th) + dz * Math.cos(th); return Math.abs(a) <= o.w / 2 + m && Math.abs(c) <= o.d / 2 + m; }
function distRectO(x, z, o) { const th = o.yaw, dx = x - o.x, dz = z - o.z, a = dx * Math.cos(th) - dz * Math.sin(th), c = dx * Math.sin(th) + dz * Math.cos(th); return Math.hypot(Math.max(Math.abs(a) - o.w / 2, 0), Math.max(Math.abs(c) - o.d / 2, 0)); }
const yawFace = (fx, fz) => Math.atan2(fx, fz); // façade vers (fx, fz)

// ================================================================== 1. l'eau froide : le torrent Yuzawa (résurgence → village → plaine → Bouches)
// [x, z, largeur, genre, berge gauche, berge droite] ; gauche/droite dans le sens du courant.
// genres : vasque, cascade, rapide, quai (noyau ancien), naturel, plaine, roseliere, bouches
// berges : 'quai' (mur de pierres sèches, marches, mousse), 'pente:p' (berge naturelle de pente p), 'plage:p' (galets), 'rochers', 'roseaux:p'
const T_CTRL = [
  [-431, 184, 5.6, 'vasque', 'rochers', 'rochers'],
  [-423.5, 180.5, 3.2, 'cascade', 'rochers', 'rochers'],
  [-416, 176.5, 3.6, 'rapide', 'pente:0.55', 'rochers'],
  [-407, 170, 4.6, 'rapide', 'pente:0.45', 'pente:0.38'],
  [-398.5, 162, 5.2, 'rapide', 'pente:0.40', 'rochers'],
  [-391, 152.5, 6.0, 'rapide', 'pente:0.34', 'pente:0.30'],
  [-385, 142, 6.6, 'quai', 'quai', 'quai'],
  [-379, 131, 8.2, 'quai', 'quai', 'plage:0.10'],
  [-372.5, 118.5, 5.4, 'quai', 'quai', 'quai'],
  [-367, 104.5, 6.8, 'quai', 'quai', 'quai'],
  [-361.5, 90.5, 8.6, 'naturel', 'plage:0.09', 'quai'],
  [-354, 76.5, 7.0, 'naturel', 'pente:0.22', 'pente:0.30'],
  [-347, 61, 9.2, 'naturel', 'plage:0.08', 'pente:0.18'],
  [-338.5, 45, 7.4, 'naturel', 'pente:0.26', 'roseaux:0.12'],
  [-326, 30, 6.0, 'plaine', 'pente:0.20', 'pente:0.34'],
  [-317.5, 14, 7.6, 'plaine', 'plage:0.10', 'pente:0.24'],
  [-324, -2, 8.8, 'plaine', 'pente:0.28', 'plage:0.09'],
  [-337, -14, 6.4, 'plaine', 'roseaux:0.10', 'pente:0.20'],
  [-336, -30, 7.2, 'plaine', 'plage:0.08', 'pente:0.30'],
  [-321, -42, 6.8, 'plaine', 'pente:0.16', 'roseaux:0.12'],
  [-304, -50, 8.2, 'plaine', 'pente:0.22', 'plage:0.10'],
  [-297, -66, 9.6, 'roseliere', 'roseaux:0.08', 'roseaux:0.10'],
  [-305, -82, 10.5, 'roseliere', 'roseaux:0.07', 'roseaux:0.09'],
  [-301, -95, 12.0, 'bouches', 'roseaux:0.07', 'roseaux:0.08'],
];
// niveaux d'eau imposés aux points de contrôle (m) : chutes réelles (cascade de la Résurgence 2,6 m ; seuil des Lavandières 1,1 m)
const T_NIV = [28.4, 28.3, 25.6, 24.6, 23.5, 21.7, 20.6, 20.15, 19.75, 19.35, 18.95, 18.55, 18.15, 17.8, 17.45, 17.25, 17.05, 16.9, 16.75, 16.6, 16.45, 16.3, 16.15, 16.0];
const T_PROF = (g) => ({ vasque: 1.3, cascade: 0.5, rapide: 0.45, quai: 0.8, naturel: 0.7, plaine: 0.75, roseliere: 0.5, bouches: 1.6 }[g]);
const TP = courbe(T_CTRL.map((p) => [p[0], p[1]]), 1);
const TS = polyInfo(TP), T_LONG = TS[TS.length - 1];
const T_SC = polyInfo(T_CTRL.map((p) => [p[0], p[1]]));
// échantillons tous les 2 m : niveau, largeur (avec respiration naturelle), profondeur, berges
const T_ECH = [];
{
  const Cp = T_CTRL.map((p) => [p[0], p[1]]);
  for (let s = 0; s <= T_LONG + 0.01; s += 2) {
    const p = at(TP, TS, s), q = proj(Cp, T_SC, p.x, p.z), k = q.k, t = q.t;
    const a = T_CTRL[k], b = T_CTRL[k + 1];
    let w = lerp(a[2], b[2], t);
    const genre = t < 0.5 ? a[3] : b[3];
    if (genre !== 'quai' && genre !== 'cascade') w *= 1 + 0.10 * fbm(s / 9, 3); // la largeur respire (berges naturelles)
    let niv = lerp(T_NIV[k], T_NIV[k + 1], t);
    if (k === 0) niv = t < 0.85 ? T_NIV[0] : lerp(T_NIV[0], T_NIV[1], (t - 0.85) / 0.15);
    if (k === 1) niv = t < 0.25 ? lerp(T_NIV[1], T_NIV[2], t / 0.25) : T_NIV[2] - (t - 0.25) * 0.2; // la cascade
    const bg = t < 0.5 ? a[4] : b[4], bd = t < 0.5 ? a[5] : b[5];
    T_ECH.push({ s: r2(s), x: r2(p.x), z: r2(p.z), dx: p.dx, dz: p.dz, niveau: r2(niv), largeur: r2(w), profondeur: r2(T_PROF(genre)), genre, creuse: true, berge_g: bg, berge_d: bd });
  }
}
function echAt(s) { const k = clamp(Math.floor(s / 2), 0, T_ECH.length - 2), a = T_ECH[k], b = T_ECH[k + 1], t = clamp((s - a.s) / (b.s - a.s || 1), 0, 1); return { niveau: lerp(a.niveau, b.niveau, t), largeur: lerp(a.largeur, b.largeur, t), profondeur: lerp(a.profondeur, b.profondeur, t), genre: t < 0.5 ? a.genre : b.genre, bg: t < 0.5 ? a.berge_g : b.berge_g, bd: t < 0.5 ? a.berge_d : b.berge_d }; }
const sTorrent = (x, z) => proj(TP, TS, x, z).s;

// ================================================================== 2. l'étang aux koï : la doline naturelle du Creux (fond 29,1 m), sa perte, son îlot
const ETANG = { x: -628, z: 148, rx: 33, rz: 43, eau: 31.5, fond: 29.5, ilot: { x: -621, z: 130, r: 4.5, h: 32.5 } };
const PERTE = { x: -641, z: 172, r: 3.0, fond: 27.0 };
// contour réel de l'eau à 31,5 m (marche le long de rayons depuis le centre, relief livré)
const ETANG_CONTOUR = [];
for (let a = 0; a < 360; a += 10) { const ux = Math.cos(a * Math.PI / 180), uz = Math.sin(a * Math.PI / 180); let r = 2; while (r < 70 && hb(ETANG.x + ux * r, ETANG.z + uz * r) < ETANG.eau) r += 0.5; ETANG_CONTOUR.push([r2(ETANG.x + ux * (r - 0.6)), r2(ETANG.z + uz * (r - 0.6))]); }
// la cascade du Dragon (face nord du massif) et les Trois Marches jusqu'à l'étang
const DRAGON = [[-631, 292, 80.5], [-628, 268, 66.0], [-626, 246, 46.5], [-625, 236, 45.8], [-624, 222, 41.0], [-623, 210, 36.0], [-622, 198, 31.6]];

// ================================================================== 3. l'eau chaude : Source-Mère, yubatake en pente, ashiyu, rotenburo
const SOURCE_MERE = { x: -453, z: 147.5, r: 1.6, eau: 31.0, fond: 30.3 };
// yubatake : 18 × 8, axe est-ouest, creusé dans la pente (tête à l'ouest, pied à l'est) : 7 canaux en escalier
const YUB = { x0: -449.5, x1: -431.5, z0: 139, z1: 147, tete: 30.2, pied: 26.6, prof: 1.6 };
const ROT = { x: -361, z: 46, r: 9, eau: null, plancher: null, banquette: null, fosse: null };

// ================================================================== 4. places, terrasses, plates-formes (calque)
// place en deux niveaux : le Parvis des Sources (haut) et la place du Grand Cerisier (bas, au bord de l'eau)
const PLACES = [
  { id: 'parvis-sources', nom: 'Parvis des Sources', h: 24.1, poly: [[-442, 108], [-436, 101.5], [-426, 99.5], [-417, 103], [-410.5, 111], [-411.5, 120], [-415, 127.5], [-421, 133.5], [-431, 135.5], [-440.5, 129], [-444.5, 118]] },
  { id: 'place-cerisier', nom: 'Place du Grand Cerisier', h: 21.85, poly: [[-410.5, 111], [-404, 106.5], [-396.5, 107.5], [-389.5, 113], [-384.5, 121], [-384, 128.5], [-387.5, 135], [-394, 139.5], [-403.5, 141], [-412, 137], [-415, 127.5], [-411.5, 120]] },
];
// terrasses : plates-formes de jardins et de maisons ; bord = ishigaki (mur) ou talus (pente douce)
const TERRASSES = [];
// plates-formes du sanctuaire (cote fixée) : terrasse du haiden (46,0), plate-forme de la pagode (44,6), replat du shōrō (45,2)
TERRASSES.push({ id: 'terrasse-sanctuaire', nom: 'Terrasse du sanctuaire', h: 46.0, bord: 'ishigaki', poly: [[-523, 124], [-512.5, 120.5], [-503, 124.5], [-500.5, 133], [-503, 141.5], [-511, 146.5], [-521, 145], [-526, 136]] });
TERRASSES.push({ id: 'terrasse-pagode', nom: 'Plate-forme de la pagode', h: 44.6, bord: 'ishigaki', poly: [[-541, 98], [-533, 92.5], [-523.5, 94.5], [-520, 103], [-523, 111], [-531.5, 114], [-540, 109.5]] });

// ================================================================== 5. rues, ruelles, sandō, chemins (lignes de contrôle → courbes)
// kind : rue | ruelle | promenade | sando | sentier ; largeurs aux points de contrôle (variées exprès)
const RUES_DEF = [
  { id: 'grand-rue', nom: 'Grand-Rue du Torii', kind: 'rue', surface: 'terre-bande-dalles', bande_dalles: 1.6, bord: 'caniveau-pierre', lumiere: 'chochin', pts: [[-372.5, 140], [-367, 144.6], [-361.5, 148.4], [-351.4, 152.22], [-341.3, 156.04], [-331.2, 159.86], [-321.1, 163.68], [-311, 167.5]], larg: [4.6, 5.4, 6.4, 5.2, 6.8, 5.6, 6.2, 7.0], droite: 'tronçon bas tracé d’un coup au cordeau quand le marché s’est installé (an 120-200) : 12 boutiques alignées' },
  { id: 'rue-bains', nom: 'Promenade des Bains', kind: 'promenade', surface: 'dalles', bord: 'garde-corps-bois', lumiere: 'chochin', pts: [[-391, 111], [-386, 102], [-382, 93.5], [-379.5, 84.5], [-377.5, 75], [-374, 66.5], [-371.5, 59]], larg: [4.4, 3.4, 4.8, 3.6, 4.2, 3.2, 4.6] },
  { id: 'rue-haute', nom: 'Rue Haute', kind: 'rue', surface: 'dalles', bord: 'caniveau-pierre', lumiere: 'chochin', pts: [[-427, 101], [-436, 91], [-444, 80], [-448, 67], [-446.5, 54], [-451, 41], [-459, 30], [-466, 19], [-470, 7]], larg: [5.0, 4.4, 5.4, 4.0, 4.8, 3.8, 4.6, 5.2, 4.4] },
  { id: 'ruelle-seaux', nom: 'Ruelle des Seaux (le chemin de l’eau)', kind: 'ruelle', surface: 'dalles', bord: 'mousse', lumiere: 'andon', pts: [[-446, 56], [-435, 60.5], [-424, 62], [-413, 67], [-402, 70], [-391, 74.5], [-381, 79]], larg: [2.6, 3.2, 2.1, 2.8, 2.0, 2.6, 3.2] },
  { id: 'ruelle-pruniers', nom: 'Escalier des Pruniers', kind: 'ruelle', surface: 'dalles', bord: 'mur-ishigaki', lumiere: 'andon', pts: [[-498, 52], [-487, 46], [-476, 42.5], [-463, 41], [-452, 41.5]], larg: [2.4, 3.0, 1.9, 2.7, 2.2] },
  { id: 'rue-terrasses', nom: 'Rue des Terrasses', kind: 'ruelle', surface: 'dalles', bord: 'mur-ishigaki', lumiere: 'andon', droite: 'partie haute tirée au cordeau le long de la courbe de niveau des 30 m (an 200) : la terrasse est restée de niveau', pts: [[-463.5, 122.7], [-466.5, 113.5], [-470, 104], [-477, 91], [-484, 78], [-491, 65], [-498, 52], [-507, 41], [-517, 31], [-528, 22.5], [-540, 15.5]], larg: [3.4, 3.0, 2.8, 3.6, 3.0, 3.8, 2.6, 3.2, 3.6, 2.8, 3.0] },
  { id: 'chemin-haut', nom: 'Chemin du Haut (vers la Porte de la Brèche)', kind: 'ruelle', surface: 'pas-japonais', bord: 'mousse', lumiere: 'andon', pts: [[-496, 104], [-501, 95], [-508.5, 86], [-517, 77], [-527, 69], [-540, 62.5], [-555, 59]], larg: [2.6, 2.2, 2.8, 2.4, 3.0, 2.6, 3.2] },
  { id: 'ruelle-vapeur', nom: 'Ruelle de la Vapeur (kakehi)', kind: 'ruelle', surface: 'dalles', bord: 'barriere-bambou', lumiere: 'andon', pts: [[-429, 151], [-420.5, 153.5], [-411, 152], [-402, 148.5]], larg: [2.6, 3.2, 2.0, 2.8] },
  { id: 'rue-moulin', nom: 'Rue du Moulin', kind: 'rue', surface: 'dalles', bord: 'bordure-pierre', lumiere: 'toro', pts: [[-384.5, 157.5], [-387.5, 168], [-391, 179], [-392.5, 191], [-387, 203], [-389, 215], [-396, 227], [-404, 240]], larg: [4.0, 3.4, 4.4, 3.6, 4.2, 3.2, 3.8, 4.6] },
  { id: 'ruelle-forge', nom: 'Ruelle de la Forge', kind: 'ruelle', surface: 'gravier', bord: 'herbe', lumiere: 'andon', pts: [[-391, 179], [-399.5, 186], [-410, 193.5], [-421, 198], [-431, 204]], larg: [2.8, 2.2, 3.2, 2.4, 2.8] },
  { id: 'ruelle-potiers', nom: 'Ruelle des Potiers', kind: 'ruelle', surface: 'gravier', bord: 'herbe', lumiere: 'andon', pts: [[-387, 203], [-376, 199], [-364.5, 192], [-352, 184], [-343, 176], [-338, 169], [-335.5, 163], [-334.5, 158.5]], larg: [2.6, 3.2, 2.2, 2.8, 2.4, 3.0, 2.2, 3.0] },
  { id: 'chemin-cuvette', nom: 'Chemin de la Cuvette (vers la plaine)', kind: 'sentier', surface: 'terre', bord: 'herbe', lumiere: 'aucun', pts: [[-311, 167.5], [-298, 172], [-282, 173], [-264, 170], [-246, 168]], larg: [4.0, 3.6, 3.8, 3.4, 3.6] },
  { id: 'chemin-rizieres', nom: 'Chemin des Rizières', kind: 'sentier', surface: 'terre', bord: 'herbe', lumiere: 'aucun', pts: [[-334, 53], [-322, 42], [-309, 28], [-302, 10], [-306, -8], [-312, -26], [-306, -44], [-290, -58], [-282, -80]], larg: [2.6, 2.2, 2.8, 2.4, 2.2, 2.6, 2.4, 2.2, 2.6] },
];
// sandō (escaliers et rampes en lacets) : pied (torii du parvis) → terrasse du sanctuaire
// sandō : traditionnellement droit, un seul axe du parvis au haiden (cap 75,6 en montant vers l'ouest… le haiden regarde l'axe) ; palier au croisement de la Rue des Terrasses
const SANDO_DEF = { id: 'sando', nom: 'Sandō (montée au sanctuaire)', pts: [[-443, 117.5], [-463.5, 122.7]], larg: 3.2 };
// escalier aux mille torii : deux volées avec un coude, de la Rue des Terrasses à la terrasse du sanctuaire
const MILLE_DEF = [{ de: [-463.5, 122.7], a: [-505.5, 133.5] }];
const H_PALIER_SANDO = r2(clamp(hb(...SANDO_DEF.pts[1]), 29.8, 32.2)); // palier du croisement : bornes tirées des longueurs de volée disponibles (43 + 104 marches)

// ================================================================== 6. ponts (types variés : arche de pierre, arches de bois, ponts-routes, taikobashi, zigzag, dalle, gué, passerelle)
// sur le torrent : position par l'abscisse s du point le plus proche ; longueur = largeur d'eau + culées
const PONTS_DEF = [
  { id: 'lanternes', nom: 'Pont des Lanternes', type: 'arche-bois', pres: [-379, 131], largeur: 2.6, fleche: 1.4, materiau: 'bois', lot: 'A', role: 'relie la place à la Grand-Rue ; W3 depuis sa culée ouest' },
  { id: 'pierre', nom: 'Pont de Pierre des Fondateurs', type: 'arche-pierre', pres: [-391, 152.5], largeur: 3.2, fleche: 1.1, materiau: 'pierre', lot: 'A', role: 'le plus vieux pont : la place → la Rue du Moulin' },
  { id: 'vapeur', nom: 'Pont de la Vapeur', type: 'pont-route-bois', pres: [-360, 87], largeur: 4.2, fleche: 0.4, materiau: 'bois', lot: 'A', role: 'Promenade des Bains → jardin du Grand Ryokan' },
  { id: 'bain', nom: 'Pont du Bain', type: 'arche-bois', pres: [-341.5, 50.5], largeur: 2.2, fleche: 1.2, materiau: 'bois', lot: 'A', role: 'rotenburo → rizières' },
  { id: 'moulin', nom: 'Passerelle du Moulin', type: 'planches', pres: [-411.5, 173.5], largeur: 1.6, fleche: 0.25, materiau: 'bois', lot: 'A', role: 'raccourci de la Source au moulin, sous les embruns' },
  { id: 'saut', nom: 'Dalle du Saut', type: 'dalle-pierre', pres: [-421.5, 179.5], largeur: 1.8, fleche: 0, materiau: 'pierre', lot: 'A', role: 'au-dessus de la cascade de la Résurgence ; plongeon dans la vasque' },
  { id: 'gue', nom: 'Gué des Rizières', type: 'gue-pierres', pres: [-336, -28], largeur: 1.2, fleche: 0, materiau: 'pierre', lot: 'B', role: 'noyé 20 min après la pluie' },
];
// sur l'étang et la cascade (a, b donnés)
const PONTS_LIBRES = [
  { id: 'vermillon', nom: 'Pont Vermillon (taikobashi)', type: 'taikobashi-vermillon', a: [-608, 133.5], b: [-616.5, 131], largeur: 2.2, fleche: 1.8, materiau: 'laque', lot: 'B', role: "vers l'îlot et son torii ; cercle de lune" },
  { id: 'zigzag', nom: 'Planches aux iris (zigzag)', type: 'planches-zigzag', a: [-647, 114], b: [-662, 122], largeur: 1.2, fleche: 0, materiau: 'bois', lot: 'B', role: '« les mauvais esprits ne savent pas tourner »' },
  { id: 'brumes', nom: 'Passerelle des Brumes', type: 'passerelle-cordes', a: [-633, 258], b: [-620, 255], largeur: 1.4, fleche: -0.6, materiau: 'corde', lot: 'B', role: 'au-dessus de la cascade du Dragon' },
];

// ================================================================== 7. ouvrages : le programme (zones.ts) replacé, quartier par quartier
// Chaque ouvrage : id de zones.ts (même script Blender), position, façade (vers un point ou un cap), emprise éventuellement variée.
// « rue » + « s » + « cote » + « recul » : posé le long d'une rue, façade vers la rue, à « recul » m du bord (ou explicite x, z).
const QUARTIERS = [
  { id: 'sources', nom: 'Noyau des Sources', age: 'an 0 à 60', couleur: '#c9792f', caractere: "le plus vieux et le plus serré : maisons mitoyennes, ruelles de 2,5 m, quais de pierre, la Source-Mère et le puits des Fondateurs", densite: 'forte' },
  { id: 'butte', nom: "Butte sacrée de l'Éperon", age: 'an 1 (autel) ; pagode an 60', couleur: '#b23a2a', caractere: 'sanctuaire de l’esprit de la source, pagode sur le nez de l’éperon, cèdres et rochers', densite: 'très faible' },
  { id: 'bains', nom: 'Rive des Bains', age: 'an 60 à 140', couleur: '#3c8f9e', caractere: 'l’eau chaude suit les kakehi jusqu’au torrent : sentō, ryokans, saules, rotenburo', densite: 'moyenne' },
  { id: 'grand-rue', nom: 'Grand-Rue du Torii', age: 'an 120 à 200', couleur: '#d1a53c', caractere: 'le marché des voyageurs, sur la plaine : machiya mitoyennes qui suivent la courbe de la rue', densite: 'forte (front continu)' },
  { id: 'moulin', nom: 'Quartier du Moulin', age: 'an 150 à 230', couleur: '#8a6a3f', caractere: 'artisans et ateliers avec cours, la roue sous la résurgence, bois empilé, potagers', densite: 'moyenne' },
  { id: 'terrasses', nom: 'Les Terrasses', age: 'an 200 à aujourd’hui', couleur: '#6f9a4a', caractere: 'maisons plus récentes en lisière, sur des terrasses en arc autour de l’éperon : jardins, potagers, bambous', densite: 'faible, en grappes' },
  { id: 'etang', nom: "Le Creux de l'Étang", age: 'an 180 à 260', couleur: '#4f7fb8', caractere: 'derrière la butte, la doline et ses koï : pêcheurs, tisserande, maison de thé sur pilotis', densite: 'très faible' },
];
const OUV_DEF = [
  // --- Noyau des Sources (fondation) : la place en deux niveaux, la Source-Mère, le puits, Mamie ; puis la Ruelle des Seaux
  { id: 'puits', q: 'sources', x: -434.5, z: 113, cap: 120, nom: 'Puits des Fondateurs' },
  { id: 'ashiyu', q: 'sources', x: -427, z: 130.5, cap: 340, nom: 'Bain de pieds (ashiyu)' },
  { id: 'chaya', q: 'sources', x: -420.5, z: 92.5, vers: [-419, 110], nom: 'Maison de thé du Cerisier', w: 11, d: 8.5 },
  { id: 'honjin', q: 'sources', x: -461.5, z: 89, vers: [-432, 108], nom: 'Maison de Mamie Capy (honjin)' },
  { id: 'yatai-1', q: 'sources', x: -396.5, z: 121, cap: 285, nom: 'Yatai des patates douces' },
  { id: 'yatai-2', q: 'sources', x: -423.5, z: 106.5, cap: 175, nom: 'Yatai des masques et moulinets' },
  { id: 'yatai-3', q: 'sources', x: -436.5, z: 137.5, cap: 25, nom: 'Yatai des œufs cuits à la source' },
  { id: 'k1', q: 'sources', x: -444, z: 160, vers: [-440, 143], nom: 'Maison de Momo (gardienne des sources)', w: 9.5, d: 7.5 },
  { id: 'n1', q: 'sources', rue: 'rue-haute', s: 25, cote: -1, recul: 1.0, j: 3, nom: 'Chapellerie de Basile' },
  { id: 'l4', q: 'sources', rue: 'ruelle-seaux', s: 9, cote: -1, recul: 1.2, j: -6, nom: 'Maison du lettré', w: 9, d: 7.5 },
  { id: 'n3', q: 'sources', rue: 'ruelle-seaux', s: 21, cote: -1, recul: 2.0, j: 8, nom: 'Maison aux pruniers', w: 8, d: 7 },
  { id: 'v1', q: 'sources', rue: 'ruelle-seaux', s: 34.5, cote: -1, recul: 1.0, j: -4, nom: 'Maison des porteurs d’eau', w: 9, d: 7 },
  { id: 'l5', q: 'sources', rue: 'ruelle-seaux', s: 45.5, cote: -1, recul: 2.6, j: 12, nom: 'Grenier des Sources (kura)' },
  { id: 'n5', q: 'sources', rue: 'ruelle-seaux', s: 13, cote: 1, recul: 1.6, j: 5, nom: 'Studio du photographe', w: 8.5, d: 8 },
  { id: 'l2', q: 'sources', rue: 'ruelle-seaux', s: 27, cote: 1, recul: 2.8, j: -9, nom: 'Maison de la sage-femme', w: 10, d: 8 },
  { id: 'v2', q: 'sources', rue: 'ruelle-seaux', s: 51, cote: 1, recul: 1.4, j: 7, nom: 'Maison du baigneur', w: 8, d: 8 },
  // --- Rive des Bains (promenade ouest, saules) et rive est (Grand Ryokan, Ryokan du Torrent)
  { id: 'sento', q: 'bains', rue: 'rue-bains', s: 7, cote: 1, recul: 1.2, nom: 'Bains publics de la Croisée (sentō)' },
  { id: 'e3', q: 'bains', rue: 'rue-bains', s: 26.2, cote: 1, recul: 1.8, nom: 'Petit ryokan Momiji', w: 11, d: 11 },
  { id: 'y2', q: 'bains', rue: 'rue-bains', s: 42.5, cote: 1, recul: 0.8, j: 6, nom: 'Boutique de serviettes et de savons', w: 7.5, d: 7 },
  { id: 'y1', q: 'bains', rue: 'rue-bains', s: 53, cote: 1, recul: 1.6, j: 6, nom: 'Maison du masseur', w: 8, d: 7.5 },
  { id: 'datsuijo', q: 'bains', x: -373.5, z: 46.5, vers: [-361, 46], nom: 'Vestiaire des bains (datsuijo)' },
  { id: 'rotenburo-toit', q: 'bains', x: -366.5, z: 39.5, cap: 135, nom: 'Auvent du rotenburo' },
  { id: 'grand-ryokan', q: 'bains', x: -346, z: 106, vers: [-366, 103], nom: 'Grand Ryokan Yuzu-no-Yado', axe: 'riviere' },
  { id: 'ryokan-annexe', q: 'bains', x: -328.5, z: 92, vers: [-346, 86], nom: 'Pavillon du jardin du Ryokan' },
  { id: 'ryokan-torrent', q: 'bains', x: -334, z: 70.5, vers: [-350, 68], nom: 'Ryokan du Torrent', axe: 'riviere' },
  // --- Grand-Rue du Torii (s depuis le Pont des Lanternes ; côté +1 = nord, côté torrent)
  { id: 'e1', q: 'grand-rue', rue: 'grand-rue', s: 6.5, cote: 1, recul: 0.9, nom: 'Confiserie de Fumi (manjū)' },
  { id: 'e2', q: 'grand-rue', rue: 'grand-rue', s: 19.8, cote: 1, recul: 1.3, nom: 'Échoppe des lanternes de papier' },
  { id: 'e4', q: 'grand-rue', rue: 'grand-rue', s: 29.5, cote: 1, recul: 0.5, nom: 'Marchand de yuzus' },
  { id: 'e5', q: 'grand-rue', rue: 'grand-rue', s: 38.6, cote: 1, recul: 1.1, nom: 'Atelier de jouets en bois' },
  { id: 'e7', q: 'grand-rue', rue: 'grand-rue', s: 47.8, cote: 1, recul: 3.2, j: 7, nom: 'Grenier blanc (kura)' },
  { id: 'e6', q: 'grand-rue', rue: 'grand-rue', s: 57.5, cote: 1, recul: 2.6, j: -5, nom: 'Maison aux glycines', w: 10, d: 8.5 },
  { id: 'w1', q: 'grand-rue', rue: 'grand-rue', s: 6, cote: -1, recul: 2.2, j: 18, nom: 'Maison de Capy (départ)' },
  { id: 'w2', q: 'grand-rue', rue: 'grand-rue', s: 17.5, cote: -1, recul: 0.8, nom: 'Restaurant de ramen et de soba (comptoir, vapeur)' },
  { id: 'w3', q: 'grand-rue', rue: 'grand-rue', s: 27.6, cote: -1, recul: 1.2, nom: 'Échoppe de dango' },
  { id: 'w4', q: 'grand-rue', rue: 'grand-rue', s: 36.2, cote: -1, recul: 0.6, nom: 'Marchand de parapluies en papier' },
  { id: 'w5', q: 'grand-rue', rue: 'grand-rue', s: 50, cote: -1, recul: 1.4, j: 4, nom: 'Herboristerie et thé' },
  { id: 'w8', q: 'grand-rue', rue: 'grand-rue', s: 60.5, cote: -1, recul: 2.8, j: -10, nom: 'Maison du gardien du torii', w: 7, d: 6.5 },
  // --- Quartier du Moulin (au sud du torrent, sous la résurgence)
  { id: 'moulin', q: 'moulin', x: -403.5, z: 193.5, vers: [-397, 182], nom: 'Moulin de Tanzō' },
  { id: 'l3', q: 'moulin', rue: 'ruelle-forge', s: 30, cote: -1, recul: 2.0, j: 6, nom: 'Maison du forgeron', w: 10.5, d: 8 },
  { id: 'n7', q: 'moulin', rue: 'rue-moulin', s: 54, cote: 1, recul: 1.4, j: -6, nom: 'Atelier du charpentier', w: 10, d: 9 },
  { id: 'n2', q: 'moulin', rue: 'rue-moulin', s: 63, cote: -1, recul: 3.0, j: 11, nom: 'Grenier à riz (kura)' },
  { id: 'n6', q: 'moulin', rue: 'rue-moulin', s: 76.5, cote: 1, recul: 4.4, j: 8, nom: 'Maison du vannier', w: 11, d: 8 },
  { id: 'n8', q: 'moulin', rue: 'rue-moulin', s: 86, cote: -1, recul: 3.6, j: -14, nom: 'Maison de la lisière sud', w: 8, d: 7 },
  { id: 'e8', q: 'moulin', rue: 'ruelle-potiers', s: 13.5, cote: 1, recul: 1.8, j: 5, nom: 'Maison du potier (four)', w: 9, d: 8.5 },
  { id: 'w7', q: 'moulin', rue: 'ruelle-potiers', s: 26, cote: -1, recul: 2.6, j: -9, nom: 'Maison aux kakis', w: 9.5, d: 7.5 },
  { id: 'l1', q: 'moulin', rue: 'ruelle-potiers', s: 38, cote: 1, recul: 1.4, j: 12, nom: 'Maison du teinturier', w: 8.5, d: 7 },
  { id: 'w6', q: 'moulin', rue: 'ruelle-potiers', s: 46, cote: -1, recul: 3.4, j: -4, nom: 'Maison du sabotier', w: 7.5, d: 7 },
  // --- Butte sacrée de l'Éperon (et Gorō au pied des mille torii)
  { id: 'haiden', q: 'butte', x: -507.5, z: 134, cap: 75, nom: 'Oratoire (haiden)', plate: 'terrasse-sanctuaire' },
  { id: 'honden', q: 'butte', x: -518, z: 136, cap: 75, nom: 'Sanctuaire principal (honden)', plate: 'terrasse-sanctuaire' },
  { id: 'temizuya', q: 'butte', x: -506, z: 125.5, cap: 165, nom: 'Fontaine aux ablutions (temizuya)', plate: 'terrasse-sanctuaire' },
  { id: 'shoro', q: 'butte', x: -514.5, z: 122.5, cap: 40, nom: 'Pavillon de la cloche (shōrō)', plate: 'terrasse-sanctuaire' },
  { id: 'pagode', q: 'butte', x: -531, z: 103.5, cap: 60, nom: 'Pagode aux cinq toits', plate: 'terrasse-pagode' },
  { id: 'n9', q: 'butte', rue: 'rue-terrasses', s: 31, cote: 1, recul: 1.4, j: -5, nom: 'Maison de Gorō (veilleur)', w: 8.5, d: 7.5 },
  // --- Les Terrasses (en arc autour du nez de l'éperon) et la lisière de la Rue Haute
  { id: 'p1', q: 'terrasses', rue: 'rue-terrasses', s: 45, cote: -1, recul: 1.6, j: -6, nom: 'Maison du calligraphe', w: 9, d: 7.5 },
  { id: 'p2', q: 'terrasses', rue: 'rue-terrasses', s: 58, cote: 1, recul: 4.0, j: 9, nom: 'Maison aux bonsaïs', w: 8, d: 8 },
  { id: 'p4', q: 'terrasses', rue: 'rue-terrasses', s: 71, cote: -1, recul: 2.8, j: 4, nom: 'Maison du sonneur de flûte', w: 10, d: 7 },
  { id: 'p5', q: 'terrasses', rue: 'rue-terrasses', s: 86, cote: 1, recul: 1.4, j: -11, nom: 'Maison aux glycines blanches', w: 8.5, d: 7.5 },
  { id: 'l7', q: 'terrasses', rue: 'chemin-haut', s: 40, cote: -1, recul: 2.0, j: -3, nom: 'Maison du cueilleur de thé', w: 9, d: 7 },
  { id: 'n4', q: 'terrasses', rue: 'rue-haute', s: 57, cote: 1, recul: 2.4, j: -8, nom: 'Maison des jumeaux', w: 11, d: 8 },
  { id: 'p6', q: 'terrasses', rue: 'rue-haute', s: 76, cote: -1, recul: 2.0, j: 13, nom: 'Maison de la conteuse', w: 9, d: 8.5 },
  { id: 'l6', q: 'terrasses', rue: 'rue-haute', s: 93, cote: 1, recul: 3.0, j: 6, nom: 'Maison de l’apiculteur', w: 9.5, d: 8.5 },
  { id: 'j1', q: 'terrasses', rue: 'rue-haute', s: 100, cote: -1, recul: 4.2, j: 15, nom: 'Maison neuve de la lisière', w: 7.5, d: 6.5 },
  // --- Le Creux de l'Étang (derrière la butte)
  { id: 'chashitsu', q: 'etang', x: -598.5, z: 152, vers: [-625, 150], nom: "Maison de thé de l'étang (pilotis)" },
  { id: 'p3', q: 'etang', x: -593, z: 111.5, vers: [-615, 125], nom: 'Maison de Nina (pêcheuse)', w: 10, d: 7.5 },
  { id: 'j2', q: 'etang', x: -582, z: 92, vers: [-600, 108], nom: 'Maison de la tisserande', w: 9, d: 8 },
  { id: 'p7', q: 'etang', x: -611.5, z: 93, vers: [-622, 112], nom: 'Maison du vieux pêcheur', w: 8, d: 7 },
  // --- Belvédère (W2) : voir PLAN.md §5 (garder (−430, −570) ou poser le Belvédère de la Brèche)
  { id: 'belvedere', q: 'etang', x: -430, z: -570, cap: 172, nom: 'Pavillon du Belvédère (W2)' },
];
// variantes de toit et d'étages : on casse l'uniformité (6 variantes par type dans la recette P1 ; jamais 3 toits identiques à la suite)
const VARIANTE = {
  // id: [étages, toit zones.ts]
  e1: [2, 'kirizuma'], e2: [2, 'irimoya'], e4: [1, 'kirizuma'], e5: [2, 'kirizuma'], e6: [1, 'irimoya'], e8: [1, 'kayabuki'],
  w1: [2, 'kirizuma'], w2: [2, 'irimoya'], w3: [1, 'kirizuma'], w4: [2, 'kirizuma'], w5: [1, 'irimoya'], w6: [1, 'kayabuki'], w7: [2, 'kirizuma'], w8: [1, 'yosemune'],
  n1: [2, 'kirizuma'], n3: [1, 'kayabuki'], n4: [2, 'irimoya'], n5: [2, 'kirizuma'], n6: [1, 'kirizuma'], n7: [1, 'kirizuma'], n8: [1, 'kayabuki'], n9: [2, 'irimoya'],
  l1: [1, 'irimoya'], l2: [2, 'kirizuma'], l3: [1, 'kirizuma'], l4: [1, 'yosemune'], l6: [1, 'kayabuki'], l7: [1, 'kirizuma'],
  p1: [1, 'kirizuma'], p2: [2, 'irimoya'], p3: [1, 'kayabuki'], p4: [1, 'kirizuma'], p5: [2, 'kirizuma'], p6: [1, 'yosemune'], p7: [1, 'kayabuki'],
  y1: [1, 'irimoya'], y2: [2, 'kirizuma'], v1: [2, 'kirizuma'], v2: [1, 'kayabuki'], k1: [1, 'irimoya'], j1: [1, 'kirizuma'], j2: [2, 'kirizuma'],
};

// ================================================================== construction : rues
const RUES = RUES_DEF.map((r) => { const pts = courbe(r.pts, 1); return { ...r, ctrl: r.pts, pts, S: polyInfo(pts), largeurs: valeursLe(r.pts, r.larg, pts) }; });
const rue = (id) => RUES.find((r) => r.id === id);
function surRue(r, s) { const p = at(r.pts, r.S, s), k = clamp(Math.round(s), 0, r.largeurs.length - 1); return { ...p, l: r.largeurs[k] }; }
// terrasses en arc le long d'une rue : bande [d1, d2] d'un côté, entre s0 et s1, bord extérieur ondulé (± 1,2 m), cote = rue + dh
function terrasseLe(id, nom, rueId, s0, s1, cote, d1, d2, dh, bord = 'ishigaki') {
  const r = rue(rueId), inner = [], outer = [];
  for (let s = s0; s <= s1 + 0.01; s += 3) { const p = surRue(r, s), nx = p.dz * cote, nz = -p.dx * cote; const e = d2 + 1.2 * fbm(s / 7 + d2, 40 + s0); inner.push([p.x + nx * (p.l / 2 + d1), p.z + nz * (p.l / 2 + d1)]); outer.push([p.x + nx * (p.l / 2 + e), p.z + nz * (p.l / 2 + e)]); }
  let h = 0, n = 0; for (let s = s0; s <= s1; s += 2) { const p = surRue(r, s); h += hb(p.x, p.z); n++; }
  return { id, nom, h: r2(h / n + dh), bord, rue: rueId, poly: [...inner, ...outer.reverse()].map((q) => q.map(r2)) };
}
TERRASSES.push(
  terrasseLe('terrasses-basse-1', 'Terrasse basse des Terrasses (nord)', 'rue-terrasses', 35, 63, -1, 0.4, 15, -0.9),
  terrasseLe('terrasses-basse-2', 'Terrasse basse des Terrasses (sud)', 'rue-terrasses', 65, 97, -1, 0.4, 14, -0.7),
  terrasseLe('terrasses-haute-1', 'Terrasse haute de Gorō', 'rue-terrasses', 21, 45, 1, 0.4, 12.5, 1.6),
  terrasseLe('terrasses-haute-2', 'Terrasse haute des bonsaïs', 'rue-terrasses', 49, 95, 1, 0.4, 12, 1.9),
  terrasseLe('terrasses-chemin-haut', 'Terrasse du cueilleur de thé', 'chemin-haut', 28, 56, -1, 0.4, 11, -0.8),
  terrasseLe('terrasses-rue-haute', 'Terrasse des jumeaux', 'rue-haute', 54, 70, 1, 0.4, 13, 0.6),
);

// ================================================================== ouvrages : placement
const BZ = Object.fromEntries(Zs.BUILDINGS.map((b) => [b.id, b]));
const OUV0 = [];
// alignements voulus (déclarés) : le haiden et le honden sur l'axe du sanctuaire
const ALIGNE = { haiden: 'axe-sanctuaire', honden: 'axe-sanctuaire' };
const ecartAngle90 = (a, b) => { let d = (((a - b) * 180 / Math.PI) % 90 + 90) % 90; return Math.min(d, 90 - d); };
function ecartRectsO(A, Bq) { let m = Infinity; for (const [P, Q] of [[A, Bq], [Bq, A]]) { const C = coins(P); for (let k = 0; k < 4; k++) { const [ax, az] = C[k], [bx, bz] = C[(k + 1) % 4]; for (let t = 0; t < 1; t += 0.1) m = Math.min(m, distRectO(ax + (bx - ax) * t, az + (bz - az) * t, Q)); } } return m; }
// règle R3 (décision du client du 2026-12-03) : une maison s'oriente sur SA rue, façade parallèle à la rue.
// Le naturel vient du tracé des rues, pas de maisons tournées au hasard. Une maison n'est tournée que si elle a une raison écrite :
const RAISON = {
  w1: [18, 'angle de rue : tête du Pont des Lanternes, la porte de Capy regarde la place'],
  w8: [-10, 'angle de rue : le gardien regarde son Grand Torii'],
  n8: [-14, 'pente : maison de lisière posée sur la courbe de niveau, pas sur la rue'],
  p5: [-11, 'pente : suit le bord ondulé de la terrasse haute'],
  j1: [15, 'vue : la maison neuve tourne sa véranda vers l’Aurore'],
};
function placer(d, b, dj) {
  const w = d.w ?? b.w, dd = d.d ?? b.d; let x = d.x, z = d.z, yaw;
  if (d.rue) {
    const r = rue(d.rue), p = surRue(r, d.s), nx = p.dz * d.cote, nz = -p.dx * d.cote; // normale vers le côté
    const j = ((RAISON[d.id]?.[0] ?? 0) + dj) * Math.PI / 180, fx = -nx, fz = -nz; // façade vers la rue (parallèle), sauf raison
    const off = p.l / 2 + d.recul + dd / 2 + (w / 2) * Math.abs(Math.sin(j)); x = p.x + nx * off; z = p.z + nz * off; // un coin ne mord jamais la rue
    yaw = yawFace(fx * Math.cos(j) - fz * Math.sin(j), fx * Math.sin(j) + fz * Math.cos(j));
  } else {
    if (d.vers) yaw = yawFace(d.vers[0] - x, d.vers[1] - z);
    else { const c = d.cap * Math.PI / 180; yaw = yawFace(Math.sin(c), -Math.cos(c)); }
    if (d.axe === 'riviere') { // le Grand Ryokan suit la rivière : grand côté parallèle au courant, façade vers l'eau
      const p = at(TP, TS, sTorrent(x, z)); const f = [-p.dz, p.dx]; const vx = (d.vers[0] - x), vz = (d.vers[1] - z); const sg = (vx * f[0] + vz * f[1]) > 0 ? 1 : -1; yaw = yawFace(f[0] * sg, f[1] * sg);
    }
    yaw += dj * Math.PI / 180;
  }
  return { x, z, w, d: dd, yaw };
}
for (const d of OUV_DEF) {
  const b = BZ[d.id]; if (!b) throw new Error('ouvrage inconnu ' + d.id);
  const g = placer(d, b, 0);
  const [et, toitZ] = VARIANTE[d.id] ?? [b.floors, b.roof];
  const RAISON_LIEU = { chaya: 'place : la maison de thé regarde le Grand Cerisier, pas la ruelle qui la longe', moulin: 'eau : le moulin suit son bief et sa roue, pas la rue' };
  const raison = d.rue ? (RAISON[d.id]?.[1] ?? null) : 'hors rue : ' + (d.axe === 'riviere' ? 'grand côté le long du torrent' : d.plate ? 'sur la terrasse du sanctuaire, axe du sandō' : d.vers ? (RAISON_LIEU[d.id] ?? 'regarde son lieu (place, eau, étang)') : 'cap ' + d.cap);
  OUV0.push({ id: d.id, q: d.q, nom: d.nom ?? b.name, type: b.type, ...g, etages: et, roofZ: toitZ, rue: d.rue, cote: d.cote, s: d.s, recul: d.recul, plate: d.plate, alignement: ALIGNE[d.id], raison_angle: raison });
}

// ================================================================== calque : opérations dans l'ordre
const EMPRISE = [[-700, -60], [-640, -10], [-560, -105], [-470, -108], [-405, -60], [-330, -125], [-270, -120], [-262, -40], [-290, 70], [-280, 150], [-236, 158], [-236, 186], [-300, 192], [-368, 252], [-418, 262], [-470, 245], [-540, 214], [-590, 222], [-608, 300], [-650, 302], [-690, 240], [-700, 180]];
const dansEmprise = (x, z) => dansPoly(x, z, EMPRISE);
function pourChaque(fn, boite) {
  const [xa, xb, za, zb] = boite ?? [-760, -180, -160, 320];
  for (let j = Math.max(J0, I(za)); j <= Math.min(J1, I(zb)); j++) for (let i = Math.max(I0, I(xa)); i <= Math.min(I1, I(xb)); i++) {
    const x = X(i), z = X(j); if (!dansEmprise(x, z)) continue;
    const k = k_(i, j), v = fn(x, z, H[k], B(i, j)); if (v !== undefined) H[k] = v;
  }
}
const bboxPoly = (P, m) => [Math.min(...P.map((p) => p[0])) - m, Math.max(...P.map((p) => p[0])) + m, Math.min(...P.map((p) => p[1])) - m, Math.max(...P.map((p) => p[1])) + m];
// (a) plates-formes : places et terrasses (bord en ishigaki : marche nette ; bord en talus : raccord de 4 m)
const MURS_ISHI = []; // murs de soutènement (format murs_terrasse)
function plateforme(P, h, bord, talus = 4) {
  pourChaque((x, z, cur) => {
    if (dansPoly(x, z, P)) return h;
    const e = distPoly(x, z, P); const L = bord === 'ishigaki' ? 1.2 : talus; if (e > L) return;
    return lerp(h, cur, sstep(e / L));
  }, bboxPoly(P, 6));
}
for (const p of PLACES) plateforme(p.poly, p.h, 'ishigaki');
for (const t of TERRASSES) plateforme(t.poly, t.h, t.bord);
// (b) plates-formes des ouvrages (soubassement : sol nivelé à la cote du point haut de l'emprise, moins 0,1 ; marge 1,2 m)
const OUV = [];
for (const o of OUV0) {
  if (o.id === 'belvedere') { OUV.push({ ...o, pad: null }); continue; }
  const C = coins(o); const solsC = [...C, [o.x, o.z]].map(([x, z]) => hf(x, z));
  let pad;
  const terr = TERRASSES.find((t) => dansPoly(o.x, o.z, t.poly));
  if (o.plate) pad = TERRASSES.find((t) => t.id === o.plate).h;
  else if (terr) { pad = terr.h; o.plate = terr.id; }
  else { const place = PLACES.find((p) => dansPoly(o.x, o.z, p.poly)); pad = place ? place.h :r2((Math.max(...solsC) * 0.45 + (solsC.reduce((a, b) => a + b) / 5) * 0.55)); }
  OUV.push({ ...o, pad });
}
for (const o of OUV) {
  if (o.pad === null || o.plate || ['yatai'].includes(o.type)) continue;
  const m = 1.3, bx = [o.x - 14, o.x + 14, o.z - 14, o.z + 14];
  pourChaque((x, z, cur) => { if (dansRectO(x, z, o, m)) return o.pad; const e = distRectO(x, z, o) - m; if (e > 3) return; return lerp(o.pad, cur, sstep(e / 3)); }, bx);
}
// (c) rues : profil en long lissé (pente ≤ 9 % hors escaliers), corridor nivelé en travers (dévers ≤ 2 %)
const PROFILS = {};
for (const r of RUES) {
  if (r.kind === 'sentier' && !['chemin-rizieres', 'chemin-cuvette'].includes(r.id)) continue;
  const n = r.pts.length, h0 = r.pts.map(([x, z]) => hf(x, z));
  // ancrages : places et plates-formes traversées gardent leur cote
  let h = h0.slice();
  for (let it = 0; it < 6; it++) h = h.map((v, q) => { let a = 0, c = 0; for (let o = -4; o <= 4; o++) { const qq = clamp(q + o, 0, n - 1); a += h[qq]; c++; } return a / c; });
  for (let q = 0; q < n; q++) { const [x, z] = r.pts[q]; const pl = PLACES.find((p) => dansPoly(x, z, p.poly)); if (pl) h[q] = pl.h; }
  // carrefours : une rue qui part d'une rue déjà nivelée en reprend la cote (raccord sur 15 m, jamais de marche au croisement)
  for (const bout of [0, n - 1]) { const [x, z] = r.pts[bout]; for (const r2_ of RUES) { if (r2_ === r || !PROFILS[r2_.id]) continue; const p = proj(r2_.pts, r2_.S, x, z); if (p.d > r2_.largeurs[clamp(Math.round(p.s), 0, r2_.largeurs.length - 1)] / 2 + 1.5) continue; const dh = PROFILS[r2_.id][clamp(Math.round(p.s), 0, PROFILS[r2_.id].length - 1)] - h[bout]; for (let q = 0; q < n; q++) { const dist = Math.abs(q - bout); if (dist < 15) h[q] += dh * (1 - sstep(dist / 15)); } break; } }
  if (r.id === 'rue-terrasses') { const dh = H_PALIER_SANDO - h[0]; for (let q = 0; q < Math.min(n, 15); q++) h[q] += dh * (1 - sstep(q / 15)); } // la rue part du palier du sandō
  PROFILS[r.id] = h;
  pourChaque((x, z, cur) => {
    const p = proj(r.pts, r.S, x, z); const q = clamp(Math.round(p.s), 0, n - 1); const lw = r.largeurs[q] / 2 + 0.4;
    if (p.d > lw + 2.5) return; if (PLACES.some((pl) => dansPoly(x, z, pl.poly))) return;
    const hr = h[q]; if (p.d <= lw) return hr; if (TERRASSES.some((t) => dansPoly(x, z, t.poly))) return; return lerp(hr, cur, sstep((p.d - lw) / 2.5));
  }, bboxPoly(r.pts, 6));
}
// (d) yubatake creusé dans la pente, Source-Mère, ashiyu, rotenburo
pourChaque((x, z, cur) => { if (x >= YUB.x0 && x <= YUB.x1 && z >= YUB.z0 && z <= YUB.z1) { const t = (x - YUB.x0) / (YUB.x1 - YUB.x0); return Math.min(cur, lerp(YUB.tete, YUB.pied, t) - YUB.prof); } }, [YUB.x0 - 2, YUB.x1 + 2, YUB.z0 - 2, YUB.z1 + 2]);
pourChaque((x, z, cur) => Math.hypot(x - SOURCE_MERE.x, z - SOURCE_MERE.z) <= SOURCE_MERE.r ? Math.min(cur, SOURCE_MERE.fond) : undefined, [SOURCE_MERE.x - 3, SOURCE_MERE.x + 3, SOURCE_MERE.z - 3, SOURCE_MERE.z + 3]);
{ // rotenburo : plancher au sol nivelé local
  const sol = r2(hf(ROT.x, ROT.z)); Object.assign(ROT, { plancher: sol, eau: r2(sol - 0.6), banquette: r2(sol - 0.6 - 0.45), fosse: r2(sol - 0.6 - 0.75) });
  pourChaque((x, z, cur) => { const d = Math.hypot(x - ROT.x, z - ROT.z); if (d <= ROT.r - 0.4) return Math.min(cur, ROT.fosse); if (d <= ROT.r + 2.5) return lerp(ROT.plancher, cur, sstep((d - ROT.r + 0.4) / 2.9)); }, [ROT.x - 13, ROT.x + 13, ROT.z - 13, ROT.z + 13]);
}
// (e) torrent : lit creusé ; berges selon leur genre (quai = mur, pente:p = talus de pente p, plage = galets en pente douce, roseaux)
const pentePour = (b) => b === 'quai' ? null : b === 'rochers' ? 0.7 : +(b.split(':')[1] ?? 0.3);
pourChaque((x, z, cur, base) => {
  const p = proj(TP, TS, x, z); if (p.d > 22) return; const e = echAt(p.s);
  const gauche = p.side > 0, berge = gauche ? e.bg : e.bd;
  // bord d'eau irrégulier : ± 0,25 à 0,6 m selon le genre (jamais un biseau droit)
  const rug = berge === 'quai' ? 0.18 * fbm(p.s / 2.2, gauche ? 21 : 22) : (berge === 'rochers' ? 0.6 : 0.45) * fbm(p.s / 4.5, gauche ? 31 : 32);
  const demi = e.largeur / 2 + rug, fondC = e.niveau - e.profondeur;
  if (p.d <= demi) return Math.min(cur, fondC + 0.35 * Math.pow(p.d / demi, 2) + (e.genre === 'bouches' ? -0.6 * (1 - p.d / demi) : 0));
  if (berge === 'quai') return p.d <= demi + 0.3 ? Math.min(cur, e.niveau - 0.2) : undefined; // le mur porte la rive (blockout : murs_torrent)
  const pente = pentePour(berge), hb0 = e.niveau + 0.12; const L = Math.max(0.5, (cur - hb0) / pente);
  if (cur <= hb0) return; if (p.d - demi > L) return;
  return Math.min(cur, hb0 + (p.d - demi) * pente);
}, [-450, -270, -110, 200]);
// fosse de la roue du moulin (roue à augets alimentée par-dessus : bief en bois depuis la vasque de la résurgence)
const ROUE = { x: -413.5, z: 185.5, diametre: 5.5, largeur: 1.2, centre: null, axe_lacet: 0 };
{ const haut = T_NIV[0] - 0.55; ROUE.centre = r2(haut - 0.15 - ROUE.diametre / 2); ROUE.haut = r2(haut); ROUE.fosse = r2(ROUE.centre - ROUE.diametre / 2 - 0.4); }
pourChaque((x, z, cur) => (Math.abs(x - ROUE.x) <= 3.4 && Math.abs(z - ROUE.z) <= 1.4) ? Math.min(cur, ROUE.fosse) : undefined, [ROUE.x - 5, ROUE.x + 5, ROUE.z - 4, ROUE.z + 4]);
// canal de fuite de la roue vers le torrent (rigole de 1,2 m)
const FUITE = [[ROUE.x + 1, ROUE.z - 1.5], [-410, 179], [-408.5, 173]];
{ const S = polyInfo(FUITE); pourChaque((x, z, cur) => { const p = proj(FUITE, S, x, z); if (p.d > 0.9) return; return Math.min(cur, lerp(ROUE.fosse + 0.1, 24.1, p.s / S[2])); }, [-418, -404, 168, 190]); }
// (f) étang : approfondi à 2 m au centre de la doline, perte en entonnoir, îlot
pourChaque((x, z, cur) => {
  let t = cur;
  if (cur < ETANG.eau - 0.2) { const q = Math.hypot((x - ETANG.x) / ETANG.rx, (z - ETANG.z) / ETANG.rz); t = Math.min(cur, lerp(ETANG.fond, cur, sstep((q - 0.35) / 0.55))); }
  const di = Math.hypot(x - ETANG.ilot.x, z - ETANG.ilot.z); if (di <= ETANG.ilot.r) t = Math.max(t, ETANG.ilot.h); else if (di <= ETANG.ilot.r + 3) t = Math.max(t, lerp(ETANG.ilot.h, t, (di - ETANG.ilot.r) / 3));
  const dp = Math.hypot(x - PERTE.x, z - PERTE.z); if (dp <= PERTE.r) t = Math.min(t, lerp(PERTE.fond, ETANG.fond, dp / PERTE.r));
  return t;
}, [-680, -580, 95, 200]);
// lit de la cascade du Dragon et des Trois Marches (sous la face du massif : vasques)
{ const P = DRAGON.map((p) => [p[0], p[1]]), S = polyInfo(P); pourChaque((x, z, cur) => { const p = proj(P, S, x, z); if (p.d > 2.2) return; const k = p.k, niv = lerp(DRAGON[k][2], DRAGON[k + 1][2], p.t); return Math.min(cur, niv - 0.5 - 0.6 * (1 - p.d / 2.2)); }, [-640, -612, 190, 300]); }

// ================================================================== escaliers (marche 0,15, giron 0,30, palier de 1,2 m toutes les 12 marches) : sandō, mille torii, rues en pente
function escalier(id, nom, bas, haut, largeur, hBas, hHaut, couloir = true) {
  const R = hHaut - hBas, n = Math.max(1, Math.ceil(R / 0.15 - 1e-6)), contre = R / n, paliers = Math.floor((n - 1) / 12);
  const Lh = Math.hypot(haut[0] - bas[0], haut[1] - bas[1]), ux = (haut[0] - bas[0]) / Lh, uz = (haut[1] - bas[1]) / Lh;
  const Lmin = n * 0.30 + paliers * 1.2; const giron = n > 0 ? Math.max(0.30, (Lh - paliers * 1.2) / n) : 0.3;
  const marches = []; let s = 0;
  for (let k = 1; k <= n; k++) { const g = (k % 12 === 0 && k < n) ? giron + 1.2 : giron; marches.push({ s0: r2(s), s1: r2(s + g), h: r2(hBas + k * contre) }); s += g; }
  return { id, nom, haut: haut.map(r2), bas: bas.map(r2), dir: [r2(ux), r2(uz)], largeur, hBas: r2(hBas), hHaut: r2(hHaut), n, contremarche: r2(contre), giron: r2(giron), longueur: r2(s), longueur_dispo: r2(Lh), trop_court: Lmin > Lh + 0.01, marches, couloir };
}
const ESC = [];
// volées le long d'une ligne brisée : la montée se répartit au prorata des longueurs (paliers aux coudes)
function volees(idb, nomb, P, hDe, hA, largeur) {
  const L = []; for (let k = 0; k < P.length - 1; k++) L.push(Math.hypot(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1]));
  const Lt = L.reduce((a, b) => a + b), n = Math.ceil((hA - hDe) / 0.15); let h = hDe, acc = 0;
  for (let k = 0; k < L.length; k++) { acc += L[k]; const nk = k === L.length - 1 ? Math.round((hA - h) / 0.15) : Math.round(n * acc / Lt) - Math.round((h - hDe) / 0.15); const h1 = k === L.length - 1 ? hA : r2(h + nk * 0.15); if (h1 - h > 0.05 && L[k] > 1) ESC.push(escalier(idb + '-' + (k + 1), nomb + ' (volée ' + (k + 1) + ')', P[k], P[k + 1], largeur, r2(h), r2(h1))); h = h1; }
}
{ volees('sando', 'Sandō', SANDO_DEF.pts, PLACES[0].h, H_PALIER_SANDO, SANDO_DEF.larg); }
{ volees('mille-torii', 'Escalier aux mille torii', [MILLE_DEF[0].de, MILLE_DEF[0].a], H_PALIER_SANDO, 46.0, 2.6); }
// escaliers des rues : on remplace par des volées les tronçons de plus de 12 % (après nivellement)
for (const r of RUES) {
  if (r.kind === 'sentier') continue;
  const h = PROFILS[r.id]; if (!h) continue; let k0 = null;
  for (let q = 1; q < r.pts.length; q++) {
    const g = Math.abs(h[q] - h[q - 1]);
    if (g > 0.10 && k0 === null) k0 = q - 1;
    if ((g <= 0.10 || q === r.pts.length - 1) && k0 !== null) { const k1 = q; if (Math.abs(h[k1] - h[k0]) > 0.6) { // volées qui suivent la courbe de la rue (une volée tous les ~5 m, paliers aux coudes)
        let P = []; for (let q2 = k0; q2 < k1; q2 += 5) P.push(r.pts[q2]); if (k1 - k0 - 5 * (P.length - 1) < 2.5 && P.length > 1) P.pop(); P.push(r.pts[k1]);
        const monte = h[k1] > h[k0]; if (!monte) P = P.reverse(); volees(r.id + '-esc' + k0, r.nom + ' (escalier)', P, r2(Math.min(h[k0], h[k1])), r2(Math.max(h[k0], h[k1])), Math.max(1.6, r.largeurs[k0] - 0.6)); } k0 = null; }
  }
}
// couloirs : sol abaissé sous les marches (blocs pleins posés jusqu'au sol), sol remonté autour à la cote de la marche
for (const e of ESC) {
  const P = [e.bas, e.haut], S = polyInfo(P);
  pourChaque((x, z, cur) => { const p = proj(P, S, x, z); if (p.s <= 0.01 || p.s >= e.longueur_dispo - 0.01) return; let hs = e.hBas; for (const m of e.marches) if (p.s >= m.s0) hs = m.h; if (p.d <= e.largeur / 2 + 0.3) return hs - 0.1; if (p.d <= e.largeur / 2 + 2.2) return lerp(hs, cur, sstep((p.d - e.largeur / 2 - 0.3) / 1.9)); }, bboxPoly(P, 5));
}
for (const e of ESC) for (const m of e.marches) {
  const sm = (m.s0 + m.s1) / 2, x = e.bas[0] + e.dir[0] * sm, z = e.bas[1] + e.dir[1] * sm;
  let sol = Infinity; for (const o of [-e.largeur / 2, 0, e.largeur / 2]) for (const s of [m.s0, m.s1]) sol = Math.min(sol, hf(e.bas[0] + e.dir[0] * s - e.dir[1] * o, e.bas[1] + e.dir[1] * s + e.dir[0] * o));
  Object.assign(m, { x: r2(x), z: r2(z), sol: r2(Math.min(sol, m.h - 0.15)) });
}

// ================================================================== murs : ishigaki des plates-formes et des parcelles, quais du torrent, murets de jardin
// ishigaki partout où une plate-forme (place, terrasse, parcelle) domine son voisinage de plus de 0,6 m
function mursAutour(P, h, nom, epaisseur = 0.8) {
  const Q = [...P, P[0]]; const out = [];
  for (let k = 0; k < Q.length - 1; k++) {
    const [ax, az] = Q[k], [bx, bz] = Q[k + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 3.5));
    const nx = (bz - az) / L, nz = -(bx - ax) / L; // normale (côté droit si sens horaire) : on teste les deux côtés
    for (let q = 0; q < n; q++) {
      const x0 = lerp(ax, bx, q / n), z0 = lerp(az, bz, q / n), x1 = lerp(ax, bx, (q + 1) / n), z1 = lerp(az, bz, (q + 1) / n), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      const s = dansPoly(mx + nx * 2, mz + nz * 2, P) ? -1 : 1; const ext = hf(mx + nx * 2.2 * s, mz + nz * 2.2 * s);
      if (h - ext > 0.6) out.push({ nom, x0: r2(x0), z0: r2(z0), x1: r2(x1), z1: r2(z1), bas: r2(ext - 0.5), haut: r2(h + 0.12), epaisseur, retient: r2(h - ext) });
      else if (ext - h > 0.6) out.push({ nom: nom + ' (amont)', x0: r2(x0), z0: r2(z0), x1: r2(x1), z1: r2(z1), bas: r2(h - 0.5), haut: r2(ext + 0.12), epaisseur, retient: r2(ext - h) });
    }
  }
  return out;
}
for (const p of PLACES) MURS_ISHI.push(...mursAutour(p.poly, p.h, p.nom));
for (const t of TERRASSES) MURS_ISHI.push(...mursAutour(t.poly, t.h, t.nom));
for (const o of OUV) if (o.pad !== null && !o.plate && o.type !== 'yatai') { const m = 1.3; const P = coins({ ...o, w: o.w + 2 * m, d: o.d + 2 * m }); MURS_ISHI.push(...mursAutour(P, o.pad, 'Soubassement ' + o.id, 0.6).filter((w) => w.retient > 0.6)); }
// quais : seulement dans le noyau ancien, irréguliers, en courbe, avec marches vers l'eau (ouvertures)
const ESC_EAU_S = [proj(TP, TS, -384, 140).s + 2, proj(TP, TS, -368, 108).s, proj(TP, TS, -374, 121).s];
const MUR_SEG = [];
const PONTS_S = PONTS_DEF.map((p) => ({ ...p, s: sTorrent(p.pres[0], p.pres[1]) }));
for (const cote of [1, -1]) {
  let cur = null;
  for (let s = 0; s <= T_LONG; s += 1) {
    const e = echAt(s), a = at(TP, TS, s), berge = cote > 0 ? e.bg : e.bd;
    const rug = 0.18 * fbm(s / 2.2, cote > 0 ? 21 : 22); const off = e.largeur / 2 + rug + 0.4; const x = a.x + a.dz * off * cote, z = a.z - a.dx * off * cote;
    let trou = PONTS_S.some((p) => Math.abs(p.s - s) < p.largeur / 2 + 0.3);
    if (ESC_EAU_S.some((q, k) => Math.abs(s - q) < 0.8 && (k === 2 ? cote < 0 : cote > 0))) trou = true;
    if (berge === 'quai' && !trou) { if (!cur) cur = { pts: [] }; cur.pts.push([r2(x), r2(z), r2(e.niveau - e.profondeur - 0.3)]); }
    else if (cur) { if (cur.pts.length > 1) MUR_SEG.push(cur); cur = null; }
  }
  if (cur && cur.pts.length > 1) MUR_SEG.push(cur);
}
const MURS_TORRENT = [];
for (const m of MUR_SEG) for (let k = 0; k < m.pts.length - 1; k += 2) { const a = m.pts[k], b = m.pts[Math.min(k + 2, m.pts.length - 1)]; MURS_TORRENT.push({ x0: a[0], z0: a[1], x1: b[0], z1: b[1], bas: Math.min(a[2], b[2]), haut: r2(Math.max(hf(a[0], a[1]), hf(b[0], b[1])) + 0.55), epaisseur: 0.8 }); }
// escaliers d'eau (des quais au lit) : marches de 0,15 le long du mur
const ESC_EAU = ESC_EAU_S.map((sx, k) => {
  const a = at(TP, TS, sx), e = echAt(sx), cote = k === 2 ? -1 : 1, nx = a.dz * cote, nz = -a.dx * cote, d = e.largeur / 2 - 0.75;
  const quai = hf(a.x + nx * (e.largeur / 2 + 2), a.z + nz * (e.largeur / 2 + 2));
  const haut = [a.x + nx * d, a.z + nz * d], dirx = -a.dx, dirz = -a.dz, R = quai - (e.niveau - 0.2), L = Math.ceil(R / 0.15) * 0.3;
  const bas = [haut[0] - dirx * L, haut[1] - dirz * L];
  const es = escalier('eau-' + k, ["Escalier d'eau des Lavandières", "Escalier d'eau du Ryokan", "Marches de la plage aux galets"][k], bas, haut, 1.3, r2(e.niveau - 0.2), r2(quai), false);
  for (const m of es.marches) { const sm = (m.s0 + m.s1) / 2; Object.assign(m, { x: r2(es.bas[0] + es.dir[0] * sm), z: r2(es.bas[1] + es.dir[1] * sm), sol: r2(e.niveau - e.profondeur - 0.2) }); }
  return es;
});

// ================================================================== ponts : culées posées sur les rives sèches
const PONTS = [];
for (const p of PONTS_S) {
  const a = at(TP, TS, p.s), e = echAt(p.s), nx = a.dz, nz = -a.dx; let L = e.largeur / 2 + 1.2;
  let A = [a.x + nx * L, a.z + nz * L], Bb = [a.x - nx * L, a.z - nz * L];
  if (p.type !== 'gue-pierres') { for (let k = 0; k < 24 && hf(A[0], A[1]) < e.niveau + 0.6; k++) { A = [A[0] + nx * 0.5, A[1] + nz * 0.5]; } for (let k = 0; k < 24 && hf(Bb[0], Bb[1]) < e.niveau + 0.6; k++) { Bb = [Bb[0] - nx * 0.5, Bb[1] - nz * 0.5]; } }
  const genre = p.type === 'gue-pierres' ? 'gue' : p.type === 'dalle-pierre' ? 'dalle' : 'tablier';
  const o = { id: p.id, acteur: 'BO_Pont_' + p.id.charAt(0).toUpperCase() + p.id.slice(1), nom: p.nom, type: p.type, materiau: p.materiau, a: A.map(r2), b: Bb.map(r2), ha: r2(hf(A[0], A[1]) + 0.05), hb: r2(hf(Bb[0], Bb[1]) + 0.05), largeur: p.largeur, fleche: p.fleche, genre, lot: p.lot, role: p.role, s_torrent: r2(p.s) };
  if (genre !== 'tablier') o.eau = r2(e.niveau);
  if (genre === 'gue') { const LL = Math.hypot(Bb[0] - A[0], Bb[1] - A[1]) + 2, n = Math.ceil(LL / 1.4); const A2 = [a.x + nx * LL / 2, a.z + nz * LL / 2], B2 = [a.x - nx * LL / 2, a.z - nz * LL / 2]; o.a = A2.map(r2); o.b = B2.map(r2); o.pierres = Array.from({ length: n }, (_, k) => { const t = (k + 0.5) / n; return [r2(lerp(A2[0], B2[0], t) + 0.25 * fbm(k, 5)), r2(lerp(A2[1], B2[1], t) + 0.25 * fbm(k, 6))]; }); o.pas_pierres = r2(LL / n); }
  if (p.id === 'saut') o.eau = 25.9;
  PONTS.push(o);
}
for (const p of PONTS_LIBRES) {
  const genre = 'tablier'; const o = { id: p.id, acteur: 'BO_Pont_' + p.id.charAt(0).toUpperCase() + p.id.slice(1), nom: p.nom, type: p.type, materiau: p.materiau, a: p.a, b: p.b, ha: r2(Math.max(hf(...p.a), ETANG.eau + 0.15) + 0.05), hb: r2(Math.max(hf(...p.b), ETANG.eau + 0.15) + 0.05), largeur: p.largeur, fleche: p.fleche, genre, lot: p.lot, role: p.role };
  if (p.id === 'brumes') { o.ha = r2(hf(...p.a) + 0.05); o.hb = r2(hf(...p.b) + 0.05); }
  PONTS.push(o);
}

// ================================================================== ouvrages : sortie au format du blockout (sol, murs, toit…)
const typeNom = { machiya: 'Machiya', minka: 'Minka', ryokan: 'Ryokan', sento: 'Sento', chaya: 'Chaya', honjin: 'Honjin', kura: 'Kura', haiden: 'Haiden', honden: 'Honden', temizuya: 'Temizuya', shoro: 'Shoro', pagode: 'Pagode', moulin: 'Moulin', azumaya: 'Pavillon', chashitsu: 'Chashitsu', ashiyu: 'Ashiyu', puits: 'Puits', datsuijo: 'Datsuijo', yatai: 'Yatai' };
const pascal = (s) => s.split(/[-_ ]/).map((m) => m.charAt(0).toUpperCase() + m.slice(1)).join('');
function murs(type, f) {
  switch (type) {
    case 'machiya': return f === 1 ? 3.6 : 6.0; case 'minka': return f === 1 ? 3.4 : 5.8; case 'ryokan': return f === 3 ? 9.2 : 6.4; case 'kura': return 6.2;
    case 'sento': return 5.0; case 'chaya': case 'honjin': return 6.0; case 'haiden': case 'honden': return 4.5; case 'moulin': return 4.2; case 'chashitsu': return 3.0; case 'datsuijo': return 2.9; default: return 3.0;
  }
}
const TOIT = { kirizuma: 'pignon', karahafu: 'pignon', irimoya: 'croupe', yosemune: 'croupe', kayabuki: 'chaume', pagode: 'pagode', auvent: 'auvent' };
const LOT_B_Q = new Set(['terrasses', 'etang']);
const OUVRAGES = OUV.map((o) => {
  const C = coins(o); const sols = [...C, [o.x, o.z]].map(([x, z]) => hf(x, z));
  const genre = ['azumaya', 'shoro', 'temizuya', 'puits', 'yatai', 'ashiyu'].includes(o.type) ? 'ouvert' : 'plein';
  const acteur = 'BO_' + (typeNom[o.type] || pascal(o.type)) + (['machiya', 'minka', 'kura'].includes(o.type) || o.id.startsWith('yatai') ? '_' + pascal(o.id) : (o.type === pascal(o.id).toLowerCase() ? '' : '_' + pascal(o.id)));
  const lot = o.id === 'belvedere' || LOT_B_Q.has(o.q) || ['n6', 'n8', 'w6', 'l1'].includes(o.id) ? 'B' : 'A';
  const f = o.etages, m = o.type === 'pagode' ? 0 : murs(o.type, f);
  return {
    id: o.id, acteur, nom: o.nom, type: o.type, lot, quartier: o.q, x: r2(o.x), z: r2(o.z), w: o.w, d: o.d, lacet: r2(-o.yaw * 180 / Math.PI), yaw_zones: r2(o.yaw), etages: f,
    toit: TOIT[o.roofZ] || 'pignon', toit_zones: o.roofZ, genre, sol: r2(Math.min(...sols)), solMax: r2(Math.max(...sols)), murs: m, ecartSol: r2(Math.max(...sols) - Math.min(...sols)),
    plateforme: o.pad, rue: o.rue ?? null, cote: o.cote ?? null, recul: o.recul ?? null, s_rue: o.s ?? null, alignement: o.alignement ?? null, raison_angle: o.raison_angle ?? null, facade_cap: r2((Math.atan2(Math.sin(o.yaw), -Math.cos(o.yaw)) * 180 / Math.PI + 360) % 360),
  };
});
const ouv = (id) => OUVRAGES.find((o) => o.id === id);
// intérieurs visitables (références du client du 2026-12-03 : maison, échoppe de poterie, restaurant de ramen) ; les intérieurs viendront plus tard
const INTERIEURS = { w1: 'visitable : maison de Capy (tatamis, tokonoma, jardin intérieur)', honjin: 'visitable : maison de Mamie Capy', e8: 'visitable : échoppe de poterie (étagères de bols, four au fond)', w2: 'visitable : restaurant de ramen (comptoir, marmite fumante)', chaya: 'visitable : maison de thé du Cerisier (validé le 2026-12-03)', sento: 'visitable : bains publics de la Croisée (validé le 2026-12-03)' };
for (const o of OUVRAGES) o.interieur = INTERIEURS[o.id] ?? null;
// avancées sur la pente (référence 1) : un côté dont le sol tombe de plus de 1,2 m à 3 m du mur reçoit un balcon ou une galerie sur poteaux
for (const o of OUVRAGES) { if (o.id === 'belvedere' || o.type === 'pagode' || o.plateforme === null || o.genre === 'ouvert' || ['datsuijo', 'rotenburo-toit', 'shoro'].includes(o.id)) continue; const th = o.yaw_zones, ux = Math.cos(th), uz = -Math.sin(th), vx = Math.sin(th), vz = Math.cos(th); const cotes = [['facade', vx, vz, o.d / 2], ['arriere', -vx, -vz, o.d / 2], ['gauche', -ux, -uz, o.w / 2], ['droite', ux, uz, o.w / 2]]; const av = []; for (const [nom, nx, nz, e] of cotes) { const hs = [-0.35, 0, 0.35].map((t) => { const L = nom === 'facade' || nom === 'arriere' ? o.w : o.d; const tx = nom === 'facade' || nom === 'arriere' ? ux : vx, tz = nom === 'facade' || nom === 'arriere' ? uz : vz; return hf(o.x + nx * (e + 3) + tx * t * L, o.z + nz * (e + 3) + tz * t * L); }); const chute = o.plateforme - Math.min(...hs); if (chute > 1.2) av.push({ cote: nom, chute: r1(chute), genre: o.id === 'haiden' ? 'butai (scène sur pilotis)' : chute > 3 ? 'galerie-sur-poteaux' : 'balcon' }); } o.avancees = av.length ? av : null; }
// étals de la Grand-Rue (référence 2) : chaque boutique déborde sur la rue (0,6 à 1,4 m), tonneaux et jarres rythment les façades
const MOBILIER = [];
{ const r = RUES.find((q) => q.id === 'grand-rue'); const metier = { e1: 'étal de manjū', e2: 'étal de lanternes', e4: 'cageots de yuzus', e5: 'étal de jouets', w2: 'banc et noren du ramen', w3: 'étal de dango', w4: 'parapluies ouverts', w5: 'jarres de thé et herbes' };
  for (const o of OUVRAGES.filter((q) => q.rue === 'grand-rue')) { const p = proj(r.pts, r.S, o.x, o.z), pa = at(r.pts, r.S, p.s), l = r.largeurs[clamp(Math.round(p.s), 0, r.largeurs.length - 1)]; const cote = p.side; const nx = -pa.dz * cote, nz = pa.dx * cote;
    // normale vers la maison : (x,z) - projeté
    const dx = o.x - pa.x, dz = o.z - pa.z, dl = Math.hypot(dx, dz) || 1, mx = dx / dl, mz = dz / dl; const deb = 0.6 + 0.8 * hash(o.x * 3 + o.z);
    if (metier[o.id]) MOBILIER.push({ genre: 'etal', nom: metier[o.id], devant: o.id, x: r2(pa.x + mx * (l / 2 - deb + 0.6)), z: r2(pa.z + mz * (l / 2 - deb + 0.6)), w: r1(2.2 + 1.2 * hash(o.z)), d: 0.9, h: 0.8, lacet: r2(Math.atan2(pa.dz, pa.dx) * 180 / Math.PI), deborde_m: r1(deb) });
    const k = hash(o.x + 11 * o.z); const g = k < 0.33 ? 'tonneaux' : k < 0.66 ? 'jarres' : 'lanterne-sur-pied'; const t = (hash(o.z * 7) - 0.5) * o.w * 0.8;
    MOBILIER.push({ genre: g, devant: o.id, x: r2(pa.x + mx * (l / 2 + 0.3) + pa.dx * (t > 0 ? 1 : -1) * (o.w / 2 + 0.4)), z: r2(pa.z + mz * (l / 2 + 0.3) + pa.dz * (t > 0 ? 1 : -1) * (o.w / 2 + 0.4)), n: 1 + Math.floor(3 * hash(o.x)) });
  }
}

// ================================================================== zones vertes et minérales (séparateurs entre grappes ; champs pour U3)
// genre : jardin | potager | bambous | cedres | rochers | haie | riziere | riziere-terrasse | verger | pre | jardin-sec | saules | erables
const ZONES = [
  { genre: 'jardin-sec', nom: 'Jardin sec de Mamie', poly: [[-454, 86], [-447.5, 84.5], [-444.5, 92], [-446, 100], [-453, 101]] },
  { genre: 'bambous', nom: "Bambouseraie de l'éperon", poly: [[-480, 140], [-468, 132], [-462, 140], [-470, 152], [-478, 160], [-486, 152]] },
  { genre: 'cedres', nom: 'Cèdres du flanc ouest de la butte', poly: [[-552, 100], [-544, 94], [-541, 114], [-535, 124], [-531, 150], [-541, 152], [-553, 130]] },
  { genre: 'cedres', nom: 'Cèdres du flanc sud de la butte', poly: [[-528, 153], [-512, 151], [-499, 149], [-493, 158], [-505, 170], [-524, 168]] },
  { genre: 'rochers', nom: 'Rochers de la Résurgence', poly: [[-443, 187], [-436, 177], [-428.5, 175], [-425, 182], [-430, 191], [-438, 194]] },
  { genre: 'erables', nom: "Érables rouges de l'éperon (champ de couleur)", poly: [[-470, 168], [-456, 166], [-446, 176], [-448, 192], [-462, 198], [-474, 186]] },
  { genre: 'saules', nom: 'Saules de la Promenade des Bains', poly: [[-381, 104], [-372.5, 96], [-367, 80], [-366, 66], [-370, 66], [-373, 80], [-377, 95], [-384, 106]] },
  { genre: 'jardin', nom: 'Jardin de mousse du Grand Ryokan', poly: [[-340, 117], [-330, 110], [-322, 100], [-318, 104], [-316, 112], [-320, 120], [-334, 124]] },
  { genre: 'potager', nom: 'Potagers du Moulin', poly: [[-436, 212], [-424, 210], [-416, 220], [-421, 230], [-433, 229]] },
  { genre: 'potager', nom: 'Potager de Capy', poly: [[-382, 160], [-376, 158.5], [-372, 164], [-377, 170], [-382.5, 168]] },
  { genre: 'potager', nom: 'Potagers des Terrasses', poly: [[-512, 20], [-502, 16], [-494, 24], [-500, 32], [-508, 30]] },
  { genre: 'potager', nom: 'Potagers de la Rue Haute', poly: [[-440, 22], [-430, 18], [-422, 26], [-426, 40], [-438, 42]] },
  { genre: 'jardin', nom: 'Jardin aux pruniers', poly: [[-410, 36], [-398, 30], [-390, 38], [-396, 48], [-406, 48]] },
  { genre: 'bambous', nom: 'Haie de bambous des Terrasses', poly: [[-470, 64], [-466, 57], [-461, 60], [-463, 70], [-468, 72]] },
  { genre: 'jardin', nom: 'Jardin des glycines', poly: [[-488, -2], [-478, -8], [-472, 2], [-480, 10]] },
  { genre: 'rochers', nom: "Rochers moussus de l'éperon", poly: [[-500, 92], [-494, 88], [-489, 92], [-494, 98]] },
  { genre: 'bambous', nom: 'Bambouseraie du Creux', poly: [[-572, 120], [-564, 110], [-558, 120], [-562, 136], [-572, 140]] },
  { genre: 'riziere-terrasse', nom: 'Rizières en terrasses du Creux (U3)', poly: [[-680, 60], [-650, 52], [-620, 58], [-604, 72], [-618, 82], [-640, 84], [-668, 92], [-690, 88]] },
  { genre: 'riziere', nom: 'Rizières de la plaine (U3)', poly: [[-304, -6], [-298, -26], [-290, -40], [-270, -30], [-258, 10], [-266, 56], [-280, 84], [-300, 64], [-298, 30]] },
  { genre: 'riziere', nom: 'Rizières du Nord (U3)', poly: [[-356, -40], [-346, -60], [-336, -84], [-350, -100], [-392, -94], [-410, -70], [-396, -48], [-372, -38]] },
  { genre: 'verger', nom: 'Verger des yuzus (U3)', poly: [[-300, 182], [-276, 186], [-256, 196], [-262, 224], [-292, 226], [-308, 206]] },
  { genre: 'pre', nom: 'Pré de Sora (danse de l’aube)', poly: [[-598, 64], [-584, 58], [-570, 64], [-574, 78], [-590, 80]] },
  { genre: 'cedres', nom: 'Cèdres du Creux', poly: [[-680, 196], [-656, 204], [-630, 214], [-640, 236], [-676, 232]] },
];
// rochers isolés (affleurements, bornes de jardin), arbres remarquables
const ROCHERS = [[-452, 168, 1.6], [-447, 175, 1.1], [-489, 82, 1.4], [-500, 108, 2.0], [-508, 150, 1.8], [-394, 176, 1.0], [-414, 159, 0.9], [-610, 196, 1.6], [-640, 205, 2.2], [-652, 160, 1.2], [-372, 70, 0.8], [-345, 30, 1.0], [-470, 45, 0.9], [-520, 62, 1.3], [-482, 122, 1.5]]
  .map(([x, z, r]) => ({ x, z, r, sol: r2(hf(x, z)) }));
const ARBRES = [
  { id: 'grand-cerisier', nom: 'Grand Cerisier pleureur (13 m, sur béquilles)', x: -413, z: 121.5, h: 13, genre: 'cerisier-pleureur' },
  { id: 'erable-rotenburo', nom: 'Érable rouge du rotenburo', x: -351, z: 40, h: 9, genre: 'erable' },
  { id: 'pin-pagode', nom: 'Pin noir tordu de la pagode', x: -538, z: 114, h: 8, genre: 'pin-noir' },
  { id: 'cedre-sanctuaire', nom: 'Cèdre géant du sanctuaire (shimenawa)', x: -524, z: 128, h: 28, genre: 'cedre-geant' },
  { id: 'saule-lanternes', nom: 'Saule du Pont des Lanternes', x: -386, z: 125, h: 10, genre: 'saule' },
  { id: 'ginkgo-moulin', nom: 'Ginkgo du moulin', x: -393, z: 199, h: 16, genre: 'gingko' },
  { id: 'cerisier-etang', nom: "Cerisier de l'îlot", x: -623, z: 128, h: 7, genre: 'cerisier' },
].map((a) => ({ ...a, sol: r2(hf(a.x, a.z)) }));
// murets de jardin (pierres sèches de 0,6 à 1,1 m) et haies : séparent les grappes
const MURETS_DEF = [
  [[-472, 82], [-468, 78], [-456, 80], [-449, 84]], [[-440, 70], [-430, 72], [-422, 64]], [[-500, 28], [-494, 22], [-482, 24]], [[-418, 222], [-410, 216], [-400, 222]],
  [[-458, 20], [-450, 12], [-440, 12]], [[-380, 162], [-371, 156]], [[-330, 120], [-322, 116], [-314, 104]], [[-492, 50], [-484, 54], [-480, 62]], [[-430, 206], [-438, 214]],
];
const MURETS = [];
for (const [k, P] of MURETS_DEF.entries()) for (let q = 0; q < P.length - 1; q++) { const [ax, az] = P[q], [bx, bz] = P[q + 1]; const h = 0.6 + 0.5 * hash(k * 7 + q); MURETS.push({ x0: ax, z0: az, x1: bx, z1: bz, bas: r2(Math.min(hf(ax, az), hf(bx, bz)) - 0.3), haut: r2(Math.max(hf(ax, az), hf(bx, bz)) + h), epaisseur: 0.5 }); }

// dépendances (décision du client du 2026-12-03) : on resserre le Noyau des Sources et la Grand-Rue sans toucher au programme des 67 ouvrages.
// Chaque maison reçoit, si la place est libre et le sol assez plat : une remise, un petit kura ou un bûcher dans la cour arrière,
// un appentis contre un pignon, et un auvent (noki) sur la façade des machiya. Toutes alignées sur leur maison, donc sur la rue.
const DEPENDANCES = [];
{
  const MODELES = { remise: { w: 3.2, d: 2.6, murs: 2.4, toit: 'pignon' }, 'petit-kura': { w: 3.6, d: 3.4, murs: 4.0, toit: 'croupe' }, bucher: { w: 2.8, d: 1.1, murs: 1.8, toit: 'auvent' }, appentis: { w: 1.9, d: 0, murs: 2.2, toit: 'auvent' } };
  const occupe = (R, parent, m = 0.7) => { const C = coins(R).concat([[R.x, R.z]]);
    if (OUVRAGES.some((o) => o.id !== 'belvedere' && o.id !== parent && (C.some(([x, z]) => dansRectO(x, z, { ...o, yaw: o.yaw_zones }, m)) || coins({ ...o, yaw: o.yaw_zones }).some(([x, z]) => dansRectO(x, z, R, m))))) return true;
    if (DEPENDANCES.some((q) => q.genre !== 'auvent' && (C.some(([x, z]) => dansRectO(x, z, { ...q, yaw: q.yaw_zones }, 0.5)) || coins({ ...q, yaw: q.yaw_zones }).some(([x, z]) => dansRectO(x, z, R, 0.5))))) return true;
    const pts = C.concat(C.map(([x, z], k) => { const [x2, z2] = C[(k + 1) % 4]; return [(x + x2) / 2, (z + z2) / 2]; }));
    if (pts.some(([x, z]) => RUES.some((r) => { const p = proj(r.pts, r.S, x, z); return p.d < r.largeurs[clamp(Math.round(p.s), 0, r.largeurs.length - 1)] / 2 + 0.4; }))) return true;
    if (pts.some(([x, z]) => PLACES.some((pl) => dansPoly(x, z, pl.poly)) || ESC.some((e) => { const P = [e.bas, e.haut]; return proj(P, polyInfo(P), x, z).d < e.largeur / 2 + 0.5; }))) return true;
    if (pts.some(([x, z]) => { const p = proj(TP, TS, x, z); return p.d < echAt(p.s).largeur / 2 + 1.5; })) return true;
    if (pts.some(([x, z]) => (x > YUB.x0 - 1 && x < YUB.x1 + 1 && z > YUB.z0 - 1 && z < YUB.z1 + 1) || Math.hypot(x - ROT.x, z - ROT.z) < ROT.r + 1.5 || Math.hypot(x - SOURCE_MERE.x, z - SOURCE_MERE.z) < 3)) return true;
    if (pts.some(([x, z]) => ZONES.some((zn) => ['jardin-sec', 'potager', 'jardin'].includes(zn.genre) && dansPoly(x, z, zn.poly)))) return true;
    const sols = C.map(([x, z]) => hf(x, z)); return Math.max(...sols) - Math.min(...sols) > 1.0; };
  const MAISONS = OUVRAGES.filter((o) => ['sources', 'grand-rue'].includes(o.quartier) && ['machiya', 'minka', 'honjin', 'chaya', 'kura'].includes(o.type));
  for (const o of MAISONS) {
    const th = o.yaw_zones, ux = Math.cos(th), uz = -Math.sin(th), vx = Math.sin(th), vz = Math.cos(th); // v = vers la façade
    const k = hash(o.x * 0.37 + o.z * 1.13), lat = (hash(o.z * 0.71) - 0.5) * o.w * 0.4; let n = 0;
    const poser = (genre, M, cx, cz, de) => { const R = { x: cx, z: cz, w: M.w, d: M.d, yaw: th }; if (occupe(R, o.id)) return false; if (dansRectO(cx, cz, { ...o, yaw: th }, 0)) return false; const C = coins(R); const sols = C.map(([x, z]) => hf(x, z));
      DEPENDANCES.push({ id: o.id + '-' + genre + '-' + (DEPENDANCES.length + 1), genre, de: o.id, quartier: o.quartier, x: r2(cx), z: r2(cz), w: M.w, d: r2(M.d), lacet: o.lacet, yaw_zones: o.yaw_zones, sol: r2(Math.min(...sols)), murs: M.murs, toit: M.toit, position: de }); n++; return true; };
    // cour arrière : remise, petit kura ou bûcher adossé
    const g1 = o.type === 'kura' ? 'remise' : k < 0.45 ? 'remise' : k < 0.75 ? 'petit-kura' : 'bucher';
    for (const genre of [g1, 'bucher']) { const M = MODELES[genre], gap = genre === 'bucher' ? 0.15 : 0.9; if (poser(genre, M, o.x - vx * (o.d / 2 + gap + M.d / 2) + ux * lat, o.z - vz * (o.d / 2 + gap + M.d / 2) + uz * lat, 'cour arrière')) break; }
    // appentis contre un pignon (côté tiré au sort, puis l'autre)
    { const M = { ...MODELES.appentis, d: r2(o.d * 0.65) }; const sg = hash(o.x) > 0.5 ? 1 : -1; for (const c of [sg, -sg]) { const off = o.w / 2 + 0.05 + M.w / 2; if (poser('appentis', M, o.x + ux * c * off - vx * o.d * 0.12, o.z + uz * c * off - vz * o.d * 0.12, 'contre le pignon')) break; } }
    // auvent (noki) sur la façade des machiya : pas d'emprise au sol, débord de 0,9 à 1,2 m, bas à 2,0 m
    if (o.type === 'machiya') { const dd = r2(0.9 + 0.3 * hash(o.x + 3)); DEPENDANCES.push({ id: o.id + '-auvent', genre: 'auvent', de: o.id, quartier: o.quartier, x: r2(o.x + vx * (o.d / 2 + dd / 2)), z: r2(o.z + vz * (o.d / 2 + dd / 2)), w: o.w, d: dd, lacet: o.lacet, yaw_zones: o.yaw_zones, sol: null, bas: r2(o.plateforme + 2.0), toit: 'auvent', position: 'façade' }); }
  }
}
// arbres épars dans les vides entre les grappes (graine de placement pour la passe végétation) : grille de 7 m jitterée,
// à ≥ 3 m des ouvrages et des rues, hors eau, places et champs ; essence selon le quartier le plus proche
const HULL = [[-560, 10], [-520, -2], [-480, -8], [-440, 10], [-400, 30], [-372, 38], [-350, 20], [-320, 60], [-310, 120], [-300, 150], [-300, 190], [-340, 210], [-380, 250], [-420, 250], [-460, 215], [-500, 170], [-540, 150], [-560, 110], [-600, 80], [-610, 60]];
const ARBRES_EPARS = [];
{
  const genreQ = { sources: 'pin-taille', butte: 'cedre', bains: 'saule', 'grand-rue': 'cerisier', moulin: 'kaki', terrasses: 'erable', etang: 'erable' };
  const libre = (x, z) => {
    if (!dansPoly(x, z, HULL)) return false;
    if (OUVRAGES.some((o) => o.id !== 'belvedere' && distRectO(x, z, { ...o, yaw: o.yaw_zones }) < 3)) return false;
    if (DEPENDANCES.some((q) => q.genre !== 'auvent' && distRectO(x, z, { ...q, yaw: q.yaw_zones }) < 2)) return false;
    if (RUES.some((r) => { const p = proj(r.pts, r.S, x, z); return p.d < r.largeurs[clamp(Math.round(p.s), 0, r.largeurs.length - 1)] / 2 + 2.5; })) return false;
    if (PLACES.some((pl) => dansPoly(x, z, pl.poly) || distPoly(x, z, pl.poly) < 1.5)) return false;
    { const p = proj(TP, TS, x, z), e = echAt(p.s); if (p.d < e.largeur / 2 + 2.5) return false; }
    if (ZONES.some((zn) => ['riziere', 'riziere-terrasse', 'potager', 'jardin-sec', 'verger', 'pre'].includes(zn.genre) && dansPoly(x, z, zn.poly))) return false;
    if (ESC.some((e) => { const P = [e.bas, e.haut]; return proj(P, polyInfo(P), x, z).d < e.largeur / 2 + 2; })) return false;
    if (Math.hypot(x - ROT.x, z - ROT.z) < ROT.r + 3) return false;
    if (x > YUB.x0 - 3 && x < YUB.x1 + 3 && z > YUB.z0 - 3 && z < YUB.z1 + 3) return false;
    return true;
  };
  for (let x = -600; x <= -295; x += 7) for (let z = -5; z <= 250; z += 7) {
    const jx = x + 3 * (hash(x * 13 + z) - 0.5) * 2, jz = z + 3 * (hash(x + z * 17) - 0.5) * 2;
    if (hash(x * 7 + z * 3) < 0.38) continue; // clairières
    if (!libre(jx, jz)) continue;
    let qb = null, db = Infinity; for (const o of OUVRAGES) { const d = Math.hypot(o.x - jx, o.z - jz); if (d < db) { db = d; qb = o.quartier; } }
    ARBRES_EPARS.push({ x: r2(jx), z: r2(jz), genre: genreQ[qb] || 'erable', h: r1(5 + 5 * hash(jx * 3 + jz)), sol: r2(hf(jx, jz)) });
  }
}
// entre-deux : règle R6 appliquée au plan. Deux grappes voisines (écart 3 à 25 m) qui ne sont séparées ni par une rue, ni par l'eau,
// ni par un jardin, des bambous, un muret, un rocher ou un arbre reçoivent un séparateur selon le caractère du quartier
// (haie de bambous aux Sources et aux Bains, clôture de bambou tressé sur la Grand-Rue, haie de théiers au Moulin, muret de pierres sèches
// sur la Butte et aux Terrasses, haie basse à l'Étang) ; un arbre s'y ajoute quand l'écart dépasse 6 m.
const ENTRE_DEUX = [];
{
  const B = OUVRAGES.filter((o) => o.id !== 'belvedere').map((o) => ({ ...o, yaw: o.yaw_zones }));
  const n = B.length, par = [...Array(n).keys()]; const f = (i) => par[i] === i ? i : (par[i] = f(par[i]));
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (Math.hypot(B[a].x - B[b].x, B[a].z - B[b].z) < 30 && ecartRectsO(B[a], B[b]) <= 3) par[f(a)] = f(b);
  const G = {}; for (let i = 0; i < n; i++) (G[f(i)] ??= []).push(i); const GR = Object.values(G);
  const surRueP = (x, z) => RUES.some((r) => { const p = proj(r.pts, r.S, x, z); return p.d < r.largeurs[clamp(Math.round(p.s), 0, r.largeurs.length - 1)] / 2 + 0.3; }) || PLACES.some((pl) => dansPoly(x, z, pl.poly)) || ESC.some((e) => { const P = [e.bas, e.haut]; return proj(P, polyInfo(P), x, z).d < e.largeur / 2 + 0.3; });
  const surEau = (x, z) => { const p = proj(TP, TS, x, z); return p.d < echAt(p.s).largeur / 2 + 1; } ;
  const dansBat = (x, z, m = 0.6) => B.some((o) => dansRectO(x, z, o, m));
  const sep = (x, z) => ZONES.some((zn) => !['riziere', 'riziere-terrasse', 'verger'].includes(zn.genre) && dansPoly(x, z, zn.poly)) || ARBRES_EPARS.concat(ARBRES).some((a) => Math.hypot(a.x - x, a.z - z) < 2.5) || ROCHERS.some((r) => Math.hypot(r.x - x, r.z - z) < r.r + 0.8)
    || MURETS.concat(MURS_ISHI).some((m) => { const P = [[m.x0, m.z0], [m.x1, m.z1]]; return proj(P, polyInfo(P), x, z).d < 0.8; });
  const genreQ = { sources: ['haie-bambou', 1.6], bains: ['haie-bambou', 1.6], 'grand-rue': ['cloture-bambou', 1.2], moulin: ['haie-theiers', 0.9], butte: ['tamagaki', 1.2], terrasses: ['muret-pierre', 0.8], etang: ['haie-basse', 0.9] };
  for (let a = 0; a < GR.length; a++) for (let b = a + 1; b < GR.length; b++) {
    let best = { d: Infinity }; for (const i of GR[a]) for (const j of GR[b]) { if (Math.hypot(B[i].x - B[j].x, B[i].z - B[j].z) > 40) continue; const g = ecartRectsO(B[i], B[j]); if (g < best.d) best = { d: g, i, j }; }
    if (best.d < 3 || best.d > 25) continue;
    const A = B[best.i], C = B[best.j]; let deja = false, mid = null;
    for (let t = 0.15; t <= 0.851; t += 0.05) { const x = A.x + (C.x - A.x) * t, z = A.z + (C.z - A.z) * t; if (surRueP(x, z) || surEau(x, z) || sep(x, z)) { deja = true; break; } if (!mid && t >= 0.3 && !dansBat(x, z)) mid = [x, z, t]; }
    if (deja) continue;
    // point libre le plus central entre les deux
    let cand = null; for (let t = 0.5, k = 0; k < 9; k++, t = 0.5 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.05) { const x = A.x + (C.x - A.x) * t, z = A.z + (C.z - A.z) * t; if (!dansBat(x, z) && !surRueP(x, z)) { cand = [x, z]; break; } }
    if (!cand) continue;
    const L0 = Math.hypot(C.x - A.x, C.z - A.z), ux = (C.x - A.x) / L0, uz = (C.z - A.z) / L0, px = -uz, pz = ux; // perpendiculaire à A→C
    const [genre, hh] = genreQ[A.quartier] ?? ['haie-basse', 0.9];
    let e1 = 0, e2 = 0; const lib = (o) => { const x = cand[0] + px * o, z = cand[1] + pz * o; return !dansBat(x, z, 0.4) && !surRueP(x, z) && !surEau(x, z); };
    while (e1 < 4 && lib(e1 + 0.5)) e1 += 0.5; while (e2 < 4 && lib(-(e2 + 0.5))) e2 += 0.5;
    if (e1 + e2 < 1.5) continue;
    const cour = 0.6 * (hash(A.x + C.z) - 0.5); // jamais une ligne droite parfaite : léger coude au milieu
    const P0 = [cand[0] - px * e2, cand[1] - pz * e2], P2 = [cand[0] + px * e1, cand[1] + pz * e1], P1 = [cand[0] + ux * cour, cand[1] + uz * cour];
    for (const [q0, q1] of [[P0, P1], [P1, P2]]) MURETS.push({ x0: r2(q0[0]), z0: r2(q0[1]), x1: r2(q1[0]), z1: r2(q1[1]), bas: r2(Math.min(hf(...q0), hf(...q1)) - 0.3), haut: r2(Math.max(hf(...q0), hf(...q1)) + hh), epaisseur: genre.startsWith('haie') ? 0.8 : 0.5, genre, entre: A.id + '/' + C.id });
    if (best.d > 6) { const tx = cand[0] + ux * 1.6 * (hash(A.z) > 0.5 ? 1 : -1), tz = cand[1] + uz * 1.6 * (hash(A.z) > 0.5 ? 1 : -1); if (!dansBat(tx, tz, 1.5) && !surRueP(tx, tz)) ARBRES_EPARS.push({ x: r2(tx), z: r2(tz), genre: { sources: 'pin-taille', butte: 'cedre', bains: 'saule', 'grand-rue': 'cerisier', moulin: 'kaki', terrasses: 'erable', etang: 'erable' }[A.quartier] || 'erable', h: r1(4 + 3 * hash(tx + tz)), sol: r2(hf(tx, tz)), entre: true }); }
    ENTRE_DEUX.push(`${A.id}/${C.id} : ${genre}${best.d > 6 ? ' + arbre' : ''}`);
  }
}
// contrôle : les zones de jardin ne doivent pas couvrir d'ouvrage ni de rue
const conflitsZones = [];
for (const zn of ZONES) { const P = zn.poly; const [xa, xb, za, zb] = bboxPoly(P, 0); for (let x = xa; x <= xb; x += 1.5) for (let z = za; z <= zb; z += 1.5) { if (!dansPoly(x, z, P)) continue; const o = OUVRAGES.find((q) => q.id !== 'belvedere' && dansRectO(x, z, { ...q, yaw: q.yaw_zones })); if (o) { conflitsZones.push(zn.nom + ' / ' + o.id); x = xb + 1; break; } const r = RUES.find((rr) => { const p = proj(rr.pts, rr.S, x, z); return p.d < rr.largeurs[clamp(Math.round(p.s), 0, rr.largeurs.length - 1)] / 2; }); if (r && !['riziere', 'riziere-terrasse'].includes(zn.genre)) { conflitsZones.push(zn.nom + ' / rue ' + r.id); x = xb + 1; break; } } }

// ================================================================== portes, torii, tunnel, repères, vapeurs, lanternes, caméras, régions
const lacetRue = (id, s) => { const r = rue(id), p = at(r.pts, r.S, s); return r2(Math.atan2(p.dz, p.dx) * 180 / Math.PI); };
const PORTES = [
  { nom: 'Grand Torii', acteur: 'BO_Porte_GrandTorii', x: -312, z: 167.5, genre: 'torii', lacet: lacetRue('grand-rue', 999), largeur: 8.0, vers: 'la cuvette, les routes des pays' },
  { nom: 'Porte de la Brèche', acteur: 'BO_Porte_Breche', x: -556, z: 59, genre: 'portail-bois', lacet: lacetRue('chemin-haut', 999), largeur: 4.2, vers: 'le Creux, la Vallée de la Brèche, la crique (Sora)' },
  { nom: "Porte de l'Aurore", acteur: 'BO_Porte_Aurore', x: -404, z: 240, genre: 'lanternes', lacet: lacetRue('rue-moulin', 999), largeur: 5.6, vers: "l'arête de l'Aurore" },
  { nom: 'Porte du Nord', acteur: 'BO_Porte_Nord', x: -470, z: 8, genre: 'portail-bois', lacet: lacetRue('rue-haute', 999), largeur: 5.8, vers: 'la plaine du nord, la route de Paris' },
].map((p) => ({ ...p, sol: r2(hf(p.x, p.z)) }));
const TORII = [
  { id: 'sando-1', nom: 'Torii du sandō', x: -443.5, z: 117.5, h: 6.5, lacet: r2(Math.atan2(122.7 - 117.5, -463.5 + 443) * 180 / Math.PI) },
  { id: 'sando-2', nom: 'Torii de la terrasse', x: -504, z: 132.5, h: 5, lacet: r2(Math.atan2(MILLE_DEF[0].a[1] - MILLE_DEF[0].de[1], MILLE_DEF[0].a[0] - MILLE_DEF[0].de[0]) * 180 / Math.PI) },
  { id: 'etang', nom: "Torii de l'îlot", x: -621, z: 127, h: 2.6, lacet: 90 },
  { id: 'source', nom: 'Torii de la Résurgence', x: -437, z: 182, h: 3.2, lacet: 20 },
].map((t) => ({ ...t, sol: r2(t.id === 'sando-2' ? 46.0 : hf(t.x, t.z)), ecart: r2(t.h * 0.8) }));
const TUNNEL = [];
for (const e of ESC.filter((q) => q.id.startsWith('mille-torii'))) { const lac = r2(Math.atan2(e.dir[1], e.dir[0]) * 180 / Math.PI); for (let s = 0.8; s < e.longueur_dispo - 0.4; s += 1.6) { const x = e.bas[0] + e.dir[0] * s, z = e.bas[1] + e.dir[1] * s; let h = e.hBas; for (const m of e.marches) if (s >= m.s0) h = m.h; TUNNEL.push({ x: r2(x), z: r2(z), h: r2(h), sol: r2(hf(x, z)), lacet: lac }); } }
const REPERES = [
  { id: 'cerisier', nom: 'Grand Cerisier (13 m, provisoire)', acteur: 'BO_GrandCerisier', x: -413, z: 121.5, h: 13 },
  { id: 'panneau', nom: 'Panneau aux six flèches', acteur: 'BO_PanneauSixFleches', x: -408, z: 117, h: 2.2 },
  { id: 'cheminee', nom: 'Cheminée du sentō (14 m)', acteur: 'BO_Sento_Cheminee', x: -409.5, z: 90, h: 14 },
  { id: 'source-yuzawa', nom: 'Résurgence du Yuzawa (jizō, vasque)', acteur: 'BO_SourceYuzawa', x: -433, z: 186.5, h: 1.2 },
  { id: 'cascade-dragon', nom: 'Cascade du Dragon (14 m, maillage)', acteur: 'BO_Repere_CascadeDragon', x: -627, z: 257, h: 0.5 },
  { id: 'cascade-resurgence', nom: 'Cascade de la Résurgence (2,6 m)', acteur: 'BO_Repere_CascadeResurgence', x: -421, z: 179, h: 0.5 },
  { id: 'seuil-lavandieres', nom: 'Seuil des Lavandières (1,1 m)', acteur: 'BO_Repere_SeuilLavandieres', x: -390, z: 150.5, h: 0.5 },
  { id: 'perte', nom: "Perte de l'étang (grille fermée)", acteur: 'BO_PerteEtang', x: PERTE.x, z: PERTE.z, h: 0.4, sol: ETANG.eau },
  { id: 'bouches', nom: 'Les Bouches (le torrent se perd)', acteur: 'BO_Repere_Bouches', x: -296, z: -86, h: 0.4 },
  { id: 'source-mere', nom: 'Source-Mère (62 °C)', acteur: 'BO_SourceMere', x: SOURCE_MERE.x, z: SOURCE_MERE.z, h: 0.6 },
  { id: 'yubatake', nom: 'Yubatake (champ de vapeur)', acteur: 'BO_Yubatake', x: -440.5, z: 143, h: 0.55 },
  { id: 'rotenburo', nom: 'Rotenburo (bain de rochers)', acteur: 'BO_Rotenburo', x: ROT.x, z: ROT.z, h: 0.2, sol: ROT.plancher },
  { id: 'terrasse', nom: 'Terrasse du sanctuaire (46 m)', acteur: 'BO_TerrasseSanctuaire', x: -512, z: 140, h: 0.1, sol: 46.0 },
  { id: 'sommet', nom: 'Plate-forme de la pagode (44,6 m)', acteur: 'BO_Repere_SommetButte', x: -531, z: 103.5, h: 0.1, sol: 44.6 },
  { id: 'etang', nom: 'Étang aux koï (doline naturelle)', acteur: 'BO_Repere_Etang', x: -630, z: 150, h: 0.5, sol: ETANG.eau },
  { id: 'regard', nom: 'Regard gravé (Canal des Fondateurs)', acteur: 'BO_Repere_Regard', x: -451, z: 138, h: 0.3 },
].map((r) => ({ ...r, sol: r.sol ?? r2(hf(r.x, r.z)) }));
const VAPEURS = [[-440.5, 143, 10], [-446, 142, 8], [-435, 144, 8], [SOURCE_MERE.x, SOURCE_MERE.z, 6], [ROT.x, ROT.z, 9], [ROT.x + 4, ROT.z - 3, 6], [-427, 130.5, 4], [-409.5, 90, 0], [-346, 106, 5], [-384, 82, 5], [-366, 84, 4]]
  .map(([x, z, h]) => ({ x, z, h: h || 6, sol: r2(hf(x, z)), haut: h === 0 }));
VAPEURS[7] = { x: -409.5, z: 90, h: 7, sol: r2(hf(-409.5, 90) + 14), fumee: true };
// lanternes provisoires (8 à ombres) : Grand-Rue, place, Pont des Lanternes
const LANT = [];
{ const r = rue('grand-rue'); [5, 15, 25, 35, 45, 55].forEach((s, k) => { const p = surRue(r, s), c = k % 2 ? 1 : -1, o = p.l / 2 + 0.4; const x = p.x + p.dz * o * c, z = p.z - p.dx * o * c; LANT.push({ x: r2(x), z: r2(z), sol: r2(hf(x, z)), versX: r2(-p.dz * c), versZ: r2(p.dx * c) }); }); }
{ const p = PONTS.find((q) => q.id === 'lanternes'); for (const [P, Q] of [[p.a, p.b], [p.b, p.a]]) { const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]); const ux = (Q[0] - P[0]) / L, uz = (Q[1] - P[1]) / L; const x = P[0] - ux * 0.8 - uz * 1.6, z = P[1] - uz * 0.8 + ux * 1.6; LANT.push({ x: r2(x), z: r2(z), sol: r2(hf(x, z)), versX: r2(ux), versZ: r2(uz) }); } }
// caméras
function cam(id, x, z, oeil, cible, fov = 80) {
  const ze = (cible.sol ?? hf(x, z)) + oeil; const hz = cible.h ?? (hf(cible.x, cible.z) + (cible.dh ?? 1.5));
  const cap = cible.cap ?? capVers(x, z, cible.x, cible.z), dist = cible.cap !== undefined ? 100 : Math.hypot(cible.x - x, cible.z - z);
  return { id, x: r2(x), z: r2(z), h: r2(ze), lacet: lacetUE(cap), tangage: r2(cible.tangage ?? Math.atan2(hz - ze, dist) * 180 / Math.PI), fov, cap: r2(cap) };
}
const W1 = ouv('w1'), wf = [Math.sin(W1.yaw_zones), Math.cos(W1.yaw_zones)];
const DEPART = { x: r2(W1.x + wf[0] * (W1.d / 2 + 1.2)), z: r2(W1.z + wf[1] * (W1.d / 2 + 1.2)) }; DEPART.h = r2(hf(DEPART.x, DEPART.z)); DEPART.cap = r2(capVers(DEPART.x, DEPART.z, -440, 112)); DEPART.lacet = lacetUE(DEPART.cap);
const LANT_W = PONTS.find((q) => q.id === 'lanternes');
// ligne de vue (relief + volumes des maisons, hors pagode et sanctuaire visés)
function ligneVue(ex, ez, eh, tx, tz, th) { const L = Math.hypot(tx - ex, tz - ez); for (let s = 3; s < L - 6; s += 1) { const q = s / L, x = ex + (tx - ex) * q, z = ez + (tz - ez) * q, h = eh + (th - eh) * q; if (hf(x, z) > h) return 'relief'; const o = OUVRAGES.find((b) => b.id !== 'belvedere' && b.type !== 'pagode' && !['haiden', 'honden'].includes(b.id) && dansRectO(x, z, { ...b, yaw: b.yaw_zones })); if (o && o.solMax + o.murs + 2.5 > h) return o.id; } return 'vu'; }
// V_RueMarchande : le point le plus bas de la Grand-Rue (côté torii) d'où la pagode (mi-hauteur) et le toit du haiden se voient au bout de la rue
const VRM = (() => { const r = RUES.find((q) => q.id === 'grand-rue'), L = r.S[r.S.length - 1]; for (let s = L - 4; s > 4; s -= 1) for (const o of [0, -1, 1, -1.8, 1.8]) { const p = at(r.pts, r.S, s), x = p.x - p.dz * o, z = p.z + p.dx * o, e = hf(x, z) + 1.1; if (ligneVue(x, z, e, -531, 103.5, 44.6 + 14) === 'vu' && ligneVue(x, z, e, -507.5, 134, 52) === 'vu') return { x: r2(x), z: r2(z), s: r1(s), L: r1(L) }; } return { x: -318.5, z: 165.5, s: null }; })();
const CAMS = [
  cam('T3', -398, 132, 1.2, { cap: 300, tangage: 7 }),
  cam('V_Depart', DEPART.x, DEPART.z, 1.2, { cap: DEPART.cap, tangage: 7 }),
  cam('V_Aurore', -404, 128, 1.2, { cap: 257, tangage: 9 }),
  cam('V_GrandRue', -316, 166, 1.2, { cap: capVers(-316, 166, -414, 120), tangage: 5 }),
  cam('V_RueMarchande', VRM.x, VRM.z, 1.1, { x: -520, z: 118, h: 44.6 + 12 }, 60), // référence 2 : la rue monte vers le repère (pagode et sanctuaire au-dessus des mille torii)
  cam('V_PontLanternes', (LANT_W.a[0] + LANT_W.b[0]) / 2, (LANT_W.a[1] + LANT_W.b[1]) / 2, 1.2, { sol: Math.max(LANT_W.ha, LANT_W.hb) + LANT_W.fleche, cap: 210, tangage: 5 }),
  cam('W3', LANT_W.a[0] < LANT_W.b[0] ? LANT_W.a[0] : LANT_W.b[0], LANT_W.a[0] < LANT_W.b[0] ? LANT_W.a[1] : LANT_W.b[1], 1.2, { cap: 120, tangage: 3 }),
  cam('W4', ROT.x - 6, ROT.z + 3, 0.9, { sol: ROT.plancher, cap: 70, tangage: 3 }),
  cam('V_Pagode', -524, 106, 1.6, { sol: 44.6, cap: 95, tangage: -8 }, 75),
  cam('V_Etang', -600, 132, 1.2, { cap: 240, tangage: 2 }),
  cam('W2', -430, -570, 1.8, { cap: 178, tangage: -11 }, 70),
  cam('V_AreteRetour', -600, 560, 1.6, { cap: capVers(-600, 560, -420, 130), tangage: -6 }),
  cam('U2_Aerienne', -250, 260, 120, { x: -440, z: 110, dh: 0 }, 70),
  cam('U2_Place', -400, 134, 1.0, { x: -413, z: 121.5, dh: 4 }, 80),
  cam('U2_RueBains', -372, 60, 1.0, { x: -390, z: 110, dh: 3 }, 80),
  cam('U2_Moulin', -392, 172, 1.0, { x: ROUE.x, z: ROUE.z, dh: 2.5 }, 80),
  cam('U2_Butte', -430, 112, 1.0, { x: -531, z: 103.5, dh: 18 }, 80),
  cam('U2_Centre', -404, 128, 1.0, { cap: 300, tangage: 4 }, 80),
  cam('U2_Nuit', -345, 155, 1.0, { cap: 295, tangage: 4 }, 80),
];
const ARRIVEE = { x: -302, z: 171 };
const REGIONS = [
  { id: 'hub', nom: 'Capyville', x: ARRIVEE.x, z: ARRIVEE.z, h: r2(hf(ARRIVEE.x, ARRIVEE.z)), cap: r2(capVers(ARRIVEE.x, ARRIVEE.z, -414, 120)) },
  { id: 'belvedere', nom: 'Belvédère de la Couronne', x: -432, z: -573, h: r2(hb(-432, -573)), cap: 178 },
];
CAMS.push(cam('Vue_hub', ARRIVEE.x, ARRIVEE.z, 1.6, { cap: REGIONS[0].cap, tangage: 5 }));
// belvédère : socle qui absorbe la pente
{ const b = OUVRAGES.find((o) => o.id === 'belvedere'); b.sol = r2(hb(b.x, b.z)); const C = coins({ ...b, yaw: b.yaw_zones }); b.solMax = r2(Math.max(...C.map(([x, z]) => hb(x, z)))); b.socle = r2(b.solMax + 0.6); b.solSocle = r2(b.sol - 0.5); b.w = 6; b.d = 6; for (const c of CAMS) if (c.id === 'W2') c.h = r2(b.socle + 1.2); REGIONS[1].h = b.socle; }

// ================================================================== chemins de sortie (tracés sur le relief, mesurés)
const CHEMINS_DEF = [
  { id: 'chemin-aurore', nom: "Chemin de l'Aurore", de: "Porte de l'Aurore", pts: [[-404, 240], [-401, 262], [-405, 286], [-414, 312], [-418, 338], [-430, 362], [-446, 384], [-462, 408], [-478, 432], [-498, 458], [-522, 486], [-548, 512], [-574, 538], [-600, 560]] },
  { id: 'chemin-breche', nom: 'Chemin de la Brèche (vers la crique)', de: 'Porte de la Brèche', pts: [[-556, 59], [-570, 72], [-584, 88], [-600, 100], [-626, 101], [-654, 112], [-674, 138], [-690, 168], [-712, 190], [-760, 196], [-820, 198], [-880, 204], [-940, 214], [-1000, 232], [-1050, 256], [-1100, 280]] },
  { id: 'chemin-nord', nom: 'Chemin du Nord (plaine, route de Paris)', de: 'Porte du Nord', pts: [[-470, 7], [-476, -14], [-480, -40], [-476, -70], [-466, -100], [-448, -130], [-426, -160]] },
  { id: 'sentier-source', nom: 'Sentier de la Source (cascade du Dragon)', de: "l'étang", pts: [[-612, 196], [-616, 214], [-610, 228], [-618, 242], [-633, 250], [-626, 262], [-622, 276], [-634, 286], [-631, 292]] },
];
// tracés en lacets : plus court chemin sur le relief (grille de 2 m, coût qui explose au-delà de 12 % de pente), puis simplifié et lissé.
// Le sentier épouse la pente comme un vrai chemin de montagne ; au-delà de 25 % sur un tronçon, des marches de pierre (≤ 0,15 m).
function lacets(de, a, boite, pente0 = 0.12) {
  const [x0, x1, z0, z1] = boite, P = 2, NX = Math.round((x1 - x0) / P) + 1, NZ = Math.round((z1 - z0) / P) + 1, N = NX * NZ;
  const hh = new Float64Array(N); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) hh[j * NX + i] = hb(x0 + i * P, z0 + j * P);
  const eauC = (x, z) => { const p = proj(TP, TS, x, z); return p.d < echAt(p.s).largeur / 2 + 2; };
  const id = (x, z) => Math.round((z - z0) / P) * NX + Math.round((x - x0) / P), s0 = id(...de), s1 = id(...a);
  const g = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), ferme = new Uint8Array(N); g[s0] = 0;
  const tas = [[0, s0]]; const push = (e) => { tas.push(e); let k = tas.length - 1; while (k) { const q = (k - 1) >> 1; if (tas[q][0] <= tas[k][0]) break; [tas[q], tas[k]] = [tas[k], tas[q]]; k = q; } };
  const pop = () => { const r = tas[0], l = tas.pop(); if (tas.length) { tas[0] = l; let k = 0; for (;;) { const a1 = 2 * k + 1, b1 = a1 + 1; let m = k; if (a1 < tas.length && tas[a1][0] < tas[m][0]) m = a1; if (b1 < tas.length && tas[b1][0] < tas[m][0]) m = b1; if (m === k) break; [tas[m], tas[k]] = [tas[k], tas[m]]; k = m; } } return r; };
  const [ax, az] = a; const hcost = (n) => Math.hypot(x0 + (n % NX) * P - ax, z0 + Math.floor(n / NX) * P - az);
  while (tas.length) { const [, n] = pop(); if (ferme[n]) continue; ferme[n] = 1; if (n === s1) break; const i = n % NX, j = Math.floor(n / NX);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1], [2, 1], [1, 2], [-2, 1], [-1, 2], [2, -1], [1, -2], [-2, -1], [-1, -2]]) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= NX || jj >= NZ) continue; const m = jj * NX + ii; if (ferme[m]) continue; const l = Math.hypot(di, dj) * P, pe = Math.abs(hh[m] - hh[n]) / l; if (eauC(x0 + ii * P, z0 + jj * P)) continue; const c = l * (1 + Math.pow(pe / pente0, 4)); if (g[n] + c < g[m]) { g[m] = g[n] + c; prev[m] = n; push([g[m] + hcost(m), m]); } } }
  const pts = []; for (let n = s1; n >= 0; n = prev[n]) pts.push([x0 + (n % NX) * P, z0 + Math.floor(n / NX) * P]); pts.reverse();
  // simplification (Douglas-Peucker 2,2 m) : les coudes restent, les marches de la grille disparaissent
  const dp = (Q) => { if (Q.length < 3) return Q; const [A, B] = [Q[0], Q[Q.length - 1]], L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; let dm = 0, km = 0; for (let k = 1; k < Q.length - 1; k++) { const d = Math.abs((B[0] - A[0]) * (A[1] - Q[k][1]) - (A[0] - Q[k][0]) * (B[1] - A[1])) / L; if (d > dm) { dm = d; km = k; } } return dm > 2.2 ? [...dp(Q.slice(0, km + 1)).slice(0, -1), ...dp(Q.slice(km))] : [A, B]; };
  return dp(pts);
}
for (const c of CHEMINS_DEF) {
  if (c.id === 'chemin-aurore') c.pts = lacets(c.pts[0], c.pts[c.pts.length - 1], [-700, -340, 225, 600], 0.17);
  if (c.id === 'sentier-source') { c.pts = lacets(c.pts[0], c.pts[c.pts.length - 1], [-680, -580, 190, 300], 0.18); c.marches = 'pierre au-delà de 25 %'; }
}
const CHEMINS = CHEMINS_DEF.map((c) => {
  const P = courbe(c.pts, 2), S = polyInfo(P), L = S[S.length - 1]; let dplus = 0, pmax = 0, au25 = 0;
  for (let k = 3; k < P.length; k++) { const d = hb(P[k][0], P[k][1]) - hb(P[k - 1][0], P[k - 1][1]), l = S[k] - S[k - 1] || 1; if (d > 0) dplus += d; const p = Math.abs(hb(P[k][0], P[k][1]) - hb(P[k - 3][0], P[k - 3][1])) / (S[k] - S[k - 3] || 1); pmax = Math.max(pmax, p); if (p > 0.25) au25 += l; }
  if (hb(P[1][0], P[1][1]) - hb(P[0][0], P[0][1]) > 0) dplus += hb(P[1][0], P[1][1]) - hb(P[0][0], P[0][1]); if (P.length > 2 && hb(P[2][0], P[2][1]) - hb(P[1][0], P[1][1]) > 0) dplus += hb(P[2][0], P[2][1]) - hb(P[1][0], P[1][1]);
  return { ...c, longueur: Math.round(L), coudes: c.pts.length - 2, denivele_plus: Math.round(dplus), pente_max: r2(pmax), part_au_dessus_25: r2(au25 / L), marche_min: r2(L / 4.2 / 60), quatre_pattes_min: r2(L / 8.5 / 60), trace: P.filter((_, k) => k % 2 === 0).map((p) => p.map(r1)) };
});

// ================================================================== image du calque et contrôles
let horsMax = 0, nMod = 0, dMin = 0, dMax = 0, deblai = 0, remblai = 0;
const png = Buffer.alloc(NV * NV * 4);
for (let j = 0; j < NV; j++) for (let i = 0; i < NV; i++) {
  let v = 32768;
  if (i >= I0 && i <= I1 && j >= J0 && j <= J1) {
    const d = H[k_(i, j)] - B(i, j), q = Math.round(d / 0.016);
    if (q !== 0) { if (!dansEmprise(X(i), X(j))) horsMax = Math.max(horsMax, Math.abs(d)); v = 32768 + q; nMod++; dMin = Math.min(dMin, q * 0.016); dMax = Math.max(dMax, q * 0.016); if (d < 0) deblai -= d * PAS * PAS; else remblai += d * PAS * PAS; }
  }
  const o = (j * NV + i) * 4; png[o] = v >> 8; png[o + 1] = v & 255; png[o + 2] = 0; png[o + 3] = 255;
}
function ecrirePng(fichier, w, h, rgba) {
  const brut = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { brut[y * (w * 4 + 1)] = 0; rgba.copy(brut, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  const bloc = (type, data) => { const t = Buffer.from(type, 'ascii'), l = Buffer.alloc(4); l.writeUInt32BE(data.length); const c = Buffer.alloc(4); c.writeUInt32BE(zlib.crc32(Buffer.concat([t, data])) >>> 0); return Buffer.concat([l, t, data, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  writeFileSync(fichier, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ihdr), bloc('IDAT', zlib.deflateSync(brut, { level: 6 })), bloc('IEND', Buffer.alloc(0))]));
}
ecrirePng(path.join(OUT_UE, 'relief_u2_v2.png'), NV, NV, png);
const temoinsPix = [[-531, 103.5], [-512, 135], [-440.5, 143], [-628, 148], [-420, 120], [-372.5, 118.5], [0, 0], [-410, 300]].map(([x, z]) => { const i = I(x), j = I(z), o = (j * NV + i) * 4; return { x, z, i, j, r: png[o], g: png[o + 1] }; });
const pente = (x, z) => Math.hypot(hf(x + 1, z) - hf(x - 1, z), hf(x, z + 1) - hf(x, z - 1)) / 2;
const ctrl = {};
ctrl.relief = { sommets_modifies: nMod, delta_min_m: r2(dMin), delta_max_m: r2(dMax), hors_emprise_max_m: horsMax, emprise: 'polygone EMPRISE (' + Math.round(airePoly(EMPRISE) / 10000 * 10) / 10 + ' ha)', deblai_m3: Math.round(deblai), remblai_m3: Math.round(remblai), volume_total_m3: Math.round(deblai + remblai) };
ctrl.escaliers = ESC.concat(ESC_EAU).map((e) => ({ id: e.id, marches: e.n, contremarche: e.contremarche, giron: e.giron, longueur: e.longueur, dispo: e.longueur_dispo, trop_court: e.trop_court, angle_deg: r2(Math.atan(e.contremarche / e.giron) * 180 / Math.PI) }));
ctrl.pentes_rues = Object.fromEntries(RUES.map((r) => { const h = PROFILS[r.id]; if (!h) return [r.id, null]; let pm = 0; for (let q = 1; q < h.length; q++) { const e = ESC.find((x) => x.id.startsWith(r.id + '-')); pm = Math.max(pm, Math.abs(h[q] - h[q - 1])); } return [r.id, r2(pm)]; }));
ctrl.conflits = [];
ctrl.raisons_angle_R3 = Object.fromEntries(Object.entries(RAISON).map(([k, v]) => [k, v[0] + '° : ' + v[1]]));
ctrl.entre_deux_regle_R6 = ENTRE_DEUX;
ctrl.dependances = Object.fromEntries(['remise', 'petit-kura', 'bucher', 'appentis', 'auvent'].map((g) => [g, DEPENDANCES.filter((q) => q.genre === g).length]));
for (const a of OUVRAGES) {
  if (a.id === 'belvedere') continue;
  const oa = { ...a, yaw: a.yaw_zones };
  for (const b of OUVRAGES) { if (b === a || b.id === 'belvedere' || b.id < a.id) continue; const ob = { ...b, yaw: b.yaw_zones }; const mit = a.quartier === 'grand-rue' && b.quartier === 'grand-rue';
    const gap = Math.min(...coins(ob).map(([x, z]) => distRectO(x, z, oa)), ...coins(oa).map(([x, z]) => distRectO(x, z, ob)));
    const inter = coins(ob).some(([x, z]) => dansRectO(x, z, oa)) || coins(oa).some(([x, z]) => dansRectO(x, z, ob)) || dansRectO(ob.x, ob.z, oa);
    if (inter || gap < (mit ? 0.3 : 1.5)) ctrl.conflits.push(`${a.id} / ${b.id} : ${inter ? 'chevauchement' : 'écart ' + r2(gap) + ' m'}`); }
  for (const r of RUES) { const q = coins(oa).concat([[a.x, a.z]]).map(([x, z]) => { const p = proj(r.pts, r.S, x, z); return p.d - r.largeurs[clamp(Math.round(p.s), 0, r.largeurs.length - 1)] / 2; }); const mn = Math.min(...q); if (mn < -0.05 && !['yatai', 'puits', 'ashiyu'].includes(a.type)) ctrl.conflits.push(`${a.id} : empiète sur ${r.id} (${r2(mn)} m)`); }
  const p = proj(TP, TS, a.x, a.z), e = echAt(p.s); const dEau = Math.min(...coins(oa).map(([x, z]) => proj(TP, TS, x, z).d)) - e.largeur / 2; if (dEau < 2 && a.id !== 'moulin') ctrl.conflits.push(`${a.id} : à ${r2(dEau)} m de l'eau du torrent`);
  if (Math.hypot(a.x - ETANG.x, a.z - ETANG.z) < 40 && a.id !== 'chashitsu') { const de = Math.min(...coins(oa).map(([x, z]) => distPoly(x, z, ETANG_CONTOUR) * (dansPoly(x, z, ETANG_CONTOUR) ? -1 : 1))); if (de < 2) ctrl.conflits.push(`${a.id} : à ${r2(de)} m de l'étang`); }
  if (a.ecartSol > 1.5 && !a.plateforme) ctrl.conflits.push(`${a.id} : sol de ${a.sol} à ${a.solMax}`);
}
for (const e of ESC) if (e.trop_court) ctrl.conflits.push(`escalier ${e.id} trop court (${e.longueur} m pour ${e.longueur_dispo} m dispo)`);
// cône du frame-test T1 (caméra (−144, 446), cap 268, champ 70°) : aucun ouvrage dedans
ctrl.frame_test_T1 = OUVRAGES.filter((o) => o.id !== 'belvedere').map((o) => ({ id: o.id, ecart_bord_deg: r2(((capVers(-144, 446, o.x, o.z) - 268 + 540) % 360 - 180) - 35) })).sort((a, b) => a.ecart_bord_deg - b.ecart_bord_deg).slice(0, 4);
ctrl.altitudes = { parvis: PLACES[0].h, place_cerisier: PLACES[1].h, terrasse_sanctuaire: 46.0, pagode: 44.6, etang: ETANG.eau, residence_eau: T_NIV[0], bouches: T_NIV[T_NIV.length - 1], rotenburo: ROT };
ctrl.conflits_zones = [...new Set(conflitsZones)];
// frame-test T1 : ligne de vue depuis l'œil (−144, 446, sol + 1) vers le haut de chaque ouvrage du cône
ctrl.frame_test_T1_vus = OUVRAGES.filter((o) => o.id !== 'belvedere' && Math.abs(((capVers(-144, 446, o.x, o.z) - 268 + 540) % 360) - 180) < 36).filter((o) => { const e = { x: -144, z: 446, h: hb(-144, 446) + 1.0 }, t = { x: o.x, z: o.z, h: o.solMax + (o.type === 'pagode' ? 27 : o.murs + 2) }; const L = Math.hypot(t.x - e.x, t.z - e.z); for (let s = 5; s < L - 5; s += 2) { const q = s / L; if (hb(e.x + (t.x - e.x) * q, e.z + (t.z - e.z) * q) > e.h + (t.h - e.h) * q) return false; } return true; }).map((o) => o.id);
ctrl.temoins_pixels = temoinsPix;
{ const c = CAMS.find((q) => q.id === 'V_RueMarchande'); const axe = capVers(c.x, c.z, -372.5, 140); ctrl.vue_rue_marchande = { position: VRM, cap: c.cap, axe_rue: r2(axe), pagode_fleche: ligneVue(c.x, c.z, c.h, -531, 103.5, 44.6 + 26), pagode_mi_hauteur: ligneVue(c.x, c.z, c.h, -531, 103.5, 44.6 + 14), haiden_toit: ligneVue(c.x, c.z, c.h, -507.5, 134, 52), mille_torii_haut: ligneVue(c.x, c.z, c.h, -505.5, 133.5, 47.5) }; }


// ================================================================== sortie JSON
const sortie = {
  genere: 'node unreal/relief/capyville_plan_v2.mjs', date: new Date().toISOString().slice(0, 10), version: 'plan v2 (Éperon)',
  repere: 'x est, z sud, m ; Unreal X = x*100, Y = z*100, Z = h*100 ; lacet Unreal en degrés',
  relief: {
    calque: 'Capyville_Relief', png: 'CapyWorld-UE/Sources/capyville/relief_u2_v2.png', emprise_r: null, emprise_poly: EMPRISE,
    butte: { sommet: { x: -531, z: 103.5, r: 8, h: 44.6 }, terrasse: { x0: -526, x1: -500.5, z0: 120.5, z1: 146.5, h: 46.0 } },
    yubatake: { x0: YUB.x0, x1: YUB.x1, z0: YUB.z0, z1: YUB.z1, sol: r2(YUB.pied - YUB.prof), sol_tete: r2(YUB.tete - YUB.prof), sol_pied: r2(YUB.pied - YUB.prof), canaux: Array.from({ length: 7 }, (_, k) => ({ x: r2(lerp(YUB.x0 + 1.4, YUB.x1 - 1.4, k / 6)), haut: r2(lerp(YUB.tete - 0.1, YUB.pied - 0.4, k / 6)), longueur: 7.0, axe: 'z' })), escalier_bord: 'z1', escalier_x: [r2(YUB.x1 - 3), r2(YUB.x1 - 1.6)] },
    source_mere: SOURCE_MERE, rotenburo: ROT, etang: { ...ETANG, contour: ETANG_CONTOUR }, perte: PERTE,
    roue: { ...ROUE, bief: { x0: -429.5, z0: 185.5, x1: ROUE.x - 2.9, z1: ROUE.z, h: r2(T_NIV[0] - 0.35), largeur: 0.9, fuit: true }, deversoir_rotenburo: { x: r2(ROT.x + 9.4), z: r2(ROT.z + 3), haut: r2(ROT.eau + 0.05), bas: r2(echAt(sTorrent(ROT.x + 12, ROT.z + 3)).niveau) } },
  },
  place: { x: -413, z: 121, demiX: 0, demiZ: 0, pan: 0, h: PLACES[1].h, polygones: PLACES },
  places: PLACES, terrasses: TERRASSES,
  ouvrages: OUVRAGES, escaliers: ESC.concat(ESC_EAU).map((e) => ({ ...e, rampe: e.id.startsWith('mille-torii') ? null : 'bois (main courante à 0,55 m, côté vide)', pierre: 'usée, marches irrégulières (± 2 cm de contremarche, nez arrondis), mousse aux joints' })), plateformes: [], murs_terrasse: MURS_ISHI, murets: MURETS,
  torii: TORII, tunnel: TUNNEL, ponts: PONTS,
  dalles: (() => { const D = []; for (const r of RUES) { if (!PROFILS[r.id]) continue; const L = r.S[r.S.length - 1], n = Math.max(1, Math.round(L / 3)); for (let k = 0; k < n; k++) { const s0 = (k / n) * L, s1 = ((k + 1) / n) * L, a = at(r.pts, r.S, s0), b = at(r.pts, r.S, s1), mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2; const pt = proj(TP, TS, mx, mz), e = echAt(pt.s); if (pt.d < e.largeur / 2 + 0.8) continue; if (PONTS.some((p) => { const P = [p.a, p.b]; const q = proj(P, polyInfo(P), mx, mz); return q.d < p.largeur / 2 + 0.4 && q.s > 0.2 && q.s < polyInfo(P)[1] - 0.2; })) continue; if (ESC.some((e) => { const P = [e.bas, e.haut]; const q = proj(P, polyInfo(P), mx, mz); return q.d < e.largeur / 2 + 0.2 && q.s > 0.1 && q.s < e.longueur_dispo - 0.1; })) continue; const q = clamp(Math.round((s0 + s1) / 2), 0, r.largeurs.length - 1); D.push({ rue: r.id, x0: r2(a.x), z0: r2(a.z), h0: r2(hf(a.x, a.z) + 0.03), x1: r2(b.x), z1: r2(b.z), h1: r2(hf(b.x, b.z) + 0.03), largeur: r2(r.largeurs[q]) }); } } return D; })(),
  murs_torrent: MURS_TORRENT, portes: PORTES, reperes: REPERES, vapeurs: VAPEURS, lanternes: LANT, cameras: CAMS, regions: REGIONS, depart: { x: DEPART.x, z: DEPART.z, h: DEPART.h, lacet: DEPART.lacet },
  torrent: T_ECH.map(({ dx, dz, ...e }) => e), cascade_dragon: DRAGON,
  // --- clés nouvelles (plan v2)
  rues: RUES.map((r) => ({ id: r.id, nom: r.nom, kind: r.kind, surface: r.surface, bande_dalles: r.bande_dalles ?? null, flaques: ['dalles', 'terre-bande-dalles', 'terre', 'gravier'].includes(r.surface), bord: r.bord, lumiere: r.lumiere, droite: r.droite ?? null, ctrl: r.ctrl, larg_ctrl: r.larg, pts: r.pts.filter((_, k) => k % 2 === 0 || k === r.pts.length - 1).map((p) => p.map(r2)), largeurs: r.largeurs.filter((_, k) => k % 2 === 0 || k === r.pts.length - 1).map(r2), profil: PROFILS[r.id] ? PROFILS[r.id].filter((_, k) => k % 2 === 0 || k === r.pts.length - 1).map(r2) : null })),
  mobilier: MOBILIER, dependances: DEPENDANCES, decisions_client: { date: '2026-12-03', site: 'Éperon validé', D2bis: 'garder W2, ajouter V_RueMarchande (W2_Breche retirée)', interieurs: 'maison de Capy, maison de Mamie, potier, ramen, maison de thé, sentō', densite: 'dépendances dans le Noyau et la Grand-Rue, programme inchangé', rues: '2 ou 3 rues droites justifiées ; maisons parallèles à leur rue, tournées seulement avec une raison' }, quartiers: QUARTIERS, zones: ZONES, rochers: ROCHERS, arbres: ARBRES, arbres_epars: ARBRES_EPARS, chemins: CHEMINS,
  controles: ctrl,
};
writeFileSync(path.join(DEPOT, 'unreal/donnees/capyville_plan_v2.json'), JSON.stringify(sortie));
writeFileSync(path.join(OUT_UE, 'relief_u2_v2_info.json'), JSON.stringify(ctrl, null, 1));
// fond du plan : relief final ombré (x −720..−200, z −130..300 ; 3 px/m), hauteur en canal R/G, pour capyville_plan_image.cjs
{
  const x0 = -720, z0 = -130, Wm = 520, Hm = 430, ech = 3, N = Wm * ech, M = Hm * ech, img = Buffer.alloc(N * M * 4);
  for (let y = 0; y < M; y++) for (let xx = 0; xx < N; xx++) { const gx = x0 + xx / ech, gz = z0 + y / ech, h = hf(gx, gz); const v = Math.round(clamp((h + 10) * 400, 0, 65535)); const o = (y * N + xx) * 4; img[o] = v >> 8; img[o + 1] = v & 255; img[o + 2] = 0; img[o + 3] = 255; }
  ecrirePng(path.join(OUT_DOC, 'fond_relief.png'), N, M, img);
  writeFileSync(path.join(OUT_DOC, 'fond_relief.json'), JSON.stringify({ x0, z0, largeur_m: Wm, hauteur_m: Hm, px_par_m: ech, codage: 'h = (R*256+G)/400 - 10' }));
}
if (process.argv.includes('--installer')) {
  copyFileSync(path.join(DEPOT, 'unreal/donnees/capyville_plan_v2.json'), path.join(DEPOT, 'unreal/donnees/capyville_blockout.json'));
  copyFileSync(path.join(OUT_UE, 'relief_u2_v2.png'), path.join(OUT_UE, 'relief_u2.png'));
  copyFileSync(path.join(OUT_UE, 'relief_u2_v2_info.json'), path.join(OUT_UE, 'relief_u2_info.json'));
  console.log('installé : capyville_blockout.json, relief_u2.png, relief_u2_info.json');
}
console.log(JSON.stringify({ ouvrages: OUVRAGES.length, rues: RUES.length, dalles: sortie.dalles.length, escaliers: ESC.length + ESC_EAU.length, ponts: PONTS.length, murs_ishigaki: MURS_ISHI.length, murs_torrent: MURS_TORRENT.length, tunnel: TUNNEL.length, ...ctrl, temoins_pixels: undefined }, null, 1));
