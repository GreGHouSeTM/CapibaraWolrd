// Terrain v4 de la zone de l'Aurore : PLAN 2D seulement (décision du client du 2026-12-05, fiche docs/taches/U2-aurore-1250.md, option C).
// Ce générateur sert à dessiner et à chiffrer le plan soumis au client. Rien n'est importé dans Unreal.
// Il part du relief de la passe 1 (Sources/relief_1250, codage h = v × 0,02078125 − 60) et ne refait que la zone v4 :
//   1) la Vallée de la Brèche glisse de 125 à 220 m vers le nord, la Vallée des Clarines de 150 à 300 m vers le sud ;
//   2) l'arête est devient un vrai massif à dos large, avec un versant nord à éperons et un versant sud à gradins (bancs) ;
//      elle est baissée pour rester sous la ligne de visée Place → Pic : le Pic devient la pyramide maîtresse vue du village ;
//   3) le haut de la voie passe au sud puis à l'ouest du Pic : Vire des Chocards, Brèche du Chamois (arête sud), glacier (pont de neige),
//      Col du Névé (arête ouest), Arête des Vents ;
//   4) Lac de Cristal (262 m) dans un replat de la nouvelle vallée, verrou et Cascade des Clarines (ruban de 50 m), hameau, gorge, plaine.
// Hors de la zone v4, chaque valeur 16 bits est recopiée telle quelle (écart nul), et le village v2 est loin de la zone (contrôlé).
// Sorties : Sources/relief_v4_plan/ (hauteur.r16, masques_a.png, relief_info.json : pour les images seulement, jamais importés)
//           docs/u1/terrain-aurore-v4/donnees/plan_v4.json (tracés, lieux, voie, coupes, profils, silhouettes, gates)
// Usage : node unreal/relief/aurore_v4_plan.mjs   (déterministe, environ 1 min)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync, inflateSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as P from './plan_v3.mjs';

const DEPOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SRC = 'C:/Users/greg7/Documents/CLAUDE/CapyWorld-UE/Sources/';
const IN = SRC + 'relief_1250', OUT = SRC + 'relief_v4_plan', DOC = path.join(DEPOT, 'docs/u1/terrain-aurore-v4/donnees');
mkdirSync(OUT, { recursive: true }); mkdirSync(DOC, { recursive: true });
const t0 = Date.now(), lap = (m) => console.log(`${((Date.now() - t0) / 1000).toFixed(1)} s : ${m}`);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const smin = (a, b, k) => { const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1); return lerp(b, a, h) - k * h * (1 - h); };
const smax = (a, b, k) => -smin(-a, -b, k);
const DEG = Math.PI / 180, tand = (a) => Math.tan(a * DEG), atand = (v) => Math.atan(v) / DEG;
const S1 = 0.02078125, OFF = -60;

// ---------------------------------------------------------------- bruit (mêmes fonctions et même graine que terrain_v3.mjs et aurore_1250.mjs)
const perm = new Uint8Array(512);
{ let s = 20261205; const r = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) perm[i] = p[i & 255]; }
const GX = [1, -1, 1, -1, 1, -1, 0, 0], GY = [1, 1, -1, -1, 0, 0, 1, -1];
function perlin(x, y) {
  const X = Math.floor(x), Y = Math.floor(y), xf = x - X, yf = y - Y, xi = X & 255, yi = Y & 255;
  const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
  const g = (h, dx, dy) => GX[h & 7] * dx + GY[h & 7] * dy;
  const aa = perm[perm[xi] + yi], ab = perm[perm[xi] + yi + 1], ba = perm[perm[xi + 1] + yi], bb = perm[perm[xi + 1] + yi + 1];
  return lerp(lerp(g(aa, xf, yf), g(ba, xf - 1, yf), u), lerp(g(ab, xf, yf - 1), g(bb, xf - 1, yf - 1), u), v) * 1.1;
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
function courbe(ctrl, pas = 8) { // Catmull-Rom, attributs interpolés linéairement ; .s = abscisse
  const C = [ctrl[0], ...ctrl, ctrl[ctrl.length - 1]], out = [];
  for (let i = 1; i < C.length - 2; i++) { const p0 = C[i - 1], p1 = C[i], p2 = C[i + 1], p3 = C[i + 2]; const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / pas));
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      const q = [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]; for (let m = 2; m < p1.length; m++) q.push(lerp(p1[m], p2[m], t)); out.push(q); } }
  out.push([...ctrl[ctrl.length - 1]]);
  let s = 0; out[0].s = 0; for (let i = 1; i < out.length; i++) { s += Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]); out[i].s = s; } return out;
}
function onduler(pts, A, lam, graine) { // ondulation latérale naturelle, nulle aux extrémités
  const L = pts[pts.length - 1].s, out = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    const k = A * fbm(p.s / lam + graine, graine * 0.37, 3) * sstep(0, 150, p.s) * sstep(0, 150, L - p.s); return [p[0] - (dz / l) * k, p[1] + (dx / l) * k, ...p.slice(2)]; });
  let s = 0; out[0].s = 0; for (let i = 1; i < out.length; i++) { s += Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]); out[i].s = s; } return out;
}
const avecS = (pts) => { const out = pts.map((p) => [...p]); let s = 0; out[0].s = 0; for (let i = 1; i < out.length; i++) { s += Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]); out[i].s = s; } return out; };
const sdCaps = (Z, x, z) => { let m = Infinity; for (const [x1, z1, x2, z2, r] of Z) { const dx = x2 - x1, dz = z2 - z1, L2 = dx * dx + dz * dz; const t = L2 ? clamp(((x - x1) * dx + (z - z1) * dz) / L2, 0, 1) : 0; const d = Math.hypot(x - x1 - t * dx, z - z1 - t * dz) - r; if (d < m) m = d; } return m; };
function lirePng(f) { const b = readFileSync(f); let o = 8, w = 0, h = 0; const idat = [];
  while (o < b.length) { const l = b.readUInt32BE(o), t = b.toString('ascii', o + 4, o + 8); if (t === 'IHDR') { w = b.readUInt32BE(o + 8); h = b.readUInt32BE(o + 12); } if (t === 'IDAT') idat.push(b.subarray(o + 8, o + 8 + l)); o += 12 + l; }
  const raw = inflateSync(Buffer.concat(idat)), out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) { if (raw[y * (w * 4 + 1)] !== 0) throw new Error('filtre PNG inattendu : ' + f); out.set(raw.subarray(y * (w * 4 + 1) + 1, (y + 1) * (w * 4 + 1)), y * w * 4); }
  return { w, h, data: out }; }
const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = (b) => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function png(file, w, h, data, ch = 4) {
  const raw = Buffer.alloc((w * ch + 1) * h); for (let y = 0; y < h; y++) Buffer.from(data.buffer, data.byteOffset + y * w * ch, w * ch).copy(raw, y * (w * ch + 1) + 1);
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = ch === 4 ? 6 : 2;
  writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))])); }

// ================================================================ entrées : relief de la passe 1 (l'« avant » du plan)
const NV = 4065, X0 = -4064, NN = NV * NV;
const R1 = (() => { const b = readFileSync(path.join(IN, 'hauteur.r16')); return new Uint16Array(b.buffer, b.byteOffset, b.length / 2).slice(); })();
const info1 = JSON.parse(readFileSync(path.join(IN, 'relief_info.json'), 'utf8'));
if (!/0\.02078125/.test(info1.codage)) throw new Error('Sources/relief_1250 ne contient pas le relief de la passe 1');
const VOIE1 = JSON.parse(readFileSync(path.join(IN, 'voie_normale.json'), 'utf8'));
const CTRL1 = JSON.parse(readFileSync(path.join(IN, 'controles_1250.json'), 'utf8'));
const MA1 = lirePng(path.join(IN, 'masques_a.png'));
const VILLAGE = JSON.parse(readFileSync(path.join(DEPOT, 'unreal/donnees/capyville_plan_v2.json'), 'utf8'));
const HG1 = (q) => R1[q] * S1 + OFF;
const hq1 = (x, z) => { const fx = clamp((x - X0) / 2, 0, NV - 1.001), fz = clamp((z - X0) / 2, 0, NV - 1.001), i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, o = j * NV + i; return lerp(lerp(HG1(o), HG1(o + 1), a), lerp(HG1(o + NV), HG1(o + NV + 1), a), b); };
lap('relief de la passe 1 lu');

// ================================================================ grille de travail (pas de 2 m)
const BX0 = -3000, BZ0 = -420, BX1 = -940, BZ1 = 1660;
const I0 = (BX0 - X0) / 2, J0 = (BZ0 - X0) / 2, nx = (BX1 - BX0) / 2 + 1, nz = (BZ1 - BZ0) / 2 + 1, NL = nx * nz;
const gx = (i) => BX0 + i * 2, gz = (j) => BZ0 + j * 2, glob = (i, j) => (J0 + j) * NV + I0 + i;
const H0 = new Float32Array(NL); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) H0[j * nx + i] = HG1(glob(i, j));
function champ(pts, R, bouts = true) { // polyligne la plus proche : distance, abscisse, côté, attributs (bouts = false : rien au-delà des extrémités)
  const d = new Float32Array(NL).fill(Infinity), s = new Float32Array(NL), side = new Int8Array(NL), seg = new Int32Array(NL).fill(-1), u = new Float32Array(NL);
  for (let k = 0; k < pts.length - 1; k++) { const [ax, az] = pts[k], [bx, bz] = pts[k + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, L = Math.sqrt(L2);
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - R - BX0) / 2)), i1 = Math.min(nx - 1, Math.ceil((Math.max(ax, bx) + R - BX0) / 2));
    const j0 = Math.max(0, Math.floor((Math.min(az, bz) - R - BZ0) / 2)), j1 = Math.min(nz - 1, Math.ceil((Math.max(az, bz) + R - BZ0) / 2));
    for (let j = j0; j <= j1; j++) { const z = gz(j); for (let i = i0; i <= i1; i++) { const x = gx(i), tr = ((x - ax) * dx + (z - az) * dz) / L2;
      if (!bouts && ((k === 0 && tr < 0) || (k === pts.length - 2 && tr > 1))) continue;
      const t = clamp(tr, 0, 1), ex = x - ax - t * dx, ez = z - az - t * dz, dd = Math.sqrt(ex * ex + ez * ez);
      const o = j * nx + i; if (dd < d[o] && dd <= R) { d[o] = dd; s[o] = pts[k].s + t * L; side[o] = dx * ez - dz * ex > 0 ? 1 : -1; seg[o] = k; u[o] = t; } } } }
  return { d, s, side, seg, u, attr: (o, m) => lerp(pts[seg[o]][m], pts[seg[o] + 1][m], u[o]) };
}
const iAt = (x, z) => { const i = Math.round((x - BX0) / 2), j = Math.round((z - BZ0) / 2); return i < 0 || j < 0 || i >= nx || j >= nz ? -1 : j * nx + i; };

// ================================================================ LE PLAN v4 (mètres du jeu : x vers l'est, z vers le sud)
const SOMMETS = { aurore: { nom: 'Pic de l’Aurore', x: -2600, z: 520, h: 1250 }, neiges: { nom: 'Mont des Neiges', x: -2500, z: 1195, h: 1000 }, dent: { nom: 'Dent du Loup', x: -1950, z: -150, h: 810 } };
// Emprise de la zone v4 (le relief ne change que dedans ; il se raccorde sur une bande de 50 m vers l'intérieur).
const ZONE4 = [[-1130, 130], [-1400, 60], [-1640, -40], [-1760, -280], [-1950, -360], [-2150, -300], [-2230, -100], [-2240, 90], [-2330, 230], [-2470, 300], [-2650, 330], [-2850, 400],
  [-2965, 520], [-2955, 660], [-2880, 770], [-2860, 880], [-2720, 905], [-2560, 925], [-2420, 965], [-2260, 1015], [-2150, 1110], [-2130, 1260], [-2210, 1390], [-2170, 1480], [-1950, 1450],
  [-1700, 1430], [-1450, 1490], [-1250, 1590], [-1060, 1640], [-960, 1600], [-955, 900], [-1000, 800], [-1000, 430], [-1130, 350]];
const RAMPE = 50;
// Zones où l'ancien relief sert de plancher (on garde ce qui est plus haut) : Mont des Neiges, Dent du Loup, plaine des Clarines, face ouest du Pic et bas du glacier.
const GARDE = [
  { nom: 'Mont des Neiges', disque: [-2500, 1195, 430, 520] },
  { nom: 'Dent du Loup', disque: [-1950, -150, 250, 330] },
  { nom: 'plaine des Clarines et vallon de l’Aurore', poly: [[-2250, 1290], [-1980, 1255], [-1760, 1215], [-1500, 1215], [-1300, 1180], [-940, 1170], [-940, 1700], [-2250, 1700]], bord: 40 },
  { nom: 'face ouest du Pic, bas du glacier', poly: [[-3010, 300], [-2700, 300], [-2700, 420], [-2905, 560], [-2930, 690], [-2850, 790], [-2840, 900], [-3010, 1000]], bord: 40 },
];
// Arêtes : [x, z, altitude de crête, demi-largeur du dos (m), pente côté +1, pente côté −1 (degrés)] ; côté +1 = à droite du sens de la
// polyligne vue de dessus (x vers la droite, z vers le bas). Arête est (Pic → est) : +1 = sud (Clarines), −1 = nord (Brèche).
// L'arête est reste sous la ligne de visée Place du Grand Cerisier → Pic (enveloppe calculée : 1 116 m à x = −2 450, 950 m à −2 250, 786 m à −2 000,
// 624 m à −1 740) : depuis le village, elle descend nettement du Pic au lieu de le masquer (en passe 1, l'Épaule et le Col du Névé dépassaient le Pic de 0,7°).
// Son dos s'élargit au milieu (alpage, lacs) ; ses flancs n'ont plus 65 à 73° : la place gagnée sur les vallées donne 36 à 46°.
const ARETES = [
  { nom: 'arête est', dos: true, ond: 18, pts: [[-2600, 520, 1250, 2, 50, 50], [-2530, 532, 1175, 3, 48, 50], [-2450, 545, 1105, 6, 46, 48], [-2360, 556, 1035, 14, 44, 47], [-2250, 568, 948, 35, 42, 46],
    [-2130, 578, 866, 60, 40, 45], [-2000, 586, 782, 85, 38, 44], [-1870, 592, 702, 105, 37, 43], [-1740, 598, 625, 115, 36, 42], [-1610, 602, 552, 110, 36, 41], [-1480, 606, 488, 95, 35, 40],
    [-1350, 610, 430, 80, 34, 38], [-1220, 616, 375, 65, 33, 36], [-1100, 622, 330, 55, 32, 34], [-990, 628, 302, 50, 30, 32]] },
  // arête nord-est : du Pic à la Brèche du Loup ; elle descend à 45-50° pour que la pyramide se lise à droite depuis le village
  { nom: 'arête nord-est', ond: 14, pts: [[-2600, 520, 1250, 2, 50, 52], [-2525, 458, 1150, 3, 50, 52], [-2445, 392, 1040, 4, 49, 50], [-2365, 322, 912, 5, 48, 49], [-2275, 252, 760, 6, 46, 47], [-2195, 202, 625, 8, 44, 45], [-2120, 170, 520, 14, 40, 40]] },
  // éperon du milieu de la face nord-est (celle qui regarde le village) : il la coupe en deux (pas de face continue de plus de 150 m)
  { nom: 'éperon de la face', ond: 8, pts: [[-2548, 506, 1195, 2, 52, 52], [-2470, 470, 1080, 3, 50, 50], [-2385, 432, 960, 4, 48, 48], [-2295, 398, 820, 5, 46, 46], [-2210, 372, 690, 6, 44, 44]] },
  // arête sud : pyramide (45° du Pic à la Brèche du Chamois, où passe la voie), puis la chaîne jusqu'au Col des Neiges ; +1 = ouest (glacier), −1 = est (cirque)
  { nom: 'arête sud', ond: 10, pts: [[-2600, 520, 1250, 2, 50, 50], [-2590, 605, 1160, 3, 50, 50], [-2578, 688, 1078, 8, 48, 48], [-2558, 760, 1090, 4, 50, 50], [-2532, 820, 935, 5, 52, 52], [-2502, 860, 760, 7, 52, 52], [-2480, 880, 600, 12, 48, 48]] },
  // arête ouest, haut : Arête des Vents (Pic → Col du Névé, 30°), Tête du Névé, puis l'arête ouest de la passe 1 ; +1 = sud (glacier), −1 = nord (vallée du Loup)
  { nom: 'arête ouest (haut)', ond: 8, pts: [[-2600, 520, 1250, 2.5, 48, 52], [-2690, 538, 1192, 3, 46, 52], [-2785, 560, 1142, 9, 44, 50], [-2860, 575, 1158, 4, 48, 52], [-2935, 595, 1010, 6, 50, 52], [-3000, 612, 880, 8, 50, 52]] },
];
// Vallées taillées : [x, z, altitude du fond, demi-largeur du fond plat (m), pente des parois au pied (degrés)] ; les parois se raidissent en
// s'éloignant (terme quadratique) : elles creusent près du fond sans entamer les sommets voisins.
const VALLEES = [
  { nom: 'Vallée de la Brèche', id: 'breche', pts: [[-2120, 170, 508, 18, 40], [-2015, 145, 385, 28, 40], [-1885, 140, 292, 38, 40], [-1720, 160, 205, 45, 38], [-1540, 195, 140, 50, 37], [-1360, 228, 98, 50, 35], [-1200, 248, 72, 50, 33], [-1080, 258, 58, 50, 30]] },
  // la haute vallée : du Col des Neiges au Lac de Cristal (262 m), le long du pied nord-est du Mont des Neiges ; verrou et Cascade des Clarines
  // (lèvre 257 m, vasque 205 m : ruban de 50 m) ; hameau des Clarines ; gorge ; la rivière débouche dans la plaine et rejoint son cours v3 en (-1000, 1550)
  { nom: 'Vallée des Clarines', id: 'clarines', pts: [[-2480, 880, 565, 8, 42], [-2375, 935, 468, 18, 42], [-2245, 985, 384, 24, 42], [-2105, 1030, 318, 30, 40], [-1985, 1068, 272, 36, 38],
    [-1910, 1086, 262.5, 48, 36], [-1800, 1100, 262, 48, 36], [-1778, 1102, 257, 30, 38], [-1766, 1104, 207, 30, 40], [-1745, 1108, 205, 32, 38], [-1600, 1140, 170, 42, 36],
    [-1485, 1172, 128, 34, 38], [-1385, 1218, 90, 40, 34], [-1285, 1290, 64, 60, 28], [-1175, 1388, 56, 70, 22], [-1075, 1478, 49, 70, 18], [-1000, 1550, 45, 70, 18]] },
  { nom: 'Vallon de l’Aurore (bas)', id: 'vallon', pts: [[-2150, 1440, 275, 30, 38], [-2040, 1360, 240, 32, 38], [-1925, 1290, 212, 34, 36], [-1800, 1228, 190, 34, 36], [-1690, 1170, 174, 34, 36], [-1610, 1145, 170, 34, 36]] },
  // ravine de la Cascade des Marmottes : l'émissaire des Lacs Jumeaux descend le versant sud par gradins jusqu'au hameau
  { nom: 'Ravine des Marmottes', id: 'marmottes', ravine: true, pts: [[-1655, 760, 540, 3, 34], [-1650, 830, 488, 4, 38], [-1648, 900, 430, 4, 40], [-1646, 932, 408, 4, 42], [-1645, 946, 382, 5, 44], [-1640, 1010, 300, 6, 42], [-1628, 1080, 214, 7, 40], [-1612, 1128, 172, 8, 36]] },
];
// Glacier de l'Aurore v4 : sa tête passe à l'ouest de l'arête sud (sous le Col du Névé), le bas reste celui de la passe 1
const GLACIER = [[-2668, 612, 1112, 34], [-2690, 690, 1040, 58], [-2712, 770, 948, 80], [-2752, 845, 850, 95], [-2800, 910, 752, 100], [-2905, 970, 652, 90]];
// Lacs : niveau, ellipse (centre, demi-axes, angle en degrés), profondeur
const LACS = [
  { nom: 'Lac de Cristal', id: 'cristal', x: -1846, z: 1094, a: 62, b: 38, ang: 10, L: 262, D: 9 },
  { nom: 'Lacs Jumeaux (lac ouest)', id: 'jumeau-o', x: -1702, z: 0, a: 26, b: 17, ang: -8, L: null, D: 3.5, banc: 'Banc des Lacs' },
  { nom: 'Lacs Jumeaux (lac est)', id: 'jumeau-e', x: -1628, z: 0, a: 22, b: 15, ang: 12, L: null, D: 3, banc: 'Banc des Lacs' },
];
// Bancs et replats (gradins du versant sud et lieux du lore, MONTAGNE-AURORE §5). Chacun est posé là où le versant croise son altitude
// (recherche vers le sud depuis la crête, sur la verticale x), puis taillé : replat (ellipse a × b, pente propre « inc » vers l'ouest en degrés),
// ressaut autour à « res » degrés. Cela fait des gradins : un replat, une barre, un replat. h : altitude visée au centre.
const BANCS = [
  { nom: 'Banc des Lacs', etage: 2, x: -1665, h: 550, a: 112, b: 58, ang: -4, res: 44, inc: 0, role: 'Lacs Jumeaux et leur gué ; premier vrai replat, vue sur Capyville par la brèche de l’arête' },
  { nom: 'Banc de l’Ermitage', etage: 3, x: -1808, h: 640, a: 62, b: 42, ang: -6, res: 44, inc: 6, role: 'cabane de l’ermite qui note le temps' },
  { nom: 'Alpage du Chalet', etage: 3, x: -1935, h: 705, a: 108, b: 66, ang: -6, res: 42, inc: 13, role: 'alpage en pente douce, chalet d’estive, fontaine, feu, troupeau' },
  { nom: 'Banc du Belvédère', etage: 3, x: -2055, h: 790, a: 70, b: 46, ang: -6, res: 44, inc: 9, role: 'Belvédère des Neiges (rocher en surplomb, longue-vue) ; Grotte de glace dans la barre au-dessus' },
  { nom: 'Halte des Arolles', etage: 4, x: -2172, h: 875, a: 50, b: 34, ang: -6, res: 46, inc: 8, role: 'limite des arbres, arolles tordus, cairn' },
  { nom: 'Refuge de l’Aurore', etage: 5, x: -2292, h: 950, a: 40, b: 30, ang: -8, res: 46, inc: 4, role: 'refuge au toit rouge, gardienne, soupe, feu, lits' },
  { nom: 'Pierrier du Chamois', etage: 6, x: -2440, h: 1060, a: 46, b: 30, ang: -10, res: 46, inc: 10, role: 'pierrier, bouquetins sur les vires' },
];
// Lieux ponctuels (petit replat de rayon r, raccord jusqu'à R) posés à une position fixe
const LIEUX_FIXES = [
  { nom: 'Brèche du Chamois', x: -2578, z: 688, r: 7, R: 22, role: 'passage de l’arête sud, fin de la Vire des Chocards' },
  { nom: 'Pont de neige', x: -2664, z: 640, r: 0, R: 0, role: 'crevasse bleue et pont de neige, sur la tête du glacier (1 100 m)' },
  { nom: 'Col du Névé', x: -2785, z: 560, r: 12, R: 34, role: 'grand névé, vent, glissade vers le glacier' },
  { nom: 'Hameau des Clarines', x: -1600, z: 1140, r: 30, R: 60, role: 'hameau, fin de la route, départ du sentier du lac' },
];

// ================================================================ masques : zone v4 (WZ) et ancien relief gardé (KO)
const WZ = new Float32Array(NL), KO = new Float32Array(NL);
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const o = j * nx + i, x = gx(i), z = gz(j); WZ[o] = sstep(0, RAMPE, sdPoly(ZONE4, x, z));
  let k = 0; for (const g of GARDE) { if (g.disque) { const [cx, cz, r0, r1] = g.disque; k = Math.max(k, 1 - sstep(r0, r1, Math.hypot(x - cx, z - cz))); } else k = Math.max(k, sstep(-g.bord, 0, sdPoly(g.poly, x, z))); }
  KO[o] = k; }
// contrôle : le village v2 (emprise du calque) est à plus de 150 m de toute case modifiable
const EMPV = VILLAGE.relief.emprise_poly; { let dmin = Infinity; for (let o = 0; o < NL; o++) if (WZ[o] > 0) { const d = -sdPoly(EMPV, gx(o % nx), gz((o / nx) | 0)); if (d < dmin) dmin = d; } if (dmin < 150) throw new Error('zone v4 trop près du village : ' + dmin); var DIST_VILLAGE = dmin; }
lap(`masques ; zone v4 à ${DIST_VILLAGE.toFixed(0)} m du village au plus près`);

// ================================================================ formes dirigées
const S0DOS = tand(16);
function chute(d, b, s1, relief) { // passe 1 : dos arrondi (0° sur le fil, 16° au bord), paroi, pied un peu concave
  const c = 50; let g;
  if (d <= b) g = (S0DOS * d * d) / (2 * b);
  else { const e = d - b; g = (S0DOS * b) / 2 + S0DOS * e; if (e < c) { const t = e / c; g += (s1 - S0DOS) * c * (t * t * t - 0.5 * t * t * t * t); } else g += (s1 - S0DOS) * (c / 2 + e - c); }
  const g1 = 0.6 * relief, x = g - g1; return g - 0.2 * ((x + Math.sqrt(x * x + 900)) / 2);
}
const TENTE = new Float32Array(NL).fill(-1e9), CRETE = new Float32Array(NL), DOSW = new Float32Array(NL), RW = new Float32Array(NL);
function tente(pts, R, crete = true, dos = false) {
  const c = champ(pts, R);
  for (let o = 0; o < NL; o++) { if (!(c.d[o] < R) || WZ[o] <= 0) continue; const cr = c.attr(o, 2), b = c.attr(o, 3), ang = c.side[o] > 0 ? c.attr(o, 4) : c.attr(o, 5);
    const h = cr - chute(c.d[o], b, tand(ang), cr - 100); if (h > TENTE[o]) TENTE[o] = h;
    if (dos) { const w = 1 - sstep(b + 10, b + 70, c.d[o]); if (w > DOSW[o]) DOSW[o] = w; RW[o] = Math.max(RW[o], 1 - sstep(b + 20, b + 170, c.d[o])); }
    if (crete && c.d[o] < b + 8) CRETE[o] = Math.max(CRETE[o], 1 - sstep(b * 0.5 + 2, b + 8, c.d[o])); } }
let graine = 20261205; const alea = () => { graine = (graine + 0x6d2b79f5) | 0; let t = Math.imul(graine ^ (graine >>> 15), 1 | graine); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const EPERONS = [], TRACES = { aretes: [], eperons: [] };
for (const a of ARETES) { const pts = onduler(courbe(a.pts, 6), a.ond, 300, a.nom.length * 0.71); TRACES.aretes.push({ nom: a.nom, pts: pts.filter((_, i) => i % 3 === 0).map((p) => [+p[0].toFixed(1), +p[1].toFixed(1), +p[2].toFixed(1)]) });
  tente(pts, 1000, true, !!a.dos);
  if (a.nom === 'éperon de la face') continue;
  // éperons secondaires des deux côtés (contreforts entre combes et couloirs), surtout sur la face nord de l'arête est (vue du village)
  const L = pts[pts.length - 1].s; let s = 50 + 60 * alea();
  while (s < L - 60) { const k = pts.findIndex((p) => p.s >= s), p = pts[k], q = pts[Math.min(pts.length - 1, k + 1)], tx = q[0] - p[0], tz = q[1] - p[1], tl = Math.hypot(tx, tz) || 1;
    for (const cote of [1, -1]) { if (alea() > (a.dos && cote < 0 ? 0.97 : 0.8)) continue; if (a.nom === 'arête ouest (haut)' && cote > 0) continue; // pas d'éperon sur le glacier
      const nx_ = (-tz / tl) * cote, nz_ = (tx / tl) * cote, th = (alea() - 0.5) * 0.7, cx = nx_ * Math.cos(th) - nz_ * Math.sin(th), cz = nx_ * Math.sin(th) + nz_ * Math.cos(th);
      const lon = 150 + 190 * alea(), pente = tand(30 + 10 * alea()), dep = p[3] + 6, c0 = p[2] - chute(dep, p[3], 1.1, p[2] - 100) - 4 - 8 * alea(), bend = (alea() - 0.5) * 0.6;
      const e = []; for (let m = 0; m <= 4; m++) { const u = m / 4, an = bend * u, ex = cx * Math.cos(an) - cz * Math.sin(an), ez = cx * Math.sin(an) + cz * Math.cos(an), dd = dep + lon * u;
        e.push([p[0] + ex * dd, p[1] + ez * dd, c0 - pente * lon * u * (1 - 0.2 * u), 3 + 4 * u, 46 + 6 * alea(), 46 + 6 * alea()]); }
      EPERONS.push(e); }
    s += (a.dos ? 95 : 120) + 70 * alea(); } }
for (const e of EPERONS) { const pts = courbe(e, 6); tente(pts, 420, false); TRACES.eperons.push(pts.filter((_, i) => i % 4 === 0).map((p) => [+p[0].toFixed(1), +p[1].toFixed(1)])); }
lap(`arêtes et ${EPERONS.length} éperons`);
// glacier : auge en U, glace lisse et un peu bombée
const GLA = new Float32Array(NL);
{ const pts = courbe(GLACIER, 6), c = champ(pts, 260);
  for (let o = 0; o < NL; o++) { if (!(c.d[o] < 260) || WZ[o] <= 0) continue; const L = c.attr(o, 2), hw = c.attr(o, 3), d = c.d[o], x = gx(o % nx), z = gz((o / nx) | 0);
    const surf = L + 0.12 * hw * (1 - Math.min(1, (d / hw) ** 2)) + 1.5 * fbm(x / 60, z / 60, 2), mur = L + 0.12 * hw + 0.03 * Math.max(0, d - hw) ** 2;
    const auge = d < hw ? surf : Math.max(surf, mur), wg = 1 - sstep(hw, hw + 70, d);
    if (TENTE[o] > -1e8) TENTE[o] = lerp(TENTE[o] > auge ? smin(TENTE[o], auge, 18) : TENTE[o], surf, d < hw ? wg : 0); GLA[o] = Math.max(GLA[o], 1 - sstep(hw * 0.75, hw * 1.15, d)); } }
// socle : jamais sous les fonds de vallée voisins (moyenne pondérée des fonds)
const CH = {}; for (const v of VALLEES) { v.c = courbe(v.pts, 6); CH[v.id] = champ(v.c, v.ravine ? 160 : 1600, !v.ravine); }
const SOCLE = new Float32Array(NL);
for (let o = 0; o < NL; o++) { if (WZ[o] <= 0) continue; let a = 0, w = 0; for (const v of VALLEES) { if (v.ravine) continue; const c = CH[v.id]; if (!(c.d[o] < 1600)) continue; const k = 1 / (c.d[o] + 40) ** 2; a += k * c.attr(o, 2); w += k; } SOCLE[o] = w ? a / w : H0[o]; }
// réunion : max doux (formes, socle), ancien relief là où il est gardé
const F = new Float32Array(NL);
for (let o = 0; o < NL; o++) { if (WZ[o] <= 0) { F[o] = H0[o]; continue; } let f = Math.max(SOCLE[o], TENTE[o] > -1e8 ? TENTE[o] : -1e9); if (TENTE[o] > -1e8) f = smax(f, SOCLE[o], 10);
  if (KO[o] > 0) f = lerp(f, smax(f, H0[o], 12), KO[o]); F[o] = f; }
// ancien lit de la rivière des Clarines (v3) dans la plaine : comblé (max des berges sur 24 m)
{ const old = P.RIVIERES.find((r) => r.id === 'clarines').pts.slice(0, 5).map((p) => [p[0], p[1]]), c = champ(avecS(old), 40);
  const T = F.slice(); for (let o = 0; o < NL; o++) { if (!(c.d[o] < 40) || WZ[o] <= 0) continue; const i = o % nx, j = (o / nx) | 0; let m = -1e9; for (let dj = -12; dj <= 12; dj += 3) for (let di = -12; di <= 12; di += 3) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue; m = Math.max(m, T[jj * nx + ii]); } F[o] = lerp(F[o], Math.max(F[o], m - 0.5), 1 - sstep(20, 40, c.d[o])); } }
// vallées : taille (min doux) ; parois au pied à « a » degrés, qui se raidissent en s'éloignant
const FOND = new Float32Array(NL).fill(-1e9); // altitude du fond de la vallée la plus proche (pour l'eau et les cartes)
for (const v of VALLEES) { const c = CH[v.id], R = v.ravine ? 160 : 600;
  for (let o = 0; o < NL; o++) { if (!(c.d[o] < R) || WZ[o] <= 0) continue; const d = c.d[o], fl = c.attr(o, 2), w0 = c.attr(o, 3), a = tand(c.attr(o, 4)), x = gx(o % nx), z = gz((o / nx) | 0);
    const e = Math.max(0, d - w0), k2 = v.ravine ? 0.02 : 0.005;
    const wall = d <= w0 ? (v.ravine ? 1.2 * (d / w0) ** 2 : 0.035 * d + 0.6 * (d / w0) ** 2) : (v.ravine ? 1.2 : 0.035 * w0 + 0.6) + a * (e - 12 * (1 - Math.exp(-e / 12))) + k2 * e * e;
    const C = fl + wall + 2.5 * fbm(x / 90, z / 90, 2) * sstep(0, 30, e);
    if (C < F[o] + 30) F[o] = smin(F[o], C, v.ravine ? 4 : 9); if (d <= w0 + 4 && fl > FOND[o]) FOND[o] = fl; } }
lap('formes, socle, vallées');

// ================================================================ bancs, lacs et lieux : posés là où le versant croise leur altitude
const hF = (x, z) => { const o = iAt(x, z); return o < 0 ? NaN : F[o]; };
const crestZ = (x) => { const a = ARETES[0].pts; for (let k = 0; k < a.length - 1; k++) if (x <= a[k + 1][0] && x >= a[k][0] || x >= a[k + 1][0] && x <= a[k][0]) { const t = (x - a[k][0]) / (a[k + 1][0] - a[k][0]); return lerp(a[k][1], a[k + 1][1], t); } return 600; };
for (const b of BANCS) { const zc = crestZ(b.x); let zz = null; for (let z = zc; z < zc + 520; z += 2) { const h = hF(b.x, z); if (h <= b.h) { zz = z; break; } }
  if (zz === null) throw new Error('banc introuvable : ' + b.nom); b.z = zz + b.b * 0.55; b.ecart_versant_m = +(hF(b.x, b.z) - b.h).toFixed(1); }
for (const l of LACS) if (l.banc) { const b = BANCS.find((q) => q.nom === l.banc); l.z = b.z + (l.id === 'jumeau-o' ? -4 : 4); l.L = b.h - 0.6; }
function poserBancs(A, poids = 1) {
  for (const b of BANCS) { const ca = Math.cos(b.ang * DEG), sa = Math.sin(b.ang * DEG), ti = tand(b.inc), tr = tand(b.res);
    const R = b.a + 180, i0 = Math.max(0, Math.floor((b.x - R - BX0) / 2)), i1 = Math.min(nx - 1, Math.ceil((b.x + R - BX0) / 2)), j0 = Math.max(0, Math.floor((b.z - R - BZ0) / 2)), j1 = Math.min(nz - 1, Math.ceil((b.z + R - BZ0) / 2));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const o = j * nx + i; if (WZ[o] <= 0) continue; const x = gx(i), z = gz(j), dx = x - b.x, dz = z - b.z, u = dx * ca + dz * sa, v = -dx * sa + dz * ca;
      const n = 10 * fbm(x / 70 + b.x, z / 70, 2), r = Math.hypot(u / b.a, v / b.b), d = Math.max(0, (r - 1) * Math.min(b.a, b.b) + n), T = b.h - ti * u;
      const lim = tr * (1 + 0.25 * fbm(x / 45, z / 45 + 3, 2)) * d; const cible = clamp(A[o], T - lim, T + lim); A[o] = lerp(A[o], cible, poids); } } }
function poserLacs(A) { for (const l of LACS) { const ca = Math.cos(l.ang * DEG), sa = Math.sin(l.ang * DEG), R = l.a + 40;
  for (let j = Math.max(0, Math.floor((l.z - R - BZ0) / 2)); j <= Math.min(nz - 1, Math.ceil((l.z + R - BZ0) / 2)); j++) for (let i = Math.max(0, Math.floor((l.x - R - BX0) / 2)); i <= Math.min(nx - 1, Math.ceil((l.x + R - BX0) / 2)); i++) {
    const o = j * nx + i, x = gx(i), z = gz(j), dx = x - l.x, dz = z - l.z, u = dx * ca + dz * sa, v = -dx * sa + dz * ca, r = Math.hypot(u / l.a, v / l.b) + 0.06 * fbm(x / 30, z / 30, 2);
    if (r < 1) A[o] = Math.min(A[o], l.L - l.D * (1 - r * r) ** 0.7 - 0.4); else if (r < 1.45) A[o] = lerp(A[o], Math.max(l.L + 0.3 + 2.5 * (r - 1), Math.min(A[o], l.L + 6)), 1 - sstep(1.15, 1.45, r)); } } }
function poserLieux(A) { for (const r of LIEUX_FIXES) { if (!r.r) continue; for (let j = Math.max(0, Math.floor((r.z - r.R - BZ0) / 2)); j <= Math.min(nz - 1, Math.ceil((r.z + r.R - BZ0) / 2)); j++) for (let i = Math.max(0, Math.floor((r.x - r.R - BX0) / 2)); i <= Math.min(nx - 1, Math.ceil((r.x + r.R - BX0) / 2)); i++) {
  const o = j * nx + i, d = Math.hypot(gx(i) - r.x, gz(j) - r.z); if (d < r.R) A[o] = lerp(A[o], r.h, 1 - sstep(r.r, r.R, d)); } } }
for (const r of LIEUX_FIXES) { if (!r.r) continue; let a = 0, n = 0; for (let dz = -r.r; dz <= r.r; dz += 2) for (let dx = -r.r; dx <= r.r; dx += 2) if (dx * dx + dz * dz <= r.r * r.r) { a += hF(r.x + dx, r.z + dz); n++; } r.h = a / n; }
poserBancs(F); poserLacs(F); poserLieux(F);
lap('bancs, lacs et lieux');

// ================================================================ modelé : gradins (barres et vires) et grain rocheux, sur ce qui est neuf
const NEUF = new Float32Array(NL), BANCW = new Float32Array(NL);
for (const b of BANCS) { const ca = Math.cos(b.ang * DEG), sa = Math.sin(b.ang * DEG); for (let o = 0; o < NL; o++) { const x = gx(o % nx), z = gz((o / nx) | 0); if (Math.abs(x - b.x) > b.a + 40 || Math.abs(z - b.z) > b.a + 40) continue; const dx = x - b.x, dz = z - b.z, u = dx * ca + dz * sa, v = -dx * sa + dz * ca; BANCW[o] = Math.max(BANCW[o], 1 - sstep(0.85, 1.15, Math.hypot(u / b.a, v / b.b))); } }
for (const l of LACS) for (let o = 0; o < NL; o++) { const x = gx(o % nx), z = gz((o / nx) | 0); if (Math.abs(x - l.x) > l.a + 60 || Math.abs(z - l.z) > l.a + 60) continue; BANCW[o] = Math.max(BANCW[o], 1 - sstep(l.a * 1.1, l.a * 1.6, Math.hypot(x - l.x, (z - l.z) * l.a / l.b))); }
for (const v of VALLEES) { const c = CH[v.id]; for (let o = 0; o < NL; o++) if (c.seg[o] >= 0 && c.d[o] < c.attr(o, 3) + 6 && WZ[o] > 0) BANCW[o] = Math.max(BANCW[o], 1 - sstep(c.attr(o, 3) - 4, c.attr(o, 3) + 6, c.d[o])); }
for (let o = 0; o < NL; o++) NEUF[o] = WZ[o] * Math.max(1 - KO[o], sstep(1, 25, Math.abs(F[o] - H0[o])));
for (let o = 0; o < NL; o++) { if (NEUF[o] <= 0) continue; const x = gx(o % nx), z = gz((o / nx) | 0), h = F[o];
  const per = 52 + 12 * fbm(x / 500 + 1, z / 500, 2), q = (h + 18 * fbm(x / 160 + 3, z / 160 - 1, 3)) / per, fq = q - Math.floor(q);
  const gr = (Math.floor(q) + sstep(0.25, 0.75, fq)) * per - 18 * fbm(x / 160 + 3, z / 160 - 1, 3);
  const mg = 0.5 * (1 - 0.85 * RW[o]) * sstep(200, 450, h) * (1 - GLA[o]) * (1 - CRETE[o]) * (1 - BANCW[o]);
  let d = (gr - h) * mg;
  const mont = sstep(160, 420, h), m2 = sstep(250, 650, h), hm = sstep(480, 760, h);
  const qx = x + 60 * perlin(x / 140 + 7, z / 140), qz = z + 60 * perlin(x / 140, z / 140 - 7);
  d += (1 - GLA[o]) * (1 - 0.8 * BANCW[o]) * (1 - 0.5 * DOSW[o]) * (mont * (3.2 * (ridged(x / 75, z / 75, 3) - 0.35) + 1.1 * perlin(x / 17, z / 17)) + hm * 0.045 * h * (ridged(qx / 150 + 1.9, qz / 150 - 6.3, 3) - 0.5) * (1 - 0.6 * CRETE[o]) * (1 - 0.7 * RW[o]) + m2 * 0.01 * h * (ridged(x / 48 - 1.3, z / 48 + 3.7, 3) - 0.45));
  F[o] = h + d * NEUF[o] * sstep(15, 90, Math.hypot(x - SOMMETS.aurore.x, z - SOMMETS.aurore.z)); }
poserBancs(F); poserLacs(F); poserLieux(F);
lap('gradins et modelé');

// ================================================================ raccord à l'ancien relief, puis érosion légère (même loi que la passe 1)
const H = new Float32Array(NL); for (let o = 0; o < NL; o++) H[o] = H0[o] + WZ[o] * (F[o] - H0[o]);
const Hav = H.slice();
function eroder(k, K, ITER, diff, bruit, eboulis, boost) {
  const mx = Math.floor((nx - 1) / k) + 1, mz = Math.floor((nz - 1) / k) + 1, N = mx * mz, c = 2 * k, Hg = new Float32Array(N), Wg = new Float32Array(N);
  for (let j = 0; j < mz; j++) for (let i = 0; i < mx; i++) { const o = j * mx + i, q = j * k * nx + i * k; Hg[o] = H[q];
    Wg[o] = WZ[q] * sstep(0.02, 0.3, NEUF[q]) * sstep(70, 240, H[q]) * (1 - 0.9 * GLA[q]) * (1 - 0.8 * CRETE[q]) * (1 - 0.9 * BANCW[q]) * (i && j && i < mx - 1 && j < mz - 1 ? 1 : 0); }
  const Ho = Hg.slice();
  for (let o = 0; o < N; o++) { if (Wg[o] <= 0) continue; const x = BX0 + (o % mx) * c, z = BZ0 + ((o / mx) | 0) * c; Hg[o] += Wg[o] * bruit(x, z, Hg[o]); }
  const NB = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];
  const rec = new Int32Array(N), dist = new Float32Array(N), A = new Float64Array(N), ord = new Uint32Array(N), tal = c * tand(38);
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
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const q = j * nx + i; if (WZ[q] <= 0) continue; const fi = Math.min(mx - 1.001, i / k), fj = Math.min(mz - 1.001, j / k), i0 = fi | 0, j0 = fj | 0, a = fi - i0, b = fj - j0, o = j0 * mx + i0;
    H[q] += lerp(lerp(Hg[o] - Ho[o], Hg[o + 1] - Ho[o + 1], a), lerp(Hg[o + mx] - Ho[o + mx], Hg[o + mx + 1] - Ho[o + mx + 1], a), b); }
  lap(`érosion au pas de ${c} m (${ITER} itérations)`);
}
const flou = (A, r) => { const T = new Float32Array(NL); for (let j = 0; j < nz; j++) { let acc = 0; const row = j * nx; for (let i = -r; i < nx; i++) { if (i + r < nx) acc += A[row + i + r]; if (i - r - 1 >= 0) acc -= A[row + i - r - 1]; if (i >= 0) T[row + i] = acc / (Math.min(nx - 1, i + r) - Math.max(0, i - r) + 1); } }
  for (let i = 0; i < nx; i++) { let acc = 0; for (let j = -r; j < nz; j++) { if (j + r < nz) acc += T[(j + r) * nx + i]; if (j - r - 1 >= 0) acc -= T[(j - r - 1) * nx + i]; if (j >= 0) A[j * nx + i] = acc / (Math.min(nz - 1, j + r) - Math.max(0, j - r) + 1); } } };
const Hpre = H.slice();
if (!process.env.SANS_EROSION) { eroder(4, 0.015, 18, 0.3, (x, z, h) => (3 + 0.06 * h) * (fbm(x / 210 + 1.9, z / 210 + 4.4, 4) + 0.5 * fbm(x / 70, z / 70, 2)), false, () => 1);
  eroder(2, 0.012, 26, 0.1, (x, z, h) => (3 + 0.03 * h) * (fbm(x / 140 + 8.1, z / 140 - 1.3, 3) + 0.45 * fbm(x / 45, z / 45 + 2, 2)), true, (h) => 1 + 3 * sstep(450, 800, h));
  const D = new Float32Array(NL); for (let o = 0; o < NL; o++) D[o] = H[o] - Hpre[o]; flou(D, 2); flou(D, 2); for (let o = 0; o < NL; o++) if (WZ[o] > 0) H[o] = Hpre[o] + D[o]; }
for (let o = 0; o < NL; o++) if (CRETE[o] > 0 && WZ[o] > 0) H[o] = lerp(H[o], Math.max(H[o], Hav[o]), 0.7 * CRETE[o] * WZ[o]);
// les replats, les lacs et les lieux restent plats après l'érosion (au poids de la zone)
{ const T = H.slice(); poserBancs(T); poserLacs(T); poserLieux(T); for (let o = 0; o < NL; o++) H[o] = lerp(H[o], T[o], WZ[o]); }
// sommets : Pic à 1 250 m, Dent à 810 m (baissée de 10 m, consigne du coordinateur) ; correction verticale douce
for (const k of ['aurore', 'dent']) { const s = SOMMETS[k]; let m = -1e9, mo = -1;
  for (let pass = 0; pass < 2; pass++) { m = -1e9; for (let o = 0; o < NL; o++) { const x = gx(o % nx), z = gz((o / nx) | 0); if (Math.hypot(x - s.x, z - s.z) > 160 || WZ[o] <= 0) continue; if (H[o] > m) { m = H[o]; mo = o; } }
    const d0 = m - s.h, cx = gx(mo % nx), cz = gz((mo / nx) | 0); s.mx = cx; s.mz = cz; for (let o = 0; o < NL; o++) { const d = Math.hypot(gx(o % nx) - cx, gz((o / nx) | 0) - cz); if (d < 240 && WZ[o] > 0) H[o] -= d0 * (1 - sstep(0, 240, d)) * WZ[o]; } } }
lap('érosion, replats, sommets');

// ================================================================ voie normale v4 (A* à pente visée, comme la passe 1)
// Zone ouverte v4 proposée (murs invisibles) : capsules v3 + deux ajouts au sud (balcon et Lac de Cristal) + arête prolongée au Pic et au Col du Névé.
const ZONE_OUVERTE_V4 = [[0, 0, 0, 0, 1500], [-1000, 250, -1700, 380, 380], [-600, 560, -2600, 540, 330], [-2600, 540, -2820, 565, 230], [-1950, 280, -2120, 170, 260], [-2120, 170, -2400, 150, 280],
  [-2400, 150, -3560, 60, 320], [-3650, 60, -3650, 60, 380], [-990, 640, -1480, 930, 240], [-1480, 930, -1900, 1100, 230]];
const hAt = (x, z) => { const fx = clamp((x - BX0) / 2, 0, nx - 1.001), fz = clamp((z - BZ0) / 2, 0, nz - 1.001), i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, o = j * nx + i; return lerp(lerp(H[o], H[o + 1], a), lerp(H[o + nx], H[o + nx + 1], a), b); };
const HL = H.slice(); flou(HL, 2); flou(HL, 2);
const hAtL = (x, z) => { const fx = clamp((x - BX0) / 2, 0, nx - 1.001), fz = clamp((z - BZ0) / 2, 0, nz - 1.001), i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, o = j * nx + i; return lerp(lerp(HL[o], HL[o + 1], a), lerp(HL[o + nx], HL[o + nx + 1], a), b); };
const wAt = (x, z) => { const o = iAt(x, z); return o < 0 ? 0 : WZ[o]; };
const lieuPos = (nom) => { const b = BANCS.find((q) => q.nom === nom) || LIEUX_FIXES.find((q) => q.nom === nom); return [b.x, b.z]; };
function astar([sx, sz], [tx, tz], vise, c = 4, eviterLacs = true) {
  const plafond = Math.tan(Math.atan(vise) + 7 * DEG);
  const bx0 = Math.min(sx, tx) - 380, bz0 = Math.min(sz, tz) - 380, mx = Math.ceil((Math.max(sx, tx) + 380 - bx0) / c), mz = Math.ceil((Math.max(sz, tz) + 380 - bz0) / c);
  const hg = new Float32Array(mx * mz), ok = new Uint8Array(mx * mz);
  for (let j = 0; j < mz; j++) for (let i = 0; i < mx; i++) { const x = bx0 + i * c, z = bz0 + j * c, o = j * mx + i; hg[o] = hAtL(x, z);
    let dansLac = false; if (eviterLacs) for (const l of LACS) { const dx = x - l.x, dz = z - l.z, ca = Math.cos(l.ang * DEG), sa = Math.sin(l.ang * DEG), u = dx * ca + dz * sa, v = -dx * sa + dz * ca; if (Math.hypot(u / (l.a + 5), v / (l.b + 5)) < 1) dansLac = true; }
    ok[o] = sdCaps(ZONE_OUVERTE_V4, x, z) < -12 && !dansLac && (wAt(x, z) >= 0.05 || Math.hypot(x - sx, z - sz) < 20) ? 1 : 0; }
  const idx = (x, z) => Math.round((z - bz0) / c) * mx + Math.round((x - bx0) / c), s0 = idx(sx, sz), s1 = idx(tx, tz);
  const MV = []; for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { if (!di && !dj) continue; if (Math.abs(di) === 2 && Math.abs(dj) === 2) continue; if ((Math.abs(di) === 2 || Math.abs(dj) === 2) && di % 2 === 0 && dj % 2 === 0) continue; MV.push([di, dj, Math.hypot(di, dj) * c]); }
  const g = new Float32Array(mx * mz).fill(Infinity), prev = new Int32Array(mx * mz).fill(-1), shut = new Uint8Array(mx * mz), heap = [];
  const push = (f, o) => { heap.push([f, o]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
  const hx = (o) => Math.hypot((o % mx) * c + bx0 - tx, ((o / mx) | 0) * c + bz0 - tz);
  g[s0] = 0; push(hx(s0), s0);
  while (heap.length) { const [, o] = pop(); if (shut[o]) continue; shut[o] = 1; if (o === s1) break; const i = o % mx, j = (o / mx) | 0;
    for (const [di, dj, L] of MV) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= mx || jj >= mz) continue; const q = jj * mx + ii; if (shut[q] || !ok[q]) continue;
      const sl = Math.abs(hg[q] - hg[o]) / L; if (sl > plafond && hx(q) > 2.5 * c && Math.hypot((q % mx) * c + bx0 - sx, ((q / mx) | 0) * c + bz0 - sz) > 2.5 * c) continue;
      const iq = q % mx, jq = (q / mx) | 0; const tg = iq > 0 && jq > 0 && iq < mx - 1 && jq < mz - 1 ? Math.hypot(hg[q + 1] - hg[q - 1], hg[q + mx] - hg[q - mx]) / (2 * c) : 0;
      const cost = L * (1 + 2 * sl * sl + 400 * Math.max(0, sl - vise) ** 2 + 3 * sstep(0.7, 1.1, tg));
      if (g[o] + cost < g[q]) { g[q] = g[o] + cost; prev[q] = o; push(g[q] + hx(q), q); } } }
  if (prev[s1] < 0) { let bo = s0, bd = 1e9; for (let o = 0; o < mx * mz; o++) if (shut[o] && hx(o) < bd) { bd = hx(o); bo = o; }
    throw new Error(`voie : aucun chemin de (${sx}, ${sz}) à (${tx}, ${tz}) ; au plus près (${(bo % mx) * c + bx0}, ${((bo / mx) | 0) * c + bz0}) à ${bd.toFixed(0)} m ; départ ok=${ok[s0]}, arrivée ok=${ok[s1]}`); }
  const pts = []; for (let o = s1; o >= 0; o = prev[o]) pts.push([(o % mx) * c + bx0, ((o / mx) | 0) * c + bz0]); pts.reverse(); pts[0] = [sx, sz]; pts[pts.length - 1] = [tx, tz]; return pts;
}
// partie basse : la voie de la passe 1 (sentier v3 de l'arête de Capyville) jusqu'à l'entrée de la zone v4
let kJ = 0; for (let k = 0; k < VOIE1.length; k++) { if (wAt(VOIE1[k][0], VOIE1[k][1]) > 0) break; kJ = k; }
let kJ2 = kJ; while (kJ2 < VOIE1.length - 1 && wAt(VOIE1[kJ2][0], VOIE1[kJ2][1]) < 0.3) kJ2++;
const J = VOIE1[kJ], SA = SOMMETS.aurore;
const lacOut = LACS[0];
const ETAPES = [
  { nom: 'entrée de la zone v4 (arête de Capyville)', p: [VOIE1[kJ2][0], VOIE1[kJ2][1]] },
  { nom: 'Balcon des Clarines (forêt)', p: [-1395, 862], vise: 7, passage: true },
  { nom: 'Lac de Cristal (rive nord, au-dessus du verrou)', p: [lacOut.x + 30, lacOut.z - lacOut.b - 9], vise: 6 },
  { nom: 'Cascade des Marmottes', p: [-1668, 930], vise: 20, passage: true },
  { nom: 'Lacs Jumeaux (gué)', p: null, banc: 'Banc des Lacs', vise: 20 },
  { nom: 'Chalet d’estive', p: null, banc: 'Alpage du Chalet', vise: 17 },
  { nom: 'Halte des Arolles', p: null, banc: 'Halte des Arolles', vise: 18 },
  { nom: 'Refuge de l’Aurore', p: null, banc: 'Refuge de l’Aurore', vise: 17 },
  { nom: 'Pierrier du Chamois', p: null, banc: 'Pierrier du Chamois', vise: 18 },
  { nom: 'Brèche du Chamois (Vire des Chocards)', p: lieuPos('Brèche du Chamois'), vise: 8, cases: 4 },
  { nom: 'Pont de neige', p: lieuPos('Pont de neige'), vise: 12 },
  { nom: 'Col du Névé', p: lieuPos('Col du Névé'), vise: 14 },
  { nom: 'Sommet (Arête des Vents)', p: null, sommet: true, vise: 27, cases: 4 },
];
for (const e of ETAPES) { if (e.banc) { const b = BANCS.find((q) => q.nom === e.banc); e.p = [b.x, b.z - (e.banc === 'Banc des Lacs' ? 0 : 0)]; } if (e.sommet) e.p = [SA.mx, SA.mz]; }
let trace = VOIE1.slice(kJ, kJ2).map((p) => [p[0], p[1]]), ERREUR_VOIE = null;
for (let e = 0; e < ETAPES.length - 1; e++) { let p; try { p = astar(ETAPES[e].p, ETAPES[e + 1].p, tand(ETAPES[e + 1].vise), ETAPES[e + 1].cases || 6); } catch (err) { ERREUR_VOIE = (ERREUR_VOIE ? ERREUR_VOIE + ' | ' : '') + err.message; console.log('ÉCHEC : ' + err.message); p = [ETAPES[e].p, ETAPES[e + 1].p]; } trace.push(...(e ? p.slice(1) : p)); }
let res = [trace[0]]; for (let k = 1; k < trace.length; k++) { const [ax, az] = trace[k - 1], [bx, bz] = trace[k], l = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.round(l / 2)); for (let q = 1; q <= m; q++) res.push([ax + ((bx - ax) * q) / m, az + ((bz - az) * q) / m]); }
res = res.map((p, i) => { if (i < 3 || i > res.length - 4) return p; let x = 0, z = 0; for (let k = i - 2; k <= i + 2; k++) { x += res[k][0]; z += res[k][1]; } return [x / 5, z / 5]; });
{ const r2 = [res[0]]; let acc = 0; for (let k = 1; k < res.length; k++) { const [ax, az] = res[k - 1], [bx, bz] = res[k], l = Math.hypot(bx - ax, bz - az); let t = 0; while (acc + (l - t) >= 2) { t += 2 - acc; acc = 0; r2.push([ax + ((bx - ax) * t) / l, az + ((bz - az) * t) / l]); } acc += l - t; } r2.push(res[res.length - 1]); res = r2; }
{ const coupe = (Q) => { for (let a = 1; a < Q.length; a++) for (let b = a + 2; b < Math.min(Q.length, a + 400); b++) { const [x1, z1] = Q[a - 1], [x2, z2] = Q[a], [x3, z3] = Q[b - 1], [x4, z4] = Q[b];
      const d = (x2 - x1) * (z4 - z3) - (z2 - z1) * (x4 - x3); if (!d) continue; const t = ((x3 - x1) * (z4 - z3) - (z3 - z1) * (x4 - x3)) / d, u = ((x3 - x1) * (z2 - z1) - (z3 - z1) * (x2 - x1)) / d;
      if (t > 0 && t < 1 && u > 0 && u < 1) return [a, b, [x1 + t * (x2 - x1), z1 + t * (z2 - z1)]]; } return null; };
  let n = 0; for (let c = coupe(res); c && n < 50; c = coupe(res), n++) res = [...res.slice(0, c[0]), c[2], ...res.slice(c[1])]; var BOUCLES = n; }
// profil : terrain lissé, plafonné à 23° (comme la passe 1), replats à plat
const dd = (i) => Math.hypot(res[i][0] - res[i - 1][0], res[i][1] - res[i - 1][1]);
let zt = res.map((p) => hAt(p[0], p[1]));
for (let pass = 0; pass < 3; pass++) zt = zt.map((v, i) => { let a = 0, n = 0; for (let k = Math.max(0, i - 8); k <= Math.min(zt.length - 1, i + 8); k++) { a += zt[k]; n++; } return a / n; });
const K0 = tand(23); zt[0] = J[2] !== undefined ? hAt(res[0][0], res[0][1]) : zt[0]; zt[zt.length - 1] = SA.h + 0.3;
const plafonner = () => { const c2 = (i, j) => Math.hypot(res[i][0] - res[j][0], res[i][1] - res[j][1]);
  for (let i = zt.length - 2; i >= 0; i--) { zt[i] = clamp(zt[i], zt[i + 1] - K0 * dd(i + 1), zt[i + 1] + K0 * dd(i + 1)); if (i + 2 < zt.length) zt[i] = clamp(zt[i], zt[i + 2] - K0 * c2(i, i + 2), zt[i + 2] + K0 * c2(i, i + 2)); }
  zt[0] = hAt(res[0][0], res[0][1]);
  for (let i = 1; i < zt.length; i++) { zt[i] = clamp(zt[i], zt[i - 1] - K0 * dd(i), zt[i - 1] + K0 * dd(i)); if (i >= 2) zt[i] = clamp(zt[i], zt[i - 2] - K0 * c2(i, i - 2), zt[i - 2] + K0 * c2(i, i - 2)); } };
plafonner();
{ const n = res.length, prox = new Float32Array(n).fill(1e9);
  for (let i = 0; i < n; i++) for (let j = i + 10; j < n; j++) { const d = Math.hypot(res[j][0] - res[i][0], res[j][1] - res[i][1]); if (d < prox[i]) prox[i] = d; if (d < prox[j]) prox[j] = d; }
  for (let it = 0; it < 8; it++) { const z2 = zt.slice(); for (let i = 1; i < n - 1; i++) { if (prox[i] >= 8) continue; let a = 0, w = 0; for (let j = Math.max(0, i - 60); j < Math.min(n, i + 60); j++) if (Math.hypot(res[j][0] - res[i][0], res[j][1] - res[i][1]) < 8) { a += zt[j]; w++; } z2[i] = a / w; }
    zt = z2; zt[n - 1] = SA.h + 0.3; plafonner(); } }
{ const pts = res.map((p, i) => [p[0], p[1], zt[i]]); let s = 0; pts[0].s = 0; for (let i = 1; i < pts.length; i++) { s += dd(i); pts[i].s = s; }
  const c = champ(pts, 7), demi = 2, BORD = 4.6;
  const tailler = () => { for (let o = 0; o < NL; o++) { if (!(c.d[o] < 7) || WZ[o] <= 0 || GLA[o] > 0.5) continue; H[o] = lerp(H[o], c.attr(o, 2), (1 - sstep(demi, BORD, c.d[o])) * Math.min(1, WZ[o] * 50)); } };
  tailler(); for (let o = 0; o < NL; o++) { const d = Math.hypot(gx(o % nx) - SA.mx, gz((o / nx) | 0) - SA.mz); if (d < 14) H[o] = lerp(H[o], zt[zt.length - 1], 1 - sstep(2, 14, d)); }
  for (let it = 0; it < 3; it++) { const T = new Map(); for (let o = 0; o < NL; o++) { if (!(c.d[o] < 2.5) || WZ[o] <= 0) continue; const i = o % nx, j = (o / nx) | 0; if (!i || !j || i === nx - 1 || j === nz - 1) continue; T.set(o, (H[o - 1] + H[o + 1] + H[o - nx] + H[o + nx] + 2 * H[o]) / 6); } for (const [o, v] of T) H[o] = v; }
  tailler(); }
const VOIE = [...VOIE1.slice(0, kJ + 1).map((p) => [p[0], p[1], p[2]]), ...res.slice(1).map((p) => [p[0], p[1], hAt(p[0], p[1])])];
lap(`voie normale v4 : ${VOIE.length} points`);

// ================================================================ hauteurs codées : r16 complet (copie bit à bit hors zone)
const R4 = R1.slice(); let nModif = 0;
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const o = j * nx + i; if (WZ[o] > 0) { R4[glob(i, j)] = clamp(Math.round((H[o] - OFF) / S1), 0, 65535); nModif++; } }
writeFileSync(path.join(OUT, 'hauteur.r16'), Buffer.from(R4.buffer));
const HG4 = (q) => R4[q] * S1 + OFF;
const hq4 = (x, z) => { const fx = clamp((x - X0) / 2, 0, NV - 1.001), fz = clamp((z - X0) / 2, 0, NV - 1.001), i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, o = j * NV + i; return lerp(lerp(HG4(o), HG4(o + 1), a), lerp(HG4(o + NV), HG4(o + NV + 1), a), b); };
let ecartHors = 0, ecartVillage = 0, nVillage = 0; { const xs = EMPV.map((p) => p[0]), zs = EMPV.map((p) => p[1]);
  for (let q = 0; q < NN; q++) { const e = Math.abs(HG4(q) - HG1(q)); const i = q % NV, j = (q / NV) | 0, x = X0 + 2 * i, z = X0 + 2 * j;
    const dansZone = x >= BX0 && x <= BX1 && z >= BZ0 && z <= BZ1 && WZ[iAt(x, z)] > 0; if (!dansZone && e > ecartHors) ecartHors = e;
    if (x >= Math.min(...xs) - 2 && x <= Math.max(...xs) + 2 && z >= Math.min(...zs) - 2 && z <= Math.max(...zs) + 2 && sdPoly(EMPV, x, z) > -2) { nVillage++; if (e > ecartVillage) ecartVillage = e; } } }
lap(`hauteur.r16 écrit ; ${nModif} sommets dans la zone ; écart max hors zone ${ecartHors} m ; village : ${nVillage} sommets, écart max ${ecartVillage} m`);

// ================================================================ masques (roche, neige) pour les vues obliques : copie hors zone, recalcul dedans
const NM = 4096, A2 = Buffer.from(MA1.data), c8 = (v) => clamp(Math.round(v * 255), 0, 255);
const penteG = (q) => atand(Math.hypot(HG4(q + 1) - HG4(q - 1), HG4(q + NV) - HG4(q - NV)) / 4);
for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = j * nx + i; if (WZ[o] <= 0) continue; const q = glob(i, j), x = gx(i), z = gz(j), m = ((J0 + j + 16) * NM + I0 + i + 16) * 4;
  const h = HG4(q), p = penteG(q), n1 = fbm(x / 160, z / 160, 3), nord = clamp(((HG4(q + NV) - HG4(q - NV)) / 4) * 2, -1, 1);
  const bas = 800 - 60 * nord - 60 * KO[o] * (Math.hypot(x - SOMMETS.neiges.x, z - SOMMETS.neiges.z) < 520 ? 1 : 0);
  let neige = sstep(bas + 45 * n1, bas + 140 + 45 * n1, h) * (1 - sstep(50, 63, p)); neige = Math.max(neige, GLA[o] * (1 - sstep(34, 50, p)));
  const roche = clamp(sstep(33, 46, p + 6 * n1), 0, 1) * (1 - 0.8 * GLA[o]), w = WZ[o];
  A2[m] = c8(lerp(MA1.data[m] / 255, roche, w)); A2[m + 2] = c8(lerp(MA1.data[m + 2] / 255, neige, w)); A2[m + 1] = c8((MA1.data[m + 1] / 255) * (1 - neige * w)); }
png(path.join(OUT, 'masques_a.png'), NM, NM, A2);
let hmin = Infinity, hmax = -Infinity; for (let q = 0; q < NN; q++) { const h = HG4(q); if (h < hmin) hmin = h; if (h > hmax) hmax = h; }
writeFileSync(path.join(OUT, 'relief_info.json'), JSON.stringify({ ...info1, version: 'plan 2D du Terrain v4 de l’Aurore (jamais importé)', codage: `h_m = v * ${S1} - 60`, hmin, hmax, source: 'unreal/relief/aurore_v4_plan.mjs sur Sources/relief_1250' }, null, 1));
lap('masques et relief_info');

// ================================================================ contrôles et gates (avant = passe 1, après = plan v4)
const G = { date: '2026-12-05', avant: 'relief de la passe 1 (Sources/relief_1250, dans Unreal aujourd’hui)', apres: 'plan v4 (Sources/relief_v4_plan, jamais importé)' };
const pc = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? +s[Math.floor(p * (s.length - 1))].toFixed(1) : null; };
G.ecart = { zone_v4_sommets: nModif, ecart_max_hors_zone_m: ecartHors, village_v2_sommets: nVillage, ecart_max_village_m: ecartVillage, distance_zone_village_m: Math.round(DIST_VILLAGE), tenu: ecartHors === 0 && ecartVillage === 0 };
// sommets
G.sommets = {}; for (const [k, s] of Object.entries(SOMMETS)) { const f = (fn) => { let m = -1e9, mx = 0, mz = 0; for (let dz = -200; dz <= 200; dz += 2) for (let dx = -200; dx <= 200; dx += 2) { const h = fn(s.x + dx, s.z + dz); if (h > m) { m = h; mx = s.x + dx; mz = s.z + dz; } } return [m, mx, mz]; };
  const [a1] = f(hq1), [a4, x4, z4] = f(hq4); G.sommets[k] = { nom: s.nom, vise_m: s.h, avant_m: +a1.toFixed(1), apres_m: +a4.toFixed(1), ou: [x4, z4], tenu: Math.abs(a4 - s.h) <= (k === 'dent' ? 10 : 5) }; }
// étages (même domaine que la passe 1 : à moins de 1 400 m du Pic, hors disques du Mont des Neiges et de la Dent ; toutes les cases, avant et après)
const ETAGES = [[150, 450, '1. Forêt de vallée et torrent'], [450, 620, '2. Lacs d’altitude'], [620, 800, '3. Alpages et chalets'], [800, 900, '4. Limite des arbres'], [900, 1060, '5. Éboulis, barres, refuge'], [1060, 1180, '6. Névés et glacier'], [1180, 1260, '7. Arête sommitale']];
function statsEtages(HGf) { const S = ETAGES.map(() => []);
  for (let j = 1; j < NV - 1; j += 2) for (let i = 1; i < NV - 1; i += 2) { const x = X0 + 2 * i, z = X0 + 2 * j; if (Math.hypot(x + 2600, z - 520) > 1400) continue; if (Math.hypot(x + 2464, z - 1155) < 420 || Math.hypot(x + 1950, z + 150) < 350) continue;
    const q = j * NV + i, h = HGf(q), k = ETAGES.findIndex((e) => h >= e[0] && h < e[1]); if (k < 0) continue; S[k].push(atand(Math.hypot(HGf(q + 1) - HGf(q - 1), HGf(q + NV) - HGf(q - NV)) / 4)); }
  return ETAGES.map((e, k) => { const s = S[k]; return { etage: e[2], altitudes: `${e[0]}-${e[1]}`, surface_ha: +((s.length * 16) / 1e4).toFixed(1), pente_mediane_deg: pc(s, 0.5), sous_30deg_pct: +((100 * s.filter((v) => v < 30).length) / s.length).toFixed(1), sous_15deg_pct: +((100 * s.filter((v) => v < 15).length) / s.length).toFixed(1), plus_55deg_pct: +((100 * s.filter((v) => v > 55).length) / s.length).toFixed(1) }; }); }
G.etages = { avant: statsEtages(HG1), apres: statsEtages(HG4) };
G.etages.gate_2_et_3 = { avant: [G.etages.avant[1].sous_30deg_pct, G.etages.avant[2].sous_30deg_pct], apres: [G.etages.apres[1].sous_30deg_pct, G.etages.apres[2].sous_30deg_pct], seuil_pct: 35, tenu: G.etages.apres[1].sous_30deg_pct >= 35 && G.etages.apres[2].sous_30deg_pct >= 35 };
lap('étages');
// coupes en travers (nord → sud), une par étage, avant et après ; largeur des versants (crête → fond de vallée)
const COUPES = [{ etage: 1, x: -1300 }, { etage: 2, x: -1665 }, { etage: 3, x: -1935 }, { etage: 4, x: -2172 }, { etage: 5, x: -2292 }, { etage: 6, x: -2440 }, { etage: 7, x: -2600 }];
const fondVallee = (id, x) => { const v = VALLEES.find((q) => q.id === id).c; let best = null; for (let k = 0; k < v.length - 1; k++) { const a = v[k], b = v[k + 1]; if ((x - a[0]) * (x - b[0]) <= 0 && a[0] !== b[0]) { const t = (x - a[0]) / (b[0] - a[0]); best = [lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; } } return best; };
const ANC = (id) => P.VALLEES.find((v) => v.nom.startsWith(id)).pts;
const fondAncien = (nom, x) => { const v = courbe(ANC(nom), 6); for (let k = 0; k < v.length - 1; k++) { const a = v[k], b = v[k + 1]; if ((x - a[0]) * (x - b[0]) <= 0 && a[0] !== b[0]) { const t = (x - a[0]) / (b[0] - a[0]); return [lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; } } return null; };
for (const c of COUPES) { c.z0 = -200; c.z1 = 1350; c.avant = []; c.apres = []; for (let z = c.z0; z <= c.z1; z += 4) { c.avant.push(+hq1(c.x, z).toFixed(1)); c.apres.push(+hq4(c.x, z).toFixed(1)); }
  const crete = (arr) => { let m = -1e9, zm = 0; arr.forEach((h, k) => { const z = c.z0 + 4 * k; if (z > 380 && z < 760 && h > m) { m = h; zm = z; } }); return [zm, m]; };
  const largeur = (arr, zf, cz, ch) => { if (zf === null) return null; const hf = arr[Math.round((zf - c.z0) / 4)], L = Math.abs(cz - zf), d = ch - hf; let n30 = 0, n = 0; for (let z = Math.min(cz, zf); z <= Math.max(cz, zf); z += 4) { const k = Math.round((z - c.z0) / 4); if (k <= 0 || k >= arr.length - 1) continue; n++; if (Math.abs(arr[k + 1] - arr[k - 1]) / 8 < tand(30)) n30++; } return { largeur_m: Math.round(L), denivele_m: Math.round(d), pente_moyenne_deg: +atand(d / L).toFixed(1), sous_30deg_pct: Math.round((100 * n30) / Math.max(1, n)) }; };
  const [cza, cha] = crete(c.avant), [czp, chp] = crete(c.apres);
  const bA = fondAncien('Vallée de la Brèche', c.x), cA = fondAncien('Vallée des Clarines', c.x) || fondAncien('Vallon de l’Aurore', c.x), bN = fondVallee('breche', c.x), cN = fondVallee('clarines', c.x);
  c.crete = { avant: [cza, +cha.toFixed(0)], apres: [czp, +chp.toFixed(0)] };
  c.nord = { avant: bA && largeur(c.avant, Math.round(bA[0] / 4) * 4, cza, cha), apres: bN && largeur(c.apres, Math.round(bN[0] / 4) * 4, czp, chp), fond_avant_z: bA && Math.round(bA[0]), fond_apres_z: bN && Math.round(bN[0]) };
  c.sud = { avant: cA && largeur(c.avant, Math.round(cA[0] / 4) * 4, cza, cha), apres: cN && largeur(c.apres, Math.round(cN[0] / 4) * 4, czp, chp), fond_avant_z: cA && Math.round(cA[0]), fond_apres_z: cN && Math.round(cN[0]) }; }
G.coupes = COUPES.map((c) => ({ etage: c.etage, x: c.x, crete: c.crete, nord: c.nord, sud: c.sud }));
// voie normale : mêmes mesures que la passe 1 (pente sur 4 m, durée selon le modèle de vitesse de MONTAGNE §2.2)
function mesureVoie(V, hq) { const VT = [[0, 4.2], [8, 4.2], [15, 3.4], [20, 2.7], [25, 2.1], [30, 1.6], [35, 1.0], [40, 0.6], [41, 0.6], [41.001, 0]];
  const vit = (a) => { if (a <= 0) return 4.2; for (let k = 1; k < VT.length; k++) if (a <= VT[k][0]) return lerp(VT[k - 1][1], VT[k][1], (a - VT[k - 1][0]) / (VT[k][0] - VT[k - 1][0])); return 0; };
  let L2 = 0, tps = 0, Dp = 0; const p4 = []; const prof = []; let s = 0, s0 = -1e9;
  for (let k = 1; k < V.length; k++) { const [ax, az] = V[k - 1], [bx, bz] = V[k], l = Math.hypot(bx - ax, bz - az); if (l < 1e-6) continue; const dh = hq(bx, bz) - hq(ax, az); L2 += l; s += l; if (dh > 0) Dp += dh;
    const a = atand(Math.abs(dh) / l), v = dh > 0 ? vit(a) : 4.2 * (1 + 0.12 * sstep(0, 15, a)); tps += Math.hypot(l, dh) / Math.max(v, 0.3); if (s - s0 >= 20) { prof.push([Math.round(s), +hq(bx, bz).toFixed(1), Math.round(bx), Math.round(bz)]); s0 = s; } }
  for (let k = 2; k < V.length; k++) { const a = V[k - 2], b = V[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 0.5) p4.push(atand(Math.abs(hq(b[0], b[1]) - hq(a[0], a[1])) / l)); }
  return { longueur_m: Math.round(L2), denivele_positif_m: Math.round(Dp), pente_mediane_deg: pc(p4, 0.5), pente_p90_deg: pc(p4, 0.9), pente_max_deg: pc(p4, 1), part_plus_35deg_pct: +((100 * p4.filter((v) => v > 35).length) / p4.length).toFixed(2), duree_marche_pure_min: +(tps / 60).toFixed(1), profil: prof,
    murs_traverses: V.filter((p) => sdCaps(ZONE_OUVERTE_V4, p[0], p[1]) > 0).length }; }
G.voie = { avant: mesureVoie(VOIE1, hq1), apres: mesureVoie(VOIE, hq4), cibles: 'longueur 3,8 à 4,5 km ; marche pure 25 à 30 min (≈ 27) ; pente médiane 14 à 20° ; max 35°', erreur: ERREUR_VOIE, boucles_retirees: BOUCLES };
G.voie.avant.murs_traverses = VOIE1.filter((p) => sdCaps(P.ZONE_OUVERTE, p[0], p[1]) > 0).length;
{ const a = G.voie.apres; a.tenu = a.longueur_m >= 3800 && a.longueur_m <= 4500 && a.pente_mediane_deg >= 14 && a.pente_mediane_deg <= 20 && a.pente_max_deg <= 35 && a.duree_marche_pure_min >= 24 && a.duree_marche_pure_min <= 30 && a.murs_traverses === 0; }
// étapes de la voie : abscisse le long du tracé et altitude
{ const cum = [0]; for (let k = 1; k < VOIE.length; k++) cum.push(cum[k - 1] + Math.hypot(VOIE[k][0] - VOIE[k - 1][0], VOIE[k][1] - VOIE[k - 1][1]));
  G.voie.etapes = ETAPES.slice(1).map((e) => { let kb = 0, db = 1e9; VOIE.forEach((p, k) => { const d = Math.hypot(p[0] - e.p[0], p[1] - e.p[1]); if (d < db) { db = d; kb = k; } }); return { nom: e.nom, s_m: Math.round(cum[kb]), altitude_m: +hq4(VOIE[kb][0], VOIE[kb][1]).toFixed(0), x: Math.round(e.p[0]), z: Math.round(e.p[1]) }; }); }
lap('coupes et voie');
// sortie du village vers la Vallée de la Brèche, le col et la crique : chemin à pente plafonnée (A* au pas de 6 m sur tout le relief), avant et après
function sortieCrique(hq, zoneO) { const c = 6, bx0 = -3700, bz0 = -250, mx = Math.ceil((-1000 - bx0) / c), mz = Math.ceil((650 - bz0) / c), N = mx * mz, hg = new Float32Array(N), ok = new Uint8Array(N);
  for (let j = 0; j < mz; j++) for (let i = 0; i < mx; i++) { const x = bx0 + i * c, z = bz0 + j * c, o = j * mx + i; hg[o] = hq(x, z); ok[o] = sdCaps(zoneO, x, z) < -10 && hg[o] > 0.3 ? 1 : 0; }
  const s0 = Math.round((280 - bz0) / c) * mx + Math.round((-1100 - bx0) / c), s1 = Math.round((120 - bz0) / c) * mx + Math.round((-3540 - bx0) / c); ok[s1] = 1;
  const g = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), shut = new Uint8Array(N), heap = [];
  const push = (f, o) => { heap.push([f, o]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
  const tx = -3540, tz = 120, hx = (o) => Math.hypot((o % mx) * c + bx0 - tx, ((o / mx) | 0) * c + bz0 - tz);
  g[s0] = 0; push(hx(s0), s0); const vise = tand(18), plafond = tand(28);
  while (heap.length) { const [, o] = pop(); if (shut[o]) continue; shut[o] = 1; if (o === s1) break; const i = o % mx, j = (o / mx) | 0;
    for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { if (!di && !dj) continue; if (Math.abs(di) === 2 && Math.abs(dj) === 2) continue; const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= mx || jj >= mz) continue; const q = jj * mx + ii; if (shut[q] || !ok[q]) continue;
      const L = Math.hypot(di, dj) * c, sl = Math.abs(hg[q] - hg[o]) / L; if (sl > plafond) continue; const cost = L * (1 + 2 * sl * sl + 400 * Math.max(0, sl - vise) ** 2); if (g[o] + cost < g[q]) { g[q] = g[o] + cost; prev[q] = o; push(g[q] + hx(q), q); } } }
  if (prev[s1] < 0) return { erreur: 'pas de chemin' };
  const pts = []; for (let o = s1; o >= 0; o = prev[o]) pts.push([(o % mx) * c + bx0, ((o / mx) | 0) * c + bz0]); pts.reverse();
  let L = 0, Dp = 0, Dm = 0, hmaxp = -1e9, ic = 0, dmin = 1e9; const pp = []; for (let k = 1; k < pts.length; k++) { const l = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]), dh = hq(...pts[k]) - hq(...pts[k - 1]); L += l; if (dh > 0) Dp += dh; else Dm -= dh; pp.push(atand(Math.abs(dh) / l)); const h = hq(...pts[k]); if (h > hmaxp) hmaxp = h; const dc = Math.hypot(pts[k][0] + 2120, pts[k][1] - 170); if (dc < dmin) { dmin = dc; ic = k; } }
  let Lc = 0; for (let k = 1; k <= ic; k++) Lc += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
  return { de: 'fin du Chemin de la Brèche (-1100, 280)', a: 'Crique du Loup (-3540, 120)', longueur_m: Math.round(L), jusquau_col_m: Math.round(Lc), point_haut_m: Math.round(hmaxp), denivele_positif_m: Math.round(Dp), denivele_negatif_m: Math.round(Dm), pente_mediane_deg: pc(pp, 0.5), pente_p90_deg: pc(pp, 0.9), pente_max_deg: pc(pp, 1), trace: pts.filter((_, k) => k % 3 === 0).map((p) => [p[0], p[1]]) }; }
G.sortie_crique = { avant: sortieCrique(hq1, P.ZONE_OUVERTE), apres: sortieCrique(hq4, ZONE_OUVERTE_V4) };
lap('sortie vers la crique');
// vues : silhouette de l'horizon depuis la place (caps 215 à 305), W2 et la rue marchande ; le Pic doit être la forme la plus haute et la plus pointue
const CAMS = Object.fromEntries((VILLAGE.cameras || []).map((c) => [c.nom || c.id, c]));
function horizon(hq, P0, c0, c1, n) { const out = []; for (let k = 0; k < n; k++) { const cap = c0 + ((c1 - c0) * k) / (n - 1), c = cap * DEG, sx = Math.sin(c), sz = -Math.cos(c); let m = -90, dm = 0;
  for (let d = 30; d < 4500; d += d < 600 ? 4 : d < 2000 ? 6 : 10) { const e = atand((hq(P0.x + sx * d, P0.z + sz * d) - P0.h) / d); if (e > m) { m = e; dm = d; } } out.push([+cap.toFixed(2), +m.toFixed(3), dm]); } return out; }
const PLACE = { x: -400, z: 125, h: 21.85 + 1.2 };
function lecture(Hz, cp) { // le Pic : élévation, marge sur le reste de l'horizon, chute apparente à 3° et 6° de part et d'autre, Dent
  const at = (cap) => { let b = Hz[0]; for (const p of Hz) if (Math.abs(p[0] - cap) < Math.abs(b[0] - cap)) b = p; return b[1]; };
  let top = Hz[0]; for (const p of Hz) if (p[1] > top[1]) top = p; const capPic = cp; let ePic = -90; for (const p of Hz) if (Math.abs(p[0] - capPic) < 1.2 && p[1] > ePic) ePic = p[1];
  let autre = -90, capAutre = 0; for (const p of Hz) if (Math.abs(p[0] - capPic) > 3 && p[1] > autre) { autre = p[1]; capAutre = p[0]; }
  const dent = Math.max(...Hz.filter((p) => Math.abs(p[0] - 280.1) < 1.5).map((p) => p[1]));
  return { pic_elevation_deg: +ePic.toFixed(2), point_le_plus_haut_cap: top[0], point_le_plus_haut_deg: +top[1].toFixed(2), pic_est_le_plus_haut: Math.abs(top[0] - capPic) <= 1.5,
    marge_sur_le_reste_deg: +(ePic - autre).toFixed(2), cap_du_suivant: capAutre, chute_gauche_3deg: +(ePic - at(capPic - 3)).toFixed(2), chute_droite_3deg: +(ePic - at(capPic + 3)).toFixed(2),
    chute_gauche_6deg: +(ePic - at(capPic - 6)).toFixed(2), chute_droite_6deg: +(ePic - at(capPic + 6)).toFixed(2), dent_elevation_deg: +dent.toFixed(2), dent_sous_le_pic_deg: +(ePic - dent).toFixed(2) }; }
const capPic = (Math.atan2(SA.x - PLACE.x, -(SA.z - PLACE.z)) / DEG + 360) % 360;
const HZ = { avant: horizon(hq1, PLACE, 215, 305, 721), apres: horizon(hq4, PLACE, 215, 305, 721) };
G.vue_place = { place: PLACE, cap_pic: +capPic.toFixed(2), avant: lecture(HZ.avant, capPic), apres: lecture(HZ.apres, capPic) };
G.vue_place.tenu = G.vue_place.apres.pic_est_le_plus_haut && G.vue_place.apres.chute_gauche_3deg >= 1.5 && G.vue_place.apres.chute_droite_3deg >= 1.5 && G.vue_place.apres.dent_sous_le_pic_deg >= 1;
// autres points de vue validés (W2, rue marchande, frame-test T1) : élévation de l'horizon dans leur champ, avant et après
const VUES = [{ id: 'W2', x: -430, z: -570, h: 167.75 + 1.6, cap: 178, fov: 60 }, { id: 'V_RueMarchande', x: -359, z: 147, h: 21.03 + 1.6, cap: 280.39, fov: 60 }, { id: 'T1 (frame-test)', x: -144, z: 446, h: null, cap: (Math.atan2(-2300 + 144, -(520 - 446)) / DEG + 360) % 360, fov: 70 }];
G.vues = VUES.map((v) => { const P0 = { x: v.x, z: v.z, h: v.h ?? hq1(v.x, v.z) + 1.6 }, a = horizon(hq1, P0, v.cap - v.fov / 2, v.cap + v.fov / 2, 241), b = horizon(hq4, P0, v.cap - v.fov / 2, v.cap + v.fov / 2, 241); let dmax = 0, cmax = 0; a.forEach((p, k) => { const d = b[k][1] - p[1]; if (Math.abs(d) > Math.abs(dmax)) { dmax = d; cmax = p[0]; } });
  return { id: v.id, cap: +v.cap.toFixed(1), champ_deg: v.fov, ecart_max_horizon_deg: +dmax.toFixed(2), au_cap: cmax, horizon_avant: a.filter((_, k) => k % 2 === 0).map((p) => [p[0], p[1]]), horizon_apres: b.filter((_, k) => k % 2 === 0).map((p) => [p[0], p[1]]) }; });
lap('vues');
// faces raides vues du village : cases à plus de 50° visibles depuis la place, regroupées par orientation (±20°) ; largeur vue = étendue perpendiculaire à la visée
function faces(HGf, hq) { const PL = PLACE, vis = new Uint8Array(NL), asp = new Float32Array(NL).fill(NaN);
  for (let j = 1; j < nz - 1; j += 1) for (let i = 1; i < nx - 1; i += 1) { const o = j * nx + i, x = gx(i), z = gz(j); if (Math.hypot(x - SA.x, z - SA.z) > 1700) continue; const q = glob(i, j), gxx = (HGf(q + 1) - HGf(q - 1)) / 4, gzz = (HGf(q + NV) - HGf(q - NV)) / 4;
    if (atand(Math.hypot(gxx, gzz)) < 50) continue; const vx = PL.x - x, vz = PL.z - z, D = Math.hypot(vx, vz); if ((-gxx * vx - gzz * vz) / D <= 0.15 * Math.hypot(gxx, gzz)) continue; // la face doit regarder vers la place
    const h = HGf(q), eh = (h - PL.h) / D; let cache = false; for (let t = 0.04; t < 0.995; t += 6 / D) { const xx = x + vx * t, zz = z + vz * t, d2 = D * (1 - t); if (hq(xx, zz) - PL.h > eh * d2 + 1.5) { cache = true; break; } } if (cache) continue;
    vis[o] = 1; asp[o] = Math.atan2(-gxx, -gzz); }
  const lab = new Int32Array(NL).fill(-1), res = []; let id = 0;
  for (let o0 = 0; o0 < NL; o0++) { if (!vis[o0] || lab[o0] >= 0) continue; const pile = [o0]; lab[o0] = id; const memb = []; const a0 = asp[o0];
    while (pile.length) { const o = pile.pop(); memb.push(o); const i = o % nx, j = (o / nx) | 0; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue; const q = jj * nx + ii; if (!vis[q] || lab[q] >= 0) continue; let da = Math.abs(asp[q] - a0); if (da > Math.PI) da = 2 * Math.PI - da; if (da > 20 * DEG) continue; lab[q] = id; pile.push(q); } }
    let cx = 0, cz = 0; for (const o of memb) { cx += gx(o % nx); cz += gz((o / nx) | 0); } cx /= memb.length; cz /= memb.length; const vx = cx - PL.x, vz = cz - PL.z, D = Math.hypot(vx, vz), px = -vz / D, pz = vx / D;
    let mn = 1e9, mxx = -1e9; for (const o of memb) { const t = (gx(o % nx) - PL.x) * px + (gz((o / nx) | 0) - PL.z) * pz; if (t < mn) mn = t; if (t > mxx) mxx = t; }
    res.push({ largeur_vue_m: Math.round(mxx - mn), surface_m2: memb.length * 4, centre: [Math.round(cx), Math.round(cz)], distance_m: Math.round(D) }); id++; }
  res.sort((a, b) => b.largeur_vue_m - a.largeur_vue_m); return res.slice(0, 6); }
G.faces_vues_du_village = { avant: faces(HG1, hq1), apres: faces(HG4, hq4), regle: 'aucune face continue (pente > 50°, même orientation à ±20°, visible depuis la place) de plus de 150 m de large vue' };
G.faces_vues_du_village.tenu = !G.faces_vues_du_village.apres.length || G.faces_vues_du_village.apres[0].largeur_vue_m <= 150;
lap('faces vues du village');

// ================================================================ données du plan (pour les images)
const r1 = (p) => p.map((v) => +(+v).toFixed(1));
const D = {
  genere: 'node unreal/relief/aurore_v4_plan.mjs', date: '2026-12-05', zone_v4: ZONE4, rampe_m: RAMPE, garde: GARDE.map((g) => ({ nom: g.nom, disque: g.disque, poly: g.poly })),
  sommets: SOMMETS, aretes: TRACES.aretes, eperons: TRACES.eperons,
  vallees: VALLEES.map((v) => ({ nom: v.nom, id: v.id, pts: v.c.filter((_, i) => i % 2 === 0).map((p) => r1([p[0], p[1], p[2]])) })),
  vallees_avant: P.VALLEES.filter((v) => /Brèche|Clarines|Vallon/.test(v.nom)).map((v) => ({ nom: v.nom, pts: v.pts })),
  riviere_avant: P.RIVIERES.find((r) => r.id === 'clarines').pts.slice(0, 6).map((p) => [p[0], p[1], p[2]]),
  glacier: GLACIER, glacier_avant: [[-2470, 625, 1105, 40], [-2540, 690, 1030, 65], [-2625, 765, 935, 90], [-2710, 835, 845, 100], [-2800, 910, 750, 100], [-2905, 970, 652, 90]],
  lacs: LACS.map((l) => ({ ...l })), bancs: BANCS.map((b) => ({ nom: b.nom, etage: b.etage, x: b.x, z: +b.z.toFixed(0), h: b.h, a: b.a, b: b.b, ang: b.ang, role: b.role, altitude_finale_m: +hq4(b.x, b.z).toFixed(1) })),
  lieux_fixes: LIEUX_FIXES.map((r) => ({ nom: r.nom, x: r.x, z: r.z, altitude_m: +hq4(r.x, r.z).toFixed(1), role: r.role })),
  voie_apres: VOIE.filter((_, i) => i % 2 === 0).map((p) => [+p[0].toFixed(1), +p[1].toFixed(1)]), voie_avant: VOIE1.filter((_, i) => i % 2 === 0).map((p) => [+p[0].toFixed(1), +p[1].toFixed(1)]),
  lieux_avant: CTRL1.lore.lieux, zone_ouverte_avant: P.ZONE_OUVERTE, zone_ouverte_apres: ZONE_OUVERTE_V4, destinations: P.DESTINATIONS,
  coupes: COUPES.map((c) => ({ etage: c.etage, x: c.x, z0: c.z0, pas: 4, avant: c.avant, apres: c.apres, crete: c.crete, nord: c.nord, sud: c.sud })),
  horizon_place: { avant: HZ.avant.map((p) => [p[0], p[1]]), apres: HZ.apres.map((p) => [p[0], p[1]]) }, cap_pic: capPic, etages: ETAGES,
};
G.duree_s = (Date.now() - t0) / 1000;
writeFileSync(path.join(DOC, 'plan_v4.json'), JSON.stringify(D));
writeFileSync(path.join(DOC, 'gates_v4.json'), JSON.stringify(G, null, 1));
const court = JSON.parse(JSON.stringify(G)); for (const k of ['avant', 'apres']) { delete court.voie[k].profil; delete court.sortie_crique[k].trace; } court.vues = court.vues.map((v) => ({ id: v.id, ecart_max_horizon_deg: v.ecart_max_horizon_deg, au_cap: v.au_cap }));
console.log(JSON.stringify(court, null, 0));
lap('fini');
