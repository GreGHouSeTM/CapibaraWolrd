// U2.1, passe P0 : plan du blockout de Capyville, calculé hors de l'éditeur (reproductible, aucune retouche du relief livré).
// Entrées : src/world/zones.ts (plan masse du jeu, lu tel quel) + corrections du §2.2 de docs/taches/U2-capyville.md ;
//           CapyWorld-UE/Sources/relief/hauteur.r16 (relief livré figé, h = v × 0,016 − 60).
// Sorties :
//   unreal/donnees/capyville_blockout.json        tout ce que pose 23_blockout_capyville.py et 24_eau_capyville.py (altitudes absolues, m)
//   CapyWorld-UE/Sources/capyville/relief_u2.png  calque d'édition « Capyville_Relief » (4065², RGBA8 : hauteur sur R<<8|G,
//                                                  32768 = aucun changement ; 1 unité = 1,6 cm), importé par 22_relief_capyville.py
//   CapyWorld-UE/Sources/capyville/relief_u2_info.json  contrôles (pentes, emprise, écarts)
// Repère du jeu : x est, z sud, m. Unreal : X = x × 100, Y = z × 100, Z = h × 100. Cap (0 = nord, horaire) → lacet Unreal = cap − 90.
// Usage : node unreal/relief/capyville_u2.mjs
import { DEPOT } from './charger_jeu.mjs';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import zlib from 'node:zlib';
import path from 'node:path';

const Z = await import(pathToFileURL(path.join(DEPOT, 'src/world/zones.ts')).href);
const UE = 'C:/Users/greg7/Documents/CLAUDE/CapyWorld-UE';
const OUT_PNG = path.join(UE, 'Sources/capyville');
mkdirSync(OUT_PNG, { recursive: true });
mkdirSync(path.join(DEPOT, 'unreal/donnees'), { recursive: true });

// ------------------------------------------------------------------ relief livré
const NV = 4065, ORG = -4064, PAS = 2;
const r16 = new Uint16Array(readFileSync(path.join(UE, 'Sources/relief/hauteur.r16')).buffer.slice(0));
const B = (i, j) => r16[j * NV + i] * 0.016 - 60;
const EMPRISE = 318; // m : aucun sommet modifié au-delà (plaine plate r ≤ 320 de la fiche, §2.6)
const W0 = 2032 - 165, W1 = 2032 + 165; // fenêtre de calcul (± 330 m)
const WN = W1 - W0 + 1;
const H = new Float64Array(WN * WN); // relief visé dans la fenêtre
for (let j = W0; j <= W1; j++) for (let i = W0; i <= W1; i++) H[(j - W0) * WN + (i - W0)] = B(i, j);
const X = (i) => ORG + PAS * i;
const pourChaque = (fn) => { for (let j = W0; j <= W1; j++) for (let i = W0; i <= W1; i++) { const x = X(i), z = X(j); if (Math.hypot(x, z) > EMPRISE) continue; const k = (j - W0) * WN + (i - W0); const v = fn(x, z, H[k], B(i, j)); if (v !== undefined) H[k] = v; } };
// relief final (bilinéaire) : base partout, H dans la fenêtre
function hf(x, z) {
  const fi = (x - ORG) / PAS, fj = (z - ORG) / PAS, i = Math.floor(fi), j = Math.floor(fj), a = fi - i, b = fj - j;
  const g = (ii, jj) => (ii >= W0 && ii <= W1 && jj >= W0 && jj <= W1) ? H[(jj - W0) * WN + (ii - W0)] : B(ii, jj);
  return (1 - a) * (1 - b) * g(i, j) + a * (1 - b) * g(i + 1, j) + (1 - a) * b * g(i, j + 1) + a * b * g(i + 1, j + 1);
}
const hb = (x, z) => { const fi = (x - ORG) / PAS, fj = (z - ORG) / PAS, i = Math.floor(fi), j = Math.floor(fj), a = fi - i, b = fj - j; return (1 - a) * (1 - b) * B(i, j) + a * (1 - b) * B(i + 1, j) + (1 - a) * b * B(i, j + 1) + a * b * B(i + 1, j + 1); };

// ------------------------------------------------------------------ outils géométriques
const r2 = (v) => Math.round(v * 100) / 100;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sstep = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
function polyInfo(pts) { const s = [0]; for (let k = 1; k < pts.length; k++) s.push(s[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])); return s; }
function proj(pts, S, x, z) { // distance, abscisse, côté (+ à gauche du sens de parcours)
  let best = { d: Infinity, s: 0, k: 0, side: 1 };
  for (let k = 0; k < pts.length - 1; k++) {
    const [ax, az] = pts[k], [bx, bz] = pts[k + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
    if (d < best.d) best = { d, s: S[k] + t * Math.sqrt(l2), k, side: (dx * (z - az) - dz * (x - ax)) > 0 ? -1 : 1 };
  }
  return best;
}
function at(pts, S, s) { s = clamp(s, 0, S[S.length - 1]); let k = 0; while (k < pts.length - 2 && S[k + 1] < s) k++; const t = (s - S[k]) / (S[k + 1] - S[k] || 1); const [ax, az] = pts[k], [bx, bz] = pts[k + 1]; const l = Math.hypot(bx - ax, bz - az) || 1; return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, dx: (bx - ax) / l, dz: (bz - az) / l }; }
const capVers = (x0, z0, x1, z1) => (Math.atan2(x1 - x0, -(z1 - z0)) * 180 / Math.PI + 360) % 360;
const lacetUE = (cap) => r2(((cap - 90 + 540) % 360) - 180);

// ------------------------------------------------------------------ 1. butte sacrée (D1) : pagode au sommet (36), terrasse du sanctuaire (24)
const SOMMET = { x: -42, z: -116, r: 12, h: 36 };
const TERRASSE = { x0: -43, x1: -17, z0: -102, z1: -74, h: 24 }; // 26 × 28 (fiche : 26 × 20, prolongée de 8 m au nord pour porter le honden de zones.ts)
function colline(x, z) {
  const d = Math.hypot(x - SOMMET.x, z - SOMMET.z);
  if (d <= SOMMET.r) return SOMMET.h;
  const s = (d - SOMMET.r) / 48, f = s >= 1 ? 0 : (1 - s) * (1 - s);
  // falaise de 8 m au nord-ouest : profil raide dans le secteur NO (cap 315 ± 50°)
  const ux = (x - SOMMET.x) / d, uz = (z - SOMMET.z) / d, c = (ux * -0.7071 + uz * -0.7071);
  const wNO = sstep((c - Math.cos(55 * Math.PI / 180)) / 0.25);
  const fno = d <= 15 ? lerp(1, 0.556, (d - 12) / 3) : (d - 15 >= 35 ? 0 : 0.556 * Math.pow(1 - (d - 15) / 35, 2));
  return 18 + 18 * lerp(f, fno, wNO);
}
const dansRect = (x, z, R, m = 0) => x >= R.x0 - m && x <= R.x1 + m && z >= R.z0 - m && z <= R.z1 + m;
const horsRect = (x, z, R) => Math.hypot(Math.max(R.x0 - x, 0, x - R.x1), Math.max(R.z0 - z, 0, z - R.z1));
pourChaque((x, z, h) => {
  let t = Math.max(h, colline(x, z));
  if (dansRect(x, z, TERRASSE)) t = TERRASSE.h; // plate-forme, coupée dans la colline au nord (mur ishigaki de soutènement)
  else { const e = horsRect(x, z, TERRASSE); if (e <= 8) t = Math.max(t, e <= 1 ? 21 : lerp(21, h, (e - 1) / 7)); } // pied du mur de 3 m
  return t;
});

// ------------------------------------------------------------------ 2. escaliers (marche 0,15, giron 0,30, palier de 1,2 m toutes les 12 marches)
function escalier(id, nom, haut, dir, largeur, hBas, hHaut, couloir = true) {
  const R = hHaut - hBas, n = Math.ceil(R / 0.15 - 1e-6), contre = R / n, paliers = Math.floor((n - 1) / 12);
  const L = n * 0.30 + paliers * 1.2, l = Math.hypot(dir[0], dir[1]), ux = dir[0] / l, uz = dir[1] / l;
  const bas = [haut[0] - ux * L, haut[1] - uz * L];
  const marches = []; let s = 0;
  for (let k = 1; k <= n; k++) {
    const g = (k % 12 === 0 && k < n) ? 0.30 + 1.2 : 0.30; // la 12e marche porte le palier
    marches.push({ s0: s, s1: s + g, h: r2(hBas + k * contre) }); s += g;
  }
  return { id, nom, haut, bas: bas.map(r2), dir: [ux, uz], largeur, hBas: r2(hBas), hHaut: r2(hHaut), n, contremarche: r2(contre), giron: 0.30, longueur: r2(L), marches, couloir };
}
const ESC = [];
// S1 : escalier du sandō, du pied de la butte (18) à la terrasse (24)
ESC.push(escalier('sando', 'Escalier du sandō', [-27.3, -74.0], [-4.9, -14.8], 3.5, 18.0, 24.0));
// S2 : escalier aux mille torii, de la terrasse (24) au sommet de la pagode (36), plein nord le long du flanc ouest
ESC.push(escalier('mille-torii', 'Escalier aux mille torii', [-47.0, -107.2], [0, -1], 2.6, 24.0, 36.0));
// S3 : descente dans la fosse du yubatake (2 m)
ESC.push(escalier('yubatake', 'Descente du yubatake', [45.0, -32.0], [0, 1], 1.4, 16.0, 18.0));
// S4 : entrée du rotenburo (plancher 18,0 → banquette immergée 16,95)
ESC.push(escalier('rotenburo', 'Entrée du bain (banquette)', [51.2, 70.0], [-1, 0], 1.4, 16.95, 18.0));
// couloir des escaliers : sol abaissé sous les marches (les marches sont des blocs pleins posés jusqu'au sol)
for (const e of ESC) {
  if (!e.couloir) continue;
  const P = [e.bas, e.haut], S = polyInfo(P);
  pourChaque((x, z, h) => { const p = proj(P, S, x, z); if (p.d > e.largeur / 2 + 1.0 || p.s <= 0.01 || p.s >= e.longueur - 0.01) return; const hs = hBasEsc(e, p.s); return Math.min(h, hs - 0.1); });
}
function hBasEsc(e, s) { let h = e.hBas; for (const m of e.marches) if (s >= m.s0) h = m.h; return h; }

// ------------------------------------------------------------------ 3. yubatake (fosse de 2 m), Source-Mère, rotenburo
const YUB = { x0: 29, x1: 47, z0: -40, z1: -32, sol: 16.0 };
pourChaque((x, z, h) => dansRect(x, z, YUB, -0.3) ? Math.min(h, YUB.sol) : undefined);
const SOURCE_MERE = { x: 30, z: -44, r: 1.6, eau: 17.9, fond: 17.3 };
pourChaque((x, z, h) => Math.hypot(x - SOURCE_MERE.x, z - SOURCE_MERE.z) <= SOURCE_MERE.r ? Math.min(h, SOURCE_MERE.fond) : undefined);
const ROT = { x: 60, z: 70, r: 9, eau: 17.4, plancher: 18.0, banquette: 16.95, fosse: 16.65 };
pourChaque((x, z, h) => Math.hypot(x - ROT.x, z - ROT.z) <= ROT.r - 0.4 ? Math.min(h, ROT.fosse) : undefined);

// ------------------------------------------------------------------ 4. étang aux koï (cuvette) et sa perte
const ETANG = { x: -120, z: 90, rx: 40, rz: 28, eau: 12.5, fond: 10.5, ilot: { x: -138, z: 78, r: 5, h: 13.3 } };
const PERTE = { x: -150, z: 100, r: 3.0, fond: 8.0 }; // fiche (−158, 104) : ramenée de 9 m vers le centre pour être sous la surface, loin du sentier de rive
pourChaque((x, z, h, b) => {
  const dx = x - ETANG.x, dz = z - ETANG.z, q = Math.hypot(dx / ETANG.rx, dz / ETANG.rz);
  const rLoc = 1 / Math.hypot(Math.cos(Math.atan2(dz, dx)) / ETANG.rx, Math.sin(Math.atan2(dz, dx)) / ETANG.rz);
  let t;
  if (q <= 0.75) t = ETANG.fond;
  else if (q <= 1) t = lerp(ETANG.fond, ETANG.eau + 0.25, (q - 0.75) / 0.25); // ligne d'eau vers q = 0,97 : le sentier de rive (q ≈ 1) reste au sec
  else {
    const e = (q - 1) * rLoc, est = sstep((dx / Math.hypot(dx, dz) - 0.45) / 0.3); // escarpement à l'est (5,5 m)
    const largeur = lerp(22, 4, est);
    if (e >= largeur) return undefined;
    t = lerp(ETANG.eau + 0.25, b, e / largeur); // pente constante : 5,3 m sur 22 m (24 %) côtés doux, escarpement à l'est
  }
  const di = Math.hypot(x - ETANG.ilot.x, z - ETANG.ilot.z);
  if (di <= ETANG.ilot.r) t = Math.max(t, ETANG.ilot.h); else if (di <= ETANG.ilot.r + 5) t = Math.max(t, lerp(ETANG.ilot.h, ETANG.fond, (di - ETANG.ilot.r) / 5));
  const dp = Math.hypot(x - PERTE.x, z - PERTE.z);
  if (dp <= PERTE.r) t = Math.min(t, lerp(PERTE.fond, ETANG.fond, dp / PERTE.r));
  return Math.min(h, t);
});

// ------------------------------------------------------------------ 5. torrent Yuzawa (§2.5) : niveaux, largeurs, lit creusé dans l'emprise seulement
// [x, z, niveau (null = interpolé), largeur, profondeur, genre]
const T_DEF = [
  [365, -505, null, 2.5, 0.3, 'flanc'], [335, -462, null, 3, 0.3, 'flanc'], [300, -420, null, 3.5, 0.35, 'flanc'], [265, -375, null, 4, 0.4, 'gorge'],
  [230, -330, 17.6, 4.5, 0.45, 'gorge'], [175, -276, null, 5, 0.45, 'plaine'], [118, -222, null, 5.5, 0.45, 'plaine'], [100, -180, null, 5.5, 0.45, 'plaine'],
  [84, -135, null, 6, 0.45, 'plaine'], [70, -102, 16.9, 6, 0.6, 'plaine'], [61, -84, 16.9, 6, 0.7, 'mur'], [61, -74, 16.9, 6, 0.7, 'mur'], [61, -71, 15.3, 6, 0.8, 'mur'],
  [63, -40, null, 6.5, 0.8, 'mur'], [66, 0, null, 6.5, 0.8, 'mur'], [72, 35, null, 7, 0.8, 'mur'], [82, 62, 14.9, 7, 0.8, 'sud'],
  [74, 96, null, 7, 0.8, 'sud'], [45, 124, null, 7, 0.8, 'sud'], [5, 140, null, 7, 0.8, 'sud'], [-45, 138, null, 7.5, 0.8, 'sud'],
  [-80, 122, 14.5, 7.5, 0.8, 'sud'], [-92, 113, 14.5, 8, 0.6, 'cascade'], [-96, 109.5, 12.5, 9, 1.0, 'cascade'], [-104, 103, 12.5, 10, 1.2, 'etang'], [-112, 96, 12.5, 10, 1.2, 'etang'],
];
const TP = T_DEF.map((p) => [p[0], p[1]]), TS = polyInfo(TP);
// niveaux de la fiche interpolés à l'abscisse
const niv = T_DEF.map((p) => p[2]);
for (let k = 0; k < niv.length; k++) if (niv[k] === null) {
  let a = k - 1; while (a >= 0 && T_DEF[a][2] === null) a--; let b = k + 1; while (b < niv.length && T_DEF[b][2] === null) b++;
  if (a >= 0 && b < niv.length) niv[k] = lerp(T_DEF[a][2], T_DEF[b][2], (TS[k] - TS[a]) / (TS[b] - TS[a]));
}
// échantillons tous les 4 m : niveau réel posé (hors emprise : sur le sol, + 0,25 ; dans l'emprise : niveau de la fiche, raccordé sur 30 m)
const T_ECH = [];
const sEntree = (() => { for (let s = 0; s < TS[TS.length - 1]; s += 1) { const p = at(TP, TS, s); if (Math.hypot(p.x, p.z) <= EMPRISE - 4) return s; } return 0; })();
for (let s = 0; s <= TS[TS.length - 1] + 0.01; s += 4) {
  const p = at(TP, TS, s); let k = 0; while (k < TS.length - 2 && TS[k + 1] < s) k++;
  const t = (s - TS[k]) / (TS[k + 1] - TS[k]);
  const w = lerp(T_DEF[k][3], T_DEF[k + 1][3], t), prof = lerp(T_DEF[k][4], T_DEF[k + 1][4], t), genre = t < 0.5 ? T_DEF[k][5] : T_DEF[k + 1][5];
  let sol = -1e9; for (let o = -w / 2 - 1; o <= w / 2 + 1; o += 1) sol = Math.max(sol, hb(p.x - p.dz * o, p.z + p.dx * o));
  const nf = (niv[k] !== null && niv[k + 1] !== null) ? lerp(niv[k], niv[k + 1], t) : null;
  let n, creuse;
  if (s < sEntree || nf === null) { n = sol + 0.25; creuse = false; }
  else { const solE = (() => { const q = at(TP, TS, sEntree); let m = -1e9; for (let o = -3; o <= 3; o++) m = Math.max(m, hb(q.x - q.dz * o, q.z + q.dx * o)); return m + 0.25; })(); n = lerp(solE, nf, sstep((s - sEntree) / 30)); creuse = true; }
  T_ECH.push({ s: r2(s), x: r2(p.x), z: r2(p.z), niveau: r2(n), largeur: r2(w), profondeur: r2(prof), genre, creuse });
}
// lit creusé (dans l'emprise) : rives en murs de pierres sèches au village, berges naturelles ailleurs
const T_MAX = TS[TS.length - 1];
function echAt(s) { const k = clamp(Math.floor(s / 4), 0, T_ECH.length - 2), a = T_ECH[k], b = T_ECH[k + 1], t = clamp((s - a.s) / (b.s - a.s || 1), 0, 1); return { niveau: lerp(a.niveau, b.niveau, t), largeur: lerp(a.largeur, b.largeur, t), profondeur: lerp(a.profondeur, b.profondeur, t), genre: t < 0.5 ? a.genre : b.genre, creuse: a.creuse && b.creuse }; }
pourChaque((x, z, h, b) => {
  const p = proj(TP, TS, x, z); if (p.d > 14) return;
  const e = echAt(p.s); if (!e.creuse) return;
  const demi = e.largeur / 2, fondC = e.niveau - e.profondeur;
  let t;
  if (e.genre === 'mur') { if (p.d > demi - 0.2) return; t = fondC + 0.25 * Math.pow(p.d / demi, 2); }
  else {
    const berge = e.genre === 'sud' ? 11 : 6;
    if (p.d <= demi) t = fondC + 0.3 * Math.pow(p.d / demi, 2);
    else if (p.d <= demi + berge) t = lerp(e.niveau + 0.15, b, sstep((p.d - demi) / berge));
    else return;
  }
  return Math.min(h, t);
});
// fosse de la roue du moulin (roue de poitrine de 5,5 m, axe est-ouest)
const ROUE = { x: 58.8, z: -72, diametre: 5.5, largeur: 1.2, centre: 17.75 }; // bas de la roue à 15,0 (0,3 sous l'eau d'aval 15,3), eau d'amont 16,9 frappe sous l'axe : roue de poitrine basse
pourChaque((x, z, h) => (Math.abs(x - ROUE.x) <= 1.6 && Math.abs(z - ROUE.z) <= 3.4) ? Math.min(h, ROUE.centre - ROUE.diametre / 2 - 0.4) : undefined);

// ------------------------------------------------------------------ 6. contrôles du relief et image du calque
let horsMax = 0, nMod = 0, dMin = 0, dMax = 0;
const png = Buffer.alloc(NV * NV * 4);
for (let j = 0; j < NV; j++) for (let i = 0; i < NV; i++) {
  let v = 32768;
  if (i >= W0 && i <= W1 && j >= W0 && j <= W1) {
    const d = H[(j - W0) * WN + (i - W0)] - B(i, j);
    const q = Math.round(d / 0.016);
    if (q !== 0) {
      if (Math.hypot(X(i), X(j)) > EMPRISE) horsMax = Math.max(horsMax, Math.abs(d));
      v = 32768 + q; nMod++; dMin = Math.min(dMin, q * 0.016); dMax = Math.max(dMax, q * 0.016);
    }
  }
  const o = (j * NV + i) * 4; png[o] = v >> 8; png[o + 1] = v & 255; png[o + 2] = 0; png[o + 3] = 255;
}
function ecrirePng(fichier, w, h, rgba) {
  const brut = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { brut[y * (w * 4 + 1)] = 0; rgba.copy(brut, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  const bloc = (type, data) => { const t = Buffer.from(type, 'ascii'), l = Buffer.alloc(4); l.writeUInt32BE(data.length); const c = Buffer.alloc(4); c.writeUInt32BE(zlib.crc32(Buffer.concat([t, data])) >>> 0); return Buffer.concat([l, t, data, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  writeFileSync(fichier, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ihdr), bloc('IDAT', zlib.deflateSync(brut, { level: 6 })), bloc('IEND', Buffer.alloc(0))]));
}
ecrirePng(path.join(OUT_PNG, 'relief_u2.png'), NV, NV, png);
// points témoins du calque (lus dans l'éditeur après import : pixel attendu)
const temoinsPix = [[-42, -116], [-30, -88], [38, -36], [-120, 90], [0, 0], [66, 0], [400, 0]].map(([x, z]) => { const i = Math.round((x - ORG) / PAS), j = Math.round((z - ORG) / PAS), o = (j * NV + i) * 4; return { x, z, i, j, r: png[o], g: png[o + 1] }; });
// pente maximale là où l'on marche (rues, places : contrôlée plus bas), et sur la butte hors falaise
const pente = (x, z) => { const e = 1; return Math.hypot(hf(x + e, z) - hf(x - e, z), hf(x, z + e) - hf(x, z - e)) / (2 * e); };

// ------------------------------------------------------------------ 7. bâtiments (blockout) : zones.ts, corrigé
const PAS_U2 = new Set(['gassho', 'ferme-kura', 'ferme-grange', 'cabane-the']);
const LOT_A = new Set(['e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7', 'e8', 'w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8', 'y1', 'y2', 'v1', 'v2', 'k1', 'chaya', 'sento', 'grand-ryokan', 'ryokan-torrent', 'ryokan-annexe', 'datsuijo', 'rotenburo-toit', 'moulin', 'haiden', 'honden', 'temizuya', 'pagode', 'shoro', 'honjin', 'puits', 'ashiyu', 'yatai-1', 'yatai-2', 'yatai-3']);
// noms affichés (étiquettes) : nom du plan, et l'habitant quand la fiche U2 (§5) l'a casté
const NOMS = {
  k1: 'Maison de Momo (gardienne des sources)', moulin: 'Moulin de Tanzō', e1: 'Confiserie de Fumi (manjū)', n9: 'Maison de Gorō (veilleur)',
  p3: 'Maison de Nina (pêcheuse)', n1: 'Chapellerie de Basile', honjin: 'Maison de Mamie Capy', w1: 'Maison de Capy (départ)',
  sento: 'Bains publics de la Croisée (sentō)', 'grand-ryokan': 'Grand Ryokan Yuzu-no-Yado', 'rotenburo-toit': 'Auvent du rotenburo',
  datsuijo: 'Vestiaire des bains', ashiyu: 'Bain de pieds (ashiyu)', puits: 'Puits des Fondateurs', pagode: 'Pagode aux cinq toits',
  shoro: 'Pavillon de la cloche (shōrō)', haiden: 'Oratoire (haiden)', honden: 'Sanctuaire principal (honden)', temizuya: 'Fontaine aux ablutions',
  chashitsu: "Maison de thé de l'étang", belvedere: 'Pavillon du Belvédère', chaya: 'Maison de thé du Cerisier',
};
const typeNom = { machiya: 'Machiya', minka: 'Minka', ryokan: 'Ryokan', sento: 'Sento', chaya: 'Chaya', honjin: 'Honjin', kura: 'Kura', haiden: 'Haiden', honden: 'Honden', temizuya: 'Temizuya', shoro: 'Shoro', pagode: 'Pagode', moulin: 'Moulin', azumaya: 'Pavillon', chashitsu: 'Chashitsu', ashiyu: 'Ashiyu', puits: 'Puits', datsuijo: 'Datsuijo', yatai: 'Yatai' };
const pascal = (s) => s.split(/[-_ ]/).map((m) => m.charAt(0).toUpperCase() + m.slice(1)).join('');
// hauteur des murs (du sol au bas du toit, soubassement de 0,45 compris) et forme du toit
function murs(b) {
  const f = b.floors;
  switch (b.type) {
    case 'machiya': return f === 1 ? 3.6 : 6.0;
    case 'minka': return f === 1 ? 3.4 : 5.8;
    case 'ryokan': return f === 3 ? 9.2 : 6.4;
    case 'kura': return 6.2;
    case 'sento': return 5.0;
    case 'chaya': case 'honjin': return 6.0;
    case 'haiden': case 'honden': return 4.5;
    case 'moulin': return 4.2;
    case 'chashitsu': return 3.0;
    case 'datsuijo': return 2.9;
    default: return 3.0;
  }
}
const TOIT = { kirizuma: 'pignon', karahafu: 'pignon', irimoya: 'croupe', yosemune: 'croupe', kayabuki: 'chaume', pagode: 'pagode', auvent: 'auvent' };
const OUV = [];
for (const b0 of Z.BUILDINGS) {
  if (PAS_U2.has(b0.id)) continue;
  const b = { ...b0 };
  if (b.id === 'belvedere') { b.x = -430; b.z = -570; b.yaw = Math.atan2(Math.sin(143 * Math.PI / 180), -Math.cos(143 * Math.PI / 180)); }
  const th = b.yaw, ux = Math.cos(th), uz = -Math.sin(th), vx = Math.sin(th), vz = Math.cos(th); // u = largeur, v = profondeur (façade vers +v)
  const coins = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, c]) => [b.x + ux * a * b.w / 2 + vx * c * b.d / 2, b.z + uz * a * b.w / 2 + vz * c * b.d / 2]);
  const sols = [...coins, [b.x, b.z]].map(([x, z]) => hf(x, z));
  const solMin = Math.min(...sols), solMax = Math.max(...sols);
  const genre = ['azumaya', 'shoro', 'temizuya', 'puits', 'yatai', 'ashiyu'].includes(b.type) ? 'ouvert' : 'plein';
  OUV.push({
    id: b.id, acteur: 'BO_' + (typeNom[b.type] || pascal(b.type)) + (['machiya', 'minka', 'kura'].includes(b.type) || b.id.startsWith('yatai') ? '_' + pascal(b.id) : (b.type === pascal(b.id).toLowerCase() ? '' : '_' + pascal(b.id))),
    nom: NOMS[b.id] || b.name, type: b.type, lot: b.id === 'belvedere' || !LOT_A.has(b.id) ? 'B' : 'A', quartier: b.quarter,
    x: r2(b.x), z: r2(b.z), w: b.w, d: b.d, lacet: r2(-th * 180 / Math.PI), etages: b.floors, toit: TOIT[b.roof] || 'pignon', genre,
    sol: r2(solMin), solMax: r2(solMax), murs: murs(b), ecartSol: r2(solMax - solMin),
  });
}
// la pagode : 5 étages, 27 m (repère n° 1) ; la cheminée du sentō (14 m)
const sentoC = { x: 46, z: 7 };

// ------------------------------------------------------------------ 8. rues, places, chemins (dalles visuelles sans collision ; on marche sur le sol)
const RUES_ID = ['grand-rue', 'rue-col', 'rue-levant', 'rue-yuzus', 'rue-etang', 'rue-cedres', 'rue-bains', 'quai-ryokan', 'ruelle-vapeur', 'ruelle-lanternes', 'chemin-moulin', 'rive-moulin', 'tour-etang', 'raccord-sud'];
// ruelle des Lanternes arrêtée en haut de l'escarpement de l'étang ; tour de l'étang sans ses 2 derniers points (dans l'eau de la nouvelle cuvette)
const TRONQUE = { 'ruelle-lanternes': (p) => [...p.slice(0, 3), [-72, 100]], 'tour-etang': (p) => p.slice(0, 7) };
const RUES = Z.PATHS.filter((p) => RUES_ID.includes(p.id)).map((p) => ({ id: p.id, nom: p.id === 'raccord-sud' ? 'Chemin du Sud (vers le Japon)' : p.name, largeur: p.width, pts: TRONQUE[p.id] ? TRONQUE[p.id](p.pts) : p.pts, genre: p.kind }));
RUES.push({ id: 'sando', nom: 'Allée du sanctuaire (sandō)', largeur: 3.5, pts: [[-16, -22], [-20, -36], [-22, -50], ESC[0].bas], genre: 'sando' });
const PONTS_DEF = Z.BRIDGES.filter((p) => p.id !== 'brumes');
const pontCouloir = (x, z, marge) => PONTS_DEF.some((p) => { const P = [p.a, p.b]; const q = proj(P, polyInfo(P), x, z); return q.d < p.width / 2 + marge && q.s > -0.5; });
const DALLES = [];
for (const r of RUES) {
  const S = polyInfo(r.pts), L = S[S.length - 1], n = Math.max(1, Math.round(L / 4));
  for (let k = 0; k < n; k++) {
    const s0 = (k / n) * L, s1 = ((k + 1) / n) * L, a = at(r.pts, S, s0), b = at(r.pts, S, s1), mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
    const pt = proj(TP, TS, mx, mz), e = echAt(pt.s);
    if (pt.d < e.largeur / 2 + 1.2 || pontCouloir(mx, mz, 0.5)) continue; // pas de dalle au-dessus du torrent ni sous un pont
    if (Math.hypot(mx - ROT.x, mz - ROT.z) < ROT.r + 0.3) continue;
    DALLES.push({ rue: r.id, x0: r2(a.x), z0: r2(a.z), h0: r2(hf(a.x, a.z) + 0.03), x1: r2(b.x), z1: r2(b.z), h1: r2(hf(b.x, b.z) + 0.03), largeur: r.largeur });
  }
}
const PLACE = { x: 0, z: 0, demiX: 28, demiZ: 22, pan: 8, h: r2(hf(0, 0) + 0.03) };

// ------------------------------------------------------------------ 9. ponts (tablier praticable, garde-corps à 0,60)
const PONTS = PONTS_DEF.map((p0) => {
  const p = { ...p0, a: [...p0.a], b: [...p0.b] };
  if (['levant', 'vapeur', 'fuji', 'lanternes', 'bain'].includes(p.id)) { // culées posées en haut des berges (sol ≥ 17,8)
    const L = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]), ux = (p.b[0] - p.a[0]) / L, uz = (p.b[1] - p.a[1]) / L;
    for (let k = 0; k < 16 && hf(p.a[0], p.a[1]) < 17.8; k++) { p.a[0] -= ux * 0.5; p.a[1] -= uz * 0.5; }
    for (let k = 0; k < 16 && hf(p.b[0], p.b[1]) < 17.8; k++) { p.b[0] += ux * 0.5; p.b[1] += uz * 0.5; }
    p.a = p.a.map(r2); p.b = p.b.map(r2);
  }
  const ha = hf(p.a[0], p.a[1]), hbb = hf(p.b[0], p.b[1]);
  let tab;
  if (p.type === 'gue-pierres') tab = { genre: 'gue' };
  else if (p.type === 'dalle-pierre') tab = { genre: 'dalle' };
  else tab = { genre: 'tablier' };
  return { id: p.id, acteur: 'BO_Pont_' + pascal(p.id), nom: p.name, type: p.type, a: p.a, b: p.b, ha: r2(ha + 0.05), hb: r2(hbb + 0.05), largeur: p.width, fleche: p.arch, ...tab, lot: ['levant', 'vapeur', 'fuji', 'lanternes', 'bain'].includes(p.id) ? 'A' : 'B' };
});
// niveau d'eau sous les gués (pierres à + 0,15)
for (const p of PONTS) if (p.genre !== 'tablier') { const m = [(p.a[0] + p.b[0]) / 2, (p.a[1] + p.b[1]) / 2]; const e = echAt(proj(TP, TS, m[0], m[1]).s); p.eau = r2(e.niveau); if (p.id === 'saut') p.eau = 14.6; }
// gué : pierres prolongées jusqu'aux rives sèches, posées serrées (vide ≤ 0,25 m < diamètre du capybara : on ne tombe pas entre deux)
for (const p of PONTS) if (p.genre === 'gue') {
  const L0 = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]), ux = (p.b[0] - p.a[0]) / L0, uz = (p.b[1] - p.a[1]) / L0;
  for (let k = 0; k < 30 && hf(p.a[0], p.a[1]) < p.eau + 0.15; k++) { p.a[0] -= ux * 0.5; p.a[1] -= uz * 0.5; }
  for (let k = 0; k < 30 && hf(p.b[0], p.b[1]) < p.eau + 0.15; k++) { p.b[0] += ux * 0.5; p.b[1] += uz * 0.5; }
  p.a = p.a.map(r2); p.b = p.b.map(r2); p.ha = r2(hf(p.a[0], p.a[1])); p.hb = r2(hf(p.b[0], p.b[1]));
  const L = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]), n = Math.ceil(L / 1.4);
  p.pierres = Array.from({ length: n }, (_, k) => { const t = (k + 0.5) / n; return [r2(p.a[0] + (p.b[0] - p.a[0]) * t), r2(p.a[1] + (p.b[1] - p.a[1]) * t)]; });
  p.pas_pierres = r2(L / n);
}

// ------------------------------------------------------------------ 10. murs du torrent (pierres sèches) avec ouvertures aux ponts et aux escaliers d'eau
// escaliers d'eau : du quai (18) au lit, le long du mur ouest, vers l'aval
const ESC_EAU = [];
for (const [sx, nom] of [[proj(TP, TS, 63, -30).s + 14, "Escalier d'eau du Levant"], [proj(TP, TS, 70, 30).s - 16, "Escalier d'eau de la Vapeur"]]) {
  const a = at(TP, TS, sx), e = echAt(sx), d = e.largeur / 2 - 0.75; // côté gauche du sens de parcours = ouest ici
  const nx = a.dz, nz = -a.dx; // normale gauche (sens aval)
  const quai = hf(a.x + nx * (e.largeur / 2 + 1.5), a.z + nz * (e.largeur / 2 + 1.5));
  const es = escalier('eau-' + ESC_EAU.length, nom, [r2(a.x + nx * d), r2(a.z + nz * d)], [-a.dx, -a.dz], 1.3, r2(e.niveau - e.profondeur + 0.15), r2(quai), false);
  es.s_torrent = r2(sx); es.sortie = [r2(a.x + nx * (e.largeur / 2 + 2.0)), r2(a.z + nz * (e.largeur / 2 + 2.0))]; ESC_EAU.push(es);
}
const MURS = [];
for (const cote of [1, -1]) {
  let cur = null;
  for (let s = 0; s <= T_MAX; s += 1) {
    const e = echAt(s), a = at(TP, TS, s);
    const ok = e.genre === 'mur' && e.creuse;
    const off = e.largeur / 2 + 0.4, x = a.x + a.dz * off * cote, z = a.z - a.dx * off * cote;
    let trou = pontCouloir(x, z, 0.3);
    for (const es of ESC_EAU) if (Math.abs(s - es.s_torrent) < 1.2 && cote === 1) trou = true; // ouverture du parapet en haut de l'escalier (côté quai)
    if (ok && !trou) { if (!cur) cur = { pts: [] }; cur.pts.push([r2(x), r2(z), r2(e.niveau - e.profondeur - 0.3)]); }
    else if (cur) { if (cur.pts.length > 1) MURS.push(cur); cur = null; }
  }
  if (cur && cur.pts.length > 1) MURS.push(cur);
}
const MUR_SEG = [];
for (const m of MURS) for (let k = 0; k < m.pts.length - 1; k += 3) {
  const a = m.pts[k], b = m.pts[Math.min(k + 3, m.pts.length - 1)];
  MUR_SEG.push({ x0: a[0], z0: a[1], x1: b[0], z1: b[1], bas: Math.min(a[2], b[2]), haut: r2(Math.max(hf(a[0], a[1]), hf(b[0], b[1]), 18.0) + 0.55), epaisseur: 0.8 }); // parapet à 0,55 au-dessus du quai
}

// ------------------------------------------------------------------ 11. portes, repères, eau des sources, vapeur, lanternes, caméras
const PORTES = Z.VILLAGE_GATES.map((g) => ({ nom: g.name, acteur: 'BO_Porte_' + pascal(g.name.replace(/^Porte (du|des|de l’|de la) /, '').replace('Grand Torii', 'GrandTorii').normalize('NFD').replace(/[\u0300-\u036f’']/g, '')), x: g.x, z: g.z, genre: g.gate, sol: r2(hf(g.x, g.z)) }));
// orientation des portes : perpendiculaire à la rue qui y mène
for (const p of PORTES) { let best = null; for (const r of RUES) { const q = proj(r.pts, polyInfo(r.pts), p.x, p.z); if (!best || q.d < best.d) best = { ...q, r }; } const a = at(best.r.pts, polyInfo(best.r.pts), best.s); p.lacet = r2(Math.atan2(a.dz, a.dx) * 180 / Math.PI); p.largeur = best.r.largeur + 1; }
const TORII = [
  { id: 'sando-1', nom: 'Torii du sandō', x: -19, z: -32, h: 6.5 },
  { id: 'sando-2', nom: 'Torii de la terrasse', x: -27.4, z: -75.6, h: 5 },
  { id: 'etang', nom: "Torii de l'îlot", x: -138, z: 78, h: 2.6 },
  { id: 'belvedere', nom: 'Torii du Belvédère', x: -424, z: -563, h: 3 },
].map((t) => { let best = null; for (const r of RUES) { const q = proj(r.pts, polyInfo(r.pts), t.x, t.z); if (!best || q.d < best.d) best = { ...q, r }; } const a = at(best.r.pts, polyInfo(best.r.pts), best.s); return { ...t, sol: r2(hf(t.x, t.z)), lacet: r2(Math.atan2(a.dz, a.dx) * 180 / Math.PI), ecart: r2(t.h * 0.8) }; });
TORII[1].lacet = r2(Math.atan2(ESC[0].dir[1], ESC[0].dir[0]) * 180 / Math.PI); TORII[1].sol = 24.0;
TORII[3].lacet = 53; TORII[3].sol = r2(hf(-424, -563));
// tunnel des mille torii : un portique tous les 1,6 m le long de S2
const TUNNEL = []; { const e = ESC[1]; for (let s = 0.8; s < e.longueur; s += 1.6) { const x = e.bas[0] + e.dir[0] * s, z = e.bas[1] + e.dir[1] * s; let h = e.hBas; for (const m of e.marches) if (s >= m.s0) h = m.h; TUNNEL.push({ x: r2(x), z: r2(z), h: r2(h), sol: r2(hf(x, z)) }); } }
const REPERES = [
  { id: 'cerisier', nom: 'Grand Cerisier (13 m, provisoire)', acteur: 'BO_GrandCerisier', x: -9, z: -7, h: 13, sol: r2(hf(-9, -7)) },
  { id: 'panneau', nom: 'Panneau aux six flèches', acteur: 'BO_PanneauSixFleches', x: -4, z: -2, h: 2.2, sol: r2(hf(-4, -2)) },
  { id: 'cheminee', nom: 'Cheminée du sentō (14 m)', acteur: 'BO_Sento_Cheminee', x: sentoC.x, z: sentoC.z, h: 14, sol: r2(hf(sentoC.x, sentoC.z)) },
  { id: 'source-yuzawa', nom: 'Source du Yuzawa (jizō, vasque)', acteur: 'BO_SourceYuzawa', x: 365, z: -505, h: 1.2, sol: r2(hf(365, -505)) },
  { id: 'cascade-dragon', nom: 'Cascade du Dragon (provisoire)', acteur: 'BO_Repere_CascadeDragon', x: 345, z: -480, h: 0.5, sol: r2(hf(345, -480)) },
  { id: 'cascade-koi', nom: 'Cascade aux Koï', acteur: 'BO_Repere_CascadeKoi', x: -94, z: 111, h: 0.5, sol: 14.6 },
  { id: 'seuil-moulin', nom: 'Seuil du moulin (1,6 m)', acteur: 'BO_Repere_SeuilMoulin', x: 61, z: -73, h: 0.5, sol: 16.9 },
  { id: 'perte', nom: "Perte de l'étang (grille fermée)", acteur: 'BO_PerteEtang', x: PERTE.x, z: PERTE.z, h: 0.4, sol: ETANG.eau },
  { id: 'source-mere', nom: 'Source-Mère (62 °C)', acteur: 'BO_SourceMere', x: SOURCE_MERE.x, z: SOURCE_MERE.z, h: 0.6, sol: r2(hf(SOURCE_MERE.x + 2.2, SOURCE_MERE.z)) },
  { id: 'yubatake', nom: 'Yubatake (champ de vapeur)', acteur: 'BO_Yubatake', x: 38, z: -36, h: 0.55, sol: r2(hf(38, -29)) },
  { id: 'rotenburo', nom: 'Rotenburo (bain de rochers)', acteur: 'BO_Rotenburo', x: ROT.x, z: ROT.z, h: 0.2, sol: ROT.plancher },
  { id: 'terrasse', nom: 'Terrasse du sanctuaire (24 m)', acteur: 'BO_TerrasseSanctuaire', x: -30, z: -80, h: 0.1, sol: 24 },
  { id: 'sommet', nom: 'Butte sacrée, sommet (36 m)', acteur: 'BO_Repere_SommetButte', x: -50, z: -116, h: 0.1, sol: 36 },
  { id: 'etang', nom: 'Étang aux koï', acteur: 'BO_Repere_Etang', x: -118, z: 92, h: 0.5, sol: ETANG.eau },
];
const VAPEURS = [[38, -38, 10], [32, -35, 8], [44, -35, 8], [SOURCE_MERE.x, SOURCE_MERE.z, 6], [60, 70, 9], [55, 66, 6], [22, 2, 4], [46, 7, 0], [82, 0, 5], [46, 44, 5]]
  .map(([x, z, h]) => ({ x, z, h: h || 6, sol: r2(hf(x, z)), haut: h === 0 }));
VAPEURS[7] = { x: sentoC.x, z: sentoC.z, h: 7, sol: r2(hf(sentoC.x, sentoC.z) + 14), fumee: true };
// lanternes provisoires d'U1 (5) replacées + 3 de plus (budget : 8 à ombres) : Grand-Rue, place, Pont des Lanternes
const LANT = [];
{ const r = RUES.find((q) => q.id === 'grand-rue'), S = polyInfo(r.pts); [4, 12, 20, 28, 36, 44].forEach((s, k) => { const a = at(r.pts, S, s), c = k % 2 ? 1 : -1, o = 2.9; const x = a.x + a.dz * o * c, z = a.z - a.dx * o * c; LANT.push({ x: r2(x), z: r2(z), sol: r2(hf(x, z)), versX: r2(-a.dz * c), versZ: r2(a.dx * c) }); }); }
for (const [x, z, vx, vz] of [[57.2, 3.6, 1, 0], [76.3, 8.4, -1, 0]]) LANT.push({ x, z, sol: r2(hf(x, z)), versX: vx, versZ: vz });
// caméras (§2.7 de la fiche) et caméras de preuve ; œil à « oeil » m au-dessus du sol
function cam(id, x, z, oeil, cible, fov = 80) {
  const ze = (cible.sol ?? hf(x, z)) + oeil; const hz = cible.h ?? (hf(cible.x, cible.z) + (cible.dh ?? 1.5));
  const cap = cible.cap ?? capVers(x, z, cible.x, cible.z), dist = cible.cap !== undefined ? 100 : Math.hypot(cible.x - x, cible.z - z);
  return { id, x: r2(x), z: r2(z), h: r2(ze), lacet: lacetUE(cap), tangage: r2(cible.tangage ?? Math.atan2(hz - ze, dist) * 180 / Math.PI), fov, cap: r2(cap) };
}
const solB = (x, z) => hf(x, z);
const CAMS = [
  cam('T3', 10, 22, 1.2, { cap: 330, tangage: 6 }),
  cam('V_Depart', -3, 26, 1.2, { cap: 0, tangage: 4 }),
  cam('V_Aurore', 0, 6, 1.2, { cap: 257, tangage: 6 }),
  cam('V_GrandRue', 0, 10, 1.2, { cap: 180, tangage: 1 }),
  cam('V_PontLanternes', 66, 6, 1.2, { sol: 18.0 + 1.0, cap: 5, tangage: 4 }),
  cam('W3', 60, 6, 1.2, { cap: 300, tangage: 3 }),
  cam('W4', 54, 64, 0.9, { cap: 120, tangage: 2 }),
  cam('V_Pagode', -38, -108, 1.6, { cap: 165, tangage: -9 }, 75),
  cam('V_Etang', -138, 66, 1.2, { cap: 110, tangage: -2 }),
  cam('W2', -430, -570, 1.2 + 0.6, { cap: 143, tangage: -12 }, 70),
  cam('V_AreteRetour', -600, 560, 1.6, { cap: 47, tangage: -4 }),
  // preuves de P0 : vue aérienne, rue des bains, moulin et torrent, butte et pagode, centre (FPS), nuit
  cam('U2_Aerienne', 95, 165, 95, { x: -15, z: -25, dh: 0 }, 70),
  cam('U2_Place', 14, 18, 1.0, { x: -9, z: -7, dh: 4 }, 80),
  cam('U2_RueBains', 55.5, 36, 1.0, { x: 61, z: -20, dh: 3 }, 80),
  cam('U2_Moulin', 67, -52, 1.0, { x: 58, z: -72, dh: 2.5 }, 80),
  cam('U2_Butte', -18, -40, 1.0, { x: -40, z: -112, dh: 14 }, 80),
  cam('U2_Centre', 0, 18, 1.0, { cap: 345, tangage: 4 }, 80),
  cam('U2_Nuit', -2.5, 52, 1.0, { cap: 0, tangage: 4 }, 80),
];
// destinations « Aller à » : 1 = entrée de Capyville (sous le Grand Torii, regard vers la place et la butte), 2 = Belvédère (W2)
const ARRIVEE = { x: -5.5, z: 126.5 };
const REGIONS = [
  { id: 'hub', nom: 'Capyville', x: ARRIVEE.x, z: ARRIVEE.z, h: r2(hf(ARRIVEE.x, ARRIVEE.z)), cap: r2(capVers(ARRIVEE.x, ARRIVEE.z, -9, -40)) },
  { id: 'belvedere', nom: 'Belvédère de la Couronne', x: -432, z: -573, h: r2(hf(-432, -573)), cap: 143 },
];
CAMS.push(cam('Vue_hub', ARRIVEE.x, ARRIVEE.z, 1.6, { cap: REGIONS[0].cap, tangage: 2 }));
CAMS.push(cam('Vue_belvedere', -432, -573, 1.6, { cap: 143, tangage: -8 }));
const DEPART = { x: -3, z: 26, h: r2(hf(-3, 26)), lacet: -90 };

// marches : position et sol sous chaque marche (les marches sont des blocs pleins jusqu'au sol)
for (const e of ESC.concat(ESC_EAU)) for (const m of e.marches) {
  const sm = (m.s0 + m.s1) / 2, x = e.bas[0] + e.dir[0] * sm, z = e.bas[1] + e.dir[1] * sm;
  let sol = Infinity; for (const o of [-e.largeur / 2, 0, e.largeur / 2]) for (const s of [m.s0, m.s1]) sol = Math.min(sol, hf(e.bas[0] + e.dir[0] * s - e.dir[1] * o, e.bas[1] + e.dir[1] * s + e.dir[0] * o));
  Object.assign(m, { x: r2(x), z: r2(z), sol: r2(Math.min(sol, m.h - 0.15)) });
}
// plate-forme au pied de l'escalier aux mille torii (relie le bord ouest de la terrasse, à 24,0)
const PLATEFORMES = [{ nom: 'Palier des mille torii', x0: -48.4, x1: -41.4, z0: -77.6, z1: -74.4, h: 24.0, sol: r2(Math.min(hf(-48.4, -77.6), hf(-48.4, -74.4), hf(-45, -76)) - 0.3) }];
// murs ishigaki de la terrasse : tronçons de 4 m, du pied (sol extérieur) au-dessus de la terrasse (24) ou du talus retenu
const MURS_TERRASSE = [];
{ const T = TERRASSE, cotes = [[[T.x0, T.z1], [T.x1, T.z1], [0, 1]], [[T.x1, T.z1], [T.x1, T.z0], [1, 0]], [[T.x1, T.z0], [T.x0, T.z0], [0, -1]], [[T.x0, T.z0], [T.x0, T.z1], [-1, 0]]];
  for (const [a, b, n] of cotes) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.round(L / 4);
    for (let q = 0; q < k; q++) { const x0 = lerp(a[0], b[0], q / k), z0 = lerp(a[1], b[1], q / k), x1 = lerp(a[0], b[0], (q + 1) / k), z1 = lerp(a[1], b[1], (q + 1) / k), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      if (n[0] === -1 && mz > -79 && mz < -73) continue; // ouverture vers le palier des mille torii
      if (n[1] === 1 && Math.abs(mx - ESC[0].haut[0]) < 2.5) continue; // arrivée de l'escalier du sandō
      const ext = Math.max(hf(mx + n[0] * 1.5, mz + n[1] * 1.5), hf(x0 + n[0] * 1.5, z0 + n[1] * 1.5), hf(x1 + n[0] * 1.5, z1 + n[1] * 1.5));
      const ext0 = Math.min(hf(mx + n[0] * 1.5, mz + n[1] * 1.5), hf(x0 + n[0] * 1.5, z0 + n[1] * 1.5), hf(x1 + n[0] * 1.5, z1 + n[1] * 1.5));
      MURS_TERRASSE.push({ x0: r2(x0 + n[0] * 0.4), z0: r2(z0 + n[1] * 0.4), x1: r2(x1 + n[0] * 0.4), z1: r2(z1 + n[1] * 0.4), bas: r2(Math.min(ext0, 24) - 0.5), haut: r2(Math.max(24.0, ext + 0.2)), epaisseur: 0.8 });
    } } }
// belvédère : socle de pierre qui absorbe la pente (19 %), pavillon dessus ; W2 et l'arrivée « Aller à » sur le socle
{ const b = OUV.find((o) => o.id === 'belvedere'); b.socle = r2(b.solMax + 0.6); b.solSocle = r2(b.sol - 0.5); b.w = 6; b.d = 6;
  for (const c of CAMS) if (c.id === 'W2' || c.id === 'Vue_belvedere') { const oeil = c.id === 'W2' ? 1.2 : 1.6; const t = Math.tan(c.tangage * Math.PI / 180); c.h = r2(b.socle + oeil); c.tangage = r2(c.tangage); void t; }
  REGIONS[1].h = b.socle; }
// ------------------------------------------------------------------ 12. contrôles
const ctrl = {};
ctrl.relief = { sommets_modifies: nMod, delta_min_m: r2(dMin), delta_max_m: r2(dMax), hors_emprise_max_m: horsMax, emprise_r_m: EMPRISE };
ctrl.altitudes = { place: r2(hf(0, 0)), sommet_butte: r2(hf(-42, -116)), terrasse: r2(hf(-30, -88)), fosse_yubatake: r2(hf(38, -36)), fond_etang: r2(hf(-120, 90)), ilot: r2(hf(-138, 78)), rotenburo_fosse: r2(hf(60, 70)), lit_torrent_place: r2(hf(66, 0)), belvedere: r2(hf(-430, -570)) };
let pMax = 0, ou = null; for (const d of DALLES) { const p = pente((d.x0 + d.x1) / 2, (d.z0 + d.z1) / 2); if (p > pMax) { pMax = p; ou = d.rue; } }
ctrl.pente_max_rues = { pente: r2(pMax), rue: ou };
ctrl.pentes_rues = Object.fromEntries(RUES.map((r) => [r.id, r2(Math.max(0, ...DALLES.filter((d) => d.rue === r.id).map((d) => Math.abs(d.h1 - d.h0) / (Math.hypot(d.x1 - d.x0, d.z1 - d.z0) || 1))))]));
ctrl.escaliers = ESC.concat(ESC_EAU).map((e) => ({ id: e.id, marches: e.n, contremarche: e.contremarche, longueur: e.longueur, angle_deg: r2(Math.atan(e.contremarche / 0.3) * 180 / Math.PI) }));
// bâtiments trop en pente, ou dans l'eau, le lit, les escaliers
ctrl.conflits = [];
for (const o of OUV) {
  if (o.ecartSol > 1.2) ctrl.conflits.push(`${o.id} : sol de ${o.sol} à ${o.solMax}`);
  const p = proj(TP, TS, o.x, o.z), e = echAt(p.s); if (p.d < e.largeur / 2 + Math.min(o.w, o.d) / 2 && e.creuse) ctrl.conflits.push(`${o.id} : sur le torrent (${r2(p.d)} m de l'axe)`);
  for (const es of ESC) { const P = [es.bas, es.haut], q = proj(P, polyInfo(P), o.x, o.z); if (q.d < es.largeur / 2 + Math.min(o.w, o.d) / 2 - 0.5 && q.s > 0 && q.s < es.longueur) ctrl.conflits.push(`${o.id} : sur ${es.id}`); }
  const rs = RUES.find((r) => r.id === 'sando'); const q = proj(rs.pts, polyInfo(rs.pts), o.x, o.z); if (q.d < rs.largeur / 2 + Math.min(o.w, o.d) / 2 - 0.5) ctrl.conflits.push(`${o.id} : sur le sandō (${r2(q.d)} m)`);
}
ctrl.temoins_pixels = temoinsPix;
const sortie = {
  genere: 'node unreal/relief/capyville_u2.mjs', date: new Date().toISOString().slice(0, 10),
  repere: 'x est, z sud, m ; Unreal X = x*100, Y = z*100, Z = h*100 ; lacet Unreal en degrés',
  relief: { calque: 'Capyville_Relief', png: 'CapyWorld-UE/Sources/capyville/relief_u2.png', emprise_r: EMPRISE, butte: { sommet: SOMMET, terrasse: TERRASSE }, yubatake: YUB, source_mere: SOURCE_MERE, rotenburo: ROT, etang: ETANG, perte: PERTE, roue: ROUE },
  place: PLACE, ouvrages: OUV, escaliers: ESC.concat(ESC_EAU), plateformes: PLATEFORMES, murs_terrasse: MURS_TERRASSE, torii: TORII, tunnel: TUNNEL, ponts: PONTS, dalles: DALLES, murs_torrent: MUR_SEG,
  portes: PORTES, reperes: REPERES, vapeurs: VAPEURS, lanternes: LANT, cameras: CAMS, regions: REGIONS, depart: DEPART,
  torrent: T_ECH, controles: ctrl,
};
writeFileSync(path.join(DEPOT, 'unreal/donnees/capyville_blockout.json'), JSON.stringify(sortie));
// aperçu de contrôle (ombrage du relief final, ouvrages en rouge, rues en blanc, torrent en bleu) : 1 px = 1 m, ± 330 m
{
  const N = 661, img = Buffer.alloc(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const gx = x - 330, gz = y - 330, h = hf(gx, gz), dx = hf(gx + 1, gz) - hf(gx - 1, gz), dz = hf(gx, gz + 1) - hf(gx, gz - 1);
    const sh = clamp(0.6 + (-dx - dz) * 0.6, 0, 1), base = clamp((h - 8) / 40, 0, 1);
    const o = (y * N + x) * 4; img[o] = img[o + 1] = img[o + 2] = Math.round(255 * clamp(sh * (0.45 + 0.55 * base), 0, 1)); img[o + 3] = 255;
  }
  const pix = (x, z, c) => { const X0 = Math.round(x + 330), Y0 = Math.round(z + 330); if (X0 < 0 || Y0 < 0 || X0 >= N || Y0 >= N) return; const o = (Y0 * N + X0) * 4; img[o] = c[0]; img[o + 1] = c[1]; img[o + 2] = c[2]; };
  for (const e of T_ECH) for (let o = -e.largeur / 2; o <= e.largeur / 2; o += 0.7) { const a = at(TP, TS, e.s); pix(e.x - a.dz * o, e.z + a.dx * o, [60, 120, 230]); }
  for (const d of DALLES) for (let t = 0; t <= 1; t += 0.1) pix(lerp(d.x0, d.x1, t), lerp(d.z0, d.z1, t), [250, 250, 250]);
  for (const o of OUV) { const th = -o.lacet * Math.PI / 180, ux = Math.cos(th), uz = -Math.sin(th), vx = Math.sin(th), vz = Math.cos(th); for (let a = -o.w / 2; a <= o.w / 2; a += 0.7) for (let c = -o.d / 2; c <= o.d / 2; c += 0.7) pix(o.x + ux * a + vx * c, o.z + uz * a + vz * c, [220, 60, 50]); }
  for (const e of ESC) for (let s = 0; s <= e.longueur; s += 0.5) pix(e.bas[0] + e.dir[0] * s, e.bas[1] + e.dir[1] * s, [250, 200, 40]);
  ecrirePng(path.join(OUT_PNG, 'apercu_relief_u2.png'), N, N, img);
}
writeFileSync(path.join(OUT_PNG, 'relief_u2_info.json'), JSON.stringify(ctrl, null, 1));
console.log(JSON.stringify({ ouvrages: OUV.length, dalles: DALLES.length, murs: MUR_SEG.length, ponts: PONTS.length, escaliers: ESC.length + ESC_EAU.length, tunnel: TUNNEL.length, torrent: T_ECH.length, ...ctrl, temoins_pixels: undefined }, null, 0));
