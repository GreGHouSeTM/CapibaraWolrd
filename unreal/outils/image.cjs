// Outil d'images du poste unreal-monde (Chrome installé, via tools/browser.cjs) :
//   node image.cjs planche <sortie.png|.webp> <largeur_case> <colonnes> <img1> <img2> ...   planche de contact (titres = noms de fichiers)
//   node image.cjs webp <entrée.png> <sortie.webp> [largeur] [qualité 0-1]                     conversion WebP (taille d'origine par défaut)
//   node image.cjs pastilles <img> <json zones>                                                 luminance / chroma / teinte de zones
//        zones : [{"nom":"herbe_soleil","x":0.1,"y":0.8,"l":0.05,"h":0.05}, ...] (fractions de l'image) → JSON sur la sortie
const path = require('path');
const fs = require('fs');
const { launch } = require(path.join(__dirname, '../../tools/browser.cjs'));
const url = (f) => 'data:' + (/\.png$/i.test(f) ? 'image/png' : /\.webp$/i.test(f) ? 'image/webp' : 'image/jpeg') + ';base64,' + fs.readFileSync(f).toString('base64');

async function avecPage(fn) {
  const b = await launch();
  try { const p = await b.newPage(); return await fn(p); } finally { await b.close(); }
}
async function sauver(p, dataUrl, sortie) {
  fs.writeFileSync(sortie, Buffer.from(dataUrl.split(',')[1], 'base64'));
}
const [, , cmd, ...a] = process.argv;
(async () => {
  if (cmd === 'planche') {
    const [sortie, lc, col, ...imgs] = a;
    const data = imgs.map((f) => ({ src: url(f), nom: path.basename(f) }));
    await avecPage(async (p) => {
      const d = await p.evaluate(async ({ data, lc, col, webp }) => {
        const im = await Promise.all(data.map((x) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = x.src; })));
        const hc = Math.max(...im.map((i) => Math.round((i.height / i.width) * lc))) + 18;
        const c = document.createElement('canvas'); c.width = lc * col; c.height = hc * Math.ceil(im.length / col);
        const g = c.getContext('2d'); g.fillStyle = '#222'; g.fillRect(0, 0, c.width, c.height); g.font = '13px sans-serif';
        im.forEach((i, k) => { const x = (k % col) * lc, y = Math.floor(k / col) * hc; g.drawImage(i, x, y + 18, lc, Math.round((i.height / i.width) * lc)); g.fillStyle = '#fff'; g.fillText(data[k].nom, x + 4, y + 13); });
        return c.toDataURL(webp ? 'image/webp' : 'image/png', 0.85);
      }, { data, lc: +lc, col: +col, webp: /\.webp$/i.test(sortie) });
      await sauver(p, d, sortie);
    });
    console.log('planche : ' + sortie);
  } else if (cmd === 'webp') {
    const [ent, sortie, larg, q] = a;
    await avecPage(async (p) => {
      const d = await p.evaluate(async ({ src, larg, q }) => {
        const i = await new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = src; });
        const w = larg || i.width, h = Math.round((i.height / i.width) * w);
        const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(i, 0, 0, w, h);
        return c.toDataURL('image/webp', q);
      }, { src: url(ent), larg: larg ? +larg : 0, q: q ? +q : 0.9 });
      await sauver(p, d, sortie);
    });
    console.log('webp : ' + sortie + ' (' + Math.round(fs.statSync(sortie).size / 1024) + ' Ko)');
  } else if (cmd === 'pastilles') {
    const [img, zf] = a;
    const zones = JSON.parse(fs.existsSync(zf) ? fs.readFileSync(zf, 'utf8') : zf);
    const r = await avecPage((p) => p.evaluate(async ({ src, zones }) => {
      const i = await new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = src; });
      const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0);
      const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      return zones.map((z) => {
        const d = g.getImageData(Math.round(z.x * i.width), Math.round(z.y * i.height), Math.max(1, Math.round(z.l * i.width)), Math.max(1, Math.round(z.h * i.height))).data;
        let R = 0, G = 0, B = 0, n = 0;
        for (let k = 0; k < d.length; k += 4) { R += lin(d[k]); G += lin(d[k + 1]); B += lin(d[k + 2]); n++; }
        R /= n; G /= n; B /= n;
        // OKLab
        const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
        const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, Bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
        return { nom: z.nom, L: +L.toFixed(3), C: +Math.hypot(A, Bb).toFixed(3), teinte: Math.round(((Math.atan2(Bb, A) * 180) / Math.PI + 360) % 360) };
      });
    }, { src: url(img), zones }));
    console.log(JSON.stringify(r));
  } else console.log('usage : planche | webp | pastilles');
})().catch((e) => { console.error(e.message); process.exit(1); });
