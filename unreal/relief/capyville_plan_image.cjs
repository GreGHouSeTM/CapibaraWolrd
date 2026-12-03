// Image du plan 2D de Capyville v2 (docs/u2/plan-2d/plan-capyville.webp, 1920 × 1080), lisible par un parent :
// vue de dessus colorée (relief ombré + teintes), courbes de niveau, eau, berges, rues, places, volumes des bâtiments,
// noms, légende, échelle et nord. Lit unreal/donnees/capyville_plan_v2.json et docs/u2/plan-2d/donnees/fond_relief.png.
// Usage : node unreal/relief/capyville_plan_image.cjs [sortie.webp|.png] [--etiquettes-ids]
const path = require('path'), fs = require('fs');
const { launch } = require(path.join(__dirname, '../../tools/browser.cjs'));
const DEPOT = path.join(__dirname, '../..');
const OUT = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : path.join(DEPOT, 'docs/u2/plan-2d/plan-capyville.webp');
const D = JSON.parse(fs.readFileSync(path.join(DEPOT, 'unreal/donnees/capyville_plan_v2.json'), 'utf8'));
const FOND = JSON.parse(fs.readFileSync(path.join(DEPOT, 'docs/u2/plan-2d/donnees/fond_relief.json'), 'utf8'));
const img = 'data:image/png;base64,' + fs.readFileSync(path.join(DEPOT, 'docs/u2/plan-2d/donnees/fond_relief.png')).toString('base64');
const IDS = process.argv.includes('--etiquettes-ids');
(async () => {
  const b = await launch(); const p = await b.newPage();
  const url = await p.evaluate(async ({ img, D, F, IDS, webp }) => {
    const W = 1920, Hh = 1080, MAPW = 1440; // carte à gauche, légende à droite
    const c = document.createElement('canvas'); c.width = W; c.height = Hh; const g = c.getContext('2d');
    // emprise de la carte (m) : x −708..−203, z −96..283 ; 2,85 px/m
    const X0 = -708, Z0 = -96, ECH = 2.85;
    const X = (x) => (x - X0) * ECH, Z = (z) => (z - Z0) * ECH;
    // ---------- fond : relief décodé, teintes hypsométriques douces + ombrage + courbes
    const im = await new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = img; });
    const cc = document.createElement('canvas'); cc.width = im.width; cc.height = im.height; const gc = cc.getContext('2d'); gc.drawImage(im, 0, 0);
    const src = gc.getImageData(0, 0, im.width, im.height).data; const fw = im.width, fh = im.height;
    const hAt = (px, py) => { px = Math.max(0, Math.min(fw - 1, px | 0)); py = Math.max(0, Math.min(fh - 1, py | 0)); const o = (py * fw + px) * 4; return (src[o] * 256 + src[o + 1]) / 400 - 10; };
    const out = g.createImageData(MAPW, Hh); const od = out.data;
    const k = F.px_par_m / ECH; // pixels du fond par pixel de carte
    const ox = (X0 - F.x0) * F.px_par_m, oz = (Z0 - F.z0) * F.px_par_m;
    const tint = (h) => { // vert de plaine → vert sombre de colline → brun clair des hauteurs
      const st = [[16, [170, 192, 132]], [22, [160, 186, 122]], [30, [140, 170, 108]], [42, [122, 152, 96]], [60, [128, 138, 100]], [90, [150, 140, 112]]];
      for (let q = 0; q < st.length - 1; q++) if (h <= st[q + 1][0]) { const t = Math.max(0, (h - st[q][0]) / (st[q + 1][0] - st[q][0])); return st[q][1].map((v, n) => v + (st[q + 1][1][n] - v) * t); }
      return st[st.length - 1][1];
    };
    for (let y = 0; y < Hh; y++) for (let x = 0; x < MAPW; x++) {
      const sx = ox + x * k, sy = oz + y * k, h = hAt(sx, sy), hx = hAt(sx + 2, sy) - hAt(sx - 2, sy), hz = hAt(sx, sy + 2) - hAt(sx, sy - 2);
      const dpx = 4 / F.px_par_m; const nx = -hx / dpx, nz = -hz / dpx; const sh = Math.max(0.55, Math.min(1.15, 0.92 + (nx * -0.6 + nz * -0.75) * 0.9));
      let [r, gg, bb] = tint(h); r *= sh; gg *= sh; bb *= sh;
      // courbes : 1 m fines, 5 m marquées
      const h1 = hAt(sx + 1, sy), h2 = hAt(sx, sy + 1);
      if (Math.floor(h) !== Math.floor(h1) || Math.floor(h) !== Math.floor(h2)) { const maj = Math.floor(h / 5) !== Math.floor(h1 / 5) || Math.floor(h / 5) !== Math.floor(h2 / 5); const f = maj ? 0.62 : 0.84; r *= f; gg *= f; bb *= f; }
      const o = (y * MAPW + x) * 4; od[o] = r; od[o + 1] = gg; od[o + 2] = bb; od[o + 3] = 255;
    }
    g.putImageData(out, 0, 0);
    g.save(); g.beginPath(); g.rect(0, 0, MAPW, Hh); g.clip();
    const poly = (P, fill, stroke, lw = 1, dash) => { g.beginPath(); P.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.setLineDash(dash || []); g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); g.setLineDash([]); } };
    const ligne = (P, stroke, lw, dash, cap = 'round') => { g.beginPath(); P.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.setLineDash(dash || []); g.strokeStyle = stroke; g.lineWidth = lw; g.lineCap = cap; g.lineJoin = 'round'; g.stroke(); g.setLineDash([]); };
    const motif = (couleur, fond, genre) => { const t = document.createElement('canvas'); t.width = t.height = 12; const q = t.getContext('2d'); q.fillStyle = fond; q.fillRect(0, 0, 12, 12); q.strokeStyle = couleur; q.fillStyle = couleur; q.lineWidth = 1.2;
      if (genre === 'rayures') { q.beginPath(); q.moveTo(0, 12); q.lineTo(12, 0); q.stroke(); } else if (genre === 'points') { q.beginPath(); q.arc(3, 3, 1.4, 0, 7); q.arc(9, 9, 1.4, 0, 7); q.fill(); } else if (genre === 'lignes') { q.beginPath(); q.moveTo(0, 3); q.lineTo(12, 3); q.moveTo(0, 9); q.lineTo(12, 9); q.stroke(); } else if (genre === 'bambou') { q.beginPath(); q.moveTo(3, 0); q.lineTo(3, 12); q.moveTo(9, 2); q.lineTo(9, 12); q.stroke(); } else if (genre === 'arbres') { q.beginPath(); q.arc(6, 6, 3.4, 0, 7); q.fill(); }
      return g.createPattern(t, 'repeat'); };
    const ZC = {
      'jardin': motif('rgba(70,120,60,0.55)', 'rgba(150,190,120,0.55)', 'points'), 'jardin-sec': motif('rgba(150,140,120,0.7)', 'rgba(225,218,200,0.85)', 'lignes'),
      'potager': motif('rgba(110,80,40,0.6)', 'rgba(185,160,110,0.65)', 'lignes'), 'bambous': motif('rgba(40,100,40,0.8)', 'rgba(120,170,90,0.6)', 'bambou'),
      'cedres': motif('rgba(30,70,40,0.8)', 'rgba(80,120,70,0.45)', 'arbres'), 'erables': motif('rgba(180,50,30,0.85)', 'rgba(210,120,80,0.45)', 'arbres'),
      'rochers': motif('rgba(90,90,90,0.8)', 'rgba(170,170,160,0.6)', 'points'), 'saules': motif('rgba(90,140,60,0.7)', 'rgba(160,200,120,0.4)', 'arbres'),
      'riziere': motif('rgba(90,140,170,0.55)', 'rgba(185,215,200,0.55)', 'lignes'), 'riziere-terrasse': motif('rgba(90,140,170,0.6)', 'rgba(185,215,200,0.6)', 'lignes'),
      'verger': motif('rgba(200,160,30,0.8)', 'rgba(170,190,110,0.5)', 'arbres'), 'pre': motif('rgba(210,200,120,0.6)', 'rgba(190,210,140,0.5)', 'points'),
    };
    // ---------- zones vertes et champs
    for (const zn of D.zones) poly(zn.poly, ZC[zn.genre] || 'rgba(0,0,0,0.1)', zn.genre.startsWith('riziere') ? 'rgba(60,110,140,0.7)' : 'rgba(60,80,40,0.35)', 1, zn.genre.startsWith('riziere') || zn.genre === 'verger' ? [5, 3] : null);
    // ---------- terrasses (plates-formes en arc) : teinte claire, bord ishigaki dessiné plus loin
    for (const t of D.terrasses) poly(t.poly, t.id.startsWith('terrasse-') ? 'rgba(214,204,170,0.9)' : 'rgba(205,200,150,0.42)', 'rgba(110,100,70,0.35)', 1);
    // ---------- eau : étang (contour réel), cascade du Dragon, torrent (bords irréguliers), rotenburo, yubatake, Source-Mère
    const R = D.relief; const eau = '#5b9fd0', eauF = '#3f7fb3';
    poly(R.etang.contour, eau, eauF, 2);
    g.beginPath(); g.arc(X(R.etang.ilot.x), Z(R.etang.ilot.z), R.etang.ilot.r * ECH, 0, 7); g.fillStyle = '#8fae6a'; g.fill(); g.strokeStyle = '#4b6a3a'; g.stroke();
    ligne(D.cascade_dragon.map((q) => [q[0], q[1]]), eau, 2.5 * ECH);
    const T = D.torrent; const gauche = [], droite = [];
    for (let i = 0; i < T.length; i++) { const a = T[Math.max(0, i - 1)], bq = T[Math.min(T.length - 1, i + 1)]; const L = Math.hypot(bq.x - a.x, bq.z - a.z) || 1, dx = (bq.x - a.x) / L, dz = (bq.z - a.z) / L; const w = T[i].largeur / 2; gauche.push([T[i].x + dz * w, T[i].z - dx * w]); droite.push([T[i].x - dz * w, T[i].z + dx * w]); }
    // berges naturelles : bandes continues par tronçon de même genre (largeur ∝ 1/pente, bord extérieur ondulé), galets et touffes de roseaux semés au hasard
    const hsh = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
    for (const [cote, bord] of [[1, 'berge_g'], [-1, 'berge_d']]) {
      const genreDe = (b) => b === 'quai' ? 'quai' : b.split(':')[0];
      let i0 = 0;
      while (i0 < T.length - 1) {
        const gq = genreDe(T[i0][bord]); let i1 = i0; while (i1 < T.length - 1 && genreDe(T[i1 + 1][bord]) === gq) i1++;
        if (gq !== 'quai') {
          const inn = [], ext = [];
          for (let i = i0; i <= Math.min(i1 + 1, T.length - 1); i++) { const a = T[Math.max(0, i - 1)], bq = T[Math.min(T.length - 1, i + 1)]; const L = Math.hypot(bq.x - a.x, bq.z - a.z) || 1, dx = (bq.x - a.x) / L, dz = (bq.z - a.z) / L; const bg = T[i][bord] === 'quai' ? T[i0][bord] : T[i][bord]; const pente = bg === 'rochers' ? 0.7 : +(bg.split(':')[1] || 0.3); const larg = Math.min(6, 1.4 / pente) * (bg.startsWith('plage') ? 1.2 : 1) * (0.8 + 0.4 * hsh(i * 3.1 + cote)); const w = T[i].largeur / 2; inn.push([T[i].x + dz * w * cote, T[i].z - dx * w * cote]); ext.push([T[i].x + dz * (w + larg) * cote, T[i].z - dx * (w + larg) * cote, dx, dz, w, larg]); }
          const col = gq === 'plage' ? 'rgba(222,208,170,0.95)' : gq === 'roseaux' ? 'rgba(150,170,90,0.85)' : gq === 'rochers' ? 'rgba(150,150,140,0.9)' : 'rgba(176,170,120,0.6)';
          poly([...inn, ...ext.map((q) => [q[0], q[1]]).reverse()], col, null);
          for (let i = 0; i < ext.length; i++) { const [, , dx, dz, w, larg] = ext[i]; const P0 = inn[i];
            if (gq === 'plage' || gq === 'rochers') { const n = gq === 'rochers' ? 1 : 2; for (let k = 0; k < n; k++) { const u = hsh(i * 7 + k + cote * 3), v = hsh(i * 11 + k * 5 + cote); const xx = P0[0] + dz * cote * larg * (0.15 + 0.7 * u) + dx * (v - 0.5) * 2, zz = P0[1] - dx * cote * larg * (0.15 + 0.7 * u) + dz * (v - 0.5) * 2; g.beginPath(); g.arc(X(xx), Z(zz), gq === 'rochers' ? 1.6 + 1.6 * v : 0.8 + 0.8 * v, 0, 7); g.fillStyle = gq === 'rochers' ? '#7d7d74' : '#b9a77d'; g.fill(); } }
            if (gq === 'roseaux' && hsh(i * 5 + cote) > 0.35) { const u = hsh(i * 13 + cote); const xx = P0[0] + dz * cote * (0.3 + u * 1.2), zz = P0[1] - dx * cote * (0.3 + u * 1.2); g.strokeStyle = 'rgba(80,110,40,0.85)'; g.lineWidth = 1; for (const a of [-0.5, 0, 0.45]) { g.beginPath(); g.moveTo(X(xx), Z(zz)); g.lineTo(X(xx + (dz * cote * Math.cos(a) - dx * Math.sin(a)) * 1.5), Z(zz + (-dx * cote * Math.cos(a) - dz * Math.sin(a)) * 1.5)); g.stroke(); } }
          }
        }
        i0 = i1 + 1;
      }
    }
    poly([...gauche, ...droite.reverse()], eau, null);
    ligne(T.map((q) => [q.x, q.z]), 'rgba(255,255,255,0.35)', 1, [3, 5]);
    // quais (noyau ancien) : murs de pierre sombres
    for (const m of D.murs_torrent) ligne([[m.x0, m.z0], [m.x1, m.z1]], '#4a4640', 0.9 * ECH, null, 'butt');
    const RT = R.rotenburo; g.beginPath(); g.arc(X(RT.x), Z(RT.z), RT.r * ECH, 0, 7); g.fillStyle = '#9adcd4'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#6d675c'; g.stroke();
    poly([[R.yubatake.x0, R.yubatake.z0], [R.yubatake.x1, R.yubatake.z0], [R.yubatake.x1, R.yubatake.z1], [R.yubatake.x0, R.yubatake.z1]], '#7fd6cf', '#c9b25a', 2.5);
    for (const cn of R.yubatake.canaux) ligne([[cn.x, R.yubatake.z0 + 0.6], [cn.x, R.yubatake.z1 - 0.6]], '#8a6a3f', 2);
    g.beginPath(); g.arc(X(R.source_mere.x), Z(R.source_mere.z), 2.2 * ECH, 0, 7); g.fillStyle = '#b9efe9'; g.fill(); g.strokeStyle = '#d6b84a'; g.lineWidth = 2; g.stroke();
    // ---------- places, rues (pavés), escaliers
    for (const pl of D.places) poly(pl.poly, 'rgba(226,214,186,0.97)', '#8b7f66', 1.5);
    const coulRue = { rue: '#e9dcc0', ruelle: '#e4d6b6', promenade: '#e8dcbd', sentier: '#d9c49a', sando: '#ddd0b0' };
    for (const r of D.rues) {
      const P = r.pts, Wd = r.largeurs, Lp = [], Rp = [];
      for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], bq = P[Math.min(P.length - 1, i + 1)]; const L = Math.hypot(bq[0] - a[0], bq[1] - a[1]) || 1, dx = (bq[0] - a[0]) / L, dz = (bq[1] - a[1]) / L, w = Wd[i] / 2; Lp.push([P[i][0] + dz * w, P[i][1] - dx * w]); Rp.push([P[i][0] - dz * w, P[i][1] + dx * w]); }
      const terre = r.surface === 'terre-bande-dalles';
      poly([...Lp, ...Rp.reverse()], terre ? '#cdb48a' : (coulRue[r.kind] || '#e5d8b8'), r.kind === 'sentier' ? 'rgba(140,110,60,0.6)' : 'rgba(120,105,80,0.8)', 1);
      if (terre) ligne(P, '#ece2c8', (r.bande_dalles || 1.6) * ECH, null, 'butt');
    }
    for (const e of D.escaliers) { const L = e.longueur_dispo || e.longueur, ux = e.dir[0], uz = e.dir[1], nx = uz, nz = -ux, w = e.largeur / 2; const P = [[e.bas[0] + nx * w, e.bas[1] + nz * w], [e.bas[0] - nx * w, e.bas[1] - nz * w], [e.bas[0] - nx * w + ux * L, e.bas[1] - nz * w + uz * L], [e.bas[0] + nx * w + ux * L, e.bas[1] + nz * w + uz * L]]; poly(P, '#d8ccb0', '#6e6455', 1);
      g.strokeStyle = '#6e6455'; g.lineWidth = 0.8; for (const m of e.marches) { const s = m.s1; if (s > L) break; g.beginPath(); g.moveTo(X(e.bas[0] + ux * s + nx * w), Z(e.bas[1] + uz * s + nz * w)); g.lineTo(X(e.bas[0] + ux * s - nx * w), Z(e.bas[1] + uz * s - nz * w)); g.stroke(); } }
    // ---------- murs : ishigaki (terrasses, soubassements), murets de jardin
    for (const m of D.murs_terrasse) ligne([[m.x0, m.z0], [m.x1, m.z1]], m.retient > 1.5 ? '#585248' : '#7a7262', Math.max(1.2, Math.min(3.2, m.retient * 1.1)), null, 'butt');
    const MC = { 'haie-bambou': ['#4f8a3c', 2.4, null], 'haie-theiers': ['#3f7a4a', 2.6, null], 'haie-basse': ['#5c8f4c', 2.2, null], 'cloture-bambou': ['#a89858', 1.6, [3, 1.5]], tamagaki: ['#c8452e', 1.6, [3, 1.5]], 'muret-pierre': ['#8c8474', 1.8, [4, 2]] };
    for (const m of D.murets) { const [cl, lw, da] = MC[m.genre] || ['#8c8474', 1.6, [4, 2]]; ligne([[m.x0, m.z0], [m.x1, m.z1]], cl, lw, da); }
    // étals, tonneaux et jarres de la Grand-Rue
    for (const mb of D.mobilier || []) { if (mb.genre === 'etal') { const t = mb.lacet * Math.PI / 180, ux = Math.cos(t), uz = Math.sin(t), vx = -uz, vz = ux; poly([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b2]) => [mb.x + ux * a * mb.w / 2 + vx * b2 * mb.d / 2, mb.z + uz * a * mb.w / 2 + vz * b2 * mb.d / 2]), '#b5563a', '#5a2a1a', 0.8); } else { g.beginPath(); g.arc(X(mb.x), Z(mb.z), 2, 0, 7); g.fillStyle = mb.genre === 'tonneaux' ? '#7a5430' : mb.genre === 'jarres' ? '#9a6a4a' : '#f2c46a'; g.fill(); } }
    // ---------- chemins de sortie (pointillés)
    for (const ch of D.chemins) ligne(ch.trace, '#7a5a2a', 2.2, [7, 5]);
    // ---------- ponts
    const coulPont = { 'arche-pierre': '#8d8a82', 'arche-bois': '#8a5a30', 'pont-route-bois': '#7a5430', 'taikobashi-vermillon': '#c8452e', 'planches-zigzag': '#9b7448', 'passerelle-cordes': '#a07e50', 'dalle-pierre': '#9a978d', 'gue-pierres': '#9a978d', 'planches': '#9b7448' };
    for (const pt of D.ponts) { if (pt.genre === 'gue') { g.fillStyle = '#8a877e'; for (const [x, z] of pt.pierres) { g.beginPath(); g.arc(X(x), Z(z), 1.8, 0, 7); g.fill(); } continue; }
      ligne([pt.a, pt.b], '#3b3226', (pt.largeur + 0.8) * ECH, null, 'butt'); ligne([pt.a, pt.b], coulPont[pt.type] || '#8a5a30', pt.largeur * ECH, null, 'butt'); }
    // ---------- arbres épars (graine de la passe végétation)
    // arbres épars : essence du quartier mêlée de verts (jamais un champ d'une seule couleur), teintes adoucies
    const AC = { 'pin-taille': 'rgba(64,104,70,0.7)', cedre: 'rgba(46,80,56,0.7)', saule: 'rgba(128,164,92,0.7)', cerisier: 'rgba(232,176,204,0.75)', kaki: 'rgba(204,146,78,0.7)', erable: 'rgba(188,98,70,0.66)' };
    const VERTS = ['rgba(84,126,72,0.66)', 'rgba(104,140,80,0.62)', 'rgba(70,110,74,0.66)'];
    for (const a of D.arbres_epars) { const hv = hsh(a.x * 1.7 + a.z * 0.3); const col = (a.genre === 'erable' || a.genre === 'kaki') && hv < 0.5 ? VERTS[Math.floor(hv * 6) % 3] : (AC[a.genre] || VERTS[0]); g.beginPath(); g.arc(X(a.x), Z(a.z), (1.3 + a.h * 0.15) * ECH, 0, 7); g.fillStyle = col; g.fill(); g.strokeStyle = 'rgba(30,40,20,0.25)'; g.lineWidth = 0.7; g.stroke(); }
    // ---------- arbres remarquables, rochers
    for (const r of D.rochers) { g.beginPath(); g.arc(X(r.x), Z(r.z), r.r * ECH, 0, 7); g.fillStyle = '#9b9a90'; g.fill(); g.strokeStyle = '#5f5e56'; g.lineWidth = 1; g.stroke(); }
    // ---------- bâtiments : volume (ombre portée vers le nord-est ∝ hauteur), toit coloré par quartier, faîtage
    const QC = Object.fromEntries(D.quartiers.map((q) => [q.id, q.couleur]));
    const corners = (o, m = 0) => { const th = o.yaw_zones, ux = Math.cos(th), uz = -Math.sin(th), vx = Math.sin(th), vz = Math.cos(th); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, cq]) => [o.x + ux * a * (o.w / 2 + m) + vx * cq * (o.d / 2 + m), o.z + uz * a * (o.w / 2 + m) + vz * cq * (o.d / 2 + m)]); };
    const os = D.ouvrages.filter((o) => o.id !== 'belvedere');
    // dépendances (remises, petits kura, bûchers, appentis) : volumes plus petits, teinte du quartier éclaircie ; auvents en bande translucide
    const DEP = D.dependances || [];
    for (const q of DEP) if (q.genre !== 'auvent') { const hgt = q.murs + 1; poly(corners(q).map(([x, z]) => [x + 0.22 * hgt, z - 0.30 * hgt]), 'rgba(30,30,40,0.16)', null); }
    for (const q of DEP) { if (q.genre === 'auvent') { poly(corners(q), 'rgba(90,70,50,0.35)', null); continue; } poly(corners(q), (QC[q.quartier] || '#999') + 'b0', '#3a3028', 0.8); if (q.genre === 'petit-kura') poly(corners(q, -0.6), 'rgba(255,255,255,0.45)', null); }
    for (const o of os) { const hgt = o.type === 'pagode' ? 27 : o.murs + 2; const sx = 0.22 * hgt, sz = -0.30 * hgt; poly(corners(o).map(([x, z]) => [x + sx, z + sz]), 'rgba(30,30,40,0.22)', null); }
    for (const o of os) {
      const C = corners(o); const col = QC[o.quartier] || '#999';
      const toitC = { pignon: 0, croupe: 0.08, chaume: 0.22, pagode: 0, auvent: 0.3 }[o.toit] ?? 0;
      poly(C, o.genre === 'ouvert' ? 'rgba(255,250,235,0.85)' : col, '#2c2620', 1.2);
      if (o.toit === 'chaume') poly(corners(o, -0.8), 'rgba(196,160,90,0.9)', null);
      // faîtage : parallèle au grand côté ; croupe = faîtage raccourci
      const th = o.yaw_zones, ux = Math.cos(th), uz = -Math.sin(th), vx = Math.sin(th), vz = Math.cos(th);
      const [ax, az, L] = o.w >= o.d ? [ux, uz, o.w] : [vx, vz, o.d]; const Lr = (o.toit === 'croupe' ? 0.55 : o.toit === 'pagode' ? 0 : 0.92) * L / 2;
      if (o.type === 'pagode') { for (const f of [1, 0.75, 0.5]) poly(corners({ ...o, w: o.w * f, d: o.d * f }), null, '#2c2620', 1); }
      else if (o.genre !== 'ouvert') ligne([[o.x - ax * Lr, o.z - az * Lr], [o.x + ax * Lr, o.z + az * Lr]], 'rgba(30,25,20,0.75)', 1.4);
      // façade : petit trait clair côté porte
      const fx = Math.sin(th), fz = Math.cos(th); ligne([[o.x + fx * o.d / 2 - ux * o.w * 0.25, o.z + fz * o.d / 2 - uz * o.w * 0.25], [o.x + fx * o.d / 2 + ux * o.w * 0.25, o.z + fz * o.d / 2 + uz * o.w * 0.25]], '#fff6d8', 2.2, null, 'butt');
      if (o.etages >= 2 && o.type !== 'pagode') { g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = 'bold 10px sans-serif'; g.textAlign = 'center'; g.fillText(o.etages === 3 ? '▲▲' : '▲', X(o.x), Z(o.z) + 4); }
    }
    // torii et portes
    for (const t of D.torii) { const th = (t.lacet + 90) * Math.PI / 180, e = t.ecart; ligne([[t.x - Math.cos(th) * e, t.z - Math.sin(th) * e], [t.x + Math.cos(th) * e, t.z + Math.sin(th) * e]], '#c8452e', 3.2, null, 'butt'); }
    for (const t of D.tunnel) { const th = (t.lacet + 90) * Math.PI / 180; ligne([[t.x - Math.cos(th) * 1.5, t.z - Math.sin(th) * 1.5], [t.x + Math.cos(th) * 1.5, t.z + Math.sin(th) * 1.5]], '#c8452e', 1.6, null, 'butt'); }
    for (const pt of D.portes) { if (pt.genre === 'torii') { const th = (pt.lacet + 90) * Math.PI / 180, e = 4.2; ligne([[pt.x - Math.cos(th) * e, pt.z - Math.sin(th) * e], [pt.x + Math.cos(th) * e, pt.z + Math.sin(th) * e]], '#c8452e', 5, null, 'butt'); } else { g.beginPath(); g.arc(X(pt.x), Z(pt.z), 6, 0, 7); g.fillStyle = '#5a3c22'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); } }
    // arbres remarquables
    for (const a of D.arbres) { g.beginPath(); g.arc(X(a.x), Z(a.z), (a.genre === 'cerisier-pleureur' ? 7 : a.genre === 'cedre-geant' ? 4.5 : 3.2) * ECH, 0, 7); g.fillStyle = a.genre.startsWith('cerisier') ? 'rgba(240,150,190,0.85)' : a.genre === 'erable' ? 'rgba(210,70,40,0.85)' : a.genre === 'gingko' ? 'rgba(230,200,60,0.85)' : 'rgba(50,100,60,0.85)'; g.fill(); g.strokeStyle = 'rgba(60,30,40,0.6)'; g.lineWidth = 1; g.stroke(); }
    // intérieurs visitables (plus tard) : pastille blanche
    for (const o of os) if (o.interieur && o.interieur.startsWith('visitable')) { g.beginPath(); g.arc(X(o.x), Z(o.z), 6.5, 0, 7); g.fillStyle = '#fffaf0'; g.fill(); g.strokeStyle = '#2a241c'; g.lineWidth = 1.5; g.stroke(); g.fillStyle = '#2a241c'; g.font = 'bold 10px "Segoe UI", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('⌂', X(o.x), Z(o.z) + 0.5); }
    // points de vue cadrés (cône 60°)
    for (const cm of D.cameras.filter((q) => ['V_RueMarchande', 'V_Depart', 'W3', 'V_Pagode'].includes(q.id))) { const a = (cm.cap - 90) * Math.PI / 180, Lc = 40, h = 30 * Math.PI / 180; g.beginPath(); g.moveTo(X(cm.x), Z(cm.z)); g.lineTo(X(cm.x + Math.cos(a - h) * Lc), Z(cm.z + Math.sin(a - h) * Lc)); g.lineTo(X(cm.x + Math.cos(a + h) * Lc), Z(cm.z + Math.sin(a + h) * Lc)); g.closePath(); g.fillStyle = cm.id === 'V_RueMarchande' ? 'rgba(255,220,120,0.28)' : 'rgba(255,255,255,0.18)'; g.fill(); g.beginPath(); g.arc(X(cm.x), Z(cm.z), 4.5, 0, 7); g.fillStyle = '#1c3a5a'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke(); }
    // ---------- étiquettes (placement sans chevauchement : on essaie plusieurs décalages)
    const POSES = [];
    const placer = (t, px, pz, f) => { g.font = `bold ${f}px "Segoe UI", sans-serif`; const w = g.measureText(t).width + 6, h = f + 4; for (const [dx, dz] of [[0, 0], [0, -13], [0, 13], [0, -24], [0, 24], [-0.5, 0], [0.5, 0], [-0.5, -14], [0.5, 14], [0.5, -14], [-0.5, 14], [0, -36], [0, 36]]) { const x = px + dx * w, z = pz + dz; const bx = [x - w / 2, z - h / 2, x + w / 2, z + h / 2]; if (!POSES.some((q) => bx[0] < q[2] && bx[2] > q[0] && bx[1] < q[3] && bx[3] > q[1])) { POSES.push(bx); return [x, z]; } } POSES.push([px - w / 2, pz - h / 2, px + w / 2, pz + h / 2]); return [px, pz]; };
    const txt = (t, x, z, o = {}) => { const f = o.f || 13; g.font = `${o.it ? 'italic ' : ''}${o.b === false ? '' : 'bold '}${f}px "Segoe UI", sans-serif`; g.textAlign = o.al || 'center'; g.textBaseline = 'middle'; const px = typeof x === 'number' ? X(x) : x.px; let pz = typeof z === 'number' ? Z(z) : z.pz; let pxF = px; if (o.libre !== false && (o.al || 'center') === 'center') [pxF, pz] = placer(t, px, pz, f);
      g.lineWidth = o.halo ?? 3.5; g.strokeStyle = o.hc || 'rgba(255,252,240,0.92)'; g.lineJoin = 'round'; g.strokeText(t, pxF, pz); g.fillStyle = o.c || '#2a241c'; g.fillText(t, pxF, pz); };
    const txtCourbe = (t, pts, o = {}) => { // texte le long d'une polyligne (rues)
      const f = o.f || 12; g.font = `bold ${f}px "Segoe UI", sans-serif`; const Wt = g.measureText(t).width / ECH; const S = [0]; for (let i = 1; i < pts.length; i++) S.push(S[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      const Ltot = S[S.length - 1]; let s = (o.s ?? 0.5) * Ltot - Wt / 2; if (s < 0) s = 0; const sens = (pts[pts.length - 1][0] - pts[0][0]) >= 0 ? 1 : -1;
      const pos = (ss) => { let i = 1; while (i < S.length - 1 && S[i] < ss) i++; const t2 = (ss - S[i - 1]) / ((S[i] - S[i - 1]) || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t2, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t2]; };
      const chars = [...t]; let acc = 0; const lettres = chars.map((ch) => { const w = g.measureText(ch).width / ECH; const r = { ch, s: acc + w / 2 }; acc += w; return r; });
      for (const l of lettres) { const ss = sens > 0 ? s + l.s : s + Wt - l.s; const [x0, z0] = pos(ss - 0.3), [x1, z1] = pos(ss + 0.3); const [x, z] = pos(ss); let a = Math.atan2(Z(z1) - Z(z0), X(x1) - X(x0)); if (sens < 0) a += Math.PI; g.save(); g.translate(X(x), Z(z)); g.rotate(a); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3; g.strokeStyle = 'rgba(255,250,235,0.95)'; g.strokeText(l.ch, 0, 0); g.fillStyle = o.c || '#5a3a12'; g.fillText(l.ch, 0, 0); g.restore(); }
    };
    // rues
    const nomsRues = { 'grand-rue': ['Grand-Rue du Torii', 0.55], 'rue-bains': ['Promenade des Bains', 0.5], 'rue-haute': ['Rue Haute', 0.55], 'rue-terrasses': ['Rue des Terrasses', 0.62], 'chemin-haut': ['Chemin du Haut', 0.5], 'rue-moulin': ['Rue du Moulin', 0.62], 'ruelle-forge': ['Ruelle de la Forge', 0.55], 'ruelle-potiers': ['Ruelle des Potiers', 0.5], 'chemin-rizieres': ['Chemin des Rizières', 0.55], 'chemin-cuvette': ['vers la cuvette', 0.5], 'ruelle-seaux': ['Ruelle des Seaux', 0.45], 'ruelle-pruniers': ['Escalier des Pruniers', 0.5] };
    for (const r of D.rues) if (nomsRues[r.id]) txtCourbe(nomsRues[r.id][0], r.pts, { s: nomsRues[r.id][1], f: r.id === 'ruelle-vapeur' ? 9.5 : 11.5 });
    { const S1 = D.escaliers.filter((e) => e.id.startsWith('sando')); if (S1.length) txtCourbe('Sandō', [S1[0].bas, S1[S1.length - 1].haut], { f: 10.5, c: '#7a1f12' }); const M1 = D.escaliers.filter((e) => e.id.startsWith('mille-torii')); if (M1.length) txtCourbe('Escalier aux mille torii', [M1[0].bas, M1[M1.length - 1].haut], { f: 10.5, c: '#7a1f12' }); }
    // ouvrages nommés (habitants et lieux de quête) : nom court + pastille
    const CLES = { honjin: 'Mamie Capy', k1: 'Momo', moulin: 'Moulin de Tanzō', e1: 'Fumi (manjū)', n9: 'Gorō', p3: 'Nina', n1: 'Basile', w1: 'Maison de Capy ★', sento: 'Sentō', 'grand-ryokan': 'Grand Ryokan', chaya: 'Maison de thé', puits: 'Puits', pagode: 'Pagode', haiden: 'Sanctuaire', shoro: 'Cloche', chashitsu: 'Maison de thé (pilotis)', ashiyu: 'Bain de pieds', 'ryokan-torrent': 'Ryokan du Torrent', e3: 'Ryokan Momiji', e8: 'Potier', w2: 'Ramen', e7: 'Grenier blanc', datsuijo: 'Vestiaire' };
    const POS = { honjin: [0, -9], k1: [0, 8], moulin: [9, 7], e1: [0, -9], n9: [-2, -8], p3: [0, -8], n1: [-12, 0], w1: [10, 9], sento: [-6, -9], 'grand-ryokan': [13, 0], chaya: [-3, -8], puits: [-7, -3], pagode: [-6, -10], haiden: [12, 3], shoro: [-4, -6], chashitsu: [11, 7], ashiyu: [-11, 4], 'ryokan-torrent': [-15, 0], e3: [-13, 0], e7: [0, -7], datsuijo: [-10, 4] };
    for (const o of os) { if (IDS) txt(o.id, o.x, o.z, { f: 10, halo: 2.5 }); if (!CLES[o.id]) continue; const [dx, dz] = POS[o.id] || [0, -8]; txt(CLES[o.id], o.x + dx, o.z + dz, { f: o.id === 'w1' ? 13 : 12, c: ['honjin', 'k1', 'moulin', 'e1', 'n9', 'p3', 'n1'].includes(o.id) ? '#7a1f12' : '#2a241c' }); }
    // lieux
    const L = [
      ['Place du Grand Cerisier', -400, 147, 13], ['Parvis des Sources', -430, 96.5, 11], ['Grand Cerisier', -413, 113, 11], ['Yubatake', -440, 151.5, 12], ['Source-Mère', -462, 150, 11],
      ['Résurgence du Yuzawa', -446, 196, 11], ['Rotenburo', -361, 32.5, 12], ['Étang aux koï', -632, 160, 14], ['Perte', -648, 178, 11], ['Cascade du Dragon', -592, 238, 12],
      ['Terrasse du sanctuaire (46 m)', -512, 152, 11], ['Torrent Yuzawa', -317, 30, 13], ['Les Bouches (le torrent se perd)', -300, -100, 11], ['Îlot et torii', -604, 124, 10],
      ['Seuil des Lavandières', -368, 154, 10], ['Grand Torii', -296, 180, 12], ['Porte de la Brèche (Sora)', -556, 48, 12], ["Porte de l'Aurore", -386, 249, 12], ['Porte du Nord', -470, -2, 12],
      ['Pont de Pierre', -378, 165, 10], ['Pont des Lanternes', -379, 120, 10], ['Pont de la Vapeur', -346, 82, 10], ['Pont du Bain', -330, 56, 10], ['Pont Vermillon', -604, 141, 10], ['Gué', -346, -6, 10],
    ];
    for (const [t, x, z, f] of L) txt(t, x, z, { f, c: '#1c3a5a' });
    // quartiers (grand texte)
    const QL = [['NOYAU DES SOURCES', -482, 180, 'sources'], ['BUTTE SACRÉE', -555, 135, 'butte'], ['RIVE DES BAINS', -398, 28, 'bains'], ['GRAND-RUE', -330, 186, 'grand-rue'], ['QUARTIER DU MOULIN', -445, 250, 'moulin'], ['LES TERRASSES', -515, -10, 'terrasses'], ["LE CREUX DE L'ÉTANG", -630, 75, 'etang'], ['RIZIÈRES (U3)', -286, 20, null], ['RIZIÈRES (U3)', -372, -78, null]];
    for (const [t, x, z, q] of QL) txt(t, x, z, { f: 17, c: q ? QC[q] : '#3d6f86', hc: 'rgba(255,252,240,0.95)', halo: 5, libre: false });
    // chemins de sortie : flèches au bord
    const fl = [['↓ arête de l’Aurore (694 m en lacets)', -425, 276], ['← Vallée de la Brèche, crique', -704, 200], ['↑ plaine, route de Paris', -470, -90], ['→ la cuvette', -230, 160]];
    for (const [t, x, z] of fl) txt(t, x, z, { f: 12, c: '#6a4a1a', al: x < -650 ? 'left' : 'center' });
    g.restore();
    // ---------- échelle et nord
    const ex = 40, ey = Hh - 40; g.fillStyle = 'rgba(255,252,240,0.9)'; g.fillRect(ex - 12, ey - 34, 360, 50);
    for (let q = 0; q < 5; q++) { g.fillStyle = q % 2 ? '#fff' : '#2a241c'; g.fillRect(ex + q * 20 * ECH, ey, 20 * ECH, 8); } g.strokeStyle = '#2a241c'; g.strokeRect(ex, ey, 100 * ECH, 8);
    g.fillStyle = '#2a241c'; g.font = 'bold 13px "Segoe UI", sans-serif'; g.textAlign = 'center'; for (const m of [0, 20, 40, 60, 80, 100]) g.fillText(m + (m === 100 ? ' m' : ''), ex + m * ECH, ey - 8);
    g.textAlign = 'left'; g.font = '12px "Segoe UI", sans-serif'; g.fillText('capybara : 1 m (≈ 3 px)', ex + 100 * ECH + 12, ey + 6);
    const nx0 = MAPW - 56, ny0 = 70; g.fillStyle = 'rgba(255,252,240,0.9)'; g.beginPath(); g.arc(nx0, ny0, 30, 0, 7); g.fill(); g.strokeStyle = '#2a241c'; g.lineWidth = 2; g.stroke();
    g.beginPath(); g.moveTo(nx0, ny0 - 24); g.lineTo(nx0 - 10, ny0 + 10); g.lineTo(nx0, ny0 + 4); g.lineTo(nx0 + 10, ny0 + 10); g.closePath(); g.fillStyle = '#a3301f'; g.fill(); g.fillStyle = '#2a241c'; g.font = 'bold 15px "Segoe UI", sans-serif'; g.textAlign = 'center'; g.fillText('N', nx0, ny0 + 24);
    // Aurore : flèche vers le pic (cap 257)
    { const ax = 120, az = 150; void ax; void az; txt('◄ Pic de l’Aurore (960 m, à 1,9 km, cap 257)', { px: 14 }, { pz: 120 }, { f: 13, al: 'left', c: '#6a1f12' }); txt('Fuji : cap 160, à 3,0 km ►', { px: MAPW - 230 }, { pz: Hh - 70 }, { f: 12, al: 'left', c: '#6a1f12' }); }
    // ---------- légende
    g.fillStyle = '#f6f1e4'; g.fillRect(MAPW, 0, W - MAPW, Hh); g.fillStyle = '#2a241c'; g.fillRect(MAPW, 0, 3, Hh);
    let y = 34; const LX = MAPW + 22; const titre = (t, f = 22) => { g.font = `bold ${f}px "Segoe UI", sans-serif`; g.fillStyle = '#2a241c'; g.textAlign = 'left'; g.fillText(t, LX, y); y += f + 8; };
    const ligneL = (t, f = 13, c = '#3a332a') => { g.font = `${f}px "Segoe UI", sans-serif`; g.fillStyle = c; g.textAlign = 'left'; g.fillText(t, LX, y); y += f + 6; };
    titre('Capyville — plan 2D v2.1', 24); ligneL('Le village de l’Éperon, au pied de l’Aurore', 14, '#6a4a1a'); ligneL('Lead level design · v2.1 du 2026-12-03 · site validé par le client', 12, '#776'); y += 6;
    const carre = (fill, t, stroke) => { g.fillStyle = fill; g.fillRect(LX, y - 11, 22, 14); if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.2; g.strokeRect(LX, y - 11, 22, 14); } g.font = '13px "Segoe UI", sans-serif'; g.fillStyle = '#3a332a'; g.fillText(t, LX + 30, y); y += 21; };
    titre('Quartiers (et âge)', 16);
    for (const q of D.quartiers) carre(q.couleur, `${q.nom} — ${q.age}`, '#2c2620');
    y += 4; titre('Lecture', 16);
    carre('#5b9fd0', 'Eau : torrent, étang (doline), bassins');
    carre('#9adcd4', 'Eau chaude : rotenburo, yubatake, Source-Mère');
    carre('#4a4640', 'Quai de pierre (noyau ancien seulement)');
    carre('rgba(222,208,170,1)', 'Plage de galets ; berge en pente douce');
    carre('rgba(150,170,90,1)', 'Roseaux');
    carre('#e9dcc0', 'Rue dallée, ruelle, place', '#7a6a50');
    carre('#d8ccb0', 'Escalier (marches de 0,15 m)', '#6e6455');
    carre('#585248', 'Mur ishigaki (épaisseur ∝ hauteur)');
    carre(ZC['jardin'], 'Jardin, mousse');
    carre(ZC['potager'], 'Potager');
    carre(ZC['bambous'], 'Bambous');
    carre(ZC['cedres'], 'Cèdres ; érables (champ de couleur)');
    carre(ZC['riziere'], 'Rizières et verger (plantés en U3)');
    carre('#c8452e', 'Torii, pont vermillon, tamagaki (laque : rare)');
    carre('#4f8a3c', 'Haie (bambou, théiers) entre deux grappes');
    carre('#b5563a', 'Étal de la rue marchande', '#5a2a1a');
    carre('#d1a53cb0', 'Dépendance : remise, petit kura, bûcher, appentis', '#3a3028');
    g.font = '13px "Segoe UI", sans-serif'; g.fillStyle = '#3a332a'; g.fillText('▲ : 2 niveaux, ▲▲ : 3 ; ombre ∝ hauteur', LX, y); y += 19;
    g.fillText('Trait clair : façade (porte)', LX, y); y += 19;
    g.fillText('Courbes de niveau : 1 m, 5 m en gras', LX, y); y += 19;
    g.fillText('— — chemins de sortie', LX, y); y += 19;
    g.fillText('⌂ : intérieur visitable (lot intérieurs, plus tard)', LX, y); y += 19;
    g.fillText('● et cône : point de vue cadré (jaune : rue marchande)', LX, y); y += 24;
    titre('En chiffres', 16);
    const C = D.controles; const ch = Object.fromEntries(D.chemins.map((q) => [q.id, q]));
    for (const t of [
      `${D.ouvrages.length} ouvrages, ${D.ponts.length} ponts de 8 types`,
      `Place : ${C.altitudes.place_cerisier} m ; sanctuaire : 46 m ; étang : ${C.altitudes.etang} m`,
      `Torrent : ${Math.round(D.torrent[D.torrent.length - 1].s)} m, de ${C.altitudes.residence_eau} à ${C.altitudes.bouches} m`,
      `Arête de l’Aurore : ${ch['chemin-aurore'].longueur} m (${ch['chemin-aurore'].marche_min} min de marche)`,
      `Crique (Brèche) : ${ch['chemin-breche'].longueur} m jusqu’à la vallée`,
      `Relief ajouté : ${Math.round(C.relief.volume_total_m3 / 100) * 100} m³, 0 hors emprise`,
      `${D.escaliers.length} volées d'escalier, rampe en bois ; ${D.murets.length} murets et haies`,
      `${(D.dependances || []).filter((q) => q.genre !== 'auvent').length} dépendances, ${(D.dependances || []).filter((q) => q.genre === 'auvent').length} auvents ; ${D.ouvrages.filter((o) => o.interieur).length} intérieurs ⌂`,
    ]) ligneL('• ' + t, 13);
    return c.toDataURL(webp ? 'image/webp' : 'image/png', 0.92);
  }, { img, D, F: FOND, IDS, webp: /\.webp$/i.test(OUT) });
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, Buffer.from(url.split(',')[1], 'base64')); await b.close(); console.log('plan : ' + OUT + ' (' + Math.round(fs.statSync(OUT).size / 1024) + ' Ko)');
})().catch((e) => { console.error(e); process.exit(1); });
