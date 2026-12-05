// Pic de l'Aurore à 1 250 m, Mont des Neiges à 1 000 m, Dent du Loup à 820 m (poste terrain-artist, fiche docs/taches/U2-aurore-1250.md).
// Calque de massifs dans le générateur, déterministe : on part du relief finalisé du Terrain v3 (Sources/relief, écrit par terrain_v3.mjs),
// on refait les trois massifs dans un masque à bord doux, et tout le reste est recopié valeur pour valeur.
//
// 1) Codage des hauteurs : h = v × 0,02078125 − 60 (pas de 2,08 cm, plafond 1 301,9 m) au lieu de h = v × 0,016 − 60 (plafond 988 m).
//    Échelle Z du Landscape 266 (au lieu de 204,8), centre Z 62 096 cm (au lieu de 46 428,8). Le pas de 0,02078125 est le plus fin dont
//    l'échelle Z soit un nombre entier et qui couvre 1 300 m (le plus fin possible : 0,02075, échelle 265,6).
//    Hors du masque, chaque sommet est recodé depuis sa valeur 16 bits d'origine : v' = round(v × 0,016 / 0,02078125) ; l'écart décodé
//    est donc au plus d'un demi-pas (1,04 cm), et vaut 0 m au demi-pas près.
// 2) Massifs refaits par formes dirigées (pas d'étirement vertical) : arêtes en « tentes » à profil concave, faces, épaule, replats,
//    pyramide sommitale à arête fine, cirque et glacier vers le fjord, dôme du Mont des Neiges et son névé, aiguille de la Dent du Loup
//    à face nord en falaise ; gradins (replats et barres) ; modelé fin et érosion par la même loi que le reste de l'île
//    (loi de puissance du courant au pas de 4 m, diffusion, éboulis au-delà de 38°, comme l'étape 3 bis de terrain_v3.mjs).
// 3) Voie normale de l'Aurore : la partie basse du sentier v3 (hors masque) est gardée, puis A* à pente plafonnée jusqu'au sommet,
//    dans la zone ouverte (aucun mur traversé), couloir taillé de 3 m.
// 4) Masques des surfaces recalculés dans le masque des massifs (neige qui monte avec le relief, roche qui suit les pentes, chemin),
//    recopiés à l'octet près ailleurs.
// Sorties (Sources/relief_1250) : hauteur.r16, masques_a.png, masques_b.png, relief_info.json, voie_normale.json, controles_1250.json,
// ecarts.png (carte des écarts), apercus (avant / après), silhouette depuis la place v2.
// Usage : node unreal/relief/aurore_1250.mjs   (après terrain_v3.mjs --livre puis terrain_v3.mjs ; environ 1 min)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync, inflateSync } from 'node:zlib';
import path from 'node:path';
import * as P from './plan_v3.mjs';

const SRC = 'C:/Users/greg7/Documents/CLAUDE/CapyWorld-UE/Sources/';
const IN = SRC + 'relief', OUT = process.argv.slice(2).find((a) => !a.startsWith('--')) || SRC + 'relief_1250';
mkdirSync(OUT, { recursive: true });
const t0 = Date.now(), lap = (m) => console.log(`${((Date.now() - t0) / 1000).toFixed(1)} s : ${m}`);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const smin = (a, b, k) => { const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1); return lerp(b, a, h) - k * h * (1 - h); };
const smax = (a, b, k) => -smin(-a, -b, k);

// ---------------------------------------------------------------- codage
const S0 = 0.016, S1 = 0.02078125, OFF = -60, ECHELLE_Z = S1 * 100 * 128; // 266 cm
const CENTRE_Z = (32768 * S1 + OFF) * 100; // 62 096 cm

// ---------------------------------------------------------------- bruit : mêmes fonctions et même graine que terrain_v3.mjs
const perm = new Uint8Array(512);
{ let s = 20261129; const r = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) perm[i] = p[i & 255]; }
const GX = [1, -1, 1, -1, 1, -1, 0, 0], GY = [1, 1, -1, -1, 0, 0, 1, -1];
function perlin(x, y) {
  const X = Math.floor(x), Y = Math.floor(y), xf = x - X, yf = y - Y, xi = X & 255, yi = Y & 255;
  const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
  const g = (h, dx, dy) => GX[h & 7] * dx + GY[h & 7] * dy;
  const aa = perm[perm[xi] + yi], ab = perm[perm[xi] + yi + 1], ba = perm[perm[xi + 1] + yi], bb = perm[perm[xi + 1] + yi + 1];
  const x1 = lerp(g(aa, xf, yf), g(ba, xf - 1, yf), u), x2 = lerp(g(ab, xf, yf - 1), g(bb, xf - 1, yf - 1), u);
  return lerp(x1, x2, v) * 1.1;
}
function fbm(x, y, o = 4) { let s = 0, a = 1, f = 1, n = 0; for (let k = 0; k < o; k++) { s += a * perlin(x * f + k * 17.3, y * f - k * 9.1); n += a; a *= 0.5; f *= 2.03; } return s / n; }
function ridged(x, y, o = 4) { let s = 0, a = 0.5, f = 1, w = 1, n = 0; for (let k = 0; k < o; k++) { let r = 1 - Math.abs(perlin(x * f + k * 31.7, y * f + k * 5.3)); r *= r; r *= w; w = clamp(r * 2, 0, 1); s += r * a; n += a; a *= 0.5; f *= 2.1; } return s / n; }
function sdPoly(poly, x, z) { // distance signée : positive dedans
  let d = Infinity, ins = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[j], [bx, bz] = poly[i], dx = bx - ax, dz = bz - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
    const ex = x - ax - t * dx, ez = z - az - t * dz; const dd = ex * ex + ez * ez; if (dd < d) d = dd;
    if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) ins = !ins;
  }
  return (ins ? 1 : -1) * Math.sqrt(d);
}
function courbe(ctrl, pas = 8) { // Catmull-Rom (comme terrain_v3.mjs), attributs interpolés linéairement
  const C = [ctrl[0], ...ctrl, ctrl[ctrl.length - 1]], out = [];
  for (let i = 1; i < C.length - 2; i++) { const p0 = C[i - 1], p1 = C[i], p2 = C[i + 1], p3 = C[i + 2]; const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / pas));
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      const q = [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]; for (let m = 2; m < p1.length; m++) q.push(lerp(p1[m], p2[m], t)); out.push(q); } }
  out.push([...ctrl[ctrl.length - 1]]);
  let s = 0; out[0].s = 0; for (let i = 1; i < out.length; i++) { s += Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]); out[i].s = s; } return out;
}
function onduler(pts, A, lam, graine) { // ondulation naturelle, nulle aux extrémités (comme terrain_v3.mjs)
  const L = pts[pts.length - 1].s, out = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    const k = A * fbm(p.s / lam + graine, graine * 0.37, 3) * sstep(0, 150, p.s) * sstep(0, 150, L - p.s); return [p[0] - (dz / l) * k, p[1] + (dx / l) * k, ...p.slice(2)]; });
  let s = 0; out[0].s = 0; for (let i = 1; i < out.length; i++) { s += Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]); out[i].s = s; } return out;
}
const sdZone = (x, z) => { let m = Infinity; for (const [x1, z1, x2, z2, r] of P.ZONE_OUVERTE) { const dx = x2 - x1, dz = z2 - z1, L2 = dx * dx + dz * dz; const t = L2 ? clamp(((x - x1) * dx + (z - z1) * dz) / L2, 0, 1) : 0; const d = Math.hypot(x - x1 - t * dx, z - z1 - t * dz) - r; if (d < m) m = d; } return m; };

// ================================================================ entrées
const NV = 4065, X0 = -4064, NN = NV * NV;
const R0 = (() => { const b = readFileSync(path.join(IN, 'hauteur.r16')); return new Uint16Array(b.buffer, b.byteOffset, b.length / 2).slice(); })();
const info0 = JSON.parse(readFileSync(path.join(IN, 'relief_info.json'), 'utf8'));
if (info0.version !== 'terrain v3' || !/0\.016/.test(info0.codage)) throw new Error('Sources/relief ne contient pas le relief v3 finalisé (codage 0,016)');
const SENT0 = JSON.parse(readFileSync(path.join(IN, 'sentier_aurore.json'), 'utf8'));
function lirePng(f) { // PNG RGBA 8 bits écrit par terrain_v3.mjs (filtre 0 sur chaque ligne)
  const b = readFileSync(f); let o = 8, w = 0, h = 0; const idat = [];
  while (o < b.length) { const l = b.readUInt32BE(o), t = b.toString('ascii', o + 4, o + 8); if (t === 'IHDR') { w = b.readUInt32BE(o + 8); h = b.readUInt32BE(o + 12); } if (t === 'IDAT') idat.push(b.subarray(o + 8, o + 8 + l)); o += 12 + l; }
  const raw = inflateSync(Buffer.concat(idat)), out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) { if (raw[y * (w * 4 + 1)] !== 0) throw new Error('filtre PNG inattendu : ' + f); out.set(raw.subarray(y * (w * 4 + 1) + 1, (y + 1) * (w * 4 + 1)), y * w * 4); }
  return { w, h, data: out };
}
const MA = lirePng(path.join(IN, 'masques_a.png')), MB = lirePng(path.join(IN, 'masques_b.png'));
lap('relief v3 et masques lus');

function pngDebug(file, w, h, data) { const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; }); const crc = (b) => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) data.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2; writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])); }
// ================================================================ grille de travail (pas de 2 m) autour des trois massifs
const BX0 = -3720, BZ0 = -720, BX1 = -1000, BZ1 = 1720;
const I0 = (BX0 - X0) / 2, J0 = (BZ0 - X0) / 2, nx = (BX1 - BX0) / 2 + 1, nz = (BZ1 - BZ0) / 2 + 1, NL = nx * nz;
const gx = (i) => BX0 + i * 2, gz = (j) => BZ0 + j * 2, glob = (i, j) => (J0 + j) * NV + I0 + i;
const H0 = new Float32Array(NL); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) H0[j * nx + i] = R0[glob(i, j)] * S0 + OFF;
// champ de la polyligne la plus proche (distance, abscisse, côté, attributs), sur la grille de travail
function champ(pts, R) {
  const d = new Float32Array(NL).fill(Infinity), s = new Float32Array(NL), side = new Int8Array(NL), seg = new Int32Array(NL).fill(-1), u = new Float32Array(NL);
  for (let k = 0; k < pts.length - 1; k++) { const [ax, az] = pts[k], [bx, bz] = pts[k + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, L = Math.sqrt(L2);
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - R - BX0) / 2)), i1 = Math.min(nx - 1, Math.ceil((Math.max(ax, bx) + R - BX0) / 2));
    const j0 = Math.max(0, Math.floor((Math.min(az, bz) - R - BZ0) / 2)), j1 = Math.min(nz - 1, Math.ceil((Math.max(az, bz) + R - BZ0) / 2));
    for (let j = j0; j <= j1; j++) { const z = gz(j); for (let i = i0; i <= i1; i++) { const x = gx(i), t = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1), ex = x - ax - t * dx, ez = z - az - t * dz, dd = Math.sqrt(ex * ex + ez * ez);
      const o = j * nx + i; if (dd < d[o] && dd <= R) { d[o] = dd; s[o] = pts[k].s + t * L; side[o] = dx * ez - dz * ex > 0 ? 1 : -1; seg[o] = k; u[o] = t; } } } }
  return { d, s, side, seg, u, attr: (o, m) => lerp(pts[seg[o]][m], pts[seg[o] + 1][m], u[o]) };
}

// ================================================================ le plan des massifs (mètres du jeu, x vers l'est, z vers le sud)
// Sommets visés. L'Aurore passe de (-2320, 560) à (-2600, 520) : l'ancien sommet devient l'Épaule (1 135 m) sur l'arête est.
const SOMMETS = { aurore: { nom: 'Pic de l’Aurore', x: -2600, z: 520, h: 1250 }, neiges: { nom: 'Mont des Neiges', x: -2500, z: 1195, h: 1000 }, dent: { nom: 'Dent du Loup', x: -1950, z: -150, h: 820 } };
// Emprises (polygones) : le changement s'efface sur une bande de RAMPE m vers l'intérieur. Les fonds des vallées en U, les cols et la côte
// sont exclus en plus (EXCLUS), avec leur propre bande.
const EMPRISES = {
  aurore: { rampe: 40, poly: [[-1230, 500], [-1600, 470], [-1950, 430], [-2150, 300], [-2300, 225], [-2500, 225], [-2700, 230], [-2900, 260], [-3150, 330], [-3380, 430],
    [-3450, 600], [-3430, 820], [-3350, 1020], [-3260, 1170], [-3100, 1250], [-2920, 1200], [-2760, 1100], [-2650, 960], [-2560, 870], [-2440, 810], [-2250, 790], [-1950, 790], [-1600, 770], [-1230, 730]] },
  neiges: { rampe: 40, poly: [[-2640, 820], [-2420, 830], [-2180, 880], [-2020, 1080], [-2030, 1360], [-2200, 1560], [-2480, 1640], [-2800, 1580], [-3080, 1420], [-3250, 1200], [-3150, 980], [-2900, 880]] },
  dent: { rampe: 40, poly: [[-1950, -560], [-1700, -470], [-1600, -250], [-1660, -20], [-1820, 90], [-2000, 110], [-2190, 20], [-2280, -170], [-2200, -430]] },
};
const VALLEE = (nom) => P.VALLEES.find((v) => v.nom.startsWith(nom));
const EXCLUS = [ // [polyligne (x, z), distance pleine exclusion, fin de la bande]
  { nom: 'fond de la vallée du Loup', pts: VALLEE('Vallée du Loup').pts, d0: 85, d1: 130 },
  { nom: 'fond de la vallée de la Brèche', pts: VALLEE('Vallée de la Brèche').pts, d0: 80, d1: 125 },
  { nom: 'tête de la vallée des Clarines', pts: VALLEE('Vallée des Clarines').pts, d0: 80, d1: 125 },
  { nom: 'vallon de l’Aurore', pts: VALLEE('Vallon de l’Aurore').pts, d0: 75, d1: 120 },
  { nom: 'vallée du Couchant (fjord)', pts: VALLEE('Vallée du Couchant').pts, d0: 95, d1: 150 },
  { nom: 'Brèche du Loup (col)', pts: [[-2120, 170], [-2120, 170]], d0: 110, d1: 230 },
  { nom: 'Col des Neiges', pts: [[-2480, 880], [-2480, 880]], d0: 55, d1: 150 },
  { nom: 'Col des Aurores', pts: [[-2350, 1580], [-2350, 1580]], d0: 90, d1: 200 },
];
// Arêtes de l'Aurore : [x, z, altitude de crête, demi-largeur du dos praticable b (m), pente des parois côté +1, côté −1 (degrés)]
// (côté +1 : à droite du sens de la polyligne vue de dessus, x vers la droite et z vers le bas). Profil en travers : un dos arrondi
// (pente nulle sur le fil, 24° à la distance b), puis la paroi, dont la pente faiblit d'un cinquième dans son tiers bas (pied concave).
// Les parois sont raides (60-72°) : la place manque entre les vallées gardées, et les faces du relief v3 autour ont déjà 57 à 63° de pente médiane.
// Les arêtes portent le lore (MONTAGNE-AURORE §3 à §5, correction du client du 2026-12-03) : UN sommet maître ; l’arête de l’Aurore monte en rampe
// en escalier, un replat (banc) tous les 60 à 110 m de dénivelé, séparés par des ressauts (seuils) : Lacs Jumeaux 560, alpage et chalet
// d'estive 700, limite des arbres et mine 830, refuge 950, Pierrier du Chamois 1 060 (l'Épaule, ancien sommet : un épaulement, pas une
// pointe), Col du Névé 1 150, puis l'Arête des Vents (2 à 5 m, vide des deux côtés) jusqu'au Pic. Sur le dos de cette arête, la forme
// remplace l'ancien relief (elle peut l'abaisser de quelques dizaines de mètres pour faire les bancs).
const ARETES = [
  // côté +1 = sud (vallée des Clarines) : flanc plus doux (36-44°) où passent les lacets et les traversées, où s'ouvrent les lacs et l'alpage ;
  // côté −1 = nord (vallée de la Brèche) : face raide et barres (48-56°), là où le lore ne marche pas
  { nom: 'arête est', dos: true, pts: [[-2600, 520, 1250, 2.5, 58, 64], [-2540, 530, 1222, 2.5, 58, 62], [-2470, 541, 1188, 3.5, 56, 60], [-2405, 552, 1156, 18, 50, 56], [-2350, 560, 1146, 45, 46, 54], [-2290, 566, 1098, 55, 44, 52], [-2215, 574, 1062, 60, 44, 52], [-2150, 581, 1010, 65, 42, 50], [-2065, 590, 952, 75, 40, 50], [-1990, 595, 900, 85, 38, 48], [-1915, 600, 838, 95, 36, 48], [-1830, 605, 770, 110, 36, 46], [-1740, 611, 702, 120, 36, 46], [-1650, 618, 635, 110, 36, 46], [-1560, 626, 570, 100, 36, 46], [-1480, 633, 530, 85, 38, 46], [-1390, 637, 470, 70, 40, 46], [-1300, 640, 425, 60, 42, 46]] },
  // arête ouest, fine, qui descend vers la côte entre la vallée du Loup (face nord-ouest) et le glacier (côté sud) ; quelques gendarmes, pas de pointe
  { nom: 'arête ouest', pts: [[-2600, 520, 1250, 2.5, 58, 62], [-2700, 540, 1165, 4, 56, 58], [-2790, 560, 1100, 5, 54, 58], [-2920, 590, 935, 8, 52, 56],
    [-3080, 630, 690, 10, 50, 52], [-3240, 665, 380, 12, 46, 48], [-3400, 690, 110, 14, 40, 42]] },
  // la chaîne : Col du Névé → Col des Neiges (côté +1 : ouest, cirque du glacier) et Col du Névé → Brèche du Loup ; crêtes basses en dents de scie
  { nom: 'chaîne sud', pts: [[-2360, 575, 1135, 8, 54, 56], [-2385, 650, 1040, 6, 54, 56], [-2405, 705, 1010, 6, 54, 56], [-2440, 790, 790, 8, 52, 54], [-2480, 880, 600, 12, 50, 52]] },
  { nom: 'chaîne nord-est', pts: [[-2330, 550, 1120, 8, 56, 54], [-2290, 470, 1005, 6, 56, 54], [-2255, 400, 975, 6, 56, 54], [-2200, 300, 770, 8, 54, 52], [-2130, 190, 545, 12, 50, 48]] },
];
const S0DOS = Math.tan((16 * Math.PI) / 180); // croupe : pente nulle sur le fil, 16° au bord du dos (alpages, lacets)
function chute(d, b, s1, relief) { // dénivelé sous le fil de l'arête à la distance d
  const c = 50; let g;
  if (d <= b) g = (S0DOS * d * d) / (2 * b);
  else { const e = d - b; g = (S0DOS * b) / 2 + S0DOS * e; if (e < c) { const t = e / c; g += (s1 - S0DOS) * c * (t * t * t - 0.5 * t * t * t * t); } else g += (s1 - S0DOS) * (c / 2 + e - c); }
  const g1 = 0.6 * relief, x = g - g1; return g - 0.2 * ((x + Math.sqrt(x * x + 900)) / 2); // pied un peu concave
}
// Glacier de l'Aurore : surface de la glace (x, z, altitude, demi-largeur), de sa tête sous le Col du Névé (1 105 m, crevasse et pont de neige)
// au front, au-dessus du fjord du Glacier
const GLACIER = [[-2470, 625, 1105, 40], [-2540, 690, 1030, 65], [-2625, 765, 935, 90], [-2710, 835, 845, 100], [-2800, 910, 750, 100], [-2905, 970, 652, 90], [-2995, 1050, 555, 70], [-3060, 1120, 470, 45]];
// Lieux du lore (§5) posés sur le relief : replat plat de rayon r, raccord jusqu'à R ; cuvette : creux de lac (profondeur en m) au centre.
// L'altitude est celle de la forme au centre (moins 2 m) ; le rôle dit à quoi sert le replat. La voie normale passe par ceux marqués « voie ».
const REPLATS = [
  { nom: 'Lacs Jumeaux (lac est)', x: -1505, z: 665, r: 18, R: 46, cuvette: 3.5, voie: true, role: 'replat des lacs (étage 2), lac est ; gué vers le lac ouest' },
  { nom: 'Lacs Jumeaux (lac ouest)', x: -1560, z: 668, r: 14, R: 40, cuvette: 3, voie: true, role: 'lac ouest, relié par le gué' },
  { nom: 'Halte des Marmottes', x: -1632, z: 640, r: 12, R: 32, voie: true, role: 'replat entre les lacs et l’alpage (vers 620 m) : terriers, marmottes sentinelles, cairn' },
  { nom: 'Chalet d’estive', x: -1735, z: 640, r: 18, R: 46, voie: true, role: 'alpage en pente douce (étage 3), chalet, fontaine, feu' },
  { nom: 'Mine abandonnée', x: -1915, z: 560, r: 8, R: 28, voie: true, role: 'limite des arbres (étage 4) ; entrée de galerie au pied de la barre nord' },
  { nom: 'Halte des Arolles', x: -1988, z: 612, r: 12, R: 32, voie: true, role: 'replat vers 890 m, derniers arolles tordus (étage 4), cairn' },
  { nom: 'Refuge de l’Aurore', x: -2060, z: 592, r: 16, R: 44, voie: true, role: 'refuge vers 950 m (étage 5), toit rouge, feu' },
  { nom: 'Pierrier du Chamois', x: -2215, z: 578, r: 14, R: 38, voie: true, role: 'l’Épaule (ancien sommet) : banc de pierrier à 1 060 m, bouquetins sur les vires' },
  { nom: 'Col du Névé', x: -2375, z: 562, r: 20, R: 50, voie: true, role: 'grand névé à 1 150 m (étage 6), glissade vers le glacier' },
];
// ================================================================ masque des massifs W (0 hors des emprises ; 1 au cœur)
const W = new Float32Array(NL), WM = { aurore: new Float32Array(NL), neiges: new Float32Array(NL), dent: new Float32Array(NL) };
for (const [k, e] of Object.entries(EMPRISES)) { const xs = e.poly.map((p) => p[0]), zs = e.poly.map((p) => p[1]);
  const i0 = Math.max(0, Math.floor((Math.min(...xs) - BX0) / 2)), i1 = Math.min(nx - 1, Math.ceil((Math.max(...xs) - BX0) / 2)), j0 = Math.max(0, Math.floor((Math.min(...zs) - BZ0) / 2)), j1 = Math.min(nz - 1, Math.ceil((Math.max(...zs) - BZ0) / 2));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const o = j * nx + i, w = sstep(0, e.rampe, sdPoly(e.poly, gx(i), gz(j))); WM[k][o] = w; if (w > W[o]) W[o] = w; } }
const EXC = new Float32Array(NL).fill(1);
const avecS = (pts) => { const out = pts.map((p) => [p[0], p[1]]); let s = 0; out[0].s = 0; for (let i = 1; i < out.length; i++) { s += Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]); out[i].s = s; } return out; };
for (const e of EXCLUS) { const c = champ(avecS(e.pts), e.d1); // tracé du plan v3, point à point
  for (let o = 0; o < NL; o++) if (c.d[o] < e.d1) EXC[o] = Math.min(EXC[o], sstep(e.d0, e.d1, c.d[o])); }
// la côte reste telle quelle (côte des Fjords, fjord du Glacier) : rien ne bouge à moins de 230 m du trait de côte du plan
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const o = j * nx + i; if (W[o] <= 0) continue; const sd = sdPoly(P.COTE, gx(i), gz(j)); EXC[o] = Math.min(EXC[o], sstep(200, 260, sd)); }
for (let o = 0; o < NL; o++) { W[o] *= EXC[o]; for (const k in WM) WM[k][o] *= EXC[o]; }
lap('masque des massifs');

// ================================================================ formes dirigées
const statPente = (A, lab) => { if (!process.env.DEBUG) return; const v = []; for (let j = 1; j < nz - 1; j += 3) for (let i = 1; i < nx - 1; i += 3) { const o = j * nx + i; if (W[o] < 0.9 || F[o] - H0[o] < 25) continue;
  v.push((Math.atan(Math.hypot(A[o + 1] - A[o - 1], A[o + nx] - A[o - nx]) / 4) * 180) / Math.PI); } v.sort((a, b) => a - b); console.log('pente', lab, 'médiane', v[v.length >> 1].toFixed(1), 'p25', v[v.length >> 2].toFixed(1), 'n', v.length); };
const F = H0.slice(); // forme visée avant gradins, modelé et érosion
const TENTE = new Float32Array(NL).fill(-1e9), CRETE = new Float32Array(NL);
// Éperons secondaires (contreforts) : de part et d'autre de chaque arête, tous les 110 à 200 m, un éperon part du dos vers l'extérieur (angle ±25°,
// longueur 140 à 320 m, fil qui descend à 34-44°, flancs de 50-56°) ; entre deux éperons, une combe ou un couloir. C'est ce réseau qui casse les grandes faces.
let graine = 20261203; const alea = () => { graine = (graine + 0x6d2b79f5) | 0; let t = Math.imul(graine ^ (graine >>> 15), 1 | graine); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const EPERONS = [];
const DOSH = new Float32Array(NL), DOSW = new Float32Array(NL), RW = new Float32Array(NL); // RW : couloir de la voie (dos et flancs proches) // dos de l'arête de l'Aurore : forme imposée (bancs et ressauts), poids
function tente(pts, R, crete = true, dos = false) {
  const c = champ(pts, R);
  for (let o = 0; o < NL; o++) { if (!(c.d[o] < R) || W[o] <= 0) continue; const cr = c.attr(o, 2), b = c.attr(o, 3), ang = c.side[o] > 0 ? c.attr(o, 4) : c.attr(o, 5);
    const h = cr - chute(c.d[o], b, Math.tan((ang * Math.PI) / 180), cr - 100); if (h > TENTE[o]) TENTE[o] = h;
    if (dos) { const w = 1 - sstep(b + 10, b + 70, c.d[o]); if (w > DOSW[o]) { DOSW[o] = w; DOSH[o] = h; } RW[o] = Math.max(RW[o], 1 - sstep(b + 20, b + 170, c.d[o])); } if (crete && c.d[o] < b + 8) CRETE[o] = Math.max(CRETE[o], 1 - sstep(b * 0.5 + 2, b + 8, c.d[o])); } }
for (const a of ARETES) { const pts = onduler(courbe(a.pts, 6), a.nom === 'arête est' ? 22 : 30, 300, a.nom.length * 0.71);
  tente(pts, 900, true, !!a.dos);
  const L = pts[pts.length - 1].s; let s = 60 + 80 * alea();
  while (s < L - 50) { const k = pts.findIndex((p) => p.s >= s), p = pts[k], q = pts[Math.min(pts.length - 1, k + 1)], tx = q[0] - p[0], tz = q[1] - p[1], tl = Math.hypot(tx, tz) || 1;
    for (const cote of [1, -1]) { if (alea() > 0.88) continue;
      const nx_ = (-tz / tl) * cote, nz_ = (tx / tl) * cote, th = (alea() - 0.5) * 0.9, cx = nx_ * Math.cos(th) - nz_ * Math.sin(th), cz = nx_ * Math.sin(th) + nz_ * Math.cos(th);
      const lon = 140 + 180 * alea(), pente = Math.tan(((34 + 10 * alea()) * Math.PI) / 180), dep = p[3] + 6, c0 = p[2] - chute(dep, p[3], 1.2, p[2] - 100) - 4 - 10 * alea(), bend = (alea() - 0.5) * 0.6;
      const e = []; for (let m = 0; m <= 4; m++) { const u = m / 4, ang = bend * u, ex = cx * Math.cos(ang) - cz * Math.sin(ang), ez = cx * Math.sin(ang) + cz * Math.cos(ang), dd = dep + lon * u;
        e.push([p[0] + ex * dd, p[1] + ez * dd, c0 - pente * lon * u * (1 - 0.18 * u), 3 + 3 * u, 50 + 6 * alea(), 50 + 6 * alea()]); }
      EPERONS.push(e); }
    s += 110 + 90 * alea(); } }
for (const e of EPERONS) { const pts = courbe(e, 6); tente(pts, 400, false); }
// glacier : auge en U dont la surface de glace est lisse et un peu bombée (le glacier est exclu de l'érosion)
const GLA = new Float32Array(NL);
{ const pts = courbe(GLACIER, 6), c = champ(pts, 260);
  for (let o = 0; o < NL; o++) { if (!(c.d[o] < 260) || W[o] <= 0) continue; const L = c.attr(o, 2), hw = c.attr(o, 3), d = c.d[o], x = gx(o % nx), z = gz((o / nx) | 0);
    const surf = L + 0.12 * hw * (1 - Math.min(1, (d / hw) ** 2)) + 1.5 * fbm(x / 60, z / 60, 2), mur = L + 0.12 * hw + 0.03 * Math.max(0, d - hw) ** 2;
    const auge = d < hw ? surf : Math.max(surf, mur);
    const wg = 1 - sstep(hw, hw + 70, d); TENTE[o] = lerp(TENTE[o] > auge ? smin(TENTE[o], auge, 18) : TENTE[o], surf, d < hw ? wg : 0); GLA[o] = Math.max(GLA[o], 1 - sstep(hw * 0.75, hw * 1.15, d)); } }
// Mont des Neiges : un vrai dôme, paraboloïde dont la pente croît sans rupture du sommet (0°) à 55° à 360-520 m du sommet (épaules
// arrondies, glace plaquée blanche), puis flancs de 52 à 58° ; rayons différents selon la direction (court vers le Col des Neiges) ;
// côtes rayonnantes (éperons) sur les flancs, banquette de névé à l'est
const SN = SOMMETS.neiges, DOME = new Float32Array(NL).fill(-1e9), DOMEW = new Float32Array(NL); // DOMEW : calotte protégée de l'érosion (glace)
for (let o = 0; o < NL; o++) { if (WM.neiges[o] <= 0) continue; const x = gx(o % nx), z = gz((o / nx) | 0), dx = x - SN.x, dz = z - SN.z;
  const rx = dx < 0 ? 520 : 460, rz = dz < 0 ? 360 : 440, wx = dx + 25 * fbm(x / 260, z / 260 + 3, 2), wz = dz + 25 * fbm(x / 260 + 5, z / 260, 2);
  const rho = Math.hypot(wx / rx, wz / rz), rr = Math.hypot(wx, wz), cap = rho < 1 ? 0.5 * rho * rho : rho - 0.5; // calotte parabolique puis pente constante
  const h0 = SN.h - 1.43 * (rr / Math.max(rho, 1e-3)) * cap; // 1,43 = tan 55° au bord du paraboloïde
  const ang = Math.atan2(dz, dx), cote = Math.pow(Math.abs(Math.cos(ang * 4.5 + 0.7 + 0.6 * fbm(rr / 300, ang, 2))), 3); // 9 côtes rayonnantes
  const flanc = rho > 1 ? (rho - 1) * (rr / rho) * (Math.tan(((58 - 6 * cote) * Math.PI) / 180) - 1.43) : 0;
  DOMEW[o] = 1 - sstep(0.75, 1.15, rho);
  DOME[o] = h0 - flanc - 18 * sstep(0.35, 0.8, rho) * (1 - sstep(0.8, 1.1, rho)) * sstep(-0.2, 0.8, dx / 200) + 9 * sstep(0.2, 0.6, rho) * (1 - sstep(0.6, 1.0, rho)) * sstep(-0.2, 0.8, dx / 200); }
// Dent du Loup : aiguille, face nord en falaise (pente au départ du sommet : nord 76°, est et ouest 63°, sud 57°)
const SD_ = SOMMETS.dent, AIG = new Float32Array(NL).fill(-1e9);
for (let o = 0; o < NL; o++) { if (WM.dent[o] <= 0) continue; const x = gx(o % nx), z = gz((o / nx) | 0), dx = x - SD_.x, dz = z - SD_.z, r = Math.hypot(dx, dz);
  const cn = r > 0 ? -dz / r : 0, k = lerp(Math.tan((63 * Math.PI) / 180), cn > 0 ? Math.tan((76 * Math.PI) / 180) : Math.tan((57 * Math.PI) / 180), Math.abs(cn) ** 1.5);
  const re = Math.sqrt(r * r + 4) - 2; AIG[o] = SD_.h - k * re * (1 + 0.18 * fbm(x / 70 + 2, z / 70, 2)) - 0.0006 * re * re * (cn > 0 ? 0 : 1); }
// réunion : forme visée F = max doux (ancien relief, formes) ; replats posés ensuite
for (let o = 0; o < NL; o++) { if (W[o] <= 0) continue; let f = H0[o];
  if (TENTE[o] > -1e8) f = smax(f, TENTE[o], 14);
  if (DOME[o] > -1e8) f = smax(f, DOME[o], 16);
  if (AIG[o] > -1e8) f = smax(f, AIG[o], 8);
  if (DOSW[o] > 0) f = lerp(f, TENTE[o], DOSW[o]); // bancs : la forme du dos prime (elle peut abaisser l'ancien relief)
  F[o] = f; }
statPente(F, 'formes');
// Raccord à l'ancien relief : la hausse est bornée par une paroi de 70 à 74° au plus (selon le bruit, comme les faces du relief v3) compté depuis la limite du masque
// (bord des emprises, fonds de vallée, cols, côte). Sans cette borne, une forme encore haute au bord du masque ferait un mur artificiel.
const DN = new Float32Array(NL); // distance à la zone où rien ne bouge (W = 0), transformée de distance en deux passes (chanfrein 2 m / 2,83 m)
{ for (let o = 0; o < NL; o++) DN[o] = W[o] > 0 ? 1e9 : 0;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const o = j * nx + i; if (!DN[o]) continue; let m = DN[o];
    if (i > 0) m = Math.min(m, DN[o - 1] + 2); if (j > 0) m = Math.min(m, DN[o - nx] + 2); if (i > 0 && j > 0) m = Math.min(m, DN[o - nx - 1] + 2.83); if (i < nx - 1 && j > 0) m = Math.min(m, DN[o - nx + 1] + 2.83); DN[o] = m; }
  for (let j = nz - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) { const o = j * nx + i; if (!DN[o]) continue; let m = DN[o];
    if (i < nx - 1) m = Math.min(m, DN[o + 1] + 2); if (j < nz - 1) m = Math.min(m, DN[o + nx] + 2); if (i < nx - 1 && j < nz - 1) m = Math.min(m, DN[o + nx + 1] + 2.83); if (i > 0 && j < nz - 1) m = Math.min(m, DN[o + nx - 1] + 2.83); DN[o] = m; } }
let raccordMax = 0; const RABOT = new Float32Array(NL);
for (let o = 0; o < NL; o++) { if (W[o] <= 0) continue; const x = gx(o % nx), z = gz((o / nx) | 0), u = F[o] - H0[o]; if (u <= 0) continue;
  const ang = 72 + 4 * fbm(x / 180 + 2.2, z / 180 - 3.3, 3), lim = DN[o] * Math.tan((ang * Math.PI) / 180) * (1 + 0.25 * fbm(x / 60, z / 60 + 7, 2));
  const v = smin(u, lim, 12); if (u - v > raccordMax) raccordMax = u - v; RABOT[o] = u - v; F[o] = H0[o] + Math.max(0, v); }
console.log(`raccord : hausse rabotée au plus de ${raccordMax.toFixed(0)} m près des limites du masque`);
if (process.env.DEBUG) { const M = 600, img = Buffer.alloc(M * M * 3); for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const i = Math.floor((x * nx) / M), j = Math.floor((y * nz) / M), o = j * nx + i, r = RABOT[o], t = TENTE[o] > -1e8 ? TENTE[o] - H0[o] : 0;
    img.set(W[o] <= 0 ? [40, 40, 40] : r > 5 ? [255, Math.max(0, 255 - r), 0] : [0, Math.min(255, 60 + t / 4), 90], (y * M + x) * 3); }
  pngDebug(path.join(OUT, 'debug_rabot.png'), M, M, img); }
if (process.env.DEBUG) { for (const [n, x, z] of [['sommet', -2600, 520], ['Épaule', -2340, 563], ['refuge', -2110, 612]]) { const o = Math.round((z - BZ0) / 2) * nx + Math.round((x - BX0) / 2); console.log(n, 'H0', H0[o].toFixed(0), 'F', F[o].toFixed(0), 'TENTE', TENTE[o].toFixed(0), 'DN', DN[o].toFixed(0), 'W', W[o].toFixed(2), 'EXC', EXC[o].toFixed(2)); } }
function poserReplats(A) { for (const r of REPLATS) for (let o = 0; o < NL; o++) { const x = gx(o % nx), z = gz((o / nx) | 0), d = Math.hypot(x - r.x, z - r.z); if (d > r.R) continue;
  A[o] = lerp(A[o], r.h, 1 - sstep(r.r, r.R, d)) - (r.cuvette || 0) * (1 - sstep(0, r.r * 0.85, d)) ** 2; } } // cuvette : creux du lac, berges douces
for (const r of REPLATS) { let a = 0, n = 0; for (let o = 0; o < NL; o++) { const d = Math.hypot(gx(o % nx) - r.x, gz((o / nx) | 0) - r.z); if (d < r.R) { a += F[o]; n++; } } r.h = a / n - 1; } // altitude moyenne du disque : pas de table perchée
{ const le = REPLATS.find((r) => r.nom.startsWith('Lacs Jumeaux (lac est')), lo = REPLATS.find((r) => r.nom.startsWith('Lacs Jumeaux (lac ouest')); le.h = lo.h = (le.h + lo.h) / 2; } // lacs jumeaux : même niveau, reliés par le gué
poserReplats(F);
statPente(F, 'raccord'); statPente(TENTE, 'tentes seules');
lap('formes dirigées (arêtes, glacier, dôme, aiguille, replats)');

// ================================================================ gradins (replats et barres rocheuses) et modelé fin, sur ce qui est neuf
const NEUF = new Float32Array(NL); // part neuve du relief (0 : ancien relief gardé)
for (let o = 0; o < NL; o++) NEUF[o] = W[o] * sstep(1, 25, Math.abs(F[o] - H0[o]));
for (let o = 0; o < NL; o++) { if (NEUF[o] <= 0) continue; const x = gx(o % nx), z = gz((o / nx) | 0), h = F[o];
  // gradins (vires et bandes de falaises) : période de 46 à 70 m, déformée par le bruit (pas de courbes de niveau régulières), mêlés à 45 % ; rien sur la glace ni sur la calotte
  const per = 58 + 12 * fbm(x / 500 + 1, z / 500, 2), q = (h + 18 * fbm(x / 160 + 3, z / 160 - 1, 3)) / per, fq = q - Math.floor(q);
  const gr = (Math.floor(q) + sstep(0.25, 0.75, fq)) * per - 18 * fbm(x / 160 + 3, z / 160 - 1, 3);
  const mg = 0.45 * (1 - 0.85 * RW[o]) * sstep(250, 500, h) * (1 - GLA[o]) * (1 - CRETE[o]) * (1 - 0.8 * DOMEW[o]);
  let d = (gr - h) * mg;
  // modelé fin, mêmes termes que terrain_v3.mjs (haute montagne : escarpements et couloirs à 150 m, grain rocheux à 48 m, rugosité à 75 m et 17 m)
  const mont = sstep(160, 420, h), m2 = sstep(250, 650, h), hm = sstep(480, 760, h);
  const qx = x + 60 * perlin(x / 140 + 7, z / 140), qz = z + 60 * perlin(x / 140, z / 140 - 7);
  d += (1 - GLA[o]) * (1 - 0.6 * DOSW[o]) * (mont * (3.2 * (ridged(x / 75, z / 75, 3) - 0.35) + 1.1 * perlin(x / 17, z / 17)) + hm * 0.05 * h * (ridged(qx / 150 + 1.9, qz / 150 - 6.3, 3) - 0.5) * (1 - 0.6 * CRETE[o]) * (1 - 0.7 * RW[o]) + m2 * 0.011 * h * (ridged(x / 48 - 1.3, z / 48 + 3.7, 3) - 0.45));
  F[o] = h + d * NEUF[o] * sstep(15, 90, Math.hypot(x - SOMMETS.aurore.x, z - SOMMETS.aurore.z)); } // arête sommitale nette : pas de modelé à moins de 15 m du sommet
poserReplats(F);
statPente(F, 'gradins');
lap('gradins et modelé fin');

// ================================================================ mélange au relief d'origine, puis érosion au pas de 4 m (loi de l'étape 3 bis de terrain_v3.mjs)
const H = new Float32Array(NL); for (let o = 0; o < NL; o++) H[o] = H0[o] + W[o] * (F[o] - H0[o]);
const Hav = H.slice(); // avant érosion (crêtes et sommets protégés)
// Érosion fluviale (loi de puissance du courant, implicite) + diffusion + éboulis, sur une grille de pas k × 2 m ; seul l'écart est ajouté.
// Mêmes réglages que terrain_v3.mjs : au pas de 8 m (KDT 0,003 × poids 5 en montagne, 22 itérations, diffusion 0,3, bruit initial
// 3 + 0,07 h) puis au pas de 4 m (K 0,012, 34 itérations, diffusion 0,1, éboulis au-delà de 38°, couloirs × 4 en altitude).
function eroder(k, K, ITER, diff, bruit, eboulis, boost) {
  const mx = Math.floor((nx - 1) / k) + 1, mz = Math.floor((nz - 1) / k) + 1, N = mx * mz, c = 2 * k, Hg = new Float32Array(N), Wg = new Float32Array(N);
  for (let j = 0; j < mz; j++) for (let i = 0; i < mx; i++) { const o = j * mx + i, q = j * k * nx + i * k; Hg[o] = H[q];
    Wg[o] = W[q] * sstep(0.02, 0.3, NEUF[q]) * sstep(70, 240, H[q]) * (1 - 0.9 * GLA[q]) * (1 - 0.8 * CRETE[q]) * (1 - 0.9 * DOMEW[q]) * (i && j && i < mx - 1 && j < mz - 1 ? 1 : 0); }
  const Ho = Hg.slice();
  for (let o = 0; o < N; o++) { if (Wg[o] <= 0) continue; const x = BX0 + (o % mx) * c, z = BZ0 + ((o / mx) | 0) * c; Hg[o] += Wg[o] * bruit(x, z, Hg[o]); }
  const NB = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];
  const rec = new Int32Array(N), dist = new Float32Array(N), A = new Float64Array(N), ord = new Uint32Array(N), tal = c * Math.tan((38 * Math.PI) / 180);
  for (let it = 0; it < ITER; it++) {
    for (let j = 0; j < mz; j++) for (let i = 0; i < mx; i++) { const o = j * mx + i; rec[o] = o; dist[o] = 1; if (i === 0 || j === 0 || i === mx - 1 || j === mz - 1) continue;
      let best = 0; for (const [di, dj, l] of NB) { const q = (j + dj) * mx + i + di, sl = (Hg[o] - Hg[q]) / (l * c); if (sl > best) { best = sl; rec[o] = q; dist[o] = l * c; } } }
    for (let o = 0; o < N; o++) ord[o] = o;
    ord.sort((a, b) => Hg[a] - Hg[b]); A.fill(c * c);
    for (let q = N - 1; q >= 0; q--) { const o = ord[q]; if (rec[o] !== o) A[rec[o]] += A[o]; }
    for (let q = 0; q < N; q++) { const o = ord[q], r = rec[o]; if (r === o || Wg[o] <= 0) continue; const Fk = (K * Wg[o] * boost(Hg[o]) * Math.sqrt(A[o])) / dist[o]; Hg[o] = (Hg[o] + Fk * Hg[r]) / (1 + Fk); }
    { const T = Hg.slice(); for (let j = 1; j < mz - 1; j++) for (let i = 1; i < mx - 1; i++) { const o = j * mx + i; if (Wg[o] <= 0) continue; Hg[o] = lerp(T[o], (T[o - 1] + T[o + 1] + T[o - mx] + T[o + mx]) / 4, diff * Math.min(1, Wg[o])); } }
    if (eboulis && it % 2 === 1) { const D = new Float32Array(N);
      for (let j = 1; j < mz - 1; j++) for (let i = 1; i < mx - 1; i++) { const o = j * mx + i; if (Wg[o] <= 0) continue;
        for (const q of [o + 1, o + mx]) { if (Wg[q] <= 0) continue; const dh = Hg[o] - Hg[q], ex = Math.abs(dh) - tal; if (ex <= 0) continue; const m = 0.125 * ex * Math.sign(dh) * Math.min(Wg[o], Wg[q]); D[o] -= m; D[q] += m; } }
      for (let o = 0; o < N; o++) Hg[o] += D[o]; } }
  let dmin = 0, dmax = 0;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const q = j * nx + i; if (W[q] <= 0) continue; const fi = Math.min(mx - 1.001, i / k), fj = Math.min(mz - 1.001, j / k), i0 = fi | 0, j0 = fj | 0, a = fi - i0, b = fj - j0, o = j0 * mx + i0;
    const d = lerp(lerp(Hg[o] - Ho[o], Hg[o + 1] - Ho[o + 1], a), lerp(Hg[o + mx] - Ho[o + mx], Hg[o + mx + 1] - Ho[o + mx + 1], a), b); H[q] += d; if (d < dmin) dmin = d; if (d > dmax) dmax = d; }
  lap(`érosion au pas de ${c} m (${ITER} itérations) : écart ${dmin.toFixed(1)} à +${dmax.toFixed(1)} m`);
}
const Hpre = H.slice();
if (!process.env.SANS_EROSION) eroder(4, 0.015, 22, 0.3, (x, z, h) => (3 + 0.07 * h) * (fbm(x / 210 + 1.9, z / 210 + 4.4, 4) + 0.5 * fbm(x / 70, z / 70, 2)), false, () => 1);
if (!process.env.SANS_EROSION) eroder(2, 0.012, 34, 0.1, (x, z, h) => (3 + 0.03 * h) * (fbm(x / 140 + 8.1, z / 140 - 1.3, 3) + 0.45 * fbm(x / 45, z / 45 + 2, 2)), true, (h) => 1 + 3 * sstep(450, 800, h));
// Les rigoles à l'échelle de la grille (4 et 8 m) qui naissent sur une paroi uniforme sont des artefacts de la méthode : l'écart dû à
// l'érosion est lissé sur ~7 m (deux flous de 9 cases), ce qui garde les couloirs et les ravines (20 m et plus) et efface les stries.
{ const D = new Float32Array(NL); for (let o = 0; o < NL; o++) D[o] = H[o] - Hpre[o];
  const flou = (A, r) => { const T = new Float32Array(NL); for (let j = 0; j < nz; j++) { let acc = 0; const row = j * nx; for (let i = -r; i < nx; i++) { if (i + r < nx) acc += A[row + i + r]; if (i - r - 1 >= 0) acc -= A[row + i - r - 1]; if (i >= 0) T[row + i] = acc / (Math.min(nx - 1, i + r) - Math.max(0, i - r) + 1); } }
    for (let i = 0; i < nx; i++) { let acc = 0; for (let j = -r; j < nz; j++) { if (j + r < nz) acc += T[(j + r) * nx + i]; if (j - r - 1 >= 0) acc -= T[(j - r - 1) * nx + i]; if (j >= 0) A[j * nx + i] = acc / (Math.min(nz - 1, j + r) - Math.max(0, j - r) + 1); } } };
  flou(D, 2); flou(D, 2);
  for (let o = 0; o < NL; o++) if (W[o] > 0) H[o] = Hpre[o] + D[o]; }
// crêtes et sommets : l'érosion modèle les faces, pas le fil des arêtes (comme terrain_v3.mjs, protection partielle)
for (let o = 0; o < NL; o++) if (CRETE[o] > 0 && W[o] > 0) H[o] = lerp(H[o], Math.max(H[o], Hav[o]), 0.7 * CRETE[o] * W[o]);
for (const s of Object.values(SOMMETS)) for (let o = 0; o < NL; o++) { const x = gx(o % nx), z = gz((o / nx) | 0), d = Math.hypot(x - s.x, z - s.z); if (d < 30 && W[o] > 0) H[o] = lerp(H[o], Math.max(H[o], Hav[o]), 1 - sstep(6, 30, d)); }

poserReplats(H); // les replats du lore restent plats après l'érosion
// Altitude exacte des sommets : le modelé et les gradins ajoutent ou ôtent jusqu'à ±25 m au sommet. Le point le plus haut de chaque
// massif est ramené à l'altitude visée par une correction verticale douce (nulle à 260 m), deux fois (un autre point peut devenir le plus haut).
for (let pass = 0; pass < 2; pass++) for (const [k, s] of Object.entries(SOMMETS)) { let m = -1e9, mo = -1;
  for (let o = 0; o < NL; o++) { if (WM[k][o] <= 0) continue; const x = gx(o % nx), z = gz((o / nx) | 0); if (Math.hypot(x - s.x, z - s.z) > 220) continue; if (H[o] > m) { m = H[o]; mo = o; } }
  const d0 = m - s.h, mx = gx(mo % nx), mz = gz((mo / nx) | 0); s.correction_m = +((s.correction_m || 0) + d0).toFixed(2); s.mx = mx; s.mz = mz;
  for (let o = 0; o < NL; o++) { if (W[o] <= 0) continue; const d = Math.hypot(gx(o % nx) - mx, gz((o / nx) | 0) - mz); if (d < 260) H[o] -= d0 * (1 - sstep(0, 260, d)) * Math.min(1, W[o] * 2); } }
// ================================================================ voie normale de l'Aurore
const hAt = (x, z) => { const fx = clamp((x - BX0) / 2, 0, nx - 1.001), fz = clamp((z - BZ0) / 2, 0, nz - 1.001), i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, o = j * nx + i; return lerp(lerp(H[o], H[o + 1], a), lerp(H[o + nx], H[o + nx + 1], a), b); };
// terrain adouci (deux flous de 9 m) pour le tracé : le sentier franchit couloirs et rigoles de quelques mètres, que le couloir taillé efface
const HL = H.slice(); { const fl = (A, r) => { const T = new Float32Array(NL); for (let j = 0; j < nz; j++) { let acc = 0; const row = j * nx; for (let i = -r; i < nx; i++) { if (i + r < nx) acc += A[row + i + r]; if (i - r - 1 >= 0) acc -= A[row + i - r - 1]; if (i >= 0) T[row + i] = acc / (Math.min(nx - 1, i + r) - Math.max(0, i - r) + 1); } }
    for (let i = 0; i < nx; i++) { let acc = 0; for (let j = -r; j < nz; j++) { if (j + r < nz) acc += T[(j + r) * nx + i]; if (j - r - 1 >= 0) acc -= T[(j - r - 1) * nx + i]; if (j >= 0) A[j * nx + i] = acc / (Math.min(nz - 1, j + r) - Math.max(0, j - r) + 1); } } };
  fl(HL, 2); fl(HL, 2); }
const hAtL = (x, z) => { const fx = clamp((x - BX0) / 2, 0, nx - 1.001), fz = clamp((z - BZ0) / 2, 0, nz - 1.001), i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, o = j * nx + i; return lerp(lerp(HL[o], HL[o + 1], a), lerp(HL[o + nx], HL[o + nx + 1], a), b); };
const wAt = (x, z) => { const i = Math.round((x - BX0) / 2), j = Math.round((z - BZ0) / 2); return i < 0 || j < 0 || i >= nx || j >= nz ? 0 : W[j * nx + i]; };
if (process.env.DEBUG) { const x0 = -2650, z0 = 380, M = 700, img = Buffer.alloc(M * 3 * (M / 2) * 3); // 1 px = 2 m : x de -2650 à -1250, z de 380 à 1080
  for (let y = 0; y < M / 2; y++) for (let x = 0; x < M; x++) { const X = x0 + x * 2, Z = z0 + y * 2, g = Math.hypot(hAtL(X + 2, Z) - hAtL(X - 2, Z), hAtL(X, Z + 2) - hAtL(X, Z - 2)) / 4, a = (Math.atan(g) * 180) / Math.PI;
    const c = wAt(X, Z) <= 0 ? [60, 60, 60] : a < 18 ? [40, 200, 60] : a < 30 ? [230, 220, 40] : a < 45 ? [240, 140, 30] : [200, 30, 30]; img.set(c, (y * M + x) * 3); }
  for (const r of REPLATS) for (let t = 0; t < 40; t++) { const X = Math.round((r.x - x0) / 2 + 6 * Math.cos(t)), Y = Math.round((r.z - z0) / 2 + 6 * Math.sin(t)); if (X >= 0 && Y >= 0 && X < M && Y < M / 2) img.set([0, 0, 255], (Y * M + X) * 3); }
  pngDebug(path.join(OUT, 'debug_pentes.png'), M, M / 2, img); }
const VN = { pente_max_astar: Math.tan((22 * Math.PI) / 180), pente_max_profil: Math.tan((23 * Math.PI) / 180), largeur: 4, marge_zone: 12 };
// jonction : dernier point du sentier v3 encore hors du masque
let kJ = 0; for (let k = 0; k < SENT0.length; k++) { if (wAt(SENT0[k][0], SENT0[k][1]) > 0) break; kJ = k; }
const J = SENT0[kJ], SA = SOMMETS.aurore;
// étapes : jonction → Lacs Jumeaux → chalet d'estive → mine → refuge → Pierrier du Chamois → Col du Névé → Arête des Vents → sommet
// passages sans replat : le Belvédère des Neiges (rocher en surplomb tourné vers le Mont des Neiges) et la Vire des Chocards (tronçon taillé
// dans la face nord, paroi d'un côté et vide de l'autre, comme la référence 1 du client)
const PASSAGES = [{ nom: 'Belvédère des Neiges', x: -1880, z: 668, apres: 'Chalet d’estive' }, { nom: 'Vire des Chocards (entrée)', x: -2135, z: 512, apres: 'Refuge de l’Aurore' }, { nom: 'Vire des Chocards (sortie)', x: -2190, z: 512, apres: 'Refuge de l’Aurore' }];
const VR = []; for (const r of REPLATS.filter((q) => q.voie)) { VR.push(r.cuvette ? { ...r, z: r.z - r.r * 0.9 } : r); // lacs : la voie longe la rive nord
  for (const q of PASSAGES) if (q.apres === r.nom) VR.push(q); }
// à la lisière du masque, la voie reprend d'abord le tracé du sentier v3 (jusqu'à W ≥ 0,3) : pas de marche au raccord
let kJ2 = kJ; while (kJ2 < SENT0.length - 1 && wAt(SENT0[kJ2][0], SENT0[kJ2][1]) < 0.3) kJ2++;
const ETAPES = [[SENT0[kJ2][0], SENT0[kJ2][1]], ...VR.map((r) => [r.x, r.z]), [SA.mx, SA.mz]];
const PLAFONDS = [13, 12, 12, 12, 13, 12, 12, 12, 12, 8, 13, 14, 22], CASES = [6, 4, 6, 6, 6, 6, 6, 6, 6, 4, 6, 6, 4]; // la vire : traversée presque à plat // pente visée de chaque étape pour l’A* (degrés ; au-delà le coût monte vite, plafond dur à +7°) ; cases de 6 m : branches de lacets à 6 m au moins ; l’Arête des Vents monte à 24-27°
function astar([sx, sz], [tx, tz], vise, c = 4) { // vise : pente visée (tan) ; au-delà, coût fort ; plafond dur : vise + 10°
  const plafond = Math.tan(Math.atan(vise) + (7 * Math.PI) / 180);
  const bx0 = Math.min(sx, tx) - 420, bz0 = Math.min(sz, tz) - 420, mx = Math.ceil((Math.max(sx, tx) + 420 - bx0) / c), mz = Math.ceil((Math.max(sz, tz) + 420 - bz0) / c);
  const hg = new Float32Array(mx * mz), ok = new Uint8Array(mx * mz);
  for (let j = 0; j < mz; j++) for (let i = 0; i < mx; i++) { const x = bx0 + i * c, z = bz0 + j * c, o = j * mx + i; hg[o] = hAtL(x, z);
    ok[o] = sdZone(x, z) < -VN.marge_zone && (wAt(x, z) >= 0.05 || Math.hypot(x - sx, z - sz) < 20) ? 1 : 0; }
  const idx = (x, z) => Math.round((z - bz0) / c) * mx + Math.round((x - bx0) / c), s0 = idx(sx, sz), s1 = idx(tx, tz);
  const MV = []; for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { if (!di && !dj) continue; if (Math.abs(di) === 2 && Math.abs(dj) === 2) continue; if ((Math.abs(di) === 2 || Math.abs(dj) === 2) && di % 2 === 0 && dj % 2 === 0) continue; MV.push([di, dj, Math.hypot(di, dj) * c]); }
  const g = new Float32Array(mx * mz).fill(Infinity), prev = new Int32Array(mx * mz).fill(-1), shut = new Uint8Array(mx * mz), heap = [];
  const push = (f, o) => { heap.push([f, o]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
  const hx = (o) => Math.hypot((o % mx) * c + bx0 - tx, ((o / mx) | 0) * c + bz0 - tz);
  g[s0] = 0; push(hx(s0), s0);
  while (heap.length) { const [, o] = pop(); if (shut[o]) continue; shut[o] = 1; if (o === s1) break; const i = o % mx, j = (o / mx) | 0;
    for (const [di, dj, L] of MV) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= mx || jj >= mz) continue; const q = jj * mx + ii; if (shut[q] || !ok[q]) continue;
      // pente du pas, et pente du terrain au point d'arrivée (on évite de tailler le chemin dans une face à plus de 41°)
      const sl = Math.abs(hg[q] - hg[o]) / L; if (sl > plafond && hx(q) > 2.5 * c && Math.hypot((q % mx) * c + bx0 - sx, ((q / mx) | 0) * c + bz0 - sz) > 2.5 * c) continue;
      const iq = q % mx, jq = (q / mx) | 0; const tg = iq > 0 && jq > 0 && iq < mx - 1 && jq < mz - 1 ? Math.hypot(hg[q + 1] - hg[q - 1], hg[q + mx] - hg[q - mx]) / (2 * c) : 0;
      const cost = L * (1 + 2 * sl * sl + 400 * Math.max(0, sl - vise) ** 2 + 3 * sstep(0.7, 1.1, tg));
      if (g[o] + cost < g[q]) { g[q] = g[o] + cost; prev[q] = o; push(g[q] + hx(q), q); } } }
  if (prev[s1] < 0) { let bo = s0, bd = 1e9; for (let o = 0; o < mx * mz; o++) if (shut[o] && hx(o) < bd) { bd = hx(o); bo = o; }
    throw new Error(`voie normale : aucun chemin à pente plafonnée de (${sx}, ${sz}) à (${tx}, ${tz}) ; au plus près : (${(bo % mx) * c + bx0}, ${((bo / mx) | 0) * c + bz0}) à ${bd.toFixed(0)} m, ${shut.reduce((a, v) => a + v, 0)} cases visitées, départ ok=${ok[s0]}, arrivée ok=${ok[s1]}`); }
  const pts = []; for (let o = s1; o >= 0; o = prev[o]) pts.push([(o % mx) * c + bx0, ((o / mx) | 0) * c + bz0]); pts.reverse(); pts[0] = [sx, sz]; pts[pts.length - 1] = [tx, tz]; return pts;
}
let trace = SENT0.slice(kJ, kJ2).map((p) => [p[0], p[1]]), ERREUR_VOIE = null; for (let e = 0; e < ETAPES.length - 1; e++) { let p; try { p = astar(ETAPES[e], ETAPES[e + 1], Math.tan((PLAFONDS[e] * Math.PI) / 180), CASES[e]); } catch (err) { ERREUR_VOIE = err.message; console.log('ÉCHEC : ' + err.message); p = [ETAPES[e], ETAPES[e + 1]]; } trace.push(...(e ? p.slice(1) : p)); }
// rééchantillonnage tous les 2 m le long des segments, puis lissage léger du tracé (les lacets restent : 2 passes sur 5 points)
let res = [trace[0]]; for (let k = 1; k < trace.length; k++) { const [ax, az] = trace[k - 1], [bx, bz] = trace[k], l = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.round(l / 2)); for (let q = 1; q <= m; q++) res.push([ax + ((bx - ax) * q) / m, az + ((bz - az) * q) / m]); }
for (let pass = 0; pass < 1; pass++) res = res.map((p, i) => { if (i < 3 || i > res.length - 4) return p; let x = 0, z = 0; for (let k = i - 2; k <= i + 2; k++) { x += res[k][0]; z += res[k][1]; } return [x / 5, z / 5]; });
{ const r2 = [res[0]]; let acc = 0; for (let k = 1; k < res.length; k++) { const [ax, az] = res[k - 1], [bx, bz] = res[k], l = Math.hypot(bx - ax, bz - az); let t = 0;
    while (acc + (l - t) >= 2) { t += 2 - acc; acc = 0; r2.push([ax + ((bx - ax) * t) / l, az + ((bz - az) * t) / l]); } acc += l - t; }
  if (Math.hypot(r2[r2.length - 1][0] - res[res.length - 1][0], r2[r2.length - 1][1] - res[res.length - 1][1]) > 0.5) r2.push(res[res.length - 1]); else r2[r2.length - 1] = res[res.length - 1]; res = r2; } // pas régulier de 2 m
// boucles : là où le tracé se recoupe (autour d'une étape, l'A* peut tourner sur lui-même), la boucle est retirée
{ const coupe = (P) => { for (let a = 1; a < P.length; a++) for (let b = a + 2; b < Math.min(P.length, a + 400); b++) { const [x1, z1] = P[a - 1], [x2, z2] = P[a], [x3, z3] = P[b - 1], [x4, z4] = P[b];
      const d = (x2 - x1) * (z4 - z3) - (z2 - z1) * (x4 - x3); if (!d) continue; const t = ((x3 - x1) * (z4 - z3) - (z3 - z1) * (x4 - x3)) / d, u = ((x3 - x1) * (z2 - z1) - (z3 - z1) * (x2 - x1)) / d;
      if (t > 0 && t < 1 && u > 0 && u < 1) return [a, b, [x1 + t * (x2 - x1), z1 + t * (z2 - z1)]]; } return null; };
  let n = 0; for (let c = coupe(res); c && n < 50; c = coupe(res), n++) res = [...res.slice(0, c[0]), c[2], ...res.slice(c[1])];
  VN.boucles_retirees = n; }
// profil : terrain lissé, pente plafonnée en avant et en arrière
const dd = (i) => Math.hypot(res[i][0] - res[i - 1][0], res[i][1] - res[i - 1][1]);
let zt = res.map((p) => hAt(p[0], p[1]));
for (let pass = 0; pass < 3; pass++) zt = zt.map((v, i) => { let a = 0, n = 0; for (let k = Math.max(0, i - 8); k <= Math.min(zt.length - 1, i + 8); k++) { a += zt[k]; n++; } return a / n; }); // profil lissé sur ±16 m
zt[0] = J[2]; zt[zt.length - 1] = SA.h + 0.3;
// la voie traverse les replats du lore à plat : profil imposé à l'altitude du replat dans son rayon plat
const surReplat = res.map((p) => { for (const r of REPLATS) if (Math.hypot(p[0] - r.x, p[1] - r.z) < r.r) return r.h; return null; });
const imposerReplats = () => { for (let i = 1; i < zt.length - 1; i++) if (surReplat[i] !== null) zt[i] = surReplat[i]; };
imposerReplats();
let KP = null; // pente plafond propre à chaque point (pointes de lacet plus douces), sinon VN.pente_max_profil
const plafonner = () => { const k0 = VN.pente_max_profil, c2 = (i, j) => Math.hypot(res[i][0] - res[j][0], res[i][1] - res[j][1]); // pas et corde sur deux pas (virages serrés)
  const K = (i, j) => (KP ? Math.min(KP[i] || k0, KP[j] || k0) : k0);
  for (let i = zt.length - 2; i >= 0; i--) { let k = K(i, i + 1); zt[i] = clamp(zt[i], zt[i + 1] - k * dd(i + 1), zt[i + 1] + k * dd(i + 1)); if (i + 2 < zt.length) { k = K(i, i + 2); zt[i] = clamp(zt[i], zt[i + 2] - k * c2(i, i + 2), zt[i + 2] + k * c2(i, i + 2)); } }
  zt[0] = J[2]; // départ épinglé sur le sentier v3
  for (let i = 1; i < zt.length; i++) { let k = K(i, i - 1); zt[i] = clamp(zt[i], zt[i - 1] - k * dd(i), zt[i - 1] + k * dd(i)); if (i >= 2) { k = K(i, i - 2); zt[i] = clamp(zt[i], zt[i - 2] - k * c2(i, i - 2), zt[i - 2] + k * c2(i, i - 2)); } } };
plafonner();
// paliers des lacets : là où deux branches passent à moins de 5 m l'une de l'autre (pointe d’un lacet, moins de 8 m), le profil est moyenné sur les deux
// branches (palier), puis replafonné. Sinon le couloir taillé d'une branche entame l'autre et fait une marche.
{ const n = res.length, prox = new Float32Array(n).fill(1e9);
  for (let i = 0; i < n; i++) for (let j = i + 10; j < n; j++) { const d = Math.hypot(res[j][0] - res[i][0], res[j][1] - res[i][1]); if (d < prox[i]) prox[i] = d; if (d < prox[j]) prox[j] = d; }
  // (essai écarté le 2026-12-05 : plafond à 15° aux pointes de lacet ; il déplace la marche au bord des replats)
  for (let it = 0; it < 8; it++) { const z2 = zt.slice(); for (let i = 1; i < n - 1; i++) { if (prox[i] >= 8) continue; let a = 0, w = 0;
      for (let j = Math.max(0, i - 60); j < Math.min(n, i + 60); j++) if (Math.hypot(res[j][0] - res[i][0], res[j][1] - res[i][1]) < 8) { a += zt[j]; w++; } z2[i] = a / w; }
    zt = z2; zt[0] = J[2]; zt[n - 1] = SA.h + 0.3; imposerReplats(); plafonner(); }
  VN.points_de_lacet_serres = prox.filter((v) => v < 8).length; }
// couloir taillé (4 m à plat, raccord jusqu'à 4,6 m : la collision du Landscape, en triangles de 2 m, reste plane sous le sentier ; deux branches
// d'un lacet sont à 6 m au moins, les pointes de lacet sont des paliers), dans le masque
// seulement ; plate-forme du sommet (arête sommitale élargie à 4 m)
{ const pts = res.map((p, i) => [p[0], p[1], zt[i]]); let s = 0; pts[0].s = 0; for (let i = 1; i < pts.length; i++) { s += dd(i); pts[i].s = s; }
  const c = champ(pts, 7), demi = VN.largeur / 2, BORD = 4.6;
  const tailler = () => { for (let o = 0; o < NL; o++) { if (!(c.d[o] < 7) || W[o] <= 0) continue; H[o] = lerp(H[o], c.attr(o, 2), (1 - sstep(demi, BORD, c.d[o])) * Math.min(1, W[o] * 50)); } };
  tailler();
  for (let o = 0; o < NL; o++) { const x = gx(o % nx), z = gz((o / nx) | 0), d = Math.hypot(x - SA.mx, z - SA.mz); if (d > 14) continue; H[o] = lerp(H[o], zt[zt.length - 1], 1 - sstep(2, 14, d)); }
  for (let it = 0; it < 3; it++) { const T = new Map(); for (let o = 0; o < NL; o++) { if (!(c.d[o] < 2.5) || W[o] <= 0) continue; const i = o % nx, j = (o / nx) | 0; if (!i || !j || i === nx - 1 || j === nz - 1) continue; T.set(o, (H[o - 1] + H[o + 1] + H[o - nx] + H[o + nx] + 2 * H[o]) / 6); } for (const [o, v] of T) H[o] = v; }
  tailler(); }
if (process.env.DEBUG_I) { const [qx, qz] = process.env.DEBUG_I.split(',').map(Number); let k0 = 0; res.forEach((p, i) => { if (Math.hypot(p[0] - qx, p[1] - qz) < Math.hypot(res[k0][0] - qx, res[k0][1] - qz)) k0 = i; }); for (let i = k0 - 8; i <= k0 + 8; i++) console.log('dbg', i, res[i].map((v) => v.toFixed(1)).join(','), 'zt', zt[i].toFixed(2), 'H', hAt(res[i][0], res[i][1]).toFixed(2)); }
const VOIE = [...SENT0.slice(0, kJ + 1).map((p) => [p[0], p[1], p[2]]), ...res.slice(1).map((p, i) => [p[0], p[1], hAt(p[0], p[1])])];
if (process.env.DEBUG) for (let i = 0; i < 6; i++) { const [x, z] = res[i], o = Math.round((z - BZ0) / 2) * nx + Math.round((x - BX0) / 2); console.log("raccord", i, x.toFixed(1), z.toFixed(1), "zt", zt[i].toFixed(2), "H", hAt(x, z).toFixed(2), "H0", H0[o].toFixed(2), "W", W[o].toFixed(3), "J", J[2]); }
lap(`voie normale : ${VOIE.length} points, jonction au point ${kJ} du sentier v3 (${J.map(Math.round)})`);

// ================================================================ hauteurs codées (nouveau codage) et contrôle d'écart hors masque
const R1 = new Uint16Array(NN); let ecartHors = 0, nHors = 0, nModif = 0, ecartMaxDedans = 0;
for (let o = 0; o < NN; o++) R1[o] = clamp(Math.round((R0[o] * S0) / S1), 0, 65535);
const WG = new Float32Array(NN); // masque sur toute l'île (pour les masques de surface et la carte des écarts)
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const o = j * nx + i, q = glob(i, j); WG[q] = W[o]; if (W[o] > 0) { R1[q] = clamp(Math.round((H[o] - OFF) / S1), 0, 65535); nModif++; } }
for (let o = 0; o < NN; o++) { const e = Math.abs((R1[o] * S1 + OFF) - (R0[o] * S0 + OFF)); if (WG[o] > 0) { if (e > ecartMaxDedans) ecartMaxDedans = e; continue; } nHors++; if (e > ecartHors) ecartHors = e; }
writeFileSync(path.join(OUT, 'hauteur.r16'), Buffer.from(R1.buffer));
{ const M8 = new Uint8Array(NN); for (let o = 0; o < NN; o++) M8[o] = WG[o] > 0 ? 1 : 0; writeFileSync(path.join(OUT, 'masque_massifs.u8'), M8); } // pour le contrôle dans l'éditeur (1 : dans les massifs)
const HF = (o) => R1[o] * S1 + OFF; // hauteur finale décodée
lap(`hauteur.r16 écrit ; hors masque : ${nHors} sommets, écart max ${(ecartHors * 100).toFixed(3)} cm (demi-pas ${(S1 * 50).toFixed(3)} cm) ; ${nModif} sommets dans le masque`);

// ================================================================ masques des surfaces (mêmes canaux que terrain_v3.mjs), recalculés dans le masque
const NM = 4096, A2 = Buffer.from(MA.data), B2 = Buffer.from(MB.data), c8 = (v) => clamp(Math.round(v * 255), 0, 255);
const SENT = new Uint8Array(NL); { const pts = VOIE.map((p) => p.slice()); let s = 0; pts[0].s = 0; for (let i = 1; i < pts.length; i++) { s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); pts[i].s = s; }
  const c = champ(pts, 4); for (let o = 0; o < NL; o++) if (c.d[o] < 4) SENT[o] = c8(1 - sstep(1.2, 3.2, c.d[o])); }
const pente = (q) => { const i = q % NV, j = (q / NV) | 0; return (Math.atan(Math.hypot(HF(q + 1) - HF(q - 1), HF(q + NV) - HF(q - NV)) / 4) * 180) / Math.PI; };
const stat = { neige_aurore_dessus_800_pct: 0 }; let nA = 0, nAn = 0;
for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = j * nx + i; if (W[o] <= 0) continue; const q = glob(i, j), x = gx(i), z = gz(j), mi = I0 + i + 16, mj = J0 + j + 16, m = (mj * NM + mi) * 4;
  const h = HF(q), p = pente(q), n1 = fbm(x / 160, z / 160, 3);
  // exposition : versants nord (pente vers -z) plus enneigés, versants sud moins
  const gzn = (HF(q + NV) - HF(q - NV)) / 4, nord = clamp(gzn * 2, -1, 1); // > 0 : le terrain monte vers le sud, la face regarde le nord
  const wa = WM.aurore[o], wn = WM.neiges[o], wd = WM.dent[o], tot = Math.max(1e-6, wa + wn + wd);
  const bas = (wa * 790 + wn * 720 + wd * 760) / tot - 55 * nord, haut = bas + 95;
  let neige = sstep(bas + 45 * n1, haut + 45 * n1, h) * (1 - sstep(lerp(50, 60, wn / tot), lerp(63, 72, wn / tot), p)); // la neige tient jusqu’à 50-63° (60-72° sur le dôme du Mont des Neiges, glace plaquée) ; les falaises restent sombres // la neige tient jusqu’à 50-63° ; les falaises restent sombres
  neige *= 1 - 0.75 * wd / tot; // Dent du Loup : sombre et peu enneigée (névés seulement dans les creux)
  neige = Math.max(neige, GLA[o] * (1 - sstep(34, 50, p))); // glacier
  if (wd > 0.2) neige = Math.max(neige * 0.6, 0);
  const roche = clamp(sstep(33, 46, p + 6 * n1) + (wd / tot) * 0.35 * sstep(24, 36, p), 0, 1) * (1 - 0.8 * GLA[o]);
  const mousse = sstep(120, 260, h) * (1 - sstep(520, 640, h)) * clamp(0.55 + 0.7 * n1, 0, 1);
  // mélange avec l'ancien masque à la lisière du masque des massifs (W < 1)
  const w = W[o];
  A2[m] = c8(lerp(MA.data[m] / 255, roche, w)); A2[m + 2] = c8(lerp(MA.data[m + 2] / 255, neige, w)); A2[m + 1] = c8((MA.data[m + 1] / 255) * (1 - neige * w));
  B2[m + 1] = c8(lerp(MB.data[m + 1] / 255, mousse, w)); B2[m + 3] = SENT[o];
  if (wa > 0.9 && h > 800) { nA++; if (neige > 0.5) nAn++; } }
stat.neige_aurore_dessus_800_pct = +((100 * nAn) / Math.max(1, nA)).toFixed(1);
const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = (b) => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function png(file, w, h, data, ch = 4) {
  const raw = Buffer.alloc((w * ch + 1) * h); for (let y = 0; y < h; y++) { raw[y * (w * ch + 1)] = 0; Buffer.from(data.buffer, data.byteOffset + y * w * ch, w * ch).copy(raw, y * (w * ch + 1) + 1); }
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = ch === 4 ? 6 : 2;
  writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]));
}
png(path.join(OUT, 'masques_a.png'), NM, NM, A2); png(path.join(OUT, 'masques_b.png'), NM, NM, B2);
let octetsHors = 0; for (let jm = 0; jm < NM; jm++) for (let im = 0; im < NM; im++) { const ii = im - 16, jj = jm - 16; if (ii >= 0 && jj >= 0 && ii < NV && jj < NV && WG[jj * NV + ii] > 0) continue; const m = (jm * NM + im) * 4; for (let k = 0; k < 4; k++) if (A2[m + k] !== MA.data[m + k] || B2[m + k] !== MB.data[m + k]) octetsHors++; }
lap(`masques 4096² ; octets changés hors masque des massifs : ${octetsHors}`);

// ================================================================ contrôles chiffrés
const ctrl = { codage: { avant: 'h = v × 0,016 − 60 (plafond 988,6 m)', apres: `h = v × ${S1} − 60 (plafond ${(65535 * S1 + OFF).toFixed(1)} m)`, echelle_z_cm: ECHELLE_Z, centre_z_cm: CENTRE_Z, pas_cm: S1 * 100 } };
ctrl.sommets = {}; for (const [k, s] of Object.entries(SOMMETS)) { let m = -1e9, mx = 0, mz = 0; for (let dz = -160; dz <= 160; dz += 2) for (let dx = -160; dx <= 160; dx += 2) { const i = Math.round((s.x + dx - X0) / 2), j = Math.round((s.z + dz - X0) / 2), h = HF(j * NV + i); if (h > m) { m = h; mx = s.x + dx; mz = s.z + dz; } }
  let m0 = -1e9; for (let dz = -300; dz <= 300; dz += 4) for (let dx = -300; dx <= 300; dx += 4) { const i = Math.round((s.x + dx - X0) / 2), j = Math.round((s.z + dz - X0) / 2); m0 = Math.max(m0, R0[j * NV + i] * S0 + OFF); }
  ctrl.sommets[k] = { nom: s.nom, vise_m: s.h, mesure_m: +m.toFixed(2), ou: [mx, mz], ecart_m: +(m - s.h).toFixed(2), tenu: Math.abs(m - s.h) <= 10, avant_m: +m0.toFixed(1) }; }
ctrl.ecart_hors_masque = { sommets: nHors, ecart_max_cm: +(ecartHors * 100).toFixed(3), demi_pas_cm: +(S1 * 50).toFixed(3), tenu: ecartHors <= S1 / 2 + 1e-9, sommets_dans_le_masque: nModif, octets_de_masques_changes_hors_masque: octetsHors };
ctrl.autres_sommets = {}; for (const c of P.CHAINE.filter((q) => q.nom && !/Aurore|Neiges|Dent/.test(q.nom))) { let a = -1e9, b = -1e9; for (let dz = -60; dz <= 60; dz += 2) for (let dx = -60; dx <= 60; dx += 2) { const q = Math.round((c.z + dz - X0) / 2) * NV + Math.round((c.x + dx - X0) / 2); a = Math.max(a, R0[q] * S0 + OFF); b = Math.max(b, HF(q)); } ctrl.autres_sommets[c.nom] = { avant_m: +a.toFixed(2), apres_m: +b.toFixed(2) }; }
// pentes et modelé dans le masque : part > 55°, écart à la surface lissée sur 60 m (le « cône lisse » a un écart presque nul)
{ const pen = [], rug = []; const RAD = 30; const integ = new Float64Array((nx + 1) * (nz + 1));
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) integ[(j + 1) * (nx + 1) + i + 1] = H[j * nx + i] + integ[j * (nx + 1) + i + 1] + integ[(j + 1) * (nx + 1) + i] - integ[j * (nx + 1) + i];
  const boite = (i0, j0, i1, j1) => integ[(j1 + 1) * (nx + 1) + i1 + 1] - integ[j0 * (nx + 1) + i1 + 1] - integ[(j1 + 1) * (nx + 1) + i0] + integ[j0 * (nx + 1) + i0];
  const r = RAD / 2; for (let j = r; j < nz - r; j += 3) for (let i = r; i < nx - r; i += 3) { const o = j * nx + i; if (W[o] < 0.9 || NEUF[o] < 0.5) continue; const q = glob(i, j);
    pen.push(pente(q)); rug.push(Math.abs(HF(q) - boite(i - r, j - r, i + r, j + r) / ((2 * r + 1) ** 2))); }
  const pc = (a, p) => { const s = [...a].sort((x, y) => x - y); return +s[Math.floor(p * (s.length - 1))].toFixed(1); };
  ctrl.massifs_partie_neuve = { cases: pen.length, pente_mediane_deg: pc(pen, 0.5), pente_p90_deg: pc(pen, 0.9), part_plus_41deg_pct: +((100 * pen.filter((v) => v > 41).length) / pen.length).toFixed(1), part_plus_55deg_pct: +((100 * pen.filter((v) => v > 55).length) / pen.length).toFixed(1),
    ecart_surface_lissee_60m_mediane_m: pc(rug, 0.5), ecart_surface_lissee_60m_p90_m: pc(rug, 0.9) }; }
// voie normale : longueur, pentes le long du chemin (sur 2 m), pente du terrain sous le chemin, dévers, durée selon le modèle de vitesse (MONTAGNE §2.2)
{ const V = [[0, 4.2], [8, 4.2], [15, 3.4], [20, 2.7], [25, 2.1], [30, 1.6], [35, 1.0], [40, 0.6], [41, 0.6], [41.001, 0]];
  const vit = (a) => { if (a <= 0) return 4.2; for (let k = 1; k < V.length; k++) if (a <= V[k][0]) return lerp(V[k - 1][1], V[k][1], (a - V[k - 1][0]) / (V[k][0] - V[k - 1][0])); return 0; };
  const hq = (x, z) => { const fx = (x - X0) / 2, fz = (z - X0) / 2, i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, o = j * NV + i; return lerp(lerp(HF(o), HF(o + 1), a), lerp(HF(o + NV), HF(o + NV + 1), a), b); };
  let L2 = 0, L3 = 0, tps = 0, Dp = 0; const pentes = [], devers = []; let tMax = 0, nul = 0;
  for (let k = 1; k < VOIE.length; k++) { const [ax, az] = VOIE[k - 1], [bx, bz] = VOIE[k], l = Math.hypot(bx - ax, bz - az); if (l < 1e-6) continue; const ha = hq(ax, az), hb = hq(bx, bz), dh = hb - ha;
    L2 += l; L3 += Math.hypot(l, dh); if (dh > 0) Dp += dh; const a = (Math.atan2(Math.abs(dh), l) * 180) / Math.PI; pentes.push(a);
    const v = dh > 0 ? vit(a) : 4.2 * (1 + 0.12 * sstep(0, 15, a)); if (v <= 0) nul++; tps += Math.hypot(l, dh) / Math.max(v, 0.3); // la vitesse du tableau (MONTAGNE §2.2) se compte le long de la pente : vitesse verticale = v × sin(pente)
    const ux = (bx - ax) / l, uz = (bz - az) / l, dv = (Math.atan2(Math.abs(hq(bx - uz * 1.5, bz + ux * 1.5) - hq(bx + uz * 1.5, bz - ux * 1.5)), 3) * 180) / Math.PI; devers.push(dv);
    const q = Math.round((bz - X0) / 2) * NV + Math.round((bx - X0) / 2); tMax = Math.max(tMax, pente(q)); }
  // pente le long du chemin sur 4 m (comme 14_sentier_mesure.py : points à 2 m d'écart de part et d'autre)
  const p4 = [], raides = []; for (let k = 2; k < VOIE.length; k++) { const a = VOIE[k - 2], b = VOIE[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 0.5) { const v = (Math.atan2(Math.abs(hq(b[0], b[1]) - hq(a[0], a[1])), l) * 180) / Math.PI; p4.push(v); if (v > 35) raides.push([k, Math.round(b[0]), Math.round(b[1]), +v.toFixed(1), +wAt(b[0], b[1]).toFixed(2)]); } }
  const pc = (a, p) => { const s = [...a].sort((x, y) => x - y); return +s[Math.floor(p * (s.length - 1))].toFixed(1); };
  let lacets = 0; { let cap0 = null; for (let k = 10; k < VOIE.length; k += 10) { const [ax, az] = VOIE[k - 10], [bx, bz] = VOIE[k]; const cap = Math.atan2(bz - az, bx - ax); if (cap0 !== null) { let dc = Math.abs(cap - cap0); if (dc > Math.PI) dc = 2 * Math.PI - dc; if (dc > (110 * Math.PI) / 180) lacets++; } cap0 = cap; } }
  ctrl.voie_normale = { longueur_m: Math.round(L2), longueur_3d_m: Math.round(L3), depart: VOIE[0].map((v) => +v.toFixed(1)), arrivee: VOIE[VOIE.length - 1].map((v) => +v.toFixed(1)), denivele_positif_m: Math.round(Dp),
    pente_mediane_deg: pc(p4, 0.5), pente_p90_deg: pc(p4, 0.9), pente_p99_deg: pc(p4, 0.99), pente_max_deg: pc(p4, 1), part_plus_35deg_pct: +((100 * p4.filter((v) => v > 35).length) / p4.length).toFixed(2),
    devers_max_deg: pc(devers, 1), devers_p99_deg: pc(devers, 0.99), pente_terrain_max_sous_le_chemin_deg: +tMax.toFixed(1), duree_marche_pure_min: +(tps / 60).toFixed(1), pas_infranchissables: nul, lacets,
    partie_basse_sentier_v3_m: Math.round(SENT0.slice(0, kJ + 1).reduce((s, p, i, a) => s + (i ? Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) : 0), 0)),
    boucles_retirees: VN.boucles_retirees, croisements: (() => { let n = 0; const P = VOIE; for (let a = 1; a < P.length; a++) for (let b = a + 3; b < P.length; b++) { const [x1, z1] = P[a - 1], [x2, z2] = P[a], [x3, z3] = P[b - 1], [x4, z4] = P[b];
      if (Math.max(x1, x2) < Math.min(x3, x4) || Math.max(x3, x4) < Math.min(x1, x2) || Math.max(z1, z2) < Math.min(z3, z4) || Math.max(z3, z4) < Math.min(z1, z2)) continue;
      const d = (x2 - x1) * (z4 - z3) - (z2 - z1) * (x4 - x3); if (!d) continue; const t = ((x3 - x1) * (z4 - z3) - (z3 - z1) * (x4 - x3)) / d, u = ((x3 - x1) * (z2 - z1) - (z3 - z1) * (x2 - x1)) / d; if (t > 0 && t < 1 && u > 0 && u < 1) n++; } return n; })(),
    murs_traverses: VOIE.filter((p) => sdZone(p[0], p[1]) > 0).length, points_plus_35deg: raides.slice(0, 40), erreur: ERREUR_VOIE }; }
// lore : profil en long (altitude tous les 100 m), replats du tracé (≥ 12 m sous 6°), dénivelé entre replats, lieux (altitude finale),
// tronçons de vire (paroi d'un côté : +3 m à 6 m ; vide de l'autre : −6 m à 6 m) et d'arête (vide des deux côtés), Épaule par rapport au Pic
{ const hq = (x, z) => { const fx = (x - X0) / 2, fz = (z - X0) / 2, i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, o = j * NV + i; return lerp(lerp(HF(o), HF(o + 1), a), lerp(HF(o + NV), HF(o + NV + 1), a), b); };
  const prof = [], replats = [], vires = [], aretes = []; let s = 0, s0 = 0, enReplat = -1, debR = 0, vire = 0, arete = 0, vDeb = null;
  for (let k = 1; k < VOIE.length; k++) { const [ax, az] = VOIE[k - 1], [bx, bz] = VOIE[k], l = Math.hypot(bx - ax, bz - az); if (l < 1e-6) continue; s += l;
    if (s - s0 >= 100) { prof.push([Math.round(s), Math.round(hq(bx, bz))]); s0 = s; }
    const k2 = Math.min(VOIE.length - 1, k + 3), pl = (Math.atan2(Math.abs(hq(VOIE[k2][0], VOIE[k2][1]) - hq(bx, bz)), Math.hypot(VOIE[k2][0] - bx, VOIE[k2][1] - bz) || 1) * 180) / Math.PI;
    if (pl < 6) { if (enReplat < 0) { enReplat = k; debR = s; } } else if (enReplat >= 0) { if (s - debR >= 12) replats.push([Math.round(debR), Math.round(s - debR), Math.round(hq(VOIE[enReplat][0], VOIE[enReplat][1]))]); enReplat = -1; }
    const ux = (bx - ax) / l, uz = (bz - az) / l, h = hq(bx, bz), g = hq(bx - uz * 6, bz + ux * 6) - h, d = hq(bx + uz * 6, bz - ux * 6) - h;
    const estVire = (Math.max(g, d) > 3 && Math.min(g, d) < -6), estArete = Math.max(g, d) < -5 && Math.min(g, d) < -5 && h > 1150;
    if (estVire) { vire += l; if (!vDeb) vDeb = [Math.round(bx), Math.round(bz), Math.round(h)]; } else if (vDeb && vire > 0) { vires.push({ debut: vDeb, longueur_m: Math.round(vire) }); vire = 0; vDeb = null; }
    if (estArete) arete += l; }
  const rep = replats.map((r) => r[2]), ecarts = rep.slice(1).map((v, i) => v - rep[i]);
  let ep = -1e9;
  for (let dz = -40; dz <= 40; dz += 2) for (let dx = -40; dx <= 40; dx += 2) { const x = -2215 + dx, z = 578 + dz; ep = Math.max(ep, hq(x, z)); } // l'Épaule : banc du Pierrier du Chamois
  ctrl.lore = { profil_en_long_100m: prof, replats_du_trace: replats.map((r) => ({ a_m: r[0], longueur_m: r[1], altitude_m: r[2] })),
    deniveles_entre_replats_m: ecarts.filter((e) => e > 5), lieux: REPLATS.map((r) => ({ nom: r.nom, x: r.x, z: r.z, altitude_m: +hq(r.x, r.z).toFixed(1), role: r.role })),
    passages: PASSAGES.map((q) => ({ nom: q.nom, x: q.x, z: q.z, altitude_m: +hq(q.x, q.z).toFixed(1) })),
    vires: vires.filter((v) => v.longueur_m >= 10), arete_vide_des_deux_cotes_m: Math.round(arete),
    epaule: { altitude_max_m: +ep.toFixed(1), sous_le_pic_m: +(ctrl.sommets.aurore.mesure_m - ep).toFixed(1) } }; }
// vue depuis la place du Grand Cerisier (21,85 m, œil à 1,2 m) : hauteur angulaire du sommet, et silhouette de l'horizon (cap 215 à 305)
{ const PL = { x: -400, z: 125, h: 21.85 + 1.2 }, hq = (x, z) => { const i = Math.round((x - X0) / 2), j = Math.round((z - X0) / 2); return i < 0 || j < 0 || i >= NV || j >= NV ? -60 : HF(j * NV + i); }, hq0 = (x, z) => { const i = Math.round((x - X0) / 2), j = Math.round((z - X0) / 2); return i < 0 || j < 0 || i >= NV || j >= NV ? -60 : R0[j * NV + i] * S0 + OFF; };
  const elev = (h, d) => (Math.atan2(h - PL.h, d) * 180) / Math.PI;
  const cap = (x, z) => (((Math.atan2(x - PL.x, -(z - PL.z)) * 180) / Math.PI) + 360) % 360;
  const S = SOMMETS.aurore, dS = Math.hypot(S.x - PL.x, S.z - PL.z);
  const prof = (f, c0, c1, n) => { const out = []; for (let k = 0; k < n; k++) { const c = ((c0 + ((c1 - c0) * k) / (n - 1)) * Math.PI) / 180, sx = Math.sin(c), sz = -Math.cos(c); let m = -90, dm = 0; for (let d = 30; d < 4000; d += d < 500 ? 4 : 10) { const e = elev(f(PL.x + sx * d, PL.z + sz * d), d); if (e > m) { m = e; dm = d; } } out.push([+(c0 + ((c1 - c0) * k) / (n - 1)).toFixed(2), +m.toFixed(2), dm]); } return out; };
  const P1 = prof(hq, 215, 305, 481), P0 = prof(hq0, 215, 305, 481);
  ctrl.vue_place_v2 = { place: PL, aurore_cap_deg: +cap(S.x, S.z).toFixed(1), aurore_distance_m: Math.round(dS), aurore_hauteur_angulaire_deg: +elev(ctrl.sommets.aurore.mesure_m, Math.hypot(ctrl.sommets.aurore.ou[0] - PL.x, ctrl.sommets.aurore.ou[1] - PL.z)).toFixed(2),
    avant_hauteur_angulaire_max_deg: +Math.max(...P0.map((p) => p[1])).toFixed(2), apres_hauteur_angulaire_max_deg: +Math.max(...P1.map((p) => p[1])).toFixed(2),
    cap_du_point_le_plus_haut_apres: P1.reduce((a, b) => (b[1] > a[1] ? b : a))[0], dent_cap_deg: +cap(SOMMETS.dent.x, SOMMETS.dent.z).toFixed(1), neiges_cap_deg: +cap(SOMMETS.neiges.x, SOMMETS.neiges.z).toFixed(1) };
  // image de la silhouette (480 × 160) : horizon avant (gris) et après (noir), caps 215 → 305
  const Wd = 480, Hd = 160, img = Buffer.alloc(Wd * Hd * 3, 255), y = (e) => Math.round(Hd - 1 - (e + 2) * (Hd / 36));
  for (let x = 0; x < Wd; x++) { const e1 = P1[x][1], e0 = P0[x][1]; for (let yy = 0; yy < Hd; yy++) { const o = (yy * Wd + x) * 3; if (yy >= y(e1)) img.fill(20, o, o + 3); else if (yy >= y(e0)) img.fill(170, o, o + 3); } }
  png(path.join(OUT, 'silhouette_place_v2.png'), Wd, Hd, img, 3);
  ctrl.vue_place_v2.silhouette = 'silhouette_place_v2.png (caps 215 à 305, 0,19° par pixel ; gris : avant, noir : après)'; }
ctrl.neige = stat;
ctrl.duree_s = (Date.now() - t0) / 1000;
// aperçus : avant / après / écarts (zone des massifs), 900 px pour 2 600 m
function apercu(fichier, f, ecarts = false) { const M = 900, ax0 = -3400, az0 = -700, px = 2600 / M, img = Buffer.alloc(M * M * 3);
  const Hq = (i, j) => f(clamp(j, 1, NV - 2) * NV + clamp(i, 1, NV - 2));
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const wx = ax0 + (x + 0.5) * px, wz = az0 + (y + 0.5) * px, i = Math.round((wx - X0) / 2), j = Math.round((wz - X0) / 2), k = 1;
    const h = Hq(i, j), gxx = (Hq(i + k, j) - Hq(i - k, j)) / 4, gzz = (Hq(i, j + k) - Hq(i, j - k)) / 4, nl = Math.hypot(gxx, 1, gzz), sh = 0.45 + 0.7 * Math.max(0, (gxx * 0.45 + 0.75 + gzz * 0.45) / nl / 1.06);
    let c; if (h < 0) c = [60, 120, 170]; else { const t = Math.min(1, h / 1250); c = t < 0.08 ? [120, 160, 95] : t < 0.32 ? [150, 150, 105] : t < 0.62 ? [150, 135, 120] : [235, 235, 240]; c = c.map((v) => v * sh); }
    const q = j * NV + i;
    if (ecarts) { const e = HF(q) - (R0[q] * S0 + OFF); const g = (c[0] + c[1] + c[2]) / 3 * 0.6 + 40; c = WG[q] > 0 ? (Math.abs(e) <= S1 / 2 ? [g * 0.7, g, g * 0.7] : e > 0 ? [lerp(g, 255, clamp(e / 300, 0.25, 1)), g * 0.5, g * 0.5] : [g * 0.5, g * 0.5, lerp(g, 255, clamp(-e / 60, 0.25, 1))]) : [g, g, g]; }
    if (Math.abs(sdZone(wx, wz)) < px * 0.7) c = [230, 40, 40];
    img.set(c.map((v) => clamp(Math.round(v), 0, 255)), (y * M + x) * 3); }
  if (!ecarts) for (const p of VOIE) { const x = Math.round((p[0] - ax0) / px), y = Math.round((p[1] - az0) / px); if (x >= 0 && y >= 0 && x < M && y < M && f === HF) img.set([255, 220, 0], (y * M + x) * 3); }
  png(path.join(OUT, fichier), M, M, img, 3); }
apercu('apercu_avant.png', (q) => R0[q] * S0 + OFF); apercu('apercu_apres.png', HF); apercu('ecarts.png', HF, true);
// sorties
writeFileSync(path.join(OUT, 'voie_normale.json'), JSON.stringify(VOIE.map((p) => [+p[0].toFixed(2), +p[1].toFixed(2), +p[2].toFixed(2)])));
writeFileSync(path.join(OUT, 'controles_1250.json'), JSON.stringify(ctrl, null, 1));
let hmin = Infinity, hmax = -Infinity; for (let o = 0; o < NN; o++) { const h = HF(o); if (h < hmin) hmin = h; if (h > hmax) hmax = h; }
writeFileSync(path.join(OUT, 'relief_info.json'), JSON.stringify({ ...info0, version: 'terrain v3 + aurore 1250', echelle_cm: [200, 200, ECHELLE_Z], centre_cm: [0, 0, +CENTRE_Z.toFixed(1)], codage: `h_m = v * ${S1} - 60`, pas_m: 2, hmin, hmax,
  source: 'unreal/relief/terrain_v3.mjs (relief v3 finalisé) + unreal/relief/aurore_1250.mjs (massifs de l’Aurore, du Mont des Neiges et de la Dent du Loup)', sommets_vises: SOMMETS, duree_s: ctrl.duree_s }, null, 1));
console.log(JSON.stringify({ lore: ctrl.lore, sommets: ctrl.sommets, ecart_hors_masque: ctrl.ecart_hors_masque, voie: ctrl.voie_normale, massifs: ctrl.massifs_partie_neuve, vue: { ...ctrl.vue_place_v2, place: undefined }, autres: ctrl.autres_sommets, neige: stat }, null, 0));
lap('fini');
