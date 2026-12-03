// arma novedades.json: la lista de todo lo publicado en la web (cada cosa con su clave),
// para que el mail de los sábados compare con la semana anterior y mande solo lo nuevo.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
global.window = {};
const DIR = process.argv[2] ? path.resolve(process.argv[2]) : __dirname;
require(path.join(DIR, 'datos.js'));
const d = window.SELE_DATOS || {};
const PAIS = { kr: ['/corea', 'corea'], jp: ['/japon', 'japón'], cn: ['/china', 'china'] };
const CAT = { fashion: ['moda', 'moda'], beauty: ['belleza', 'belleza'], skincare: ['skincare', 'skincare'], brands: ['marcas', 'marcas'] };
const items = [];
function add(seccion, titulo, texto, url) {
  titulo = String(titulo || '').replace(/[:：]\s*$/, '').trim();
  if (!titulo) return;
  const id = crypto.createHash('sha1').update(seccion + '|' + titulo.toLowerCase()).digest('hex').slice(0, 10);
  items.push({ id, seccion, titulo, texto: String(texto || '').trim().slice(0, 220), url: 'https://asiabysele.com.ar' + url });
}
(d.countries || []).forEach(c => {
  const p = PAIS[c.key]; if (!p) return;
  Object.keys(CAT).forEach(k => (c[k] || []).forEach(it => add(p[1] + ' · ' + CAT[k][1], it.t, it.d, p[0])));
});
(d.events || []).forEach(e => add('eventos en argentina', e.name, [e.date, e.what].filter(Boolean).join(' · '), '/eventos'));
(d.calendar || []).forEach(e => add('calendario', e.name, [e.date, e.what].filter(Boolean).join(' · '), '/eventos'));
(d.places || []).forEach(e => add('asia en argentina', e.name, e.what, '/tiendas-asiaticas'));
(d.shops || []).forEach(e => add('tiendas asiáticas', e.name, e.what, '/tiendas-asiaticas'));
(d.dupes || []).forEach(e => add('dupes', (e.orig || '') + ' → ' + (e.dupe || ''), e.why, '/tienda'));
(d.idols || []).forEach(e => add('idols', e.name, e.tag, '/corea'));
// secciones nuevas (si existen en datos.js)
const ESC = { kr: 'corea', jp: 'japón', cn: 'china' };
if (d.anime) {
  (d.anime.premieres || []).forEach(e => add('anime · estrenos', e.name, [e.date, e.what].filter(Boolean).join(' · '), '/'));
  (d.anime.trends || []).forEach(e => add('anime · tendencias', e.name, e.what, '/'));
}
if (d.dramas) Object.keys(ESC).forEach(k => { const p = d.dramas[k] || {};
  (p.premieres || []).forEach(e => add('dramas de ' + ESC[k] + ' · estrenos', e.name, [e.date, e.what].filter(Boolean).join(' · '), '/'));
  (p.trends || []).forEach(e => add('dramas de ' + ESC[k] + ' · tendencias', e.name, e.what, '/'));
});
if (d.music) Object.keys(ESC).forEach(k => { const p = d.music[k] || {};
  (p.debuts || []).forEach(e => add('música de ' + ESC[k] + ' · debuts', e.name, [e.date, e.what].filter(Boolean).join(' · '), '/'));
  (p.songs || []).forEach(e => add('música de ' + ESC[k] + ' · canciones', e.name, e.what, '/'));
});
fs.writeFileSync(path.join(DIR, 'novedades.json'), JSON.stringify({ actualizado: d.updated || '', items }, null, 1));
console.log('novedades.json', items.length, 'items');
