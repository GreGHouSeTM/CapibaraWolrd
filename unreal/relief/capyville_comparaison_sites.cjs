// Image de comparaison des deux sites de Capyville (docs/u2/plan-2d/comparaison-sites.webp, 1920 × 1080) :
// carte de la cuvette (relief d'origine Terrain v3, ombré) avec le site (a) « Plaine » du plan v1 et le site (b) « Éperon » du plan v2,
// les vues (Aurore, belvédère W2, frame-test T1), l'eau et les chemins ; à droite, le tableau des critères chiffrés.
// Les chiffres viennent des données (capyville_blockout.json, capyville_plan_v2.json, calques relief_u2*.png, controle_plan.json).
// Usage : node unreal/relief/capyville_comparaison_sites.cjs [sortie.webp|.png]
const path = require('path'), fs = require('fs'), zlib = require('zlib');
const { launch } = require(path.join(__dirname, '../../tools/browser.cjs'));
const DEPOT = path.join(__dirname, '../..');
const UE = 'C:/Users/greg7/Documents/CLAUDE/CapyWorld-UE/Sources/';
const OUT = process.argv[2] || path.join(DEPOT, 'docs/u2/plan-2d/comparaison-sites.webp');
const NV = 4065, ORG = -4064, PAS = 2;
const r16 = new Uint16Array(fs.readFileSync(UE + 'relief/hauteur.r16').buffer.slice(0));
const B = (i, j) => r16[j * NV + i] * 0.016 - 60;
const hb = (x, z) => { const fi = (x - ORG) / PAS, fj = (z - ORG) / PAS, i = Math.floor(fi), j = Math.floor(fj), a = fi - i, b = fj - j; return (1 - a) * (1 - b) * B(i, j) + a * (1 - b) * B(i + 1, j) + (1 - a) * b * B(i, j + 1) + a * b * B(i + 1, j + 1); };
const D1 = JSON.parse(fs.readFileSync(path.join(DEPOT, 'unreal/donnees/capyville_blockout.json'), 'utf8'));
const D2 = JSON.parse(fs.readFileSync(path.join(DEPOT, 'unreal/donnees/capyville_plan_v2.json'), 'utf8'));
const CT = JSON.parse(fs.readFileSync(path.join(DEPOT, 'docs/u2/plan-2d/donnees/controle_plan.json'), 'utf8'));

// ---------------------------------------------------------------- chiffres
const dansPoly = (x, z, P) => { let c = false; for (let a = 0, b = P.length - 1; a < P.length; b = a++) { const [xa, za] = P[a], [xb, zb] = P[b]; if ((za > z) !== (zb > z) && x < (xb - xa) * (z - za) / (zb - za) + xa) c = !c; } return c; };
function stats(dedans, boite) { const hs = [], ps = []; for (let x = boite[0]; x <= boite[1]; x += 2) for (let z = boite[2]; z <= boite[3]; z += 2) { if (!dedans(x, z)) continue; hs.push(hb(x, z)); ps.push(Math.hypot(hb(x + 1, z) - hb(x - 1, z), hb(x, z + 1) - hb(x, z - 1)) / 2); }
  hs.sort((a, b) => a - b); const q = (f) => hs[Math.floor(f * (hs.length - 1))]; return { amplitude: q(0.95) - q(0.05), p5_30: ps.filter((p) => p >= 0.05 && p <= 0.30).length / ps.length, plat: ps.filter((p) => p < 0.03).length / ps.length }; }
const AUR = { x: -2300, z: 520, h: 960 };
function aurore(x, z) { const h0 = hb(x, z) + 1.2, L = Math.hypot(AUR.x - x, AUR.z - z); let mo = -90; for (let s = 10; s < L - 150; s += 5) { const t = s / L; mo = Math.max(mo, Math.atan2(hb(x + (AUR.x - x) * t, z + (AUR.z - z) * t) - h0, s) * 180 / Math.PI); } const el = Math.atan2(AUR.h - h0, L) * 180 / Math.PI; return { el, degage: el - mo, L }; }
function volume(f) { const png = fs.readFileSync(f); let o = 8; const idat = []; while (o < png.length) { const l = png.readUInt32BE(o), t = png.toString('ascii', o + 4, o + 8); if (t === 'IDAT') idat.push(png.subarray(o + 8, o + 8 + l)); o += 12 + l; } const b = zlib.inflateSync(Buffer.concat(idat)); let v = 0; for (let j = 0; j < NV; j++) for (let i = 0; i < NV; i++) { const p = j * (NV * 4 + 1) + 1 + i * 4; const d = ((b[p] << 8) | b[p + 1]) - 32768; if (d) v += Math.abs(d) * 0.016 * 4; } return v; }
const capVers = (x0, z0, x1, z1) => (Math.atan2(x1 - x0, -(z1 - z0)) * 180 / Math.PI + 360) % 360;
const sA = stats((x, z) => Math.hypot(x, z) <= 140, [-140, 140, -140, 140]);
const sB = stats((x, z) => dansPoly(x, z, D2.relief.emprise_poly) && Math.hypot(x + 420, z - 120) < 170, [-600, -240, -60, 300]);
const aA = aurore(0, 0), aB = aurore(-413, 121);
const t1 = D1.torrent.filter((e) => !['flanc', 'gorge', 'cascade', 'etang'].includes(e.genre)), t2 = D2.torrent.filter((e) => !['vasque', 'cascade', 'bouches'].includes(e.genre));
const chute = (t) => Math.max(...t.map((e) => e.niveau)) - Math.min(...t.map((e) => e.niveau));
const vA = volume(UE + 'capyville/relief_u2.png'), vB = volume(UE + 'capyville/relief_u2_v2.png');
const ch = Object.fromEntries(D2.chemins.map((c) => [c.id, c]));
const w2A = capVers(-430, -570, 0, 0), w2B = capVers(-430, -570, -420, 120);
const f0 = (v) => Math.round(v).toLocaleString('fr-FR'), f1 = (v) => (Math.round(v * 10) / 10).toLocaleString('fr-FR');
const LIGNES = [
  ['Naturel : relief de l’emprise (p5–p95)', f1(sA.amplitude) + ' m, plat à ' + Math.round(sA.plat * 100) + ' %', f1(sB.amplitude) + ' m, ' + Math.round(sB.p5_30 * 100) + ' % en pente de 5 à 30 %', 'b'],
  ['Lisibilité : niveaux du village', '1 (tout à 17,5–18,4 m)', '6 étages : place 21,85 · parvis 24,1 · terrasses 29–32 · chemin haut 36,6 · pagode 44,6 · sanctuaire 46', 'b'],
  ['Repère visible de loin', 'pagode sur une butte rapportée', 'pagode sur le nez naturel de l’éperon, vue depuis la Grand-Rue', 'b'],
  ['Vue de l’Aurore depuis la place', f1(aA.el) + '° (dégagée de ' + f1(aA.degage) + '°), ' + f1(aA.L / 1000) + ' km', f1(aB.el) + '° (dégagée de ' + f1(aB.degage) + '°), ' + f1(aB.L / 1000) + ' km', 'b'],
  ['Belvédère W2 (−430, −570), soleil au cap 110', 'village au cap ' + Math.round(w2A) + ' : ' + Math.round(Math.abs(110 - w2A)) + '° du soleil', 'village au cap ' + Math.round(w2B) + ' : ' + Math.round(Math.abs(110 - w2B)) + '° du soleil (lumière latérale) → D2bis décidée le 2026-12-03 : W2 gardé', 'a'],
  ['Eau : chute dans le village', f1(chute(t1)) + ' m, quais continus', f1(chute(t2)) + ' m : résurgence, cascades, roue à augets, étang de doline', 'b'],
  ['Méandres (sinuosité max sur 60 m) ; quais', CT.v1.R8_berges.sinuosite_par_fenetre_60m_max + ' ; ' + Math.round(CT.v1.R8_berges.part_quai_longueur * 100) + ' % des rives', CT.v2_1.R8_berges.sinuosite_par_fenetre_60m_max + ' ; ' + Math.round(CT.v2_1.R8_berges.part_quai_longueur * 100) + ' % (noyau ancien seul)', 'b'],
  ['Arête de l’Aurore (départ du sentier U1)', '738 m, 16 % du tracé > 25 %, lacets à faire', f0(ch['chemin-aurore'].longueur) + ' m en ' + ch['chemin-aurore'].coudes + ' coudes, ' + Math.round(ch['chemin-aurore'].part_au_dessus_25 * 100) + ' % > 25 %', 'b'],
  ['Vallée de la Brèche (vers la crique)', '1 035 m', f0(ch['chemin-breche'].longueur) + ' m', 'b'],
  ['Relief local ajouté (calque, dans l’emprise)', f0(Math.round(vA / 100) * 100) + ' m³', f0(Math.round(vB / 100) * 100) + ' m³, 0 hors emprise (le village suit la pente)', 'b'],
  ['Frame-test T1 (cône du cap 268)', 'aucun ouvrage visible', 'aucun ouvrage visible (ligne de vue calculée)', '='],
  ['Coût', 'plan à refaire de toute façon', 'scripts 22, 23, 24 à adapter (format décrit) ; départ et Aller-à déplacés', 'a'],
];
// ---------------------------------------------------------------- fond : relief ombré (x −1150..+250, z −650..+620)
const X0 = -1150, Z0 = -650, ECH = 0.82, MW = 1150, MH = 1080;
const img = Buffer.alloc(MW * MH * 4);
const tint = (h) => { const st = [[14, [176, 196, 138]], [20, [166, 190, 128]], [35, [140, 170, 108]], [60, [122, 150, 96]], [120, [140, 136, 104]], [250, [168, 156, 128]], [500, [196, 190, 176]]]; for (let q = 0; q < st.length - 1; q++) if (h <= st[q + 1][0]) { const t = Math.max(0, (h - st[q][0]) / (st[q + 1][0] - st[q][0])); return st[q][1].map((v, n) => v + (st[q + 1][1][n] - v) * t); } return st[st.length - 1][1]; };
for (let py = 0; py < MH; py++) for (let px = 0; px < MW; px++) {
  const x = X0 + px / ECH, z = Z0 + py / ECH, h = hb(x, z); let c;
  if (h < 0) c = [120, 170, 200]; else { const hx = hb(x + 2, z) - hb(x - 2, z), hz = hb(x, z + 2) - hb(x, z - 2); const sh = Math.max(0.5, Math.min(1.2, 0.92 + (-hx * -0.6 + -hz * -0.75) * 0.22)); c = tint(h).map((v) => v * sh); if (Math.floor(h / 5) !== Math.floor(hb(x + 1 / ECH, z) / 5) || Math.floor(h / 5) !== Math.floor(hb(x, z + 1 / ECH) / 5)) c = c.map((v) => v * (Math.floor(h / 25) !== Math.floor(hb(x + 1 / ECH, z) / 25) ? 0.7 : 0.88)); }
  const o = (py * MW + px) * 4; img[o] = c[0]; img[o + 1] = c[1]; img[o + 2] = c[2]; img[o + 3] = 255;
}
function png(w, h, rgba) { const brut = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) rgba.copy(brut, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); const bloc = (t, d) => { const tt = Buffer.from(t, 'ascii'), l = Buffer.alloc(4); l.writeUInt32BE(d.length); const c = Buffer.alloc(4); c.writeUInt32BE(zlib.crc32(Buffer.concat([tt, d])) >>> 0); return Buffer.concat([l, tt, d, c]); }; const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ih), bloc('IDAT', zlib.deflateSync(brut)), bloc('IEND', Buffer.alloc(0))]); }
const fond = 'data:image/png;base64,' + png(MW, MH, img).toString('base64');
const geo = {
  emprise: D2.relief.emprise_poly, t1: t1.map((e) => [e.x, e.z]), t2: D2.torrent.map((e) => [e.x, e.z]), etang: D2.relief.etang.contour,
  ouv1: D1.ouvrages.filter((o) => o.id !== 'belvedere').map((o) => [o.x, o.z, o.w, o.d, o.lacet]), ouv2: D2.ouvrages.filter((o) => o.id !== 'belvedere').map((o) => [o.x, o.z, o.w, o.d, o.lacet]),
  aurore: ch['chemin-aurore'].trace, breche: ch['chemin-breche'].trace,
};
(async () => {
  const b = await launch(); const p = await b.newPage();
  const url = await p.evaluate(async ({ fond, geo, LIGNES, X0, Z0, ECH, MW, MH, w2A, w2B, webp }) => {
    const W = 1920, H = 1080; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const im = await new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = fond; }); g.drawImage(im, 0, 0);
    const X = (x) => (x - X0) * ECH, Z = (z) => (z - Z0) * ECH;
    const ligne = (P, st, lw, da) => { g.beginPath(); P.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.setLineDash(da || []); g.strokeStyle = st; g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); g.setLineDash([]); };
    const poly = (P, f, st, lw = 1.5, da) => { g.beginPath(); P.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath(); if (f) { g.fillStyle = f; g.fill(); } if (st) { g.setLineDash(da || []); g.strokeStyle = st; g.lineWidth = lw; g.stroke(); g.setLineDash([]); } };
    const txt = (t, x, z, o = {}) => { g.font = `${o.b === false ? '' : 'bold '}${o.f || 14}px "Segoe UI", sans-serif`; g.textAlign = o.al || 'center'; g.textBaseline = 'middle'; const px = o.px ?? X(x), pz = o.pz ?? Z(z); g.lineWidth = 4; g.strokeStyle = 'rgba(255,252,240,0.95)'; g.lineJoin = 'round'; g.strokeText(t, px, pz); g.fillStyle = o.c || '#2a241c'; g.fillText(t, px, pz); };
    const cone = (x, z, cap, demi, L, col) => { const a = (cap - 90) * Math.PI / 180, h = demi * Math.PI / 180; g.beginPath(); g.moveTo(X(x), Z(z)); g.lineTo(X(x + Math.cos(a - h) * L), Z(z + Math.sin(a - h) * L)); g.lineTo(X(x + Math.cos(a + h) * L), Z(z + Math.sin(a + h) * L)); g.closePath(); g.fillStyle = col; g.fill(); };
    // bande étudiée 550–1 050 m autour de l'ancienne place
    g.beginPath(); g.arc(X(0), Z(0), 1050 * ECH, 0, 7); g.arc(X(0), Z(0), 550 * ECH, 0, 7, true); g.fillStyle = 'rgba(255,255,255,0.10)'; g.fill('evenodd');
    for (const r of [550, 1050]) { g.beginPath(); g.arc(X(0), Z(0), r * ECH, 0, 7); g.setLineDash([6, 6]); g.strokeStyle = 'rgba(60,50,40,0.55)'; g.lineWidth = 1.2; g.stroke(); g.setLineDash([]); }
    txt('bande étudiée : 550 à 1 050 m de la place v1', -520, -470, { f: 12, c: '#4a3a2a' });
    // cônes de vue
    cone(-144, 446, 268, 35, 700, 'rgba(255,255,255,0.13)'); txt('frame-test T1', -144, 470, { f: 12, c: '#3a3a5a' });
    cone(-430, -570, w2A, 3, Math.hypot(430, 570), 'rgba(200,60,40,0.22)');
    cone(-430, -570, w2B, 3, 690, 'rgba(40,90,160,0.22)');
    g.beginPath(); g.arc(X(-430), Z(-570), 6, 0, 7); g.fillStyle = '#1c3a5a'; g.fill(); txt('belvédère W2', -430, -592, { f: 13, c: '#1c3a5a' });
    g.beginPath(); g.arc(X(-1000), Z(92), 6, 0, 7); g.fillStyle = '#1c3a5a'; g.fill(); txt('Belvédère de la Brèche (option écartée)', -1000, 70, { f: 12, c: '#1c3a5a' });
    // eau
    ligne(geo.t1, 'rgba(70,120,190,0.55)', 3, [5, 4]); ligne(geo.t2, '#3f7fb3', 3.5); poly(geo.etang, '#5b9fd0', '#3f7fb3', 1.5);
    // site (a)
    g.beginPath(); g.arc(X(0), Z(0), 140 * ECH, 0, 7); g.fillStyle = 'rgba(200,60,40,0.12)'; g.fill(); g.strokeStyle = '#c03a24'; g.lineWidth = 2.5; g.stroke();
    for (const [x, z, w, d, l] of geo.ouv1) { const t = l * Math.PI / 180, ux = Math.cos(t), uz = Math.sin(t); poly([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b2]) => [x + ux * a * w / 2 - uz * b2 * d / 2, z + uz * a * w / 2 + ux * b2 * d / 2]), 'rgba(150,50,40,0.8)', null); }
    txt('(a) Plaine — plan v1 rejeté', 0, -158, { f: 16, c: '#a3301f' });
    // site (b)
    poly(geo.emprise, 'rgba(50,120,60,0.16)', '#2f7a3a', 2.5);
    for (const [x, z, w, d, l] of geo.ouv2) { const t = l * Math.PI / 180, ux = Math.cos(t), uz = Math.sin(t); poly([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b2]) => [x + ux * a * w / 2 - uz * b2 * d / 2, z + uz * a * w / 2 + ux * b2 * d / 2]), 'rgba(40,90,50,0.9)', null); }
    txt('(b) Éperon — plan v2 retenu', -430, -140, { f: 16, c: '#1f5a2a' });
    // chemins
    ligne(geo.aurore, '#7a5a2a', 2, [6, 4]); ligne(geo.breche, '#7a5a2a', 2, [6, 4]);
    txt('chemin de l’Aurore (lacets)', -560, 600, { f: 12, c: '#6a4a1a' }); txt('vers la crique', -1080, 300, { f: 12, c: '#6a4a1a' });
    txt('◄ Pic de l’Aurore (960 m), cap 257 depuis la place v2', 0, 0, { px: 14, pz: Z(380), al: 'left', f: 13, c: '#6a1f12' });
    txt('éperon nord du massif de l’Aurore', -760, 220, { f: 13, c: '#4a3a2a', b: false });
    // échelle, nord
    const ex = 30, ey = H - 34; g.fillStyle = 'rgba(255,252,240,0.9)'; g.fillRect(ex - 10, ey - 30, 300, 46); for (let q = 0; q < 5; q++) { g.fillStyle = q % 2 ? '#fff' : '#2a241c'; g.fillRect(ex + q * 50 * ECH, ey, 50 * ECH, 7); } g.strokeStyle = '#2a241c'; g.strokeRect(ex, ey, 250 * ECH, 7);
    g.fillStyle = '#2a241c'; g.font = 'bold 12px "Segoe UI", sans-serif'; g.textAlign = 'center'; for (const m of [0, 100, 250]) g.fillText(m + (m === 250 ? ' m' : ''), ex + m * ECH, ey - 8);
    const nx = MW - 46, ny = 50; g.fillStyle = 'rgba(255,252,240,0.9)'; g.beginPath(); g.arc(nx, ny, 26, 0, 7); g.fill(); g.strokeStyle = '#2a241c'; g.lineWidth = 2; g.stroke(); g.beginPath(); g.moveTo(nx, ny - 20); g.lineTo(nx - 9, ny + 9); g.lineTo(nx, ny + 3); g.lineTo(nx + 9, ny + 9); g.closePath(); g.fillStyle = '#a3301f'; g.fill(); g.fillStyle = '#2a241c'; g.font = 'bold 13px sans-serif'; g.fillText('N', nx, ny + 21);
    // ---------- tableau
    g.fillStyle = '#f6f1e4'; g.fillRect(MW, 0, W - MW, H); g.fillStyle = '#2a241c'; g.fillRect(MW, 0, 3, H);
    const LX = MW + 22; let y = 40; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.font = 'bold 24px "Segoe UI", sans-serif'; g.fillText('Capyville : où poser le village ?', LX, y); y += 26;
    g.font = '14px "Segoe UI", sans-serif'; g.fillStyle = '#6a4a1a'; g.fillText('(a) la plaine du plan v1  ·  (b) l’éperon nord du massif de l’Aurore, 380 à 620 m à l’ouest', LX, y); y += 30;
    const cA = LX + 250, cB = LX + 470, cW = [240, 210, 260];
    const wrap = (t, x, y0, w, f, col, bold) => { g.font = `${bold ? 'bold ' : ''}${f}px "Segoe UI", sans-serif`; g.fillStyle = col; const mots = t.split(' '); let l = '', yy = y0; for (const m of mots) { if (g.measureText(l + m).width > w && l) { g.fillText(l.trim(), x, yy); l = ''; yy += f + 3; } l += m + ' '; } g.fillText(l.trim(), x, yy); return yy; };
    g.fillStyle = '#2a241c'; g.font = 'bold 14px "Segoe UI", sans-serif'; g.fillText('Critère', LX, y); g.fillStyle = '#a3301f'; g.fillText('(a) Plaine', cA, y); g.fillStyle = '#1f5a2a'; g.fillText('(b) Éperon', cB, y); y += 10;
    g.fillStyle = '#2a241c'; g.fillRect(LX, y, W - LX - 20, 1.5); y += 20;
    for (const [crit, a, bb, mieux] of LIGNES) {
      if (mieux === 'b') { g.fillStyle = 'rgba(60,140,70,0.12)'; } else if (mieux === 'a') { g.fillStyle = 'rgba(200,80,60,0.10)'; } else g.fillStyle = 'rgba(0,0,0,0.0)';
      const y0 = y; const y1 = Math.max(wrap(crit, LX, y, cW[0], 13, '#2a241c', true), wrap(a, cA, y, cW[1], 13, '#5a2a1a'), wrap(bb, cB, y, cW[2], 13, '#1f4a2a'));
      g.fillStyle = mieux === 'b' ? 'rgba(60,140,70,0.14)' : mieux === 'a' ? 'rgba(200,80,60,0.12)' : 'rgba(120,120,120,0.08)'; g.fillRect(LX - 6, y0 - 15, W - LX - 14, y1 - y0 + 22);
      wrap(crit, LX, y, cW[0], 13, '#2a241c', true); wrap(a, cA, y, cW[1], 13, '#5a2a1a'); wrap(bb, cB, y, cW[2], 13, '#1f4a2a');
      y = y1 + 25;
    }
    y += 4; g.fillStyle = '#2a241c'; g.font = 'bold 17px "Segoe UI", sans-serif'; g.fillText('Choix : (b) l’Éperon', LX, y); y += 22;
    y = wrap('Le client accepte la colline « si elle s’y prête » : elle s’y prête. Le relief naturel porte les terrasses, la butte du sanctuaire, la chute d’eau du moulin et l’étang ; le village suit la pente au lieu de la raboter (7 fois moins de relief ajouté). Fond vert : (b) meilleur ; rouge : (a) meilleur ; gris : égal.', LX, y, W - LX - 30, 13, '#3a332a') + 34;
    g.fillStyle = '#2a241c'; g.font = 'bold 17px "Segoe UI", sans-serif'; g.fillText('Décidé par le client le 2026-12-03 (D2bis)', LX, y); y += 22;
    y = wrap('Le belvédère W2 (−430, −570) regarde le village de côté (soleil à 69°) : lumière rasante sur les toits étagés, la pagode en silhouette. Le client a suivi la proposition : W2 est gardé et la vue de la rue marchande V_RueMarchande est ajoutée (pagode et sanctuaire au bout de la Grand-Rue). Le Belvédère de la Brèche (−1000, 92) est écarté : il cachait le noyau derrière le nez de l’éperon.', LX, y, W - LX - 30, 13, '#3a332a') + 34;
    g.fillStyle = '#2a241c'; g.font = 'bold 17px "Segoe UI", sans-serif'; g.fillText('Ce que (b) coûte', LX, y); y += 22;
    for (const t of ['22_relief_capyville.py : lire relief_u2_v2.png (ou lancer le générateur avec --installer)', '23_blockout_capyville.py : places en polygones, rues courbes, terrasses, murets, tunnel orienté, canaux du yubatake, bief, déversoir', '24_eau_capyville.py : contour réel de l’étang, berges par genre, perte', 'capyville_controle.mjs : emprise en polygone (et non plus 318 m autour de l’origine)', 'départ du joueur et Aller-à déplacés ; frame-test T1 inchangé (aucun ouvrage visible)']) y = wrap('• ' + t, LX, y, W - LX - 30, 13, '#3a332a') + 20;
    return c.toDataURL(webp ? 'image/webp' : 'image/png', 0.92);
  }, { fond, geo, LIGNES, X0, Z0, ECH, MW, MH, w2A, w2B, webp: /\.webp$/i.test(OUT) });
  fs.writeFileSync(OUT, Buffer.from(url.split(',')[1], 'base64')); await b.close(); console.log('comparaison : ' + OUT + ' (' + Math.round(fs.statSync(OUT).size / 1024) + ' Ko)');
})().catch((e) => { console.error(e); process.exit(1); });
