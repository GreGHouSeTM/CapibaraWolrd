// Contrôle chiffré des règles anti-uniformité du plan de Capyville (docs/u2/plan-2d/PLAN.md §4) :
// mêmes mesures, par la géométrie seule, sur le plan v1 rejeté (unreal/donnees/capyville_blockout.json + calque relief_u2.png)
// et sur le plan v2 (unreal/donnees/capyville_plan_v2.json + calque relief_u2_v2.png).
// Sortie : docs/u2/plan-2d/donnees/controle_plan.json (+ tableau lisible sur la console).
// Usage : node unreal/relief/capyville_controle_plan.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const DEPOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const UE = 'C:/Users/greg7/Documents/CLAUDE/CapyWorld-UE/Sources/';
const NV = 4065, ORG = -4064, PAS = 2;
const r16 = new Uint16Array(readFileSync(UE + 'relief/hauteur.r16').buffer.slice(0));
function lireCalque(f) { // PNG RGBA8 sans filtre (écrit par nos générateurs)
  const png = readFileSync(f); let o = 8; const idat = [];
  while (o < png.length) { const l = png.readUInt32BE(o), t = png.toString('ascii', o + 4, o + 8); if (t === 'IDAT') idat.push(png.subarray(o + 8, o + 8 + l)); o += 12 + l; }
  const brut = zlib.inflateSync(Buffer.concat(idat));
  return (i, j) => { const p = j * (NV * 4 + 1) + 1 + i * 4; return ((brut[p] << 8) | brut[p + 1]) - 32768; };
}
function relief(calque) { const B = (i, j) => r16[j * NV + i] * 0.016 - 60 + (calque ? calque(i, j) * 0.016 : 0); return (x, z) => { const fi = (x - ORG) / PAS, fj = (z - ORG) / PAS, i = Math.floor(fi), j = Math.floor(fj), a = fi - i, b = fj - j; return (1 - a) * (1 - b) * B(i, j) + a * (1 - b) * B(i + 1, j) + (1 - a) * b * B(i, j + 1) + a * b * B(i + 1, j + 1); }; }
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const moy = (a) => a.reduce((s, v) => s + v, 0) / (a.length || 1);
const ecart = (a) => { const m = moy(a); return Math.sqrt(moy(a.map((v) => (v - m) ** 2))); };
const cv = (a) => ecart(a) / (moy(a) || 1);
function polyInfo(P) { const s = [0]; for (let k = 1; k < P.length; k++) s.push(s[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); return s; }
function proj(P, S, x, z) { let best = { d: Infinity, s: 0, side: 1, k: 0 }; for (let k = 0; k < P.length - 1; k++) { const [ax, az] = P[k], [bx, bz] = P[k + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1e-9; const t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz); if (d < best.d) best = { d, s: S[k] + t * Math.sqrt(l2), k, side: ((x - ax) * dz - (z - az) * dx) > 0 ? 1 : -1, dx: dx / Math.sqrt(l2), dz: dz / Math.sqrt(l2) }; } return best; }
function dansPoly(x, z, P) { let c = false; for (let a = 0, b = P.length - 1; a < P.length; b = a++) { const [xa, za] = P[a], [xb, zb] = P[b]; if ((za > z) !== (zb > z) && x < (xb - xa) * (z - za) / (zb - za) + xa) c = !c; } return c; }
function airePoly(P) { let a = 0; for (let k = 0, l = P.length - 1; k < P.length; l = k++) a += (P[l][0] + P[k][0]) * (P[l][1] - P[k][1]); return Math.abs(a / 2); }
// rectangle orienté d'un ouvrage du JSON (lacet Unreal : u = (cos lacet, sin lacet) le long de w)
const rect = (o) => { const t = o.lacet * Math.PI / 180; return { x: o.x, z: o.z, w: o.w, d: o.d, ux: Math.cos(t), uz: Math.sin(t), vx: -Math.sin(t), vz: Math.cos(t) }; };
const coins = (R) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, c]) => [R.x + R.ux * a * R.w / 2 + R.vx * c * R.d / 2, R.z + R.uz * a * R.w / 2 + R.vz * c * R.d / 2]);
const distRect = (x, z, R) => { const dx = x - R.x, dz = z - R.z, a = dx * R.ux + dz * R.uz, c = dx * R.vx + dz * R.vz; return Math.hypot(Math.max(Math.abs(a) - R.w / 2, 0), Math.max(Math.abs(c) - R.d / 2, 0)); };
function ecartRects(A, Bq) { let m = Infinity; for (const [x, z] of coins(Bq)) m = Math.min(m, distRect(x, z, A)); for (const [x, z] of coins(A)) m = Math.min(m, distRect(x, z, Bq)); // arêtes : échantillonnage
  for (const [P, Q] of [[A, Bq], [Bq, A]]) { const C = coins(P); for (let k = 0; k < 4; k++) { const [ax, az] = C[k], [bx, bz] = C[(k + 1) % 4]; for (let t = 0.1; t < 1; t += 0.1) m = Math.min(m, distRect(ax + (bx - ax) * t, az + (bz - az) * t, Q)); } } return m; }
// angle d'orientation modulo 90° (un rectangle tourné de 90° « s'aligne » sur la même grille)
const ecartAngle90 = (a, b) => { let d = ((a - b) % 90 + 90) % 90; return Math.min(d, 90 - d); };

// ---------------------------------------------------------------- lecture d'un plan → modèle commun
function charger(version) {
  if (version === 'v1') {
    const D = JSON.parse(readFileSync(path.join(DEPOT, 'unreal/donnees/capyville_blockout.json'), 'utf8'));
    const cal = existsSync(UE + 'capyville/relief_u2.png') ? lireCalque(UE + 'capyville/relief_u2.png') : null;
    // rues : dalles regroupées par rue, dans l'ordre ; largeur constante par rue
    const par = {}; for (const d of D.dalles) (par[d.rue] ??= []).push(d);
    const rues = Object.entries(par).filter(([id]) => id !== 'raccord-sud').map(([id, L]) => { const pts = [[L[0].x0, L[0].z0]]; for (const d of L) { const last = pts[pts.length - 1]; if (Math.hypot(last[0] - d.x0, last[1] - d.z0) > 1) pts.push([d.x0, d.z0]); pts.push([d.x1, d.z1]); } return { id, kind: id === 'sando' ? 'sando' : 'rue', pts, largeurs: pts.map(() => L[0].largeur) }; });
    const P = D.place; const pl = [[-P.demiX + P.pan, -P.demiZ], [P.demiX - P.pan, -P.demiZ], [P.demiX, -P.demiZ + P.pan], [P.demiX, P.demiZ - P.pan], [P.demiX - P.pan, P.demiZ], [-P.demiX + P.pan, P.demiZ], [-P.demiX, P.demiZ - P.pan], [-P.demiX, -P.demiZ + P.pan]].map(([x, z]) => [P.x + x, P.z + z]);
    const sep = { zones: [], murets: [], arbres: [], rochers: [], murs: D.murs_terrasse || [] };
    return { version, D, hf: relief(cal), rues, places: [{ id: 'place', poly: pl }], ouvrages: D.ouvrages.filter((o) => o.id !== 'belvedere'), torrent: D.torrent, sep, emprise: (x, z) => Math.hypot(x, z) <= 140 };
  }
  const D = JSON.parse(readFileSync(path.join(DEPOT, 'unreal/donnees/capyville_plan_v2.json'), 'utf8'));
  const cal = lireCalque(UE + 'capyville/relief_u2_v2.png');
  const rues = D.rues.filter((r) => !['chemin-cuvette', 'chemin-rizieres'].includes(r.id)).map((r) => ({ id: r.id, kind: r.kind, pts: r.pts, largeurs: r.largeurs }));
  const sep = { zones: D.zones.filter((z) => !['riziere', 'riziere-terrasse', 'verger'].includes(z.genre)), murets: D.murets, arbres: D.arbres_epars.concat(D.arbres), rochers: D.rochers, murs: D.murs_terrasse };
  return { version: 'v2', D, hf: relief(cal), rues, places: D.places, ouvrages: D.ouvrages.filter((o) => o.id !== 'belvedere' && o.quartier !== 'etang' || o.id === 'chashitsu'), torrent: D.torrent, sep };
}

// ---------------------------------------------------------------- mesures
function mesurer(M) {
  const R = {};
  // échantillonnage des rues tous les 1 m (avec largeur)
  const RU = M.rues.map((r) => { const S = polyInfo(r.pts), L = S[S.length - 1], ech = []; for (let s = 0; s <= L; s += 1) { const p = proj(r.pts, S, ...ptAt(r.pts, S, s)); const k = clamp(p.k, 0, r.largeurs.length - 1); ech.push({ s, x: ptAt(r.pts, S, s)[0], z: ptAt(r.pts, S, s)[1], l: r.largeurs[k] }); } return { ...r, S, L, ech }; });
  function ptAt(P, S, s) { s = clamp(s, 0, S[S.length - 1]); let k = 0; while (k < P.length - 2 && S[k + 1] < s) k++; const t = (s - S[k]) / ((S[k + 1] - S[k]) || 1); return [P[k][0] + (P[k + 1][0] - P[k][0]) * t, P[k][1] + (P[k + 1][1] - P[k][1]) * t]; }
  // R1 : plus long tronçon droit (tous les points à ≤ 0,5 m de la corde), par rue
  const droit = (ech) => { let best = 0; for (let a = 0; a < ech.length; a++) { for (let b = ech.length - 1; b > a + best; b--) { const A = ech[a], Bq = ech[b], L = Math.hypot(Bq.x - A.x, Bq.z - A.z) || 1; let ok = true; for (let q = a + 1; q < b; q++) { const C = ech[q]; const d = Math.abs((Bq.x - A.x) * (A.z - C.z) - (A.x - C.x) * (Bq.z - A.z)) / L; if (d > 0.5) { ok = false; break; } } if (ok) { best = Math.max(best, b - a); break; } } } return best; };
  const parRue = RU.map((r) => ({ id: r.id, longueur: Math.round(r.L), droit_max: droit(r.ech) }));
  R.R1_rues_droites = { max_m: Math.max(...parRue.map((q) => q.droit_max)), rues_au_dessus_38m: parRue.filter((q) => q.droit_max > 38).map((q) => q.id), par_rue: parRue };
  // R1b : suivi des courbes de niveau (pente en long sur le relief final ; hors escaliers ; 5 m de base)
  { let total = 0, suit = 0, pmax = 0; const esc = (M.D.escaliers || []).map((e) => ({ P: [e.bas, e.haut], S: polyInfo([e.bas, e.haut]), l: e.largeur })).concat((M.D.ponts || []).filter((p) => p.a && p.b).map((p) => ({ P: [p.a, p.b], S: polyInfo([p.a, p.b]), l: (p.largeur || 3) + 2 }))); // escaliers, ponts et culées
    let s8 = 0, s12 = 0; const pires = [];
    for (const r of RU) for (let k = 5; k < r.ech.length; k += 1) { const a = r.ech[k - 5], b = r.ech[k]; if (esc.some((e) => proj(e.P, e.S, b.x, b.z).d < e.l / 2 + 0.5 || proj(e.P, e.S, a.x, a.z).d < e.l / 2 + 0.5)) continue; const g = Math.abs(M.hf(b.x, b.z) - M.hf(a.x, a.z)) / 5; total++; if (g <= 0.05) suit++; if (g <= 0.08) s8++; if (g <= 0.125) s12++; else pires.push(r.id + '@' + b.s + ' ' + Math.round(g * 100) + '%'); pmax = Math.max(pmax, g); }
    R.R1b_detail = { part_pente_inf_8pct: r2(s8 / total), part_pente_inf_12_5pct: r2(s12 / total), au_dessus_12_5pct: pires.slice(0, 30) };
    const amplitude = (() => { const hs = RU.flatMap((r) => r.ech.map((e) => M.hf(e.x, e.z))); return Math.max(...hs) - Math.min(...hs); })();
    R.R1b_courbes_de_niveau = { part_pente_inf_5pct: r2(suit / total), pente_max_hors_escaliers: r2(pmax), denivele_des_rues_m: r1(amplitude), escaliers: (M.D.escaliers || []).length };
  }
  // R2 : largeurs variées ; places irrégulières
  { const ls = RU.flatMap((r) => r.ech.map((e) => e.l)); const distinctes = new Set(ls.map((l) => r1(l))).size; const intra = RU.map((r) => { const a = r.ech.map((e) => e.l); return Math.max(...a) - Math.min(...a); });
    R.R2_largeurs = { valeurs_distinctes: distinctes, min_m: r1(Math.min(...ls)), max_m: r1(Math.max(...ls)), cv: r2(cv(ls)), rues_a_largeur_variable: intra.filter((v) => v >= 0.8).length + ' / ' + RU.length };
    R.R2_places = M.places.map((p) => { const P = p.poly; let best = Infinity; for (let a = 0; a < 180; a += 1) { const t = a * Math.PI / 180, ux = Math.cos(t), uz = Math.sin(t); const us = P.map(([x, z]) => x * ux + z * uz), vs = P.map(([x, z]) => -x * uz + z * ux); best = Math.min(best, (Math.max(...us) - Math.min(...us)) * (Math.max(...vs) - Math.min(...vs))); } const angs = P.map((q, k) => { const a = P[(k + P.length - 1) % P.length], c = P[(k + 1) % P.length]; const a1 = Math.atan2(a[1] - q[1], a[0] - q[0]), a2 = Math.atan2(c[1] - q[1], c[0] - q[0]); let d = Math.abs(a1 - a2) * 180 / Math.PI; return d > 180 ? 360 - d : d; });
      return { id: p.id, sommets: P.length, aire_m2: Math.round(airePoly(P)), rectangularite: r2(airePoly(P) / best), angles_droits_ou_135: angs.filter((a) => Math.abs(a - 90) < 4 || Math.abs(a - 135) < 4).length, ecart_type_angles_deg: Math.round(ecart(angs)) }; });
  }
  // association ouvrage → rue (géométrique, même règle pour v1 et v2) et retrait
  const OU = M.ouvrages.map((o) => { const Rr = rect(o); const fx = Math.sin(-o.lacet * Math.PI / 180), fz = Math.cos(-o.lacet * Math.PI / 180); const fac = [o.x + fx * o.d / 2, o.z + fz * o.d / 2];
    let best = null; for (const r of RU) { const p = proj(r.pts, r.S, fac[0], fac[1]); const l = r.largeurs[clamp(p.k, 0, r.largeurs.length - 1)]; const ret = p.d - l / 2; if (!best || ret < best.retrait) best = { rue: r.id, retrait: ret, side: p.side, s: p.s, tangente: Math.atan2(p.dz, p.dx) * 180 / Math.PI }; }
    return { o, R: Rr, ang: o.lacet, fac, ...best, surRue: best && best.retrait < 6 && best.retrait > -1 }; });
  // R3 : orientations des voisins (écart de footprint ≤ 8 m) : écart d'angle modulo 90°
  { let paires = 0, pareilles = 0, voulues = 0, violations = [];
    for (let a = 0; a < OU.length; a++) for (let b = a + 1; b < OU.length; b++) { const A = OU[a], Bq = OU[b]; if (Math.hypot(A.o.x - Bq.o.x, A.o.z - Bq.o.z) > 30) continue; const g = ecartRects(A.R, Bq.R); if (g > 8) continue; paires++; const d = ecartAngle90(A.ang, Bq.ang); if (d < 8) { pareilles++; const voulu = (A.surRue && Bq.surRue && A.rue === Bq.rue && A.side === Bq.side && Math.abs(A.s - Bq.s) < 20) || (A.o.alignement && A.o.alignement === Bq.o.alignement); if (voulu) voulues++; else violations.push(`${A.o.id}/${Bq.o.id} ${r1(d)}°`); } }
    R.R3_orientations = { paires_voisines: paires, paires_a_moins_de_8deg: pareilles, dont_alignement_voulu_le_long_d_une_rue: voulues, hors_alignement_voulu: violations.length, exemples: violations.slice(0, 12) };
  }
  // R4 : retraits variés, pas de grille
  { const rets = OU.filter((q) => q.surRue).map((q) => q.retrait); const ang90 = OU.map((q) => ((q.ang % 90) + 90) % 90); const hist = new Array(18).fill(0); for (const a of ang90) hist[Math.floor(a / 5)]++; const top2 = hist.slice().sort((a, b) => b - a);
    R.R4_retraits = { ouvrages_sur_rue: rets.length, min_m: r1(Math.min(...rets)), max_m: r1(Math.max(...rets)), moyenne_m: r1(moy(rets)), cv: r2(cv(rets)), valeurs_distinctes_0_5m: new Set(rets.map((v) => Math.round(v * 2))).size };
    R.R4_grille = { part_dans_les_2_classes_de_5deg_dominantes: r2((top2[0] + top2[1]) / OU.length), angles_distincts_a_5deg_pres: hist.filter((h) => h > 0).length + ' / 18' };
  }
  // R5 : parcelles (cellules de Voronoï sur grille de 1 m, à ≤ 12 m d'une emprise, hors rues, places et eau)
  { const xs = OU.flatMap((q) => coins(q.R).map((c) => c[0])), zs = OU.flatMap((q) => coins(q.R).map((c) => c[1])); const aire = new Array(OU.length).fill(0);
    const T = M.torrent; const TP = T.map((e) => [e.x, e.z]), TS = polyInfo(TP);
    for (let x = Math.min(...xs) - 12; x <= Math.max(...xs) + 12; x += 1) for (let z = Math.min(...zs) - 12; z <= Math.max(...zs) + 12; z += 1) {
      let bi = -1, bd = 12; for (let k = 0; k < OU.length; k++) { if (Math.abs(OU[k].o.x - x) > 30 || Math.abs(OU[k].o.z - z) > 30) continue; const d = distRect(x, z, OU[k].R); if (d < bd) { bd = d; bi = k; } } if (bi < 0) continue;
      if (RU.some((r) => { const p = proj(r.pts, r.S, x, z); return p.d < r.largeurs[clamp(p.k, 0, r.largeurs.length - 1)] / 2; })) continue;
      if (M.places.some((p) => dansPoly(x, z, p.poly))) continue;
      { const p = proj(TP, TS, x, z); if (p.d < (T[clamp(p.k, 0, T.length - 1)].largeur / 2 + 1)) continue; }
      aire[bi]++; }
    const emp = OU.map((q) => q.o.w * q.o.d);
    R.R5_parcelles = { aire_min_m2: Math.min(...aire), aire_max_m2: Math.max(...aire), mediane_m2: aire.slice().sort((a, b) => a - b)[aire.length >> 1], cv: r2(cv(aire)), rapport_max_min: r1(Math.max(...aire) / Math.max(1, Math.min(...aire))), emprises_distinctes: new Set(M.ouvrages.map((o) => o.w + 'x' + o.d)).size, cv_emprises: r2(cv(emp)) };
  }
  // R6 : grappes (lien simple si écart d'emprise ≤ 3 m) ; séparateurs entre grappes voisines
  { const n = OU.length, par = [...Array(n).keys()]; const f = (i) => par[i] === i ? i : (par[i] = f(par[i]));
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) { if (Math.hypot(OU[a].o.x - OU[b].o.x, OU[a].o.z - OU[b].o.z) > 30) continue; if (ecartRects(OU[a].R, OU[b].R) <= 3) par[f(a)] = f(b); }
    const groupes = {}; for (let i = 0; i < n; i++) (groupes[f(i)] ??= []).push(i); const G = Object.values(groupes);
    // paires de grappes voisines (écart 3 à 25 m) : le segment entre les points les plus proches croise-t-il un séparateur ?
    let paires = 0, separees = 0;
    const TPp = M.torrent.map((e) => [e.x, e.z]), TSp = polyInfo(TPp);
    const surRue = (x, z) => RU.some((r) => { const p = proj(r.pts, r.S, x, z); return p.d < r.largeurs[clamp(p.k, 0, r.largeurs.length - 1)] / 2 + 0.3; }) || M.places.some((p) => dansPoly(x, z, p.poly));
    const surEau = (x, z) => { const p = proj(TPp, TSp, x, z); return p.d < M.torrent[clamp(p.k, 0, M.torrent.length - 1)].largeur / 2 + 1; };
    let parRue = 0, parEau = 0; const sans = [];
    const sepTouche = (x, z) => M.sep.zones.some((zn) => dansPoly(x, z, zn.poly)) || M.sep.arbres.some((a) => Math.hypot(a.x - x, a.z - z) < 2.5) || M.sep.rochers.some((r) => Math.hypot(r.x - x, r.z - z) < r.r + 0.8)
      || M.sep.murets.concat(M.sep.murs).some((m) => { const P = [[m.x0, m.z0], [m.x1, m.z1]]; return proj(P, polyInfo(P), x, z).d < 0.8; });
    for (let a = 0; a < G.length; a++) for (let b = a + 1; b < G.length; b++) {
      let best = { d: Infinity }; for (const i of G[a]) for (const j of G[b]) { if (Math.hypot(OU[i].o.x - OU[j].o.x, OU[i].o.z - OU[j].o.z) > 40) continue; const g = ecartRects(OU[i].R, OU[j].R); if (g < best.d) best = { d: g, i, j }; }
      if (best.d < 3 || best.d > 25) continue; paires++;
      const A = OU[best.i].o, Bq = OU[best.j].o; let ok = null; for (let t = 0.15; t <= 0.851 && !ok; t += 0.05) { const x = A.x + (Bq.x - A.x) * t, z = A.z + (Bq.z - A.z) * t; if (surRue(x, z)) ok = 'rue'; else if (surEau(x, z)) ok = 'eau'; else if (sepTouche(x, z)) ok = 'sep'; }
      if (ok === 'rue') parRue++; else if (ok === 'eau') parEau++; else if (ok === 'sep') separees++; else sans.push(A.id + '/' + Bq.id);
    }
    const tailles = G.map((g) => g.length).sort((a, b) => b - a);
    R.R6_grappes = { grappes: G.length, plus_grande: tailles[0], tailles: tailles.join(' '), isoles: tailles.filter((t) => t === 1).length, paires_de_grappes_voisines: paires, separees_par_une_rue_ou_une_place: parRue, separees_par_l_eau: parEau, separees_par_jardin_bambou_muret_rocher_arbre: separees, sans_separation: sans.length, exemples_sans: sans.slice(0, 12), part_separee: r2((separees + parRue + parEau) / (paires || 1)), part_hors_rue_separee_par_jardin_muret: r2(separees / ((paires - parRue - parEau) || 1)) };
  }
  // R7 : hauteurs et toits variés ; jamais plus de 3 toits identiques à la suite le long d'une rue
  { const haut = M.ouvrages.map((o) => o.type === 'pagode' ? 27 : o.murs); const toits = M.ouvrages.map((o) => o.toit + ' ' + o.etages + 'n');
    const suites = []; for (const r of RU) for (const side of [1, -1]) { const L = OU.filter((q) => q.surRue && q.rue === r.id && q.side === side).sort((a, b) => a.s - b.s); let run = 1, best = 1; for (let k = 1; k < L.length; k++) { const A = L[k - 1].o, Bq = L[k].o; if (A.toit === Bq.toit && A.etages === Bq.etages && Math.abs(A.w - Bq.w) < 0.6) run++; else run = 1; best = Math.max(best, run); } if (L.length) suites.push({ rue: r.id, cote: side, n: L.length, suite_max: best }); }
    R.R7_hauteurs_toits = { hauteurs_d_egout_distinctes: new Set(haut).size, cv_hauteurs: r2(cv(haut)), combinaisons_toit_etages: new Set(toits).size, formes_de_toit: [...new Set(M.ouvrages.map((o) => o.toit))].join(', '), suite_max_de_toits_identiques: Math.max(...suites.map((s) => s.suite_max)), detail: suites.filter((s) => s.suite_max > 2) };
  }
  // R8 : berges (sur le relief final, profils en travers tous les 2 m dans le village)
  { const T = M.torrent.filter((e) => !['flanc', 'gorge', 'cascade', 'vasque', 'etang', 'bouches'].includes(e.genre) && e.creuse !== false); const L = [];
    for (let k = 1; k < T.length - 1; k++) { const e = T[k], a = T[k - 1], b = T[k + 1]; const l = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / l, dz = (b.z - a.z) / l;
      for (const cote of [1, -1]) { const nx = dz * cote, nz = -dx * cote; let bord = null; for (let o = 0.5; o < 20; o += 0.25) { if (M.hf(e.x + nx * o, e.z + nz * o) >= e.niveau) { bord = o; break; } } if (bord === null) continue;
        let haut = bord; const h0 = M.hf(e.x + nx * bord, e.z + nz * bord); for (let o = bord + 0.5; o < bord + 16; o += 0.5) { const g = (M.hf(e.x + nx * (o + 0.5), e.z + nz * (o + 0.5)) - M.hf(e.x + nx * (o - 0.5), e.z + nz * (o - 0.5))); if (g < 0.04) { haut = o; break; } haut = o; }
        const dh = M.hf(e.x + nx * haut, e.z + nz * haut) - h0; const run = haut - bord; L.push({ s: e.s, cote, bord, pente: run > 0.6 ? dh / run : 9.99, hauteur: dh, mur: run <= 0.6 && dh > 0.5, genre: e.genre }); } }
    const ech = T.map((e) => e.largeur); const m = moy(ech);
    const rug = (c) => { const B = L.filter((q) => q.cote === c).sort((a, b) => a.s - b.s); const d = []; for (let k = 5; k < B.length - 5; k++) { const lis = moy(B.slice(k - 5, k + 6).map((q) => q.bord)); d.push(Math.abs(B[k].bord - lis)); } return r2(moy(d)); };
    const pentes = L.filter((q) => !q.mur && q.pente < 5).map((q) => q.pente); const P = T.map((e) => [e.x, e.z]); const lon = polyInfo(P); const corde = Math.hypot(P[P.length - 1][0] - P[0][0], P[P.length - 1][1] - P[0][1]);
    // biseau droit : plus longue suite (en m) de profils de même pente (± 0,03) et de bord régulier (± 0,15 m)
    let biseau = 0; for (const c of [1, -1]) { const B = L.filter((q) => q.cote === c && !q.mur).sort((a, b) => a.s - b.s); let run = 0; for (let k = 1; k < B.length; k++) { if (Math.abs(B[k].pente - B[k - 1].pente) < 0.03 && Math.abs(B[k].bord - B[k - 1].bord) < 0.15 && B[k].s - B[k - 1].s < 5) run += B[k].s - B[k - 1].s; else run = 0; biseau = Math.max(biseau, run); } }
    // variation locale de largeur autour de la tendance (moyenne glissante ± 20 m) : la rivière s'élargit vers l'aval, on mesure ce qui « respire »
    const loc = T.map((e) => { const v = T.filter((q) => Math.abs(q.s - e.s) <= 20).map((q) => q.largeur); return e.largeur / moy(v) - 1; });
    const TPq = M.torrent.map((e) => [e.x, e.z]), TSq = polyInfo(TPq); const sMin = Math.min(...T.map((e) => e.s)), sMax = Math.max(...T.map((e) => e.s));
    let murL = 0; for (const w of M.D.murs_torrent || []) { const p = proj(TPq, TSq, (w.x0 + w.x1) / 2, (w.z0 + w.z1) / 2); const sp = M.torrent[clamp(p.k, 0, M.torrent.length - 1)].s; if (sp >= sMin && sp <= sMax) murL += Math.hypot(w.x1 - w.x0, w.z1 - w.z0); }
    const genres = [...new Set(T.map((e) => e.genre))]; const parGenre = Object.fromEntries(genres.map((g) => { const a = T.filter((e) => e.genre === g).map((e) => e.largeur); return [g, [r1(Math.min(...a)), r1(Math.max(...a))]]; }));
    R.R8_berges = { troncon_mesure_m: Math.round(lon[lon.length - 1]), variation_locale_pct: [Math.round(Math.min(...loc) * 100), Math.round(Math.max(...loc) * 100)], largeur_par_bief_m: parGenre, part_quai_longueur: r2(murL / (2 * lon[lon.length - 1])), murs_de_quai_m: Math.round(murL), largeur_moyenne_m: r1(m), largeur_min_max_m: [r1(Math.min(...ech)), r1(Math.max(...ech))], variation_largeur_pct: [Math.round((Math.min(...ech) / m - 1) * 100), Math.round((Math.max(...ech) / m - 1) * 100)], sinuosite: r2(lon[lon.length - 1] / corde), sinuosite_aval_80m: (() => { const Q = T.slice(-Math.min(T.length, 80)), Lq = polyInfo(Q.map((e) => [e.x, e.z])); return r2(Lq[Lq.length - 1] / Math.hypot(Q[Q.length - 1].x - Q[0].x, Q[Q.length - 1].z - Q[0].z)); })(), sinuosite_par_fenetre_60m_max: (() => { let m = 0; for (let k = 0; k + 30 < T.length; k += 5) { const Q = T.slice(k, k + 30).map((e) => [e.x, e.z]), Lq = polyInfo(Q); m = Math.max(m, Lq[Lq.length - 1] / Math.hypot(Q[Q.length - 1][0] - Q[0][0], Q[Q.length - 1][1] - Q[0][1])); } return r2(m); })(),
      part_quai_mur: r2(L.filter((q) => q.mur).length / L.length), pente_berges_naturelles: { min: r2(Math.min(...pentes)), mediane: r2(pentes.slice().sort((a, b) => a - b)[pentes.length >> 1]), max: r2(Math.max(...pentes)), ecart_type: r2(ecart(pentes)) }, rugosite_trace_m: { gauche: rug(1), droite: rug(-1) }, plus_long_biseau_regulier_m: Math.round(biseau) };
  }
  return R;
}

const res = { date: new Date().toISOString().slice(0, 10), regles: 'docs/u2/plan-2d/PLAN.md §4', v1: mesurer(charger('v1')), v2: mesurer(charger('v2')) };
writeFileSync(path.join(DEPOT, 'docs/u2/plan-2d/donnees/controle_plan.json'), JSON.stringify(res, null, 1));
// tableau lisible
const ligne = (n, a, b, c) => console.log(n.padEnd(58) + String(a).padEnd(26) + String(b).padEnd(26) + (c ?? ''));
ligne('Règle', 'v1 (rejeté)', 'v2', 'cible');
const v1 = res.v1, v2 = res.v2;
ligne('R1 plus long tronçon de rue droit (m)', v1.R1_rues_droites.max_m, v2.R1_rues_droites.max_m, '≤ 38');
ligne('R1b rues hors escaliers : part ≤ 5 % ; ≤ 8 %', v1.R1b_courbes_de_niveau.part_pente_inf_5pct + ' ; ' + v1.R1b_detail.part_pente_inf_8pct, v2.R1b_courbes_de_niveau.part_pente_inf_5pct + ' ; ' + v2.R1b_detail.part_pente_inf_8pct, '≤ 8 % : ≥ 0,85');
ligne('R1b pente max hors escaliers', v1.R1b_courbes_de_niveau.pente_max_hors_escaliers, v2.R1b_courbes_de_niveau.pente_max_hors_escaliers, '≤ 0,125 (au-delà : marches)');
ligne('R1b dénivelé des rues / escaliers', v1.R1b_courbes_de_niveau.denivele_des_rues_m + ' m / ' + v1.R1b_courbes_de_niveau.escaliers, v2.R1b_courbes_de_niveau.denivele_des_rues_m + ' m / ' + v2.R1b_courbes_de_niveau.escaliers, '');
ligne('R2 largeurs distinctes ; min-max (m)', v1.R2_largeurs.valeurs_distinctes + ' ; ' + v1.R2_largeurs.min_m + '-' + v1.R2_largeurs.max_m, v2.R2_largeurs.valeurs_distinctes + ' ; ' + v2.R2_largeurs.min_m + '-' + v2.R2_largeurs.max_m, '');
ligne('R2 rues à largeur variable', v1.R2_largeurs.rues_a_largeur_variable, v2.R2_largeurs.rues_a_largeur_variable, 'toutes');
ligne('R2 places : rectangularité (1 = rectangle)', v1.R2_places.map((p) => p.rectangularite).join(' / '), v2.R2_places.map((p) => p.rectangularite).join(' / '), '≤ 0,85');
ligne('R3 voisins orientés à < 8° (hors alignement voulu)', v1.R3_orientations.hors_alignement_voulu + ' / ' + v1.R3_orientations.paires_voisines, v2.R3_orientations.hors_alignement_voulu + ' / ' + v2.R3_orientations.paires_voisines, '0');
ligne('R4 retraits min-max (cv)', v1.R4_retraits.min_m + '-' + v1.R4_retraits.max_m + ' (' + v1.R4_retraits.cv + ')', v2.R4_retraits.min_m + '-' + v2.R4_retraits.max_m + ' (' + v2.R4_retraits.cv + ')', 'cv ≥ 0,5');
ligne('R4 grille : part dans 2 classes d’angle dominantes', v1.R4_grille.part_dans_les_2_classes_de_5deg_dominantes, v2.R4_grille.part_dans_les_2_classes_de_5deg_dominantes, '≤ 0,25');
ligne('R5 parcelles min-max m² (cv)', v1.R5_parcelles.aire_min_m2 + '-' + v1.R5_parcelles.aire_max_m2 + ' (' + v1.R5_parcelles.cv + ')', v2.R5_parcelles.aire_min_m2 + '-' + v2.R5_parcelles.aire_max_m2 + ' (' + v2.R5_parcelles.cv + ')', 'cv ≥ 0,4');
ligne('R5 emprises distinctes', v1.R5_parcelles.emprises_distinctes, v2.R5_parcelles.emprises_distinctes, '');
ligne('R6 grappes ; paires voisines séparées (rue, eau ou jardin)', v1.R6_grappes.grappes + ' ; ' + v1.R6_grappes.part_separee, v2.R6_grappes.grappes + ' ; ' + v2.R6_grappes.part_separee, '≥ 0,9');
ligne('R6 hors rue : séparées par jardin, bambou, muret, rocher', v1.R6_grappes.part_hors_rue_separee_par_jardin_muret, v2.R6_grappes.part_hors_rue_separee_par_jardin_muret, '≥ 0,8');
ligne('R7 hauteurs distinctes ; toit×étages ; suite max', v1.R7_hauteurs_toits.hauteurs_d_egout_distinctes + ' ; ' + v1.R7_hauteurs_toits.combinaisons_toit_etages + ' ; ' + v1.R7_hauteurs_toits.suite_max_de_toits_identiques, v2.R7_hauteurs_toits.hauteurs_d_egout_distinctes + ' ; ' + v2.R7_hauteurs_toits.combinaisons_toit_etages + ' ; ' + v2.R7_hauteurs_toits.suite_max_de_toits_identiques, 'suite ≤ 3');
ligne('R8 largeur : variation locale autour de la tendance (%)', v1.R8_berges.variation_locale_pct.join(' / '), v2.R8_berges.variation_locale_pct.join(' / '), '±10 à ±30');
ligne('R8 largeur min-max sur le tronçon (m)', v1.R8_berges.largeur_min_max_m.join('-'), v2.R8_berges.largeur_min_max_m.join('-'), '');
ligne('R8 sinuosité globale ; max sur 60 m ; part de quai', v1.R8_berges.sinuosite + ' ; ' + v1.R8_berges.sinuosite_par_fenetre_60m_max + ' ; ' + v1.R8_berges.part_quai_longueur, v2.R8_berges.sinuosite + ' ; ' + v2.R8_berges.sinuosite_par_fenetre_60m_max + ' ; ' + v2.R8_berges.part_quai_longueur, 'méandres ; quai ≤ 0,25');
ligne('R8 pente des berges naturelles min/méd/max', Object.values(v1.R8_berges.pente_berges_naturelles).slice(0, 3).join(' / '), Object.values(v2.R8_berges.pente_berges_naturelles).slice(0, 3).join(' / '), 'variée');
ligne('R8 rugosité du tracé (m, g/d)', v1.R8_berges.rugosite_trace_m.gauche + ' / ' + v1.R8_berges.rugosite_trace_m.droite, v2.R8_berges.rugosite_trace_m.gauche + ' / ' + v2.R8_berges.rugosite_trace_m.droite, '≥ 0,2');
ligne('R8 plus long biseau régulier (m)', v1.R8_berges.plus_long_biseau_regulier_m, v2.R8_berges.plus_long_biseau_regulier_m, '≤ 10');
