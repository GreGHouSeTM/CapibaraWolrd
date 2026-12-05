// Vue en perspective d'un relief (hauteur.r16 4065², pas de 2 m) par lancer de colonnes : contrôle des silhouettes et des formes hors éditeur.
// Couleurs d'après les masques (roche, neige), ombrage soleil au cap 110° à 35°, brume avec la distance. Ce n'est pas le rendu du jeu :
// c'est un outil de lecture des formes (sommets, arêtes, faces), pour itérer vite et pour la gate « silhouettes ».
// Usage : node unreal/relief/vue_oblique.mjs <dossier_relief> <sortie.png> <x> <z> <hauteur_au_dessus_du_sol> <cap°> <tangage°> [champ_h° = 60] [largeur = 960] [hauteur = 400]
//   (le codage des hauteurs est lu dans relief_info.json du dossier)
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync, inflateSync } from 'node:zlib';
import path from 'node:path';
const [, , dos, out, X, Z, HA, CAP, TANG, FOV = 60, LW = 960, LH = 400] = process.argv;
const info = JSON.parse(readFileSync(path.join(dos, 'relief_info.json'), 'utf8')), m = /v \* ([0-9.]+) - 60/.exec(info.codage), S = +m[1];
const b = readFileSync(path.join(dos, 'hauteur.r16')), R = new Uint16Array(b.buffer, b.byteOffset, b.length / 2), NV = 4065, X0 = -4064;
function lirePng(f) { const b = readFileSync(f); let o = 8, w = 0, h = 0; const idat = []; while (o < b.length) { const l = b.readUInt32BE(o), t = b.toString('ascii', o + 4, o + 8); if (t === 'IHDR') { w = b.readUInt32BE(o + 8); h = b.readUInt32BE(o + 12); } if (t === 'IDAT') idat.push(b.subarray(o + 8, o + 8 + l)); o += 12 + l; }
  const raw = inflateSync(Buffer.concat(idat)), d = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) d.set(raw.subarray(y * (w * 4 + 1) + 1, (y + 1) * (w * 4 + 1)), y * w * 4); return d; }
const MA = lirePng(path.join(dos, 'masques_a.png'));
const hq = (x, z) => { const fx = Math.min(NV - 1.001, Math.max(0, (x - X0) / 2)), fz = Math.min(NV - 1.001, Math.max(0, (z - X0) / 2)), i = fx | 0, j = fz | 0, a = fx - i, c = fz - j, o = j * NV + i;
  return ((R[o] * (1 - a) + R[o + 1] * a) * (1 - c) + (R[o + NV] * (1 - a) + R[o + NV + 1] * a) * c) * S - 60; };
const W = +LW, Hh = +LH, f = W / 2 / Math.tan(((+FOV / 2) * Math.PI) / 180), camH = hq(+X, +Z) + +HA, cy = Hh / 2 + f * Math.tan((+TANG * Math.PI) / 180);
const img = Buffer.alloc(W * Hh * 3), ciel = [178, 204, 232], soleil = (() => { const c = (110 * Math.PI) / 180, e = (35 * Math.PI) / 180; return [Math.sin(c) * Math.cos(e), Math.sin(e), -Math.cos(c) * Math.cos(e)]; })();
for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { const t = Math.min(1, Math.max(0, (cy - y) / Hh)); img.set([ciel[0] - 40 * t, ciel[1] - 30 * t, ciel[2] - 10 * t].map(Math.round), (y * W + x) * 3); }
for (let col = 0; col < W; col++) {
  const off = Math.atan((col - W / 2) / f), a = ((+CAP * Math.PI) / 180) + off, dx = Math.sin(a), dz = -Math.cos(a), cosO = Math.cos(off);
  let ymin = Hh;
  for (let d = 3; d < 9000; d += Math.max(0.5, d * 0.0025)) {
    const x = +X + dx * d, z = +Z + dz * d; if (x < -4060 || z < -4060 || x > 4060 || z > 4060) break;
    const h = hq(x, z), y = Math.floor(cy - (f * (h - camH)) / (d * cosO)); if (y >= ymin) continue;
    const gx = (hq(x + 2, z) - hq(x - 2, z)) / 4, gz = (hq(x, z + 2) - hq(x, z - 2)) / 4, nl = Math.hypot(gx, 1, gz), n = [-gx / nl, 1 / nl, -gz / nl];
    const l = Math.max(0, n[0] * soleil[0] + n[1] * soleil[1] + n[2] * soleil[2]), sh = 0.38 + 0.75 * l;
    const mi = Math.round((x + 4096) / 2), mj = Math.round((z + 4096) / 2), q = (Math.min(4095, Math.max(0, mj)) * 4096 + Math.min(4095, Math.max(0, mi))) * 4, roche = MA[q] / 255, neige = MA[q + 2] / 255;
    let c = h < 0.2 ? [60, 110, 150] : [96, 128, 70]; c = c.map((v, k) => v + ([120, 112, 104][k] - v) * roche); c = c.map((v, k) => v + ([236, 240, 246][k] - v) * neige); c = c.map((v) => v * sh);
    const fo = 1 - Math.exp(-d / 5200); c = c.map((v, k) => v + (ciel[k] - v) * fo);
    for (let yy = Math.max(0, y); yy < ymin; yy++) img.set(c.map((v) => Math.max(0, Math.min(255, Math.round(v)))), (yy * W + col) * 3);
    ymin = Math.max(0, y); if (ymin <= 0) break;
  }
}
const crcT = new Int32Array(256).map((_, q) => { let c = q; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = (d) => { let c = -1; for (const x of d) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const raw = Buffer.alloc((W * 3 + 1) * Hh); for (let y = 0; y < Hh; y++) img.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3);
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(Hh, 4); ihdr[8] = 8; ihdr[9] = 2;
writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log(out, 'œil à', camH.toFixed(1), 'm');
