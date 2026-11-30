// Vue de dessus réduite d'un relief (hauteur.r16, 4065², pas 2 m, h = v × 0,016 − 60) : ombrage (soleil au nord-ouest) + teinte
// hypsométrique, mer en bleu ; contour de la zone ouverte en rouge. Sert aux itérations hors éditeur (avant / après).
// Usage : node unreal/relief/vue_relief.mjs <hauteur.r16> <sortie.png> [x0 z0 taille pixels]   (mètres du jeu ; défaut : toute l'île, 768 px)
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import * as P from './plan_v3.mjs';
const [, , src, out, ax0 = -4064, az0 = -4064, taille = 8128, M = 768] = process.argv;
const b = readFileSync(src), R = new Uint16Array(b.buffer, b.byteOffset, b.length / 2), NV = 4065, X0 = -4064;
const H = (i, j) => R[Math.max(0, Math.min(NV - 1, j)) * NV + Math.max(0, Math.min(NV - 1, i))] * 0.016 - 60;
const sdZ = (x, z) => Math.min(...P.ZONE_OUVERTE.map(([x1, z1, x2, z2, r]) => { const dx = x2 - x1, dz = z2 - z1, L2 = dx * dx + dz * dz; const t = L2 ? Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / L2)) : 0; return Math.hypot(x - x1 - t * dx, z - z1 - t * dz) - r; }));
const n = +M, px = +taille / n, img = Buffer.alloc(n * n * 3), cl = (v) => Math.max(0, Math.min(255, Math.round(v)));
for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
  const wx = +ax0 + (x + 0.5) * px, wz = +az0 + (y + 0.5) * px, i = Math.round((wx - X0) / 2), j = Math.round((wz - X0) / 2), k = Math.max(1, Math.round(px / 4));
  const h = H(i, j), gx = (H(i + k, j) - H(i - k, j)) / (4 * k), gz = (H(i, j + k) - H(i, j - k)) / (4 * k);
  const nl = Math.hypot(gx, 1, gz), sh = 0.45 + 0.7 * Math.max(0, (gx * 0.45 + 0.75 + gz * 0.45) / nl / 1.06); // soleil haut au nord-ouest : les versants à l'ombre gardent leur modelé
  let c;
  if (h < 0) { const d = Math.min(1, -h / 30); c = [80 - 50 * d, 185 - 115 * d, 190 - 70 * d]; }
  else { const t = Math.min(1, h / 950); c = t < 0.1 ? [120, 160, 95] : t < 0.45 ? [150, 150, 105] : t < 0.65 ? [150, 135, 120] : [235, 235, 240]; c = c.map((v) => v * sh); }
  if (Math.abs(sdZ(wx, wz)) < px * 0.7) c = [230, 40, 40];
  img.set([cl(c[0]), cl(c[1]), cl(c[2])], (y * n + x) * 3);
}
const crcT = new Int32Array(256).map((_, q) => { let c = q; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = (d) => { let c = -1; for (const x of d) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const raw = Buffer.alloc((n * 3 + 1) * n); for (let y = 0; y < n; y++) img.copy(raw, y * (n * 3 + 1) + 1, y * n * 3, (y + 1) * n * 3);
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(n, 0); ihdr.writeUInt32BE(n, 4); ihdr[8] = 8; ihdr[9] = 2;
writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log(out);
