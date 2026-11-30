// Terrain v3 : générateur de relief neuf de l'île (poste unreal-monde, fiche docs/taches/U1-terrain-v3.md).
// Rien n'est repris de l'ancien relief : les grandes formes viennent du plan posé à la main (plan_v3.mjs).
// Étapes : 1) grandes formes sur une grille de 8 m (côtes, chaîne, vallées en U, massifs, désert, Fuji) ;
//          2) érosion hydraulique simulée (gouttes) pondérée par zone ; 3) passage au pas de 2 m (bicubique) + modelé fin ;
//          4) dunes, plateau des pyramides, oasis, strates des canyons ; 5) villes en plaine ; 6) fleuves et lacs creusés le long
//          de leurs splines ; 7) sentier de l'Aurore à pente plafonnée ; 8) masques des surfaces, splines, contrôles chiffrés.
// Sorties (dossier donné, par défaut CapyWorld-UE\Sources\relief) : hauteur.r16 (4065², même codage que la v1 : h = v × 0,016 − 60),
// masques_a.png / masques_b.png (4096², mêmes canaux que la v1), eau_v3.json (rivières, lacs, mer), regions.json, relief_info.json,
// sentier_aurore.json, plan_relief.png (aperçu 1024² pour le plan), controles_v3.json.
// Usage : node unreal/relief/terrain_v3.mjs [dossier_sortie]            relief finalisé (2026-11-30)
//         node unreal/relief/terrain_v3.mjs --livre [dossier_sortie]    relief livré au commit 62aed57, à l'identique (défaut : Sources/relief_v3_livre)
// FINALISATION (2026-11-30, défauts vus par le producteur sur Vue_Ile) : côte naturelle du Pôle (caps, criques, fjords), côtes du nord-est
// et de l'est redessinées (plus d'encoche ni de baie rectangulaires), Hudson en estuaire sinueux, limites du désert organiques, montagnes
// de l'ouest érodées au pas de 4 m (ravines, éboulis) au lieu des arêtes « déchiquetées » au bruit ridged. La zone ouverte est recopiée
// bit à bit du relief livré (qui doit donc exister : lancer d'abord l'option --livre) ; les retouches s'effacent en s'approchant d'elle.
import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import path from 'node:path';
import * as P from './plan_v3.mjs';

const LIVRE = process.argv.includes('--livre'), FIN = !LIVRE;
const SRC = 'C:/Users/greg7/Documents/CLAUDE/CapyWorld-UE/Sources/';
const REF = SRC + 'relief_v3_livre'; // relief livré : source de la zone ouverte figée
const OUT = process.argv.slice(2).find((a) => !a.startsWith('--')) || (LIVRE ? REF : SRC + 'relief');
if (FIN && !existsSync(path.join(REF, 'hauteur.r16'))) throw new Error('relief livré absent : lancer d\'abord « node unreal/relief/terrain_v3.mjs --livre »');
const COTE = FIN ? P.COTE : P.COTE_LIVRE, COTE_POLE = FIN ? P.COTE_POLE : P.COTE_POLE_LIVRE, FALAISES = FIN ? P.FALAISES_FIN : P.FALAISES;
const MASSIFS = FIN ? P.MASSIFS_FIN : P.MASSIFS, RIVIERES = P.RIVIERES.map((r) => (FIN && r.fin ? { ...r, pts: r.fin } : r));
mkdirSync(OUT, { recursive: true });
const t0 = Date.now();
const lap = (m) => console.log(`${((Date.now() - t0) / 1000).toFixed(1)} s : ${m}`);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const smin = (a, b, k) => { const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1); return lerp(b, a, h) - k * h * (1 - h); };

// ---------------------------------------------------------------- bruit de Perlin (graine fixe : reproductible)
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
  return lerp(x1, x2, v) * 1.1; // ≈ [-1, 1]
}
function fbm(x, y, o = 4) { let s = 0, a = 1, f = 1, n = 0; for (let k = 0; k < o; k++) { s += a * perlin(x * f + k * 17.3, y * f - k * 9.1); n += a; a *= 0.5; f *= 2.03; } return s / n; }
function ridged(x, y, o = 4) { let s = 0, a = 0.5, f = 1, w = 1, n = 0; for (let k = 0; k < o; k++) { let r = 1 - Math.abs(perlin(x * f + k * 31.7, y * f + k * 5.3)); r *= r; r *= w; w = clamp(r * 2, 0, 1); s += r * a; n += a; a *= 0.5; f *= 2.1; } return s / n; }

// ---------------------------------------------------------------- géométrie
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
// Catmull-Rom échantillonné tous les `pas` m ; les attributs (colonnes 2+) sont interpolés linéairement entre points de contrôle
function courbe(ctrl, pas = 8) {
  const C = [ctrl[0], ...ctrl, ctrl[ctrl.length - 1]], out = [];
  for (let i = 1; i < C.length - 2; i++) {
    const p0 = C[i - 1], p1 = C[i], p2 = C[i + 1], p3 = C[i + 2];
    const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / pas));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      const q = [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])];
      for (let m = 2; m < p1.length; m++) q.push(lerp(p1[m], p2[m], t));
      out.push(q);
    }
  }
  out.push([...ctrl[ctrl.length - 1]]);
  let s = 0; out[0].s = 0; for (let i = 1; i < out.length; i++) { s += Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]); out[i].s = s; }
  return out;
}
// Ondulation naturelle d'une courbe (déplacement perpendiculaire par bruit, nul aux extrémités) : pas de ligne droite artificielle
function onduler(pts, A, lam, graine) {
  const L = pts[pts.length - 1].s, out = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    const k = A * fbm(p.s / lam + graine, graine * 0.37, 3) * sstep(0, 150, p.s) * sstep(0, 150, L - p.s); const q = [p[0] - (dz / l) * k, p[1] + (dx / l) * k, ...p.slice(2)]; return q; });
  let s = 0; out[0].s = 0; for (let i = 1; i < out.length; i++) { s += Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]); out[i].s = s; } return out;
}
// Champ de la polyligne la plus proche sur une grille : pour chaque case à moins de R, distance, abscisse, côté et attributs.
function champ(g, pts, R) {
  const N = g.n * g.n, d = new Float32Array(N).fill(Infinity), s = new Float32Array(N), side = new Int8Array(N), seg = new Int32Array(N).fill(-1), u = new Float32Array(N);
  for (let k = 0; k < pts.length - 1; k++) {
    const [ax, az] = pts[k], [bx, bz] = pts[k + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, L = Math.sqrt(L2);
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - R - g.x0) / g.c)), i1 = Math.min(g.n - 1, Math.ceil((Math.max(ax, bx) + R - g.x0) / g.c));
    const j0 = Math.max(0, Math.floor((Math.min(az, bz) - R - g.x0) / g.c)), j1 = Math.min(g.n - 1, Math.ceil((Math.max(az, bz) + R - g.x0) / g.c));
    for (let j = j0; j <= j1; j++) { const z = g.x0 + j * g.c; for (let i = i0; i <= i1; i++) {
      const x = g.x0 + i * g.c, t = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1), ex = x - ax - t * dx, ez = z - az - t * dz, dd = Math.sqrt(ex * ex + ez * ez);
      const o = j * g.n + i; if (dd < d[o] && dd <= R) { d[o] = dd; s[o] = pts[k].s + t * L; side[o] = dx * ez - dz * ex > 0 ? 1 : -1; seg[o] = k; u[o] = t; } } }
  }
  const attr = (o, m) => lerp(pts[seg[o]][m], pts[seg[o] + 1][m], u[o]);
  return { d, s, side, seg, u, attr };
}
// Distance signée à la zone ouverte (négative dedans) : union des capsules de plan_v3.mjs
const sdZone = (x, z) => { let m = Infinity; for (const [x1, z1, x2, z2, r] of P.ZONE_OUVERTE) { const dx = x2 - x1, dz = z2 - z1, L2 = dx * dx + dz * dz; const t = L2 ? clamp(((x - x1) * dx + (z - z1) * dz) / L2, 0, 1) : 0; const d = Math.hypot(x - x1 - t * dx, z - z1 - t * dz) - r; if (d < m) m = d; } return m; };
// Poids des retouches de la finalisation : nul dans la zone ouverte et jusqu'à 50 m de son bord, plein à 250 m
const wFin = (x, z) => (FIN ? sstep(50, 250, sdZone(x, z)) : 0);
// Côte du Pôle (finalisation) : polygone + fjords qui se resserrent vers le fond
const FJ = FIN ? P.FJORDS_POLE.map((f) => ({ w: f.w, pts: courbe(f.pts, 8) })) : [];
function sdPole(x, z) {
  let sd = sdPoly(COTE_POLE, x, z); if (!FIN || x < 1200 || z > -2600) return sd;
  for (const f of FJ) { const L = f.pts[f.pts.length - 1].s; let bd = Infinity, bs = 0;
    for (let k = 0; k < f.pts.length - 1; k++) { const [ax, az] = f.pts[k], [bx, bz] = f.pts[k + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
      const t = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1), d = Math.hypot(x - ax - t * dx, z - az - t * dz); if (d < bd) { bd = d; bs = f.pts[k].s + t * Math.sqrt(L2); } }
    if (bd > 300) continue; const u = bs / L, hw = f.w * (1 - 0.8 * u) * (1 + 0.25 * fbm(bs / 90 + f.w, 3.3, 2)); sd = Math.min(sd, bd - hw); }
  return sd;
}
// Zones du désert. Livré : limites droites (rectangle). Finalisation : domaine déformé par un bruit à deux échelles et transitions élargies,
// mélangé au livré par wFin (la zone ouverte garde ses surfaces).
function desertLivre(x, z, masque) { const bordO = lerp(950, 1350, sstep(800, 1600, z)), sx = sstep(bordO, bordO + 380, x);
  return { sx, dN: sx * sstep(-420, -250, z) * (1 - sstep(P.DESERT.nordZ1, P.DESERT.nordZ1 + 600, z)), dErg: sx * sstep(P.DESERT.ergZ0, P.DESERT.ergZ1, z),
    dT: sx * sstep(P.DESERT.nordZ1 - 200, P.DESERT.nordZ1 + 600, z), froid: sstep(-1500, masque ? -2400 : -2300, z) * sstep(1300, 1800, x), zs: z, haut: 1 - sstep(700, 1250, z) }; }
function desert(x, z, masque = false) { const a = desertLivre(x, z, masque), w = wFin(x, z); if (w <= 0) return a;
  const wx = x + 750 * fbm(x / 1800 + 21, z / 1800, 3) + 230 * fbm(x / 450, z / 450 + 4, 2) + 60 * fbm(x / 120, z / 120 + 9, 2), wz = z + 750 * fbm(x / 1800, z / 1800 + 33, 3) + 230 * fbm(x / 450 + 7, z / 450, 2) + 60 * fbm(x / 120 + 3, z / 120, 2);
  const bordO = lerp(950, 1350, sstep(800, 1600, wz)), sx = sstep(bordO - 100, bordO + 600, wx);
  const b = { sx, dN: sx * sstep(-520, -180, wz) * (1 - sstep(P.DESERT.nordZ1 - 100, P.DESERT.nordZ1 + 800, wz)), dErg: sx * sstep(P.DESERT.ergZ0 - 150, P.DESERT.ergZ1 + 200, wz),
    dT: sx * sstep(P.DESERT.nordZ1 - 350, P.DESERT.nordZ1 + 750, wz), froid: sstep(-1400, -2400, wz) * sstep(1150, 1950, wx), zs: wz, haut: 1 - sstep(650, 1350, wz) };
  for (const k in a) b[k] = lerp(a[k], b[k], w); return b; }
// Lecture bilinéaire d'une grille
function bil(g, A, x, z) {
  const fx = clamp((x - g.x0) / g.c, 0, g.n - 1.001), fz = clamp((z - g.x0) / g.c, 0, g.n - 1.001), i = Math.floor(fx), j = Math.floor(fz), a = fx - i, b = fz - j, o = j * g.n + i;
  return lerp(lerp(A[o], A[o + 1], a), lerp(A[o + g.n], A[o + g.n + 1], a), b);
}

// ================================================================ 1) grandes formes, grille de 8 m
const G8 = { n: 1025, c: 8, x0: -4096 };
const N8 = G8.n * G8.n;
const SD = new Float32Array(N8); // distance signée à la côte (m), positive à terre
const FAL = new Float32Array(N8); // poids « côte à falaise » et hauteur visée
const FALH = new Float32Array(N8);
const H8 = new Float32Array(N8);
const EROS = new Float32Array(N8); // poids de l'érosion
const TCH = new Float32Array(N8).fill(9); // distance relative à la crête de la chaîne
const CRETE = new Float32Array(N8); // 1 sur la ligne de crête de la chaîne (préservée de l'érosion)
const ZONE = { desertN: new Float32Array(N8), erg: new Float32Array(N8), mont: new Float32Array(N8) };
const bayRect = (x, z) => { const B = P.BAIE, cx = (B.x0 + B.x1) / 2, cz = (B.zNord + B.zSud) / 2, hx = (B.x1 - B.x0) / 2 - 60, hz = (B.zSud - B.zNord) / 2 - 60;
  const qx = Math.abs(x - cx) - hx, qz = Math.abs(z - cz) - hz; return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - 60; }; // > 0 hors de la baie
for (let j = 0; j < G8.n; j++) { const z = G8.x0 + j * G8.c; for (let i = 0; i < G8.n; i++) {
  const x = G8.x0 + i * G8.c, o = j * G8.n + i;
  let sd = FIN ? Math.max(sdPoly(COTE, x, z), sdPole(x, z)) : Math.max(Math.min(sdPoly(COTE, x, z), bayRect(x, z)), sdPoly(COTE_POLE, x, z));
  sd += 38 * fbm(x / 420, z / 420, 3) + 12 * fbm(x / 90, z / 90, 2); // trait de côte naturel
  // finalisation : côtes du nord-est, de l'est et du Pôle plus découpées (caps et anses à deux échelles)
  // (puis, à moindre amplitude, toutes les autres côtes hors de la zone ouverte : plus de long trait de côte rectiligne à l'ouest et au sud)
  if (FIN) { const k = x > 500 ? Math.max(0.6, sstep(500, 1300, x) * sstep(200, -400, z), sstep(2900, 3500, x)) : 0.6; if (k > 0) sd += k * wFin(x, z) * (80 * fbm(x / 600 + 7, z / 600 - 3, 3) + 26 * fbm(x / 140 + 2, z / 140, 2)); }
  SD[o] = sd;
} }
for (const f of FALAISES) { const c = champ(G8, courbe(f.pts.map((p) => [...p, f.h]), 16), 260);
  for (let o = 0; o < N8; o++) if (c.d[o] < 260) { const w = 1 - sstep(120, 260, c.d[o]); if (w > FAL[o]) { FAL[o] = w; FALH[o] = f.h; } } }
lap('côtes et falaises');

// chaîne : crête interpolée (pics pointus, cols plats), profil transversal concave, crêtes secondaires (bruit « ridged »)
const spine = (() => { const ctrl = P.CHAINE.map((p) => [p.x, p.z]); const c = courbe(ctrl, 8);
  // altitude de crête par abscisse : entre deux points de contrôle, forme selon le type
  const sCtrl = P.CHAINE.map((p) => { let best = 0, bd = Infinity; for (const q of c) { const d = Math.hypot(q[0] - p.x, q[1] - p.z); if (d < bd) { bd = d; best = q.s; } } return best; });
  for (const q of c) { let k = 0; while (k < sCtrl.length - 2 && q.s > sCtrl[k + 1]) k++;
    const a = P.CHAINE[k], b = P.CHAINE[k + 1], uu = clamp((q.s - sCtrl[k]) / (sCtrl[k + 1] - sCtrl[k]), 0, 1);
    const f = b.type === "pic" && a.type !== "pic" ? Math.pow(uu, 1.5) : a.type === "pic" && b.type !== "pic" ? 1 - Math.pow(1 - uu, 1.5) : uu * uu * (3 - 2 * uu);
    q.push(lerp(a.h, b.h, f)); q.push(Math.min(1, Math.min(q.s, c[c.length - 1].s - q.s) / 500)); }
  return onduler(c, 110, 520, 3.7); })();
{ const W = P.CHAINE_LARGEUR, R = W.est + 50, c = champ(G8, spine, R);
  for (let o = 0; o < N8; o++) { if (!(c.d[o] < R)) continue;
    const i = o % G8.n, j = (o / G8.n) | 0, x = G8.x0 + i * G8.c, z = G8.x0 + j * G8.c;
    const E = c.attr(o, 2), bout = c.attr(o, 3), Wl = lerp(W.bout, c.side[o] < 0 ? W.est : W.ouest, bout);
    const t = c.d[o] / Wl; if (t >= 1) continue;
    const prof = Math.pow(1 - t, 1.25) * (1 + 0.25 * t);
    const r = ridged(x / 650 + 3.1, z / 650 - 1.7, 5);
    const mod = lerp(1, 0.8 + 0.3 * r, sstep(0.08, 0.45, t)); // contreforts (les vallons viennent de l'érosion)
    let hc = E * prof * mod;
    // finalisation : éperons perpendiculaires à la crête, séparés par des combes (les versants ne sont plus des plans entre pic et col)
    if (FIN) { const w = wFin(x, z) * sstep(0.02, 0.22, t); if (w > 0) { const sp = 1 - Math.abs(perlin(c.s[o] / 280 + 0.9 * fbm(x / 800 + 3, z / 800, 2), c.d[o] / 1100 + (c.side[o] < 0 ? 13.7 : 0)));
      hc *= lerp(1, 0.72 + 0.38 * sp * sp, w); } }
    if (t < TCH[o]) TCH[o] = t; if (hc > H8[o]) H8[o] = hc; CRETE[o] = Math.max(CRETE[o], (1 - sstep(0.03, 0.14, t)) * sstep(0, 0.25, bout)); ZONE.mont[o] = Math.max(ZONE.mont[o], sstep(1, 0.5, t)); } }
lap('chaîne');
// massifs secondaires
for (const m of MASSIFS) { const c = champ(G8, onduler(courbe(m.pts, 8), 90, 450, m.W * 0.011), m.W + 20);
  for (let o = 0; o < N8; o++) { if (!(c.d[o] < m.W)) continue; const i = o % G8.n, j = (o / G8.n) | 0, x = G8.x0 + i * G8.c, z = G8.x0 + j * G8.c;
    const E = c.attr(o, 2), t = c.d[o] / m.W; let p;
    if (m.forme === 'palissade') { p = c.side[o] < 0 ? 1 - sstep(0.0, FIN ? 0.5 : 0.16, t) * 0.97 : Math.pow(1 - t, 1.6); } // falaise côté est
    else p = Math.pow(1 - t * t, 1.5) * lerp(1, 0.4 + 0.85 * ridged(x / 420 + 5.3, z / 420 + 1.1, 4), sstep(0.05, 0.55, t));
    const hv = E * p; if (hv > H8[o]) H8[o] = hv; } }
// arêtes (avant l'érosion ; leur ligne de crête est protégée comme celle de la chaîne)
for (const m of P.ARETES) { const c = champ(G8, onduler(courbe(m.pts, 8), 55, 300, 9.1), m.W + 20);
  for (let o = 0; o < N8; o++) { if (!(c.d[o] < m.W)) continue; const i = o % G8.n, j = (o / G8.n) | 0, x = G8.x0 + i * G8.c, z = G8.x0 + j * G8.c;
    const t = c.d[o] / m.W, cr = c.attr(o, 2); let hv = cr - (cr - 20) * (1 - Math.pow(1 - t * t, 1.4));
    hv *= lerp(1, 0.72 + 0.45 * ridged(x / 300 + 2.2, z / 300 - 4.1, 4), sstep(0.2, 0.75, t));
    if (hv > H8[o]) H8[o] = hv; if (t < TCH[o]) TCH[o] = t; CRETE[o] = Math.max(CRETE[o], 1 - sstep(0.03, 0.16, t)); } }
lap('massifs et couronne');

// fond de relief : plaines qui montent doucement vers l'intérieur, collines douces ; zéro collines dans les plaines des villes
for (let j = 0; j < G8.n; j++) { const z = G8.x0 + j * G8.c; for (let i = 0; i < G8.n; i++) {
  const x = G8.x0 + i * G8.c, o = j * G8.n + i, sd = SD[o];
  let plaine = 0; for (const v of P.VILLES) plaine = Math.max(plaine, 1 - sstep(v.r + 150, v.r + 900, Math.hypot(x - v.x, z - v.z)));
  // désert : bord ouest qui recule vers l'est au sud (Monts de Jade), bord nord = baie de New York
  const DZ = desert(x, z), sx = DZ.sx, dN = DZ.dN, dErg = DZ.dErg, froid = DZ.froid;
  ZONE.desertN[o] = dN; ZONE.erg[o] = dErg;
  const wx = x + 260 * fbm(x / 1400 + 3, z / 1400, 2), wz = z + 260 * fbm(x / 1400, z / 1400 + 8, 2); // déformation du domaine
  const coll = 0.55 * ridged(wx / 800 + 1.3, wz / 800 + 7.7, 3) + 0.45 * (0.5 + 0.5 * fbm(wx / 430, wz / 430, 3));
  const rC = Math.hypot(x - P.COURONNE.x, z - P.COURONNE.z), capC = ((Math.atan2(x, -z) * 180) / Math.PI + 360) % 360;
  let ouv = 1; for (const oc of P.COURONNE.ouvertures) ouv *= sstep(14, 40, Math.abs(((capC - oc + 540) % 360) - 180));
  const anneau = sstep(420, 700, rC) * (1 - sstep(1050, 1500, rC)) * ouv;
  let base = 6 + 30 * sstep(0, 1400, sd) + (1 - plaine) * 40 * coll + anneau * 150 * (0.35 + 0.9 * coll);
  // Seine : plateau de 45-60 m entaillé par les méandres (plaine alluviale creusée par la rivière plus loin)
  base = lerp(base, 42 + 10 * fbm(x / 600, z / 600, 2), sstep(1500, 900, Math.hypot(x + 300, z + 2700)) * 0.7 * (1 - plaine * 0.6));
  // désert nord : pampa (45-70 m) + plateau de grès (mesas, escarpements avec éboulis)
  if (dN > 0) { const pampa = 48 + 22 * sstep(3600, 1500, x) + 3 * fbm(x / 500, z / 500, 2);
    const m = fbm(x / 950 + 11, z / 950, 3) + 0.38 * fbm(x / 260, z / 260, 3) - 0.02;
    const t = clamp(m / 0.09 + 0.5, 0, 1); const g = t < 0.4 ? 0.28 * Math.pow(t / 0.4, 1.8) : t < 0.62 ? 0.28 + 0.72 * sstep(0.4, 0.62, t) : 1; // éboulis concave puis paroi
    const top = 118 + 10 * fbm(x / 700, z / 700, 2);
    const hd = lerp(pampa, top, g * DZ.haut);
    base = lerp(base, hd, dN); }
  // transition puis erg : reg (40-55 m) puis plancher de l'erg (40-60 m) ; dunes ajoutées au pas de 2 m
  const dT = DZ.dT;
  if (dT > 0) base = lerp(base, 44 + 10 * fbm(x / 900 + 3, z / 900, 3), dT);
  if (froid > 0) base = lerp(base, 14 + 26 * sstep(0, 900, sd) + 18 * fbm(x / 420, z / 420, 3), froid * 0.8);
  // île du Pôle : plateau glacé + calotte
  const pole = (x > 1100 && z < -2500 ? sdPole(x, z) : sdPoly(COTE_POLE, x, z)) > -200 ? 1 : 0;
  if (pole) { const r = Math.hypot(x - 3150, z + 3450) / 780; base = 30 + 26 * fbm(x / 400, z / 400, 3) + (r < 1 ? 190 * Math.pow(1 - r * r, 1.4) : 0); }
  let h = Math.max(base, H8[o] + (H8[o] > 0 ? base * 0.35 : 0));
  // Fuji : cône concave (8-15° en bas, 30-35° en haut), cratère
  { const F = P.FUJI, r = Math.hypot(x - F.x, z - F.z); if (r < F.R) { const u = r / F.R, sTop = 0.68, sBas = 0.2; // pente qui décroît linéairement
    const hf = F.h * ((sTop * (1 - u) + 0.5 * (sBas - sTop) * (1 - u * u)) / (sTop + 0.5 * (sBas - sTop))) - (r < F.cratere ? 35 * (1 - (r / F.cratere) ** 2) : 0);
    h = Math.max(h, hf + 4 * fbm(x / 120, z / 120, 2) * u); } }
  // côte : plage en pente douce (2,5 %) ou falaise ; mer : plateau de sable clair (eau turquoise) puis talus
  const cl = FAL[o], ch = FALH[o];
  if (sd > 0) {
    const plage = 0.3 + 0.025 * sd, fal = ch * sstep(0, 26, sd) + 0.3;
    const cote = lerp(plage, fal, cl);
    if (cl > 0) h = Math.max(h, ch * cl * (1 - sstep(40, 220, sd)) + h * 0.6);
    h = lerp(cote, h, sstep(25, 260, sd) * (1 - cl * 0.3) + cl * 0.3 * sstep(20, 60, sd));
  } else {
    const d = -sd, plat = d < 70 ? 0.3 - 0.04 * d : -2.5 - 0.085 * (d - 70);
    h = lerp(plat, -3 - 0.25 * d, cl); h = Math.max(h, -32 - 4 * fbm(x / 300, z / 300, 2));
  }
  H8[o] = h;
  let w = (0.45 + 0.5 * (1 - plaine)) * sstep(0, 80, sd);
  w *= lerp(1, 0.35, dN); w *= 1 - dErg; w *= 1 - 0.6 * dT;
  EROS[o] = w;
} }
lap('fond de relief, désert, Fuji, côtes');
// vallées en U (min lissé) et canyons (fond plat, parois raides)
for (const v of P.VALLEES) { const c = champ(G8, onduler(courbe(v.pts, 8), 45, 320, v.w0 * 0.13), 520);
  for (let o = 0; o < N8; o++) { if (!(c.d[o] < 520) || (c.seg[o] === 0 && c.u[o] <= 0)) continue; const fl = c.attr(o, 2); let d = Math.max(0, c.d[o] - v.w0);
    // finalisation : parois irrégulières (largeur qui varie de ±30 %), pas de gouttière de section constante
    if (FIN) { const x = G8.x0 + (o % G8.n) * G8.c, z = G8.x0 + ((o / G8.n) | 0) * G8.c, w = wFin(x, z); if (w > 0) d *= 1 + 0.3 * w * fbm(x / 240 + 1.7, z / 240 - 2.9, 3); }
    let U = fl + (d < 107 ? 0.0036 * d * d + 0.08 * d : 49.8 + 0.85 * (d - 107));
    // finalisation : les parois portent des éperons et des combes (tous les ~230 m le long de la vallée) au lieu d'un plan continu
    if (FIN && d > 30) { const x = G8.x0 + (o % G8.n) * G8.c, z = G8.x0 + ((o / G8.n) | 0) * G8.c, w = wFin(x, z);
      if (w > 0) { const sp = 1 - Math.abs(perlin(c.s[o] / 230 + 0.8 * fbm(x / 600 + 2, z / 600, 2), d / 700 + (c.side[o] < 0 ? 5.5 : 0))); U += w * sstep(30, 200, d) * (U - fl) * 0.4 * (sp * sp - 0.45); } }
    H8[o] = lerp(H8[o], smin(H8[o], U, 18), sstep(0, 120, c.s[o]) * sstep(0.05, 0.22, TCH[o])); } }
for (const v of P.CANYONS) { const c = champ(G8, courbe(v.pts, 8), 260);
  for (let o = 0; o < N8; o++) { if (!(c.d[o] < 260)) continue; const fl = c.attr(o, 2), t = clamp((c.d[o] - v.w0) / v.ww, 0, 1);
    const C = fl + (t <= 0 ? 0 : 160 * Math.pow(t, 1.35)); H8[o] = smin(H8[o], C, 4); EROS[o] *= 0.5; } }
for (const r of RIVIERES) { const fv = FIN && r.id === 'clarines', RV0 = r.vallee[0], RV = fv ? 420 : RV0, c = champ(G8, courbe(r.pts, 16), RV);
  for (let o = 0; o < N8; o++) { if (!(c.d[o] < RV) || SD[o] < -40) continue; const L = c.attr(o, 2), hw = c.attr(o, 3) / 2, bh = c.attr(o, 5); let d = Math.max(0, c.d[o] - hw - 25);
    // finalisation : versants de vallée irréguliers (la vallée des Clarines n'est plus une rainure en V de section constante)
    // et, pour les Clarines, vallée plus large et plus douce (versants à 20 % au lieu de 40 %), mêlée au livré par wFin
    let PV = r.vallee[1], fac = c.d[o] < RV0 ? 1 - sstep(RV0 * 0.7, RV0, c.d[o]) : 0;
    if (FIN) { const x = G8.x0 + (o % G8.n) * G8.c, z = G8.x0 + ((o / G8.n) | 0) * G8.c, w = wFin(x, z); if (w > 0) { d *= 1 + 0.4 * w * fbm(x / 260 + 4.1, z / 260 + 0.7, 3);
      if (fv) { PV = lerp(PV, 0.2, w); fac = lerp(fac, 1 - sstep(RV * 0.7, RV, c.d[o]), w); } } }
    if (fac <= 0) continue;
    let V = L + bh + 0.6 + PV * d + 0.00003 * d * d;
    if (fv) V = lerp(V, L + bh + 0.6 + 0.04 * d + 0.00042 * d * d, wFin(G8.x0 + (o % G8.n) * G8.c, G8.x0 + ((o / G8.n) | 0) * G8.c)); // profil concave, sans fond plat ni rupture
    H8[o] = lerp(H8[o], smin(H8[o], V, 14), fac * sstep(0.05, 0.22, TCH[o])); if (c.d[o] < hw + 40) EROS[o] *= 0.3; } }
for (const l of P.LACS) for (let o = 0; o < N8; o++) { const x = G8.x0 + (o % G8.n) * G8.c, z = G8.x0 + ((o / G8.n) | 0) * G8.c, d = Math.max(0, Math.hypot(x - l.x, z - l.z) - l.r - 30);
  if (d > 900) continue; const cuv = smin(H8[o], l.L + 1.2 + 0.07 * d + 0.00003 * d * d, 10);
  // finalisation : la cuvette du lac s'efface avant 900 m (livré : coupée net à 900 m, d'où un anneau de falaise jusqu'à 270 m autour
  // des oasis et de la source de l'Hudson, et la falaise courbe entre les Monts de Jade et le désert)
  H8[o] = FIN ? lerp(H8[o], cuv, 1 - sstep(300, 880, d)) : cuv; }
lap('vallées, canyons, vallées des fleuves');

// ================================================================ 2) érosion hydraulique (gouttes), en unités de case
// poids des retouches de la finalisation sur la grille de 8 m (lu en bilinéaire au pas de 2 m)
const WF8 = new Float32Array(N8);
if (FIN) for (let o = 0; o < N8; o++) WF8[o] = wFin(G8.x0 + (o % G8.n) * G8.c, G8.x0 + ((o / G8.n) | 0) * G8.c);
// finalisation : dans la chaîne (hors zone ouverte), relief initial bosselé à grande échelle (380 m) et érosion 2,5 fois plus forte :
// le réseau de vallons et d'éperons se forme à l'échelle des versants, au lieu de grandes faces planes entre crête et vallée
if (FIN) for (let o = 0; o < N8; o++) { const m = ZONE.mont[o] * WF8[o]; if (m <= 0 || EROS[o] <= 0) continue; const x = G8.x0 + (o % G8.n) * G8.c, z = G8.x0 + ((o / G8.n) | 0) * G8.c;
  H8[o] += m * H8[o] * (0.14 * fbm(x / 380 + 6.6, z / 380 - 2.4, 3) + 0.06 * fbm(x / 160 - 3.1, z / 160 + 5.2, 2)) * (1 - CRETE[o]); EROS[o] *= 1 + 4 * m; }
const H8avant = H8.slice();
// Érosion fluviale par loi de puissance du courant (méthode implicite de Braun et Willett, 2013) : chaque case est incisée vers sa case
// aval en proportion de √(aire drainée) ; il en sort un réseau dendritique de ravines et de vallons, des éperons entre eux.
// Puis diffusion des versants (lissage) pour arrondir les crêtes secondaires.
{ const n = G8.n, dx8 = G8.c, NB = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];
  const rec = new Int32Array(N8), dist = new Float32Array(N8), A = new Float64Array(N8), ord = new Uint32Array(N8);
  const KDT = 0.003, ITER = 22;
  // irrégularités initiales (sans elles, les ravines naissent parallèles) : bruit proportionnel à l'altitude
  for (let o = 0; o < N8; o++) { if (H8[o] <= 1 || EROS[o] <= 0) continue; const x = G8.x0 + (o % n) * dx8, z = G8.x0 + ((o / n) | 0) * dx8;
    H8[o] += EROS[o] * (3 + 0.07 * H8[o]) * (fbm(x / 210 + 1.9, z / 210 + 4.4, 4) + 0.5 * fbm(x / 70, z / 70, 2)) * (1 - CRETE[o]); }
  for (let it = 0; it < ITER; it++) {
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = j * n + i; rec[o] = o; dist[o] = 1; if (H8[o] <= 0 || i === 0 || j === 0 || i === n - 1 || j === n - 1) continue;
      let best = 0; for (const [di, dj, l] of NB) { const q = (j + dj) * n + i + di, s = (H8[o] - H8[q]) / (l * dx8); if (s > best) { best = s; rec[o] = q; dist[o] = l * dx8; } } }
    for (let o = 0; o < N8; o++) ord[o] = o;
    ord.sort((a, b) => H8[a] - H8[b]);
    A.fill(dx8 * dx8);
    for (let k = N8 - 1; k >= 0; k--) { const o = ord[k]; if (rec[o] !== o) A[rec[o]] += A[o]; }
    for (let k = 0; k < N8; k++) { const o = ord[k], r = rec[o]; if (r === o || EROS[o] <= 0) continue;
      const F = (KDT * EROS[o] * Math.sqrt(A[o])) / dist[o]; H8[o] = (H8[o] + F * H8[r]) / (1 + F); }
    // diffusion des versants (une passe légère par itération)
    { const T = H8.slice(); for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const o = j * n + i; if (EROS[o] <= 0) continue;
      H8[o] = lerp(T[o], (T[o - 1] + T[o + 1] + T[o - n] + T[o + n]) / 4, 0.3 * Math.min(1, EROS[o])); } } // (≤ 1 : diffusion stable)
  }
}
// crêtes et sommets gardés tels que posés (l'érosion modèle les versants, pas les sommets)
// (finalisation : protection réduite de 60 % hors de la zone ouverte : les crêtes s'émoussent et se découpent un peu, comme de vraies arêtes)
for (let o = 0; o < N8; o++) if (CRETE[o] > 0) H8[o] = lerp(H8[o], Math.max(H8[o], H8avant[o]), CRETE[o] * (1 - 0.6 * WF8[o]));
// mer et rivage après l'érosion : pas d'îlot de sédiments en mer, pas de creux sous le niveau de la mer à terre
for (let o = 0; o < N8; o++) { const sd = SD[o]; if (sd < -4) H8[o] = Math.min(H8[o], -0.15 - 0.03 * (-sd)); else if (sd > 4) H8[o] = Math.max(H8[o], 0.25 + 0.012 * Math.min(sd, 200)); }
lap('érosion fluviale (loi de puissance du courant, 22 itérations)');

// ================================================================ 3) pas de 2 m : bicubique + modelé fin
const NV = 4065, X0 = -4064, G2 = { n: NV, c: 2, x0: X0 }, NN = NV * NV;
const H = new Float32Array(NN);
{ const n = G8.n; const cr = (p0, p1, p2, p3, t) => p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
  const row = new Float32Array(4);
  for (let j = 0; j < NV; j++) { const fz = (X0 + j * 2 - G8.x0) / G8.c, jj = Math.floor(fz), tz = fz - jj;
    for (let i = 0; i < NV; i++) { const fx = (X0 + i * 2 - G8.x0) / G8.c, ii = Math.floor(fx), tx = fx - ii;
      for (let m = -1; m <= 2; m++) { const r = clamp(jj + m, 0, n - 1) * n; row[m + 1] = cr(H8[r + clamp(ii - 1, 0, n - 1)], H8[r + clamp(ii, 0, n - 1)], H8[r + clamp(ii + 1, 0, n - 1)], H8[r + clamp(ii + 2, 0, n - 1)], tx); }
      H[j * NV + i] = cr(row[0], row[1], row[2], row[3], tz); } } }
lap('passage au pas de 2 m');
const sd2 = (x, z) => bil(G8, SD, x, z);
const z8 = (A, x, z) => bil(G8, A, x, z);
{ for (let j = 0; j < NV; j++) { const z = X0 + j * 2; for (let i = 0; i < NV; i++) { const x = X0 + i * 2, o = j * NV + i;
  const sd = sd2(x, z); if (sd < -60) continue;
  const h = H[o], mont = sstep(160, 420, h) * (1 - z8(ZONE.desertN, x, z)), des = z8(ZONE.desertN, x, z), erg = z8(ZONE.erg, x, z);
  const cote = sstep(2, 40, Math.abs(sd));
  let d = mont * (3.2 * (ridged(x / 75, z / 75, 3) - 0.35) + 1.1 * perlin(x / 17, z / 17))
        + (1 - mont) * (1 - des) * (1 - erg) * (0.55 * perlin(x / 95 + 3, z / 95) + 0.22 * perlin(x / 23, z / 23 + 5) + 0.08 * perlin(x / 6, z / 6))
        + des * (1 - erg) * (0.8 * perlin(x / 29, z / 29) + 0.3 * perlin(x / 9, z / 9));
  // haute montagne : arêtes déchiquetées et faces rocheuses (silhouettes non lisses), amplitude proportionnelle à l'altitude
  const m2 = sstep(250, 650, h) * (1 - des);
  // (finalisation : ces arêtes au bruit ridged taillaient de grandes faces planes et des plis vifs ; elles s'effacent hors de la zone
  // ouverte, remplacées par l'érosion au pas de 4 m ci-dessous)
  if (m2 > 0) { const wf = FIN ? z8(WF8, x, z) : 0;
    // finalisation : haute montagne (> 500 m) : escarpements et couloirs rocheux à l'échelle de 150 m (domaine déformé : pas de plis rectilignes)
    if (wf > 0) { const hm = sstep(480, 760, h) * wf; if (hm > 0) { const qx = x + 60 * perlin(x / 140 + 7, z / 140), qz = z + 60 * perlin(x / 140, z / 140 - 7); d += hm * 0.05 * h * (ridged(qx / 150 + 1.9, qz / 150 - 6.3, 3) - 0.5); } } d += m2 * ((1 - wf) * 0.034 * h * (ridged(x / 170 + 4.4, z / 170 - 2.2, 4) - 0.45) + (1 - 0.4 * wf) * 0.011 * h * (ridged(x / 48 - 1.3, z / 48 + 3.7, 3) - 0.45)); } // le grain rocheux fin (48 m) reste
  H[o] = h + d * cote; } } }
lap('modelé fin');
// ================================================================ 3 bis) finalisation : érosion des montagnes de l'ouest au pas de 4 m
// Même loi de puissance du courant qu'au pas de 8 m, mais assez fine pour tailler des ravines dendritiques dans les versants
// (références : Alpes, versants ravinés et cônes d'éboulis), puis éboulis : relaxation des talus au-delà de 38°, la matière
// glisse et s'accumule au pied des parois. Seul l'écart (érodé − initial) est ajouté au relief de 2 m.
if (FIN) {
  const bx0 = -3700, bz0 = -1600, c4 = 4, nx = 851, nz = 1126, N4 = nx * nz, H4 = new Float32Array(N4), W4 = new Float32Array(N4);
  const at = (i, j) => ((bz0 - X0) / 2 + j * 2) * NV + (bx0 - X0) / 2 + i * 2;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const o = j * nx + i, x = bx0 + i * c4, z = bz0 + j * c4; H4[o] = H[at(i, j)];
    W4[o] = sstep(70, 240, H4[o]) * z8(WF8, x, z) * (1 - z8(ZONE.desertN, x, z)) * sstep(20, 150, sd2(x, z)) * (i && j && i < nx - 1 && j < nz - 1 ? 1 : 0); }
  const H4o = H4.slice();
  for (let o = 0; o < N4; o++) { if (W4[o] <= 0) continue; const x = bx0 + (o % nx) * c4, z = bz0 + ((o / nx) | 0) * c4;
    H4[o] += W4[o] * (3 + 0.03 * H4[o]) * (fbm(x / 140 + 8.1, z / 140 - 1.3, 3) + 0.45 * fbm(x / 45, z / 45 + 2, 2)); }
  const NB = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];
  const rec = new Int32Array(N4), dist = new Float32Array(N4), A = new Float64Array(N4), ord = new Uint32Array(N4);
  const K = 0.012, ITER = 34, tal = c4 * Math.tan((38 * Math.PI) / 180);
  for (let it = 0; it < ITER; it++) {
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const o = j * nx + i; rec[o] = o; dist[o] = 1; if (i === 0 || j === 0 || i === nx - 1 || j === nz - 1) continue;
      let best = 0; for (const [di, dj, l] of NB) { const q = (j + dj) * nx + i + di, s = (H4[o] - H4[q]) / (l * c4); if (s > best) { best = s; rec[o] = q; dist[o] = l * c4; } } }
    for (let o = 0; o < N4; o++) ord[o] = o;
    ord.sort((a, b) => H4[a] - H4[b]);
    A.fill(c4 * c4);
    for (let k = N4 - 1; k >= 0; k--) { const o = ord[k]; if (rec[o] !== o) A[rec[o]] += A[o]; }
    for (let k = 0; k < N4; k++) { const o = ord[k], r = rec[o]; if (r === o || W4[o] <= 0) continue;
      const F = (K * W4[o] * (1 + 3 * sstep(450, 800, H4[o])) * Math.sqrt(A[o])) / dist[o]; H4[o] = (H4[o] + F * H4[r]) / (1 + F); } // couloirs plus marqués en altitude
    { const T = H4.slice(); for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = j * nx + i; if (W4[o] <= 0) continue;
      H4[o] = lerp(T[o], (T[o - 1] + T[o + 1] + T[o - nx] + T[o + nx]) / 4, 0.1 * W4[o]); } }
    // éboulis : la matière au-delà du talus de 38° descend vers le voisin aval (conservatif, taux 1/8 : stable)
    if (it % 2 === 1) { const D = new Float32Array(N4);
      for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = j * nx + i; if (W4[o] <= 0) continue;
        for (const q of [o + 1, o + nx]) { if (W4[q] <= 0) continue; const dh = H4[o] - H4[q], ex = Math.abs(dh) - tal; if (ex <= 0) continue; const m = 0.125 * ex * Math.sign(dh) * Math.min(W4[o], W4[q]); D[o] -= m; D[q] += m; } }
      for (let o = 0; o < N4; o++) H4[o] += D[o]; }
  }
  // écart érodé − initial, ajouté au relief de 2 m (bilinéaire sur la grille de 4 m)
  let dmin = 0, dmax = 0;
  for (let j = 0; j < (nz - 1) * 2; j++) for (let i = 0; i < (nx - 1) * 2; i++) { const fi = i / 2, fj = j / 2, i0 = fi | 0, j0 = fj | 0, a = fi - i0, b = fj - j0, o = j0 * nx + i0;
    const d = lerp(lerp(H4[o] - H4o[o], H4[o + 1] - H4o[o + 1], a), lerp(H4[o + nx] - H4o[o + nx], H4[o + nx + 1] - H4o[o + nx + 1], a), b);
    if (d < dmin) dmin = d; if (d > dmax) dmax = d; H[((bz0 - X0) / 2 + j) * NV + (bx0 - X0) / 2 + i] += d; }
  lap(`érosion des montagnes de l'ouest (4 m, ${ITER} itérations) : écart ${dmin.toFixed(1)} à +${dmax.toFixed(1)} m`);
}

// ================================================================ 4) désert au pas de 2 m : strates des parois, dunes, plateau des pyramides, oasis
const pente = (o) => { const i = o % NV, j = (o / NV) | 0; if (i < 1 || j < 1 || i > NV - 2 || j > NV - 2) return 0; return Math.hypot(H[o + 1] - H[o - 1], H[o + NV] - H[o - NV]) / 4; };
{ const Sx = 13; const strate = (h) => { const q = h / Sx, f = q - Math.floor(q); return (Math.floor(q) + sstep(0.18, 0.82, f)) * Sx; };
  const T = new Float32Array(NN); T.set(H);
  for (let o = 0; o < NN; o++) { const i = o % NV, j = (o / NV) | 0, x = X0 + i * 2, z = X0 + j * 2; const dN = z8(ZONE.desertN, x, z); if (dN < 0.3) continue;
    const p = pente(o); const w = sstep(0.75, 1.4, p) * dN; if (w <= 0) continue; T[o] = lerp(H[o], strate(H[o]), 0.55 * w); }
  H.set(T); }
const pyr = P.PLATEAU_PYRAMIDES;
{ for (let j = 0; j < NV; j++) { const z = X0 + j * 2; for (let i = 0; i < NV; i++) { const x = X0 + i * 2, o = j * NV + i;
  const erg = z8(ZONE.erg, x, z), sd = sd2(x, z); if (erg <= 0.001 || sd < -20) continue;
  let masque = erg * sstep(10, 220, sd);
  const dp = Math.hypot(x - pyr.x, z - pyr.z); masque *= sstep(pyr.r + 40, pyr.r + 320, dp);
  for (const l of P.LACS) if (l.oasis) masque *= sstep(l.r + 120, l.r + 420, Math.hypot(x - l.x, z - l.z));
  if (masque <= 0) continue;
  // dunes linéaires à crête vive (versant doux au vent, face d'avalanche ≤ 34°), crêtes sinueuses, couloirs inter-dunes
  const a = 0.32 + 0.25 * fbm(x / 2600, z / 2600, 2), ca = Math.cos(a), sa = Math.sin(a);
  const ux = x * ca + z * sa, uz = -x * sa + z * ca, lam = 190 + 50 * fbm(x / 1500 + 5, z / 1500, 2);
  const u = ux / lam + 0.55 * fbm(uz / 650, ux / 2200, 3), f = u - Math.floor(u);
  const prof = f < 0.72 ? Math.pow(f / 0.72, 1.35) : Math.pow(1 - (f - 0.72) / 0.28, 1.15);
  const A = 30 * clamp(0.5 + 0.7 * fbm(uz / 900 + 2, ux / 900, 3), 0.15, 1);
  const u2 = (x * 0.8 - z * 0.6) / 70 + 0.3 * perlin(x / 300, z / 300), f2 = u2 - Math.floor(u2);
  const p2 = f2 < 0.7 ? f2 / 0.7 : 1 - (f2 - 0.7) / 0.3;
  H[o] += masque * (A * prof + 3.2 * p2 * p2); } } }
// plateau des pyramides : dalle calcaire dégagée, rebord en escarpement de 10 à 15 m
{ for (let j = 0; j < NV; j++) { const z = X0 + j * 2; if (Math.abs(z - pyr.z) > pyr.r + 500) continue; for (let i = 0; i < NV; i++) { const x = X0 + i * 2; if (Math.abs(x - pyr.x) > pyr.r + 500) continue;
  const o = j * NV + i, r = Math.hypot(x - pyr.x, z - pyr.z) * (1 + 0.12 * fbm(x / 200, z / 200, 2)); const w = 1 - sstep(pyr.r, pyr.r + 130, r);
  const t = 1 - sstep(pyr.r + 130, pyr.r + 420, r); // raccord doux au-delà de l'escarpement
  const sol = pyr.sol + 0.6 * perlin(x / 40, z / 40);
  H[o] = lerp(lerp(H[o], Math.min(H[o], sol - 12), t * 0.6), sol, w); } } }
lap('désert : strates, dunes, plateau des pyramides');

// érosion thermique : talus ≤ 52° hors des falaises voulues (côtes, canyons et mesas, palissades), 16 passes
{ const tal = 2 * Math.tan((52 * Math.PI) / 180), LIB = new Uint8Array(NN);
  for (let o = 0; o < NN; o++) { const x = X0 + (o % NV) * 2, z = X0 + ((o / NV) | 0) * 2; LIB[o] = z8(FAL, x, z) > 0.2 || z8(ZONE.desertN, x, z) > 0.3 || (x > 2050 && x < 2300 && z > -2100 && z < -700) ? 0 : 1; }
  const D = new Float32Array(NN);
  for (let it = 0; it < 0; it++) { D.fill(0); // désactivée : en explicite, elle oscillait et créait des marches par paires de cases
    for (let j = 1; j < NV - 1; j++) for (let i = 1; i < NV - 1; i++) { const o = j * NV + i; if (!LIB[o]) continue;
      for (const q of [o + 1, o + NV]) { const dh = H[o] - H[q]; if (Math.abs(dh) <= tal || !LIB[q]) continue; const m = (Math.abs(dh) - tal) * 0.25 * Math.sign(dh); D[o] -= m; D[q] += m; } }
    for (let o = 0; o < NN; o++) H[o] += D[o]; } }
lap("érosion thermique (talus 52°)");
// ================================================================ 5) villes en plaine (sol plat + microrelief de 0,6 m), raccord sur 350 m
for (const v of P.VILLES) { const R = v.r + 350;
  for (let j = 0; j < NV; j++) { const z = X0 + j * 2; if (Math.abs(z - v.z) > R) continue; for (let i = 0; i < NV; i++) { const x = X0 + i * 2; if (Math.abs(x - v.x) > R) continue;
    const o = j * NV + i, d = Math.hypot(x - v.x, z - v.z); if (d > R) continue; const sd = sd2(x, z); if (sd < 0) continue;
    const w = (1 - sstep(v.r, R, d)) * sstep(0, 70, sd);
    const sol = lerp(0.3 + 0.025 * sd, v.sol, sstep(0, 70, sd)) + 0.6 * perlin(x / 55, z / 55);
    H[o] = lerp(H[o], sol, w); } } }
lap('villes en plaine');

// ================================================================ 6) fleuves et lacs (lit, berges, plaine alluviale) d'après les splines
const eau = { rivieres: [], lacs: [], mer: { niveau: 0 } };
const HUM = new Uint8Array(NN); // humidité des berges (masque)
const RIVE = new Float32Array(NN).fill(Infinity); // distance au bord de l'eau (contrôles)
for (const r of RIVIERES) {
  const pts = courbe(r.pts, 6);
  // finalisation : le raccord au relief s'achève AVANT le bord du champ (rayon R). Livré : pour les fleuves larges (Hudson, Seine,
  // Tamise), le fondu allait au-delà de 260 m et était coupé net (marche de 14 m sur la rive ouest de l'Hudson). Un rayon plus grand
  // ne suffit pas : loin du lit, le point le plus proche saute d'un méandre à l'autre et la largeur avec lui (marches de 5 à 10 m).
  const R = FIN ? Math.ceil(Math.max(260, ...r.pts.map((q) => { const hw = q[3] / 2; return hw * 1.35 + 10 + 60; }))) : 260;
  const c = champ(G2, pts, R);
  for (let o = 0; o < NN; o++) { const d = c.d[o]; if (!(d < R)) continue;
    const i = o % NV, j = (o / NV) | 0, x = X0 + i * 2, z = X0 + j * 2;
    const L = c.attr(o, 2), hw = c.attr(o, 3) / 2, D = c.attr(o, 4), bh = c.attr(o, 5), sd = sd2(x, z);
    if (sd < -30) continue;
    const bankW = 10 + hw * 0.35, plaineW = 40 + hw * 1.2, blend = 120 + hw * 0.8;
    let T;
    if (d < hw) { const t = d / hw; T = L + 0.35 - (D + 0.35) * (1 - t * t) + 0.25 * perlin(x / 9, z / 9) * t; }
    else T = L + 0.35 + bh * sstep(0, bankW, d - hw) + (FIN ? 0.12 * sstep(0, 3, d - hw) : 0); // finalisation : liseré de berge de 12 cm (berge ≥ 0,35 m dans les méandres serrés)
    let f1 = hw + bankW + plaineW + blend, f0 = hw + bankW + plaineW * 0.3; if (FIN) { f1 = Math.min(f1, R - 4); f0 = Math.max(hw + bankW, Math.min(f0, f1 - 40)); }
    const w = d < hw + bankW ? 1 : 1 - sstep(f0, f1, d);
    let h = lerp(H[o], d < hw + bankW ? T : L + 0.35 + bh, w);
    if (d < hw) h = Math.min(h, T); // lit : jamais au-dessus du profil
    else if (d < hw + bankW && sd > 25) h = Math.max(h, T); // berge : toujours au-dessus de l'eau à terre (pas de fuite ni de trou)
    H[o] = h;
    const dr = d - hw; if (Math.abs(dr) < Math.abs(RIVE[o])) RIVE[o] = dr;
    if (dr > -6 && dr < 22) HUM[o] = Math.max(HUM[o], Math.round(255 * (1 - sstep(4, 22, dr))));
  }
  // spline exportée : un point tous les ~40 m
  const sp = []; let last = -1e9; for (const q of pts) if (q.s - last >= 40 || q === pts[pts.length - 1]) { sp.push({ x: +q[0].toFixed(1), z: +q[1].toFixed(1), niveau: +q[2].toFixed(2), largeur: +q[3].toFixed(1), profondeur: +q[4].toFixed(2) }); last = q.s; }
  eau.rivieres.push({ id: r.id, nom: r.nom, points: sp, longueur_m: Math.round(pts[pts.length - 1].s) });
}
for (const il of P.ILES) { const r = RIVIERES.find((q) => q.id === il.riviere); const pts = courbe(r.pts, 6);
  let best = pts[0], bd = Infinity; for (const q of pts) { const d = Math.hypot(q[0] - il.x, q[1] - il.z); if (d < bd) { bd = d; best = q; } }
  const k = pts.indexOf(best), q2 = pts[Math.min(k + 1, pts.length - 1)], a = Math.atan2(q2[1] - best[1], q2[0] - best[0]), ca = Math.cos(a), sa = Math.sin(a);
  for (let j = 0; j < NV; j++) { const z = X0 + j * 2; if (Math.abs(z - il.z) > il.a + 20) continue; for (let i = 0; i < NV; i++) { const x = X0 + i * 2; if (Math.abs(x - il.x) > il.a + 20) continue;
    const lx = (x - il.x) * ca + (z - il.z) * sa, lz = -(x - il.x) * sa + (z - il.z) * ca, e = Math.hypot(lx / il.a, lz / il.b); if (e > 1.6) continue;
    const o = j * NV + i, hi = best[2] + il.h * (1 - sstep(0.75, 1.0, e)) - (best[4] + 0.5) * sstep(1.0, 1.6, e);
    if (e < 1.6) H[o] = Math.max(H[o], hi); } } }
for (const l of P.LACS) {
  const R = l.r + (l.oasis ? 520 : 260);
  for (let j = 0; j < NV; j++) { const z = X0 + j * 2; if (Math.abs(z - l.z) > R) continue; for (let i = 0; i < NV; i++) { const x = X0 + i * 2; if (Math.abs(x - l.x) > R) continue;
    const o = j * NV + i, ang = Math.atan2(z - l.z, x - l.x), rr = Math.hypot(x - l.x, z - l.z) / (1 + 0.16 * fbm(Math.cos(ang) * 1.3 + 4, Math.sin(ang) * 1.3, 3));
    if (rr > R) continue;
    let T;
    if (rr < l.r) { const t = rr / l.r; T = l.L + 0.35 - (l.D + 0.35) * (1 - t * t); }
    else T = l.L + 0.35 + (l.oasis ? 1.6 : 2.5) * sstep(0, 25, rr - l.r);
    const plat = l.oasis ? 170 : 60; // oasis : anneau plat réservé à la palmeraie
    const w = rr < l.r + 25 ? 1 : 1 - sstep(l.r + plat, R, rr);
    let h = lerp(H[o], rr < l.r + 25 ? T : l.L + 0.35 + (l.oasis ? 1.6 + 0.4 * perlin(x / 30, z / 30) : 2.5), w);
    if (rr < l.r) h = Math.min(h, T); else if (rr < l.r + 25) h = Math.max(h, T);
    H[o] = h;
    const dr = rr - l.r; if (Math.abs(dr) < Math.abs(RIVE[o])) RIVE[o] = dr;
    if (dr > -6 && dr < 20) HUM[o] = Math.max(HUM[o], Math.round(255 * (1 - sstep(4, 20, dr))));
  } }
  const pts = []; for (let k = 0; k < 48; k++) { const a = (k / 48) * 2 * Math.PI; const fr = 1 + 0.16 * fbm(Math.cos(a) * 1.3 + 4, Math.sin(a) * 1.3, 3);
    const rr = (l.r + 14) * fr; pts.push({ x: +(l.x + Math.cos(a) * rr).toFixed(1), z: +(l.z + Math.sin(a) * rr).toFixed(1) }); }
  eau.lacs.push({ id: l.id, nom: l.nom, niveau: l.L, profondeur: l.D, points: pts });
}
lap('fleuves, îles et lacs');

// ================================================================ 7) sentier de l'Aurore : marche à pente plafonnée, lacets, couloir taillé
const hAt = (x, z) => bil(G2, H, x, z);
// finalisation : le sentier est dans la zone ouverte figée : on reprend celui du relief livré (tracé et couloir taillé identiques)
const sentier = FIN ? JSON.parse(readFileSync(path.join(REF, 'sentier_aurore.json'), 'utf8')) : (() => {
  // plus court chemin (A*) sur une grille de 4 m, chaque pas à pente ≤ penteMax (au-delà : interdit, sauf 25 m autour du sommet
  // où la pente est seulement pénalisée) : les lacets naissent d'eux-mêmes sur les versants raides.
  const S = P.SENTIER, [sx, sz] = S.depart, [fx, fz] = S.sommet, c = 8; let [tx, tz] = S.arete;
  { let bh = -1e9; for (let dz = -90; dz <= 90; dz += 2) for (let dx = -40; dx <= 40; dx += 4) { const v = hAt(S.arete[0] + dx, S.arete[1] + dz); if (v > bh) { bh = v; tx = S.arete[0] + dx; tz = S.arete[1] + dz; } } } // A* jusqu'au pied de l'arête finale, puis ligne de crête
  const bx0 = Math.min(sx, tx) - 500, bz0 = Math.min(sz, tz) - 450, nx = Math.ceil((Math.max(sx, tx) + 500 - bx0) / c), nz = Math.ceil((Math.max(sz, tz) + 450 - bz0) / c);
  const hg = new Float32Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) hg[j * nx + i] = hAt(bx0 + i * c, bz0 + j * c);
  const idx = (x, z) => Math.round((z - bz0) / c) * nx + Math.round((x - bx0) / c), s0 = idx(sx, sz), s1 = idx(tx, tz);
  const MV = []; for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { if (!di && !dj) continue; if (Math.abs(di) === 2 && Math.abs(dj) === 2) continue; if ((Math.abs(di) === 2 || Math.abs(dj) === 2) && (di % 2 === 0 && dj % 2 === 0)) continue; MV.push([di, dj, Math.hypot(di, dj) * c]); }
  const g = new Float32Array(nx * nz).fill(Infinity), prev = new Int32Array(nx * nz).fill(-1), shut = new Uint8Array(nx * nz);
  const heap = []; const push = (f, o) => { heap.push([f, o]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
  const hx = (o) => Math.hypot((o % nx) * c + bx0 - tx, ((o / nx) | 0) * c + bz0 - tz);
  g[s0] = 0; push(hx(s0), s0);
  while (heap.length) { const [, o] = pop(); if (shut[o]) continue; shut[o] = 1; if (o === s1) break; const i = o % nx, j = (o / nx) | 0;
    for (const [di, dj, L] of MV) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue; const q = jj * nx + ii; if (shut[q]) continue;
      const sl = Math.abs(hg[q] - hg[o]) / L, lim = S.penteMax;
      if (sl > lim && hx(q) > 20) continue;
      const cost = L * (1 + 2 * sl * sl);
      if (g[o] + cost < g[q]) { g[q] = g[o] + cost; prev[q] = o; push(g[q] + hx(q), q); } } }
  if (prev[s1] < 0) throw new Error('sentier : aucun chemin à pente plafonnée');
  const pts = []; for (let o = s1; o >= 0; o = prev[o]) pts.push([(o % nx) * c + bx0, ((o / nx) | 0) * c + bz0]); pts.reverse();
  console.log(`sentier : A* ${pts.length} nœuds`);
  { const n = Math.round(Math.hypot(fx - tx, fz - tz) / 4); for (let k = 1; k <= n; k++) pts.push([tx + ((fx - tx) * k) / n, tz + ((fz - tz) * k) / n]); }
  // lissage (moyenne glissante), rééchantillonnage tous les 2 m
  // rééchantillonnage tous les 2 m le long des segments du A* (sans lissage : un lissage couperait les lacets et raidirait la pente)
  const res = [pts[0]]; for (let k = 1; k < pts.length; k++) { const [ax, az] = pts[k - 1], [bx, bz] = pts[k], l = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.round(l / 2)); for (let q = 1; q <= m; q++) res.push([ax + ((bx - ax) * q) / m, az + ((bz - az) * q) / m]); }
  // profil : hauteurs du terrain lissées, pente plafonnée en avant et en arrière
  let zt = res.map((p) => hAt(p[0], p[1]));
  for (let pass = 0; pass < 2; pass++) zt = zt.map((v, i) => { let a = 0, n = 0; for (let k = Math.max(0, i - 2); k <= Math.min(zt.length - 1, i + 2); k++) { a += zt[k]; n++; } return a / n; });
  const dd = (i) => Math.hypot(res[i][0] - res[i - 1][0], res[i][1] - res[i - 1][1]);
  const pm = (i) => (Math.hypot(res[i][0] - fx, res[i][1] - fz) < 120 ? 0.84 : S.penteMax);
  for (let i = 1; i < zt.length; i++) zt[i] = Math.min(zt[i], zt[i - 1] + pm(i) * dd(i));
  zt[zt.length - 1] = hAt(fx, fz);
  for (let i = zt.length - 2; i >= 0; i--) zt[i] = Math.max(zt[i], zt[i + 1] - pm(i + 1) * dd(i + 1));
  { let m = 0, k0 = 0; zt.forEach((v, i) => { const e = Math.abs(v - hAt(res[i][0], res[i][1])); if (e > m) { m = e; k0 = i; } }); const n5 = zt.filter((v, i) => Math.abs(v - hAt(res[i][0], res[i][1])) > 5).length; console.log(`sentier : ${n5} points à plus de 5 m du terrain ; écart max profil/terrain ${m.toFixed(1)} m au point ${k0}/${zt.length} (${res[k0].map(Math.round)}), départ ${hAt(...res[0]).toFixed(1)} m`); }
  return res.map((p, i) => [p[0], p[1], zt[i]]);
})();
if (!FIN) { const pts = sentier.map((p) => p.slice()); let s = 0; pts[0].s = 0; for (let i = 1; i < pts.length; i++) { s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); pts[i].s = s; }
  const c = champ(G2, pts, 6), demi = P.SENTIER.largeur / 2;
  const couloir = () => { for (let o = 0; o < NN; o++) { const d = c.d[o]; if (!(d < 6)) continue; const zt = c.attr(o, 2); const w = 1 - sstep(demi, 6, d); H[o] = lerp(H[o], zt, w); } };
  couloir();
  // sommet : petite plate-forme de 6 m
  const [tx, tz] = P.SENTIER.sommet, top = sentier[sentier.length - 1][2];
  for (let j = 0; j < NV; j++) { const z = X0 + j * 2; if (Math.abs(z - tz) > 30) continue; for (let i = 0; i < NV; i++) { const x = X0 + i * 2; if (Math.abs(x - tx) > 30) continue;
    const d = Math.hypot(x - tx, z - tz), o = j * NV + i; H[o] = lerp(H[o], top, 1 - sstep(3, 28, d)); } }
  couloir();
  // lissage du couloir (3 passes, 8 m autour du tracé) : pas de marche entre deux lacets voisins
  for (let it = 0; it < 3; it++) { const T = new Map(); for (let o = 0; o < NN; o++) { if (!(c.d[o] < 6)) continue; T.set(o, (H[o - 1] + H[o + 1] + H[o - NV] + H[o + NV] + 2 * H[o]) / 6); } for (const [o, v] of T) H[o] = v; } }
lap(`sentier de l'Aurore : ${sentier.length} points`);
// ================================================================ 7 bis) finalisation : zone ouverte recopiée du relief livré, bande de raccord
// Dans la zone ouverte (union des capsules), chaque sommet reprend la valeur 16 bits du relief livré : écart nul par construction.
// Au-delà du bord, bande de raccord de BANDE m où le relief passe du livré au finalisé.
const BANDE = 50, FIGE = new Uint8Array(NN), ecart = { zone_ouverte_max_m: 0, bande_m: BANDE, bande_max_m: 0, hors_zone_max_m: 0 };
let R16REF = null;
if (FIN) { const b = readFileSync(path.join(REF, 'hauteur.r16')); R16REF = new Uint16Array(b.buffer, b.byteOffset, b.length / 2);
  for (let j = 0; j < NV; j++) { const z = X0 + j * 2; for (let i = 0; i < NV; i++) { const x = X0 + i * 2, o = j * NV + i, dz = sdZone(x, z), href = R16REF[o] * 0.016 - 60;
    if (dz <= 0) { FIGE[o] = 1; H[o] = href; continue; }
    const e = Math.abs(H[o] - href);
    if (dz <= BANDE) { H[o] = lerp(href, H[o], sstep(0, BANDE, dz)); if (e > ecart.bande_max_m) ecart.bande_max_m = e; } else if (e > ecart.hors_zone_max_m) ecart.hors_zone_max_m = e; } }
  lap(`zone ouverte figée (${FIGE.reduce((a, v) => a + v, 0)} sommets), écart avant raccord : bande ${ecart.bande_max_m.toFixed(1)} m, hors zone ${ecart.hors_zone_max_m.toFixed(1)} m`); }

// ================================================================ 8) sorties
const SCALE = 0.016, OFFSET = -60;
{ const r16 = new Uint16Array(NN); let hmin = Infinity, hmax = -Infinity; for (let o = 0; o < NN; o++) { const h = H[o]; r16[o] = FIGE[o] ? R16REF[o] : clamp(Math.round((h - OFFSET) / SCALE), 0, 65535); if (h < hmin) hmin = h; if (h > hmax) hmax = h; }
  writeFileSync(path.join(OUT, 'hauteur.r16'), Buffer.from(r16.buffer));
  // contrôle de la zone ouverte sur le fichier écrit (valeurs 16 bits) : écart au relief livré dans la zone, dans la bande, au-delà
  if (FIN) { let zMax = 0, bMax = 0, n = 0; for (let j = 0; j < NV; j++) { const z = X0 + j * 2; for (let i = 0; i < NV; i++) { const o = j * NV + i, dz = sdZone(X0 + i * 2, z); if (dz > BANDE) continue;
      const e = Math.abs(r16[o] - R16REF[o]) * SCALE; if (dz <= 0) { n++; if (e > zMax) zMax = e; } else if (e > bMax) bMax = e; } }
    ecart.zone_ouverte_max_m = +zMax.toFixed(3); ecart.zone_ouverte_sommets = n; ecart.bande_apres_raccord_max_m = +bMax.toFixed(2); ecart.bande_max_m = +ecart.bande_max_m.toFixed(2); ecart.hors_zone_max_m = +ecart.hors_zone_max_m.toFixed(1);
    lap(`écart au relief livré : zone ouverte ${zMax} m (${n} sommets), bande de ${BANDE} m ≤ ${bMax.toFixed(2)} m`); }
  writeFileSync(path.join(OUT, 'relief_info.json'), JSON.stringify({ version: 'terrain v3', sommets: NV, pas_m: 2, x0_m: X0, composants: 16, sections: 2, quads_par_section: 127, grille_wp: 2,
    echelle_cm: [200, 200, 204.8], centre_cm: [0, 0, 46428.8], codage: 'h_m = v * 0.016 - 60', hmin, hmax, masques: { n: 4096, x0_m: -4096, pas_m: 2 },
    source: 'unreal/relief/terrain_v3.mjs + plan_v3.mjs (relief neuf, rien de l’ancien)' + (FIN ? ' ; finalisation du 2026-11-30' : ' ; version livrée (--livre)'), duree_s: (Date.now() - t0) / 1000 }, null, 1));
  lap(`hauteur.r16 : ${hmin.toFixed(1)} à ${hmax.toFixed(1)} m`); }
// pente (degrés)
const PENTE = new Float32Array(NN);
for (let j = 1; j < NV - 1; j++) for (let i = 1; i < NV - 1; i++) { const o = j * NV + i; PENTE[o] = (Math.atan(Math.hypot(H[o + 1] - H[o - 1], H[o + NV] - H[o - NV]) / 4) * 180) / Math.PI; }
// masques (même canaux que la v1) : A = roche, sable, neige, route ; B = sol sec, mousse, humidité, chemin
const NM = 4096, A = new Uint8Array(NM * NM * 4), B = new Uint8Array(NM * NM * 4); const c8 = (v) => clamp(Math.round(v * 255), 0, 255);
const SENT = new Uint8Array(NN); { const pts = sentier.map((p) => p.slice()); let s = 0; pts[0].s = 0; for (let i = 1; i < pts.length; i++) { s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); pts[i].s = s; }
  const c = champ(G2, pts, 4); for (let o = 0; o < NN; o++) if (c.d[o] < 4) SENT[o] = c8(1 - sstep(1.2, 3.2, c.d[o])); }
for (let j = 0; j < NM; j++) { const z = -4096 + 2 * j; for (let i = 0; i < NM; i++) { const x = -4096 + 2 * i, q = (j * NM + i) * 4;
  const ii = i - 16, jj = j - 16; if (ii < 0 || jj < 0 || ii >= NV || jj >= NV) { A[q + 1] = 255; continue; }
  const o = jj * NV + ii, h = H[o], p = PENTE[o], sd = sd2(x, z);
  const dN = z8(ZONE.desertN, x, z), erg = z8(ZONE.erg, x, z);
  const DZ = desert(x, z, true), dT = DZ.dT;
  const pole = sstep(-120, 60, x > 1100 && z < -2500 ? sdPole(x, z) : sdPoly(COTE_POLE, x, z)), froid = DZ.froid;
  const n1 = fbm(x / 160, z / 160, 3);
  let roche = sstep(33, 46, p + 6 * n1) * (1 - erg * 0.7);
  roche = Math.max(roche, dN * sstep(24, 38, p)); // parois des canyons et rebords des mesas
  let sable = Math.max(erg, dT * clamp(0.35 + 0.8 * fbm(x / 500 + 9, z / 500, 3), 0, 1) * sstep(1500, 2100, DZ.zs));
  if (sd < 70 && h < 3.2 && FAL[0] >= 0) sable = Math.max(sable, (1 - sstep(1.8, 3.2, h)) * (1 - z8(FAL, x, z)) * (1 - pole));
  let neige = sstep(580 + 50 * n1, 700 + 50 * n1, h) * (1 - sstep(46, 60, p));
  neige = Math.max(neige, pole * (1 - sstep(38, 55, p)), froid * clamp(0.25 + 0.6 * fbm(x / 300, z / 300, 3), 0, 1) * (1 - sstep(30, 45, p)));
  let sec = Math.max(dN, dT * 0.8) * (1 - erg);
  const mousse = sstep(120, 260, h) * (1 - sstep(520, 640, h)) * (1 - dN) * (1 - erg) * clamp(0.55 + 0.7 * n1, 0, 1);
  let hum = HUM[o] / 255; if (sd > -10 && sd < 45 && h < 1.4) hum = Math.max(hum, 1 - sstep(0.6, 1.4, h)); // sable mouillé plus sombre au bord de la mer
  A[q] = c8(roche); A[q + 1] = c8(sable * (1 - neige)); A[q + 2] = c8(neige); A[q + 3] = 0;
  B[q] = c8(sec); B[q + 1] = c8(mousse); B[q + 2] = c8(hum); B[q + 3] = SENT[o];
} }
const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = (b) => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function png(file, w, h, data, ch = 4) {
  const raw = Buffer.alloc((w * ch + 1) * h); for (let y = 0; y < h; y++) { raw[y * (w * ch + 1)] = 0; Buffer.from(data.buffer, data.byteOffset + y * w * ch, w * ch).copy(raw, y * (w * ch + 1) + 1); }
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = ch === 4 ? 6 : 2;
  writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]));
}
png(path.join(OUT, 'masques_a.png'), NM, NM, A); png(path.join(OUT, 'masques_b.png'), NM, NM, B);
lap('masques 4096²');
// aperçu du plan : teintes hypsométriques + ombrage (soleil au nord-ouest) + surfaces, 1024² (8 m par pixel)
function apercu(fichier, ax0, az0, taille, M) { const Pp = new Uint8Array(M * M * 3), px = taille / M;
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const wx = ax0 + (x + 0.5) * px, wz = az0 + (y + 0.5) * px;
    const i = Math.round((wx - X0) / 2), j = Math.round((wz - X0) / 2), q = (y * M + x) * 3; if (i < 2 || j < 2 || i > NV - 3 || j > NV - 3) { Pp.set([36, 70, 112], q); continue; }
    const o = j * NV + i, h = H[o], gx = (H[o + 2] - H[o - 2]) / 8, gz = (H[o + 2 * NV] - H[o - 2 * NV]) / 8;
    const nx = -gx, nz = -gz, nl = Math.hypot(nx, 1, nz), sh = clamp(((nx * -0.6 + 1 * 0.7 + nz * -0.6) / nl) * 1.15, 0.25, 1.25);
    let c;
    if (h < 0) { const d = clamp(-h / 30, 0, 1); c = [lerp(80, 30, d), lerp(185, 70, d), lerp(190, 120, d)]; }
    else { const mi = i + 16, mj = j + 16, qq = (Math.min(NM - 1, mj) * NM + Math.min(NM - 1, mi)) * 4;
      const t = clamp(h / 950, 0, 1); c = t < 0.08 ? [lerp(120, 150, t / 0.08), lerp(165, 175, t / 0.08), 95] : t < 0.4 ? [lerp(150, 175, (t - 0.08) / 0.32), lerp(175, 150, (t - 0.08) / 0.32), lerp(95, 100, (t - 0.08) / 0.32)] : [lerp(175, 150, (t - 0.4) / 0.6), lerp(150, 140, (t - 0.4) / 0.6), lerp(100, 135, (t - 0.4) / 0.6)];
      const mix = (col, w) => { c = c.map((v, k) => v + (col[k] - v) * w); };
      mix([214, 184, 128], B[qq] / 255 * 0.8); mix([235, 214, 160], A[qq + 1] / 255); mix([150, 125, 110], A[qq] / 255 * 0.7); mix([245, 248, 252], A[qq + 2] / 255);
      c = c.map((v) => v * sh); }
    Pp[q] = clamp(c[0], 0, 255); Pp[q + 1] = clamp(c[1], 0, 255); Pp[q + 2] = clamp(c[2], 0, 255); }
  // eau douce : lits sous le niveau des fleuves et lacs
  png(path.join(OUT, fichier), M, M, Pp, 3); }
apercu('plan_relief.png', -4096, -4096, 8192, 1024);
apercu('apercu_zone_ouverte.png', -3900, -1500, 4400, 1100);
// eau, régions, sentier
eau.mer = { niveau: 0, cote: COTE.map(([x, z]) => ({ x, z })), cote_pole: COTE_POLE.map(([x, z]) => ({ x, z })) };
writeFileSync(path.join(OUT, 'eau_v3.json'), JSON.stringify(eau));
writeFileSync(path.join(OUT, 'sentier_aurore.json'), JSON.stringify(sentier.map((p) => [+p[0].toFixed(2), +p[1].toFixed(2), +p[2].toFixed(2)])));
const regions = P.DESTINATIONS.map((d) => { const h = hAt(d.x, d.z); return { id: d.id, nom: d.nom, x: d.x, z: d.z, h: +h.toFixed(2), ue: [d.x * 100, d.z * 100, Math.round(h * 100)] }; });
writeFileSync(path.join(OUT, 'regions.json'), JSON.stringify(regions, null, 1));
writeFileSync(path.join(OUT, 'pyramides.json'), JSON.stringify(P.PYRAMIDES.map((p) => ({ ...p, sol: +hAt(p.x, p.z).toFixed(2) }))));

// ================================================================ contrôles chiffrés
const ctrl = { villes: {}, chaine: {}, sentier: {}, rivieres: {}, marches: {}, mer_interieure: 0 };
for (const v of P.VILLES) { let mn = Infinity, mx = -Infinity, mnT = Infinity, mxT = -Infinity;
  for (let j = 0; j < NV; j += 2) { const z = X0 + j * 2; if (Math.abs(z - v.z) > 400) continue; for (let i = 0; i < NV; i += 2) { const x = X0 + i * 2; if (Math.hypot(x - v.x, z - v.z) > 400) continue;
    const h = H[j * NV + i]; mnT = Math.min(mnT, h); mxT = Math.max(mxT, h); if (h > 0.5 && !(Math.abs(RIVE[j * NV + i]) < 30 || RIVE[j * NV + i] < 0)) { mn = Math.min(mn, h); mx = Math.max(mx, h); } } }
  ctrl.villes[v.id] = { relief_terre_m: +(mx - mn).toFixed(1), relief_total_m: +(mxT - mnT).toFixed(1), min: +mn.toFixed(1), max: +mx.toFixed(1) }; }
for (const c of P.CHAINE.filter((q) => q.nom)) { let mx = -Infinity; for (let dz = -60; dz <= 60; dz += 2) for (let dx = -60; dx <= 60; dx += 2) mx = Math.max(mx, hAt(c.x + dx, c.z + dz));
  ctrl.chaine[c.nom] = { type: c.type, prevu: c.h, mesure_max_r60: +mx.toFixed(1), centre: +hAt(c.x, c.z).toFixed(1) }; }
{ let pmax = 0, plong = 0, n35 = 0, n45 = 0; for (let k = 2; k < sentier.length; k++) { const a = sentier[k - 2], b = sentier[k]; const d = Math.hypot(b[0] - sentier[k - 1][0], b[1] - sentier[k - 1][1]) + Math.hypot(sentier[k - 1][0] - a[0], sentier[k - 1][1] - a[1]); const s = Math.abs(hAt(b[0], b[1]) - hAt(a[0], a[1])) / d; if (s > 0.7) n35++; if (s > 1) n45++; if (s > pmax) { pmax = s; ctrl.sentier.ou = [k, +a[0].toFixed(0), +a[1].toFixed(0), +hAt(a[0], a[1]).toFixed(1), +hAt(b[0], b[1]).toFixed(1), +d.toFixed(2), +a[2].toFixed(1), +b[2].toFixed(1)]; } plong += Math.hypot(sentier[k][0] - sentier[k - 1][0], sentier[k][1] - sentier[k - 1][1]); }
  ctrl.sentier = { ...ctrl.sentier, points_plus_35deg: n35, points_plus_45deg: n45, points: sentier.length, longueur_m: Math.round(plong), pente_max_pct: +(pmax * 100).toFixed(1), pente_max_deg: +((Math.atan(pmax) * 180) / Math.PI).toFixed(1), depart_h: +hAt(...P.SENTIER.depart).toFixed(1), sommet_h: +hAt(...P.SENTIER.sommet).toFixed(1) }; }
for (const r of eau.rivieres) { let monotone = true, minBerge = Infinity; for (let k = 1; k < r.points.length; k++) if (r.points[k].niveau > r.points[k - 1].niveau + 1e-6) monotone = false;
  for (const p of r.points) { const nxt = r.points[Math.min(r.points.indexOf(p) + 1, r.points.length - 1)], prv = r.points[Math.max(r.points.indexOf(p) - 1, 0)];
    const dx = nxt.x - prv.x, dz = nxt.z - prv.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
    for (const sgn of [-1, 1]) { const x = p.x + sgn * nx * (p.largeur / 2 + 4), z = p.z + sgn * nz * (p.largeur / 2 + 4); if (sd2(x, z) > 40 && !P.LACS.some((l) => Math.hypot(x - l.x, z - l.z) < l.r + 40)) minBerge = Math.min(minBerge, hAt(x, z) - p.niveau); } }
  ctrl.rivieres[r.id] = { longueur_m: r.longueur_m, points: r.points.length, niveau_monotone: monotone, berge_min_au_dessus_eau_m: +minBerge.toFixed(2) }; }
{ let n55 = 0, n55b = 0, nTerre = 0, sautMax = 0, sautO = 0; const fal = (x, z) => z8(FAL, x, z) > 0.2 || z8(ZONE.desertN, x, z) > 0.3;
  for (let j = 1; j < NV - 1; j += 1) for (let i = 1; i < NV - 1; i += 1) { const o = j * NV + i; if (H[o] < 0.5) continue; nTerre++;
    const x = X0 + i * 2, z = X0 + j * 2; if (PENTE[o] > 55 && !fal(x, z)) { n55++; if (H[o] < 300) n55b++; }
    // marche : courbure (second ordre) anormale, indépendante de la pente
    const lap2 = Math.abs(H[o - 1] + H[o + 1] - 2 * H[o]); if (lap2 > sautMax && !fal(x, z) && H[o] < 600) { sautMax = lap2; sautO = o; } }
  ctrl.marches = { cases_terre: nTerre, cases_plus_55deg_hors_falaises: n55, part_pct: +((100 * n55) / nTerre).toFixed(3), dont_sous_300m: n55b, courbure_max_m_hors_falaises_sous_600m: +sautMax.toFixed(2), ou: [X0 + (sautO % NV) * 2, X0 + ((sautO / NV) | 0) * 2] }; }
{ let n = 0; for (let j = 0; j < NV; j += 4) for (let i = 0; i < NV; i += 4) { const x = X0 + i * 2, z = X0 + j * 2, o = j * NV + i; if (H[o] < 0 && sd2(x, z) > 300 && !(RIVE[o] < 0) && x > -3100) n++; } ctrl.mer_interieure = n; }
if (FIN) ctrl.zone_ouverte_figee = ecart;
ctrl.duree_s = (Date.now() - t0) / 1000;
writeFileSync(path.join(OUT, 'controles_v3.json'), JSON.stringify(ctrl, null, 1));
console.log(JSON.stringify(ctrl));
