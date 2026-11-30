// Terrain v3 : bord de la zone ouverte (union de capsules ZONE_OUVERTE de plan_v3.mjs) → murs invisibles (zone_murs.json)
// et pyramides provisoires (pyramide.glb, base 1 m × hauteur 1 m, mise à l'échelle dans l'éditeur).
// Usage : node unreal/relief/zone_v3.mjs [dossier_relief]
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import * as P from './plan_v3.mjs';
const require = createRequire(import.meta.url);
const R = process.argv[2] || 'C:/Users/greg7/Documents/CLAUDE/CapyWorld-UE/Sources/relief';
const b = readFileSync(path.join(R, 'hauteur.r16')), H = new Uint16Array(b.buffer, b.byteOffset, b.length / 2), N = 4065;
const h = (x, z) => { const i = Math.max(0, Math.min(N - 1, Math.round((x + 4064) / 2))), j = Math.max(0, Math.min(N - 1, Math.round((z + 4064) / 2))); return H[j * N + i] * 0.016 - 60; };
const caps = P.ZONE_OUVERTE;
const sd = (x, z) => Math.min(...caps.map(([x1, z1, x2, z2, r]) => { const dx = x2 - x1, dz = z2 - z1, L2 = dx * dx + dz * dz; const t = L2 ? Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / L2)) : 0; return Math.hypot(x - x1 - t * dx, z - z1 - t * dz) - r; }));
// contour par marche sur une grille de 10 m : arêtes de cases où le signe change, reliées en segments de ≤ 40 m
const pas = 10, X0 = -4100, n = 830, pts = [];
for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = X0 + i * pas, z = X0 + j * pas, a = sd(x, z);
  for (const [dx, dz] of [[pas, 0], [0, pas]]) { const c = sd(x + dx, z + dz); if ((a <= 0) !== (c <= 0)) { const t = a / (a - c); pts.push([x + dx * t, z + dz * t]); } } }
// ordonner les points en chaîne (plus proche voisin), puis couper en murs de ~40 m
const reste = pts.slice(), chaines = [];
while (reste.length) { const ch = [reste.pop()]; for (;;) { const [x, z] = ch[ch.length - 1]; let k = -1, bd = 1e9; for (let q = 0; q < reste.length; q++) { const d = Math.hypot(reste[q][0] - x, reste[q][1] - z); if (d < bd) { bd = d; k = q; } } if (k < 0 || bd > 30) break; ch.push(reste.splice(k, 1)[0]); } chaines.push(ch); }
const murs = [];
for (const ch of chaines) { if (ch.length < 2) continue; let a = ch[0], acc = 0; for (let k = 1; k < ch.length; k++) { acc += Math.hypot(ch[k][0] - ch[k - 1][0], ch[k][1] - ch[k - 1][1]);
  if (acc >= 40 || k === ch.length - 1) { const q = ch[k]; let mn = 1e9, mx = -1e9; for (let s = 0; s <= 8; s++) { const v = h(a[0] + ((q[0] - a[0]) * s) / 8, a[1] + ((q[1] - a[1]) * s) / 8); mn = Math.min(mn, v); mx = Math.max(mx, v); }
    murs.push({ x1: +a[0].toFixed(1), z1: +a[1].toFixed(1), x2: +q[0].toFixed(1), z2: +q[1].toFixed(1), bas: +(Math.min(mn, 0) - 45).toFixed(1), haut: +(Math.max(mx, 0) + 80).toFixed(1) }); a = q; acc = 0; } } }
const surface = (() => { let c = 0; for (let j = 0; j < n; j += 2) for (let i = 0; i < n; i += 2) if (sd(X0 + i * pas, X0 + j * pas) <= 0) c++; return (c * 400) / 1e6; })();
writeFileSync(path.join(R, 'zone_murs.json'), JSON.stringify({ capsules: caps, surface_km2: +surface.toFixed(2), murs }));
// pyramide unitaire (base 1 × 1, hauteur 1, origine au centre de la base), normales par face
const { writeGlb } = require('../outils/glbecrire.cjs');
const S = [[-0.5, 0, -0.5], [0.5, 0, -0.5], [0.5, 0, 0.5], [-0.5, 0, 0.5]], T = [0, 1, 0], pos = [], nor = [], idx = [];
for (let k = 0; k < 4; k++) { const a = S[k], c = S[(k + 1) % 4], u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [T[0] - a[0], T[1] - a[1], T[2] - a[2]];
  let nn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...nn); nn = nn.map((q) => q / l); if (nn[1] < 0) nn = nn.map((q) => -q);
  const o = pos.length / 3; pos.push(...a, ...c, ...T); nor.push(...nn, ...nn, ...nn);
  const cr = [(a[0] + c[0] + T[0]) / 3, 0, (a[2] + c[2] + T[2]) / 3]; const sens = (c[0] - a[0]) * (T[2] - a[2]) - (c[2] - a[2]) * (T[0] - a[0]);
  idx.push(...(nn[0] * cr[0] + nn[2] * cr[2] > 0 ? [o, o + 2, o + 1] : [o, o + 1, o + 2])); }
const o = pos.length / 3; for (const s of S) { pos.push(...s); nor.push(0, -1, 0); } idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
const uv = new Float32Array((pos.length / 3) * 2).map((_, i) => (i % 2 ? pos[Math.floor(i / 2) * 3 + 2] + 0.5 : pos[Math.floor(i / 2) * 3] + 0.5));
writeGlb(path.join(R, 'pyramide.glb'), 'pyramide', [{ pos: new Float32Array(pos), nor: new Float32Array(nor), uv0: uv, idx: new Uint32Array(idx), mat: 'Pierre_Provisoire' }]);
console.log(JSON.stringify({ murs: murs.length, surface_zone_ouverte_km2: +surface.toFixed(2), chaines: chaines.length }));
