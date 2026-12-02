// Pastilles contre les cibles de la bible visuelle (§0 : tolérances, gate « ≥ 7/8 tenues et aucune au-delà de 2× »).
// node unreal/outils/pastilles.cjs <capture.png|.webp> <témoin : T1_FrameTest | T2_Crique | T3n_Capyville_nuit> <moment : jour | nuit>
// Zones : unreal/outils/pastilles/<témoin>.json ; cibles : unreal/outils/pastilles/cibles.json. Sortie : JSON (une ligne par pastille + bilan).
const { execFileSync } = require('child_process');
const path = require('path'); const fs = require('fs');
const [img, temoin, moment] = process.argv.slice(2);
const D = path.join(__dirname, 'pastilles');
const zones = path.join(D, temoin + '.json');
const out = execFileSync(process.execPath, [path.join(__dirname, 'image.cjs'), 'pastilles', img, zones], { encoding: 'utf8' });
const mes = JSON.parse(out.trim().split(/\r?\n/).filter((l) => l.startsWith('[')).pop());
const cib = JSON.parse(fs.readFileSync(path.join(D, 'cibles.json'), 'utf8'))[moment];
const lignes = []; let n = 0, tenues = 0, hors2 = 0;
for (const m of mes) {
  const c = cib[m.nom];
  if (!c) { lignes.push({ nom: m.nom, mesure: [m.L, m.C, m.teinte], cible: null }); continue; }
  const [L, C, h] = c; n++;
  const tolh = (C !== null && C < 0.04) || m.C < 0.04 ? 20 : 10;
  const e = { dL: +(m.L - L).toFixed(3) };
  let r = Math.abs(e.dL) / 0.05;
  if (m.nom === 'tache_sol') r = m.L >= 0.35 && m.L <= 0.5 ? 0 : Math.min(Math.abs(m.L - 0.35), Math.abs(m.L - 0.5)) / 0.05 + 1;
  if (C !== null) { e.dC = +(m.C - C).toFixed(3); r = Math.max(r, Math.abs(e.dC) / 0.02); }
  if (h !== null) { let d = Math.abs(m.teinte - h) % 360; if (d > 180) d = 360 - d; e.dh = d; r = Math.max(r, d / tolh); }
  const ok = r <= 1; if (ok) tenues++; if (r > 2) hors2++;
  lignes.push({ nom: m.nom, mesure: [m.L, m.C, m.teinte], cible: c, ecart: e, tenue: ok, rapport: +r.toFixed(2) });
}
const Ls = mes.map((m) => m.L);
console.log(JSON.stringify({ image: path.basename(img), temoin, moment, pastilles: lignes,
  bilan: { tenues: `${tenues}/${n}`, au_dela_de_2x: hors2, L_max: Math.max(...Ls), L_min: Math.min(...Ls), etendue: +(Math.max(...Ls) - Math.min(...Ls)).toFixed(3) } }, null, 0));
if (process.argv.includes('--court')) console.error(path.basename(img), JSON.stringify(lignes.find(() => 1) && { tenues: `${tenues}/${n}`, au_dela_de_2x: hors2 }),
  lignes.map((p) => `${p.nom} ${p.mesure.join('/')}${p.cible ? (p.tenue ? ' ok' : ' x' + p.rapport) : ''}`).join(' | '));
