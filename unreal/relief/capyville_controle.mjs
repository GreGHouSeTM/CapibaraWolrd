// U2 P0 : preuve du relief local. Compare les relevés de l'éditeur (21_releve_hauteurs.py avant / apres, lancers de rayon sur la collision)
// 1) hors emprise (r > 318 m) : écart après − avant, doit valoir 0 ; 2) partout : après − attendu (relief livré + calque Capyville_Relief).
// Sortie : docs/u2/mesures/relief_hors_emprise.json ; usage : node unreal/relief/capyville_controle.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import zlib from 'node:zlib';
const UE = 'C:/Users/greg7/Documents/CLAUDE/CapyWorld-UE/Sources/';
const DOC = 'C:/Users/greg7/Documents/CLAUDE/CapibaraWolrd/docs/u2/mesures/';
const av = JSON.parse(readFileSync(UE + 'capyville/releve_avant.json')), ap = JSON.parse(readFileSync(UE + 'capyville/releve_apres.json'));
const NV = 4065, r16 = new Uint16Array(readFileSync(UE + 'relief/hauteur.r16').buffer.slice(0));
// calque : PNG RGBA8 écrit sans filtre (octet de filtre 0 par ligne)
const png = readFileSync(UE + 'capyville/relief_u2.png'); let o = 8, idat = [];
while (o < png.length) { const l = png.readUInt32BE(o), t = png.toString('ascii', o + 4, o + 8); if (t === 'IDAT') idat.push(png.subarray(o + 8, o + 8 + l)); o += 12 + l; }
const brut = zlib.inflateSync(Buffer.concat(idat));
const calque = (i, j) => { const p = j * (NV * 4 + 1) + 1 + i * 4; return ((brut[p] << 8) | brut[p + 1]) - 32768; };
const R = av.demi_cote_m, PAS = av.pas_m, n = 2 * R / PAS + 1;
let hors = { points: 0, max_abs_cm: 0, non_nuls: 0 }, dedans = { points: 0, modifies: 0, max_abs_ecart_attendu_cm: 0, ou: null }, base = { max_abs_cm: 0 };
for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
  const k = a * n + b, x = -R + b * PAS, z = -R + a * PAS, d = ap.h_cm[k] - av.h_cm[k];
  const i = (x + 4064) / 2, j = (z + 4064) / 2, hb = r16[j * NV + i] * 1.6 - 6000, att = hb + calque(i, j) * 1.6;
  base.max_abs_cm = Math.max(base.max_abs_cm, Math.abs(av.h_cm[k] - hb));
  if (Math.hypot(x, z) > 318) { hors.points++; hors.max_abs_cm = Math.max(hors.max_abs_cm, Math.abs(d)); if (Math.abs(d) > 0.05) hors.non_nuls++; }
  else { dedans.points++; if (Math.abs(d) > 0.5) dedans.modifies++; const e = Math.abs(ap.h_cm[k] - att); if (e > dedans.max_abs_ecart_attendu_cm) { dedans.max_abs_ecart_attendu_cm = e; dedans.ou = [x, z]; } }
}
const r = { date: new Date().toISOString(), grille: `${n} × ${n} points, pas ${PAS} m, ± ${R} m autour de la place`, emprise: 'disque r 318 m (plaine plate)', hors_emprise: hors, dans_emprise: dedans, releve_avant_vs_relief_livre: base };
mkdirSync(DOC, { recursive: true });
writeFileSync(DOC + 'relief_hors_emprise.json', JSON.stringify(r, null, 1));
console.log(JSON.stringify(r));
