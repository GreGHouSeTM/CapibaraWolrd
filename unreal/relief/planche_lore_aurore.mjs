// Planche « lore » de l'Aurore 1 250 m : profil en long de la voie normale (altitude selon la distance), bandes des 7 étages de
// MONTAGNE-AURORE §3, lieux du §5 placés sur le relief, cible du lore en pointillé (profil du dossier : 4 km, de 170 à 1 250 m).
// Lit Sources/relief_1250/controles_1250.json ; écrit docs/u1/terrain-aurore-1250/profil_lore.svg (texte, lisible partout).
import { readFileSync, writeFileSync } from 'node:fs';
const R = 'C:/Users/greg7/Documents/CLAUDE/CapyWorld-UE/Sources/relief_1250/', OUT = 'C:/Users/greg7/Documents/CLAUDE/CapibaraWolrd/docs/u1/terrain-aurore-1250/profil_lore.svg';
const c = JSON.parse(readFileSync(R + 'controles_1250.json', 'utf8')), V = JSON.parse(readFileSync(R + 'voie_normale.json', 'utf8'));
const W = 1200, H = 620, g = 70, d = 40, t = 40, b = 60, Lmax = 4600, Hmax = 1300;
const X = (s) => g + ((W - g - d) * s) / Lmax, Y = (h) => H - b - ((H - t - b) * h) / Hmax;
const ETAGES = [[150, 450, '1. Forêt et torrent', '#dcebd2'], [450, 620, '2. Lacs d’altitude', '#d3e6ef'], [620, 800, '3. Alpages et chalet', '#e8f0cf'], [800, 900, '4. Limite des arbres', '#e6e2cf'],
  [900, 1060, '5. Éboulis, barres, refuge', '#e3ddd6'], [1060, 1180, '6. Névés et glacier', '#eef2f6'], [1180, 1250, '7. Arête sommitale', '#f7f7fb']];
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="Segoe UI, Arial" font-size="13"><rect width="${W}" height="${H}" fill="#fff"/>`;
for (const [h0, h1, n, col] of ETAGES) svg += `<rect x="${g}" y="${Y(h1)}" width="${W - g - d}" height="${Y(h0) - Y(h1)}" fill="${col}"/><text x="${W - d - 6}" y="${Y((h0 + h1) / 2) + 4}" text-anchor="end" fill="#556">${n} (${h0}-${h1} m)</text>`;
for (let h = 0; h <= Hmax; h += 100) svg += `<line x1="${g}" x2="${W - d}" y1="${Y(h)}" y2="${Y(h)}" stroke="#0001"/><text x="${g - 6}" y="${Y(h) + 4}" text-anchor="end" fill="#555">${h}</text>`;
for (let s = 0; s <= Lmax; s += 500) svg += `<text x="${X(s)}" y="${H - b + 18}" text-anchor="middle" fill="#555">${s / 1000} km</text>`;
let s = 0, pl = `M${X(0)},${Y(V[0][2])}`; const S = [0];
for (let k = 1; k < V.length; k++) { s += Math.hypot(V[k][0] - V[k - 1][0], V[k][1] - V[k - 1][1]); S.push(s); pl += ` L${X(s).toFixed(1)},${Y(V[k][2]).toFixed(1)}`; }
svg += `<path d="${pl}" fill="none" stroke="#b0412e" stroke-width="2.5"/>`;
// lieux : point de la voie le plus proche
const lieux = [...c.lore.lieux, ...c.lore.passages, { nom: 'Pic de l’Aurore (croix, Pierre-Vapeur)', x: c.sommets.aurore.ou[0], z: c.sommets.aurore.ou[1] }];
lieux.forEach((l, i) => { let k = 0, bd = 1e9; V.forEach((p, q) => { const dd = Math.hypot(p[0] - l.x, p[1] - l.z); if (dd < bd) { bd = dd; k = q; } });
  const x = X(S[k]), y = Y(V[k][2]), up = i % 2 ? -1 : 1; svg += `<circle cx="${x}" cy="${y}" r="4.5" fill="#1d3557"/><line x1="${x}" y1="${y}" x2="${x}" y2="${y - up * 34}" stroke="#1d3557"/><text x="${x}" y="${y - up * 38 + (up < 0 ? 10 : 0)}" text-anchor="middle" fill="#1d3557">${l.nom.replace(/ \(.*\)/, '')} ${Math.round(V[k][2])} m</text>`; });
const v = c.voie_normale;
svg += `<text x="${g}" y="24" font-size="16" font-weight="600">Voie normale de l’Aurore : profil en long sur le relief (générateur aurore_1250.mjs)</text>`;
svg += `<text x="${g}" y="${H - 18}" fill="#333">${v.longueur_m} m (dont ${v.partie_basse_sentier_v3_m} m du sentier v3) ; D+ ${v.denivele_positif_m} m ; pente médiane ${v.pente_mediane_deg}° ; max ${v.pente_max_deg}° ; ${v.duree_marche_pure_min} min de marche pure ; replats du tracé : ${c.lore.replats_du_trace.length} ; Épaule ${c.lore.epaule.sous_le_pic_m} m sous le Pic</text></svg>`;
writeFileSync(OUT, svg); console.log(OUT);
