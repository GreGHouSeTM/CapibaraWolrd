// Plan 2D annoté de Terrain v3 (docs/u1/plan-terrain-v3.png) : relief ombré généré + fleuves, lacs, chaîne, villes, désert,
// zone ouverte, sentier, et chaque écart à l'ancienne carte. Usage : node unreal/relief/plan.cjs [dossier_relief] [sortie.png]
const path = require('path'), fs = require('fs');
const { launch } = require(path.join(__dirname, '../../tools/browser.cjs'));
const R = process.argv[2] || 'C:/Users/greg7/Documents/CLAUDE/CapyWorld-UE/Sources/relief';
const OUT = process.argv[3] || path.join(__dirname, '../../docs/u1/plan-terrain-v3.png');
(async () => {
  const P = await import('file:///' + path.join(__dirname, 'plan_v3.mjs').replace(/\\/g, '/'));
  const eau = JSON.parse(fs.readFileSync(path.join(R, 'eau_v3.json'), 'utf8'));
  const sentier = JSON.parse(fs.readFileSync(path.join(R, 'sentier_aurore.json'), 'utf8'));
  const img = 'data:image/png;base64,' + fs.readFileSync(path.join(R, 'plan_relief.png')).toString('base64');
  const data = { CHAINE: P.CHAINE, VILLES: P.VILLES, LACS: P.LACS, PYRAMIDES: P.PYRAMIDES, CANYONS: P.CANYONS, ANCIENNES: P.ANCIENNES, ZONE: P.ZONE_OUVERTE, FUJI: P.FUJI, eau, sentier };
  const b = await launch(); const p = await b.newPage();
  const url = await p.evaluate(async ({ img, d }) => {
    const S = 1600, M = 260, W = S + M; const c = document.createElement('canvas'); c.width = W; c.height = S; const g = c.getContext('2d');
    const im = await new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = img; }); g.drawImage(im, 0, 0, S, S);
    const X = (x) => ((x + 4096) / 8192) * S, Z = (z) => ((z + 4096) / 8192) * S;
    const txt = (t, x, z, col = '#fff', f = 15, al = 'left') => { g.font = `bold ${f}px sans-serif`; g.textAlign = al; g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,0.75)'; g.strokeText(t, X(x), Z(z)); g.fillStyle = col; g.fillText(t, X(x), Z(z)); };
    // zone ouverte
    g.save(); g.setLineDash([10, 7]); g.strokeStyle = '#ffe14a'; g.lineWidth = 3;
    for (const [x1, z1, x2, z2, r] of d.ZONE) { g.beginPath(); const a = Math.atan2(Z(z2) - Z(z1), X(x2) - X(x1)), rr = (r / 8192) * S;
      g.arc(X(x1), Z(z1), rr, a + Math.PI / 2, a + 1.5 * Math.PI); g.arc(X(x2), Z(z2), rr, a - Math.PI / 2, a + Math.PI / 2); g.closePath(); g.stroke(); }
    g.restore();
    // fleuves et lacs
    for (const r of d.eau.rivieres) { g.strokeStyle = '#1f6fd6'; g.lineCap = 'round';
      for (let k = 1; k < r.points.length; k++) { const a = r.points[k - 1], q = r.points[k]; g.lineWidth = Math.max(2, (q.largeur / 8192) * S); g.beginPath(); g.moveTo(X(a.x), Z(a.z)); g.lineTo(X(q.x), Z(q.z)); g.stroke(); }
      const m = r.points[Math.floor(r.points.length * 0.45)]; txt(r.nom, m.x + 60, m.z, '#bfe0ff', 15); }
    for (const l of d.eau.lacs) { g.fillStyle = '#1f6fd6'; g.beginPath(); l.points.forEach((q, i) => (i ? g.lineTo(X(q.x), Z(q.z)) : g.moveTo(X(q.x), Z(q.z)))); g.fill(); txt(l.nom, l.points[0].x + 40, l.points[0].z, '#bfe0ff', 13); }
    // chaîne : crête, pics et cols
    g.strokeStyle = 'rgba(120,40,20,0.9)'; g.lineWidth = 2.5; g.beginPath(); d.CHAINE.forEach((q, i) => (i ? g.lineTo(X(q.x), Z(q.z)) : g.moveTo(X(q.x), Z(q.z)))); g.stroke();
    for (const q of d.CHAINE) { if (!q.nom) continue; g.fillStyle = q.type === 'pic' ? '#ff5a3c' : '#ffd27a'; g.beginPath();
      if (q.type === 'pic') { g.moveTo(X(q.x), Z(q.z) - 9); g.lineTo(X(q.x) - 8, Z(q.z) + 6); g.lineTo(X(q.x) + 8, Z(q.z) + 6); } else g.arc(X(q.x), Z(q.z), 5, 0, 7); g.fill();
      txt(`${q.nom} ${q.h} m`, q.x - 70, q.z + 10, q.type === 'pic' ? '#ffd0c4' : '#ffe9b8', 13, 'right'); }
    // sentier de l'Aurore
    g.strokeStyle = '#ff3bd4'; g.lineWidth = 2; g.beginPath(); d.sentier.forEach((q, i) => (i ? g.lineTo(X(q[0]), Z(q[1])) : g.moveTo(X(q[0]), Z(q[1])))); g.stroke();
    txt('Sentier de l’Aurore (≤ 30°, 40° au sommet)', d.sentier[0][0] + 40, d.sentier[0][1] + 120, '#ffc2f2', 13);
    // villes
    for (const v of d.VILLES) { g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.arc(X(v.x), Z(v.z), 7, 0, 7); g.fill(); g.stroke(); txt(v.nom, v.x + 90, v.z - 40, '#fff', 18); }
    // désert
    txt('Désert nord : pampa, mesas, canyons', 1500, 150, '#ffe3b0', 15); for (const cy of d.CANYONS) txt(cy.nom, cy.pts[1][0], cy.pts[1][1] + 70, '#ffd8a0', 12);
    txt('Transition : roche → sable', 1700, 1650, '#ffe3b0', 15); txt('Sahara : erg à crêtes vives', 2300, 3300, '#ffe3b0', 15);
    for (const py of d.PYRAMIDES) { g.fillStyle = '#d9b56a'; g.strokeStyle = '#4a3410'; const s = (py.base / 8192) * S; g.fillRect(X(py.x) - s / 2, Z(py.z) - s / 2, s, s); g.strokeRect(X(py.x) - s / 2, Z(py.z) - s / 2, s, s); }
    txt('Plateau des pyramides (160 m × 100 m, 140 × 90, 70 × 45)', 2300, 1760, '#fff0c0', 13);
    txt('Mont Fuji 620 m', d.FUJI.x - 120, d.FUJI.z + 40, '#ffd0c4', 14);
    txt('Bras de mer (≤ 400 m)', 1700, -2700, '#d8f0ff', 13); txt('Île du Pôle', 2400, -3300, '#203040', 16); txt('Terres froides', 2700, -1900, '#e8f4ff', 13);
    // écarts à l'ancienne carte : flèches ancienne → nouvelle position
    const nouv = { newyork: [2680, -950], pole: [2450, -3080], desert: [2330, 2600], fuji: [d.FUJI.x, d.FUJI.z], aurore: [-600, 560] };
    g.strokeStyle = '#ffffff'; g.fillStyle = '#ffffff'; g.lineWidth = 2; g.setLineDash([6, 5]);
    for (const [k, [ox, oz]] of Object.entries(d.ANCIENNES)) { const [nx, nz] = nouv[k]; g.beginPath(); g.moveTo(X(ox), Z(oz)); g.lineTo(X(nx), Z(nz)); g.stroke();
      g.beginPath(); g.arc(X(ox), Z(oz), 4, 0, 7); g.fill(); }
    g.setLineDash([]);
    // légende
    g.fillStyle = '#16191d'; g.fillRect(S, 0, M, S); g.font = 'bold 18px sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText('Terrain v3 : plan', S + 14, 30);
    const L = ['Relief neuf (unreal/relief/terrain_v3.mjs)', 'Nord en haut, carreau = 8 km', '', '— jaune pointillé : zone ouverte', '— bleu : fleuves et lacs (plugin Water)', '— brun : crête de la chaîne', '▲ pic   ● col', '— rose : sentier de l’Aurore', '', 'Écarts à l’ancienne carte', '(pointillés blancs : ancienne → nouvelle)', '• New York : 2350,-1450 → 2680,-950', '  (désert au sud, Hudson au nord)', '• Pôle Nord : sud-ouest → nord-est', '  (île au-delà d’un bras de mer,', '  au bout de l’Hudson)', '• Désert : centre → oasis 2330,2600', '• Fuji : 305,2899 → 650,3050', '  (Japon en plaine)', '• Accès Aurore : col des Aurores →', '  arête depuis Capyville (-600,560)', '• Chaîne : 3 massifs isolés →', '  une chaîne continue de 5 pics', '• Londres : chaîne à > 1,1 km', '• Supprimés : Dormeur, jungle SE', '  (le Sahara occupe le sud-est)', '• Lac de l’Aurore : supprimé'];
    g.font = '14px sans-serif'; L.forEach((t, i) => { g.fillStyle = '#e8e8e8'; g.fillText(t, S + 14, 62 + i * 21); });
    return c.toDataURL('image/png');
  }, { img, d: data });
  fs.writeFileSync(OUT, Buffer.from(url.split(',')[1], 'base64')); await b.close(); console.log('plan : ' + OUT);
})().catch((e) => { console.error(e); process.exit(1); });
