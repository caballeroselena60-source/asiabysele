/* exhibicion.js · dirección "luxury digital editorial" de asia by sele (dic 2026)
   - cambia la paleta lavanda por borgoña, carbón, marfil, plata, taupe y blanco
   - arma el menú (si index.html todavía no lo trae), completa la portada editorial con lo último de la semana,
     las cabeceras de cada país y las vistas fashion archive, beauty, entertainment y experiences con los datos de datos.js
   - no borra nada: el contenido, los quizzes, la votación, el calendario y las cuentas siguen igual
   - para volver al diseño anterior: agregá ?clasico a la dirección (y ?exhibicion para volver a este) */
(function () {
  'use strict';
  if (window.__seleExhibicion) return;
  window.__seleExhibicion = true;
  var html = document.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  html.classList.add('exh');

  /* ---------- tipografías: una serif de alto contraste y una sans ---------- */
  (function () {
    if (document.querySelector('link[href*="Bodoni+Moda"]')) return;
    var l = document.createElement('link'); l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;0,6..96,500;1,6..96,400&family=Inter:wght@400;500;600&display=swap';
    document.head.appendChild(l);
  })();

  /* ---------- paleta: cada color viejo se lleva a su par en la paleta nueva ---------- */
  function hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), h = 0, s = 0, l = (mx + mn) / 2, d = mx - mn;
    if (d) {
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h *= 60;
    }
    return [h, s, l];
  }
  function rgb(h, s, l) {
    h /= 360;
    var f = function (p, q, t) { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; };
    if (!s) return [l * 255, l * 255, l * 255].map(Math.round);
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    return [f(p, q, h + 1 / 3), f(p, q, h), f(p, q, h - 1 / 3)].map(function (x) { return Math.round(x * 255); });
  }
  var memo = {};
  function mapa(r, g, b) {
    var k = r + ',' + g + ',' + b; if (memo[k]) return memo[k];
    var x = hsl(r, g, b), h = x[0], s = x[1], l = x[2], o;
    var malva = (h >= 235 && h <= 360) || h < 12;
    if (l > 0.985) o = [251, 248, 242];                                        // blanco → papel marfil
    else if (s < 0.1) o = rgb(32, Math.min(s, 0.06) + 0.04, l);                // grises → grises cálidos
    else if (!malva) o = rgb(h, s * 0.4, l);                                   // otros tonos, apagados
    else if (l >= 0.8) o = rgb(38, Math.min(0.32, 0.12 + s * 0.2), Math.min(0.975, l + 0.01)); // lavandas claras → marfil
    else if (l <= 0.3) o = rgb(345, 0.08, Math.max(0.09, l * 0.8));           // violetas profundos → carbón
    else if (l >= 0.55) o = rgb(32, 0.13, l * 0.92);                            // tonos medios claros → metal / plata
    else if (s > 0.28) o = rgb(350, 0.56, Math.min(0.34, Math.max(0.22, l * 0.8))); // acentos → borgoña
    else o = rgb(25, 0.1, l);                                                   // apagados → taupe
    return (memo[k] = o);
  }
  function hex2(n) { return ('0' + n.toString(16)).slice(-2); }
  function remap(txt) {
    return String(txt)
      .replace(/(^|[:\s,(])#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g, function (m, pre, hx) {
        if (hx.length === 3) hx = hx.replace(/./g, '$&$&');
        var o = mapa(parseInt(hx.slice(0, 2), 16), parseInt(hx.slice(2, 4), 16), parseInt(hx.slice(4), 16));
        return pre + '#' + hex2(o[0]) + hex2(o[1]) + hex2(o[2]);
      })
      .replace(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(,\s*[\d.]+\s*)?\)/g, function (m, r, g, b, a) {
        var o = mapa(+r, +g, +b);
        return a ? 'rgba(' + o.join(',') + a + ')' : 'rgb(' + o.join(',') + ')';
      });
  }
  // formas: menos redondeces, sin sombras grandes, sin degradés genéricos
  function formas(txt) {
    return String(txt)
      .replace(/linear-gradient\(1[26]0deg,\s*#(FF7EB8|FFB3D1|7A2E5C) 0%,\s*#(B07CFF|5B2E86) 100%\)/gi, function (m, a) { return a.toUpperCase() === '7A2E5C' ? '#2B1B22' : '#7A2E5C'; })
      .replace(/border-radius:\s*(999px|[1-9]\d(?:\.\d+)?px)/g, 'border-radius: 2px')
      .replace(/box-shadow:\s*(?!none|0 0 0|inset)[^;"}]+/g, 'box-shadow: none');
  }
  function procesarEstilo(st) {
    if (!st || st.__exh || st.id === 'exh-css') return;
    st.__exh = true;
    try { var t = st.textContent; if (t && t.length < 900000) st.textContent = formas(remap(t)); } catch (e) {}
  }
  Array.prototype.forEach.call(document.querySelectorAll('style'), procesarEstilo);
  if ('MutationObserver' in window) new MutationObserver(function (ms) {
    ms.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.tagName === 'STYLE') procesarEstilo(n); }); });
  }).observe(document.head, { childList: true });

  /* ---------- menú nuevo ---------- */
  var MENU = [
    ['/', 'Home'], ['/corea', 'South Korea'], ['/japon', 'Japan'], ['/china', 'China'], ['/tiendas-asiaticas', 'Asia in Argentina'],
    ['/fashion-archive', 'Fashion Archive'], ['/beauty', 'Beauty'], ['/entertainment', 'Entertainment'], ['/experiences', 'Experiences'], ['/members-club', 'Members Club']
  ];
  var MAS = [
    ['/comunidad', 'Community', 'sobre sele, votá el próximo reel, media kit'], ['/eventos', 'Events', 'calendario asiático en argentina'],
    ['/tienda', 'Shop', 'tiendas, comprar desde asia, dupes'], ['/quizz', 'Quizz', 'tests de cultura asiática'],
    ['/idol-wears', 'What your idol wears', 'qué usa tu idol'], ['/radar', 'Radar', 'todas las tendencias de la semana'],
    ['/style-generator', 'Style Generator', 'tu look con tendencias reales'], ['/the-asian-edit', 'The Asian Edit', 'la revista digital del club'],
    ['/digital-museum', 'Digital Museum', 'exposiciones digitales'], ['/atelier', 'Atelier', 'colecciones, moodboards y guías']
  ];
  function navNuevo() {
    return '<nav class="nv-links exh-nav" aria-label="Navegación principal">' +
      MENU.map(function (m) { return '<a href="' + m[0] + '" class="nv-link">' + m[1] + '</a>'; }).join('') + '</nav>' +
      '<div class="nv-drop exh-mas {{exploreCls}}"><button type="button" class="nv-link nv-btn" data-mas onClick="{{toggleExplore}}" aria-expanded="{{exploreOpenStr}}" aria-controls="nv-explorar" aria-haspopup="true">More <span class="nv-car" aria-hidden="true">⌄</span></button>' +
      '<div id="nv-explorar" class="nv-menu" role="menu" aria-label="Más secciones">' +
      MAS.map(function (m) { return '<a href="' + m[0] + '" onClick="{{closeExplore}}" role="menuitem"><span class="nv-it"><strong>' + m[1] + '</strong><small>' + m[2] + '</small></span></a>'; }).join('') +
      '</div></div>';
  }
  function plantilla() {
    if (typeof __tpl !== 'string' || !__tpl) return false;
    var t = __tpl, a = t.indexOf('<nav class="nv-links"'), b = a >= 0 ? t.indexOf('</nav>', a) : -1;
    if (a >= 0 && b > a && t.indexOf('exh-nav') < 0) t = t.slice(0, a) + navNuevo() + t.slice(b + 6);
    t = formas(remap(t));
    __tpl = t; __tplEl = null;
    try { __pedirDibujo(); } catch (e) {}
    return true;
  }
  // el menú vuelve a marcar la sección activa después de cada redibujo
  var RUTA_DE = { inicio: '/', corea: '/corea', japon: '/japon', china: '/china', argentina: '/tiendas-asiaticas', archivo: '/fashion-archive', beauty: '/beauty', entretenimiento: '/entertainment', experiencias: '/experiences', membresia: '/members-club', club: '/members-club' };
  function marcar() {
    var v = html.getAttribute('data-vista') || 'inicio';
    var mio = v === 'articulo' ? '/' + (location.pathname.split('/')[1] || '') : RUTA_DE[v];
    var mas = /^(comunidad|eventos|tienda|quizz|idols|radar|estilo|edit|museo|atelier)$/.test(v);
    Array.prototype.forEach.call(document.querySelectorAll('.exh-nav > a.nv-link'), function (a) {
      var on = a.getAttribute('href') === mio; a.classList.toggle('vista-activa', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    var b = document.querySelector('.exh-mas [data-mas]'); if (b) b.classList.toggle('vista-activa', mas);
  }
  window.addEventListener('sele:vista', function () { setTimeout(marcar, 0); });
  (function envolver() {
    if (typeof __dibujar !== 'function') return setTimeout(envolver, 100);
    var orig = __dibujar;
    __dibujar = function () { orig.apply(this, arguments); try { marcar(); } catch (e) {} };
  })();
  (function esperar(n) { if (!plantilla() && n < 40) setTimeout(function () { esperar(n + 1); }, 100); })(0);

  /* ---------- ayudantes ---------- */
  function el(tag, at, kids) {
    var e = document.createElement(tag);
    if (at) Object.keys(at).forEach(function (k) {
      var v = at[k]; if (v == null || v === false) return;
      if (k === 'text') e.textContent = v; else if (k === 'on') Object.keys(v).forEach(function (ev) { e.addEventListener(ev, v[ev]); });
      else e.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function seguro(u) { return /^https?:\/\//i.test(u || '') ? u : null; }
  function fuente(src, url) {
    var u = seguro(url); if (!src && !u) return null;
    return el('p', { 'class': 'exh-fuente' }, ['fuente: ', u ? el('a', { href: u, target: '_blank', rel: 'noopener', text: src || 'ver nota' }) : src]);
  }
  function fuentes(lista) {
    lista = (lista || []).filter(function (f) { return f && seguro(f.url); });
    if (!lista.length) return null;
    return el('details', { 'class': 'exh-fuentes' }, [el('summary', { text: 'fuentes (' + lista.length + ')' }),
      el('ul', null, lista.map(function (f) { return el('li', null, [el('a', { href: f.url, target: '_blank', rel: 'noopener', text: f.name || f.url })]); }))]);
  }
  function cabecera(num, kicker, titulo, bajada, fecha) {
    return el('header', { 'class': 'exh-cab' }, [
      el('p', { 'class': 'exh-k' }, [el('span', { 'class': 'exh-num', text: num }), kicker]),
      el('h2', { 'class': 'exh-h', text: titulo }),
      bajada ? el('p', { 'class': 'exh-bajada', text: bajada }) : null,
      fecha ? el('p', { 'class': 'exh-fecha', text: 'edición actualizada el ' + fecha }) : null]);
  }
  function lista(items, conFuente) {
    return el('ol', { 'class': 'exh-lista' }, (items || []).map(function (it) {
      var t = it.t || it.name || it.orig || '', d = it.d || it.what || '';
      return el('li', null, [
        it.date ? el('p', { 'class': 'exh-meta', text: it.date + (it.where ? ' · ' + it.where : '') }) : (it.badge ? el('p', { 'class': 'exh-meta', text: it.badge }) : null),
        el('h4', { text: t.replace(/:$/, '') }), d ? el('p', { text: d }) : null,
        it.dupe ? el('p', { 'class': 'exh-meta', text: 'alternativa: ' + it.dupe + (it.why ? ' — ' + it.why : '') }) : null,
        conFuente ? fuente(it.src, it.url) : null]);
    }));
  }
  function bloque(titulo, nodos, extra) {
    return el('div', { 'class': 'exh-bloque' + (extra ? ' ' + extra : '') }, [el('h3', { 'class': 'exh-h3', text: titulo })].concat(nodos));
  }
  function slotClub(seccion) { return el('div', { 'class': 'exh-club-slot', 'data-seccion': seccion }); }
  function insertar(sec) {
    var raiz = document.getElementById('root'); if (!raiz || document.getElementById(sec.id)) return;
    raiz.parentNode.insertBefore(sec, raiz);
  }
  var D = function () { return window.SELE_DATOS || {}; };
  var BANDERA = { kr: 'corea del sur', jp: 'japón', cn: 'china' };

  /* ---------- portada editorial: edición y lo último de la semana ---------- */
  var RUTA_PAIS = { kr: '/corea', jp: '/japon', cn: '/china' };
  function portada() {
    var caja = document.querySelector('[data-exh-ultimo]'); if (!caja || caja.__exh) return;
    caja.__exh = true;
    var d = D();
    var ed = document.querySelector('[data-exh-edicion]'); if (ed && d.updated) ed.textContent = 'edición del ' + d.updated;
    var btn = document.querySelector('[data-exh-explore]');
    if (btn) btn.addEventListener('click', function (e) { e.preventDefault(); var s = document.getElementById('lo-ultimo'); if (s) s.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); });
    var piezas = [];
    (d.countries || []).forEach(function (c) {
      [['fashion', 'fashion & trends', 'moda'], ['beauty', 'beauty', 'belleza']].forEach(function (p) {
        var it = (c[p[0]] || [])[0]; if (it) piezas.push({ k: BANDERA[c.key] + ' · ' + p[1], t: (it.t || '').replace(/:$/, ''), d: it.d, href: RUTA_PAIS[c.key] + '/' + p[2] });
      });
    });
    var ent = ((d.anime && d.anime.trends) || []).slice(0, 1).map(function (a) { return { k: 'entertainment · anime', t: a.name, d: a.what, href: '/entertainment' }; });
    var ev = (d.events || []).slice(0, 2).map(function (e) { return { k: 'experiences · ' + (e.date || ''), t: e.name, d: e.what, href: '/experiences' }; });
    piezas = piezas.concat(ent, ev).slice(0, 9);
    caja.innerHTML = '';
    if (!piezas.length) { caja.appendChild(el('p', { 'class': 'exh-vacio', text: 'las novedades de la semana se están actualizando.' })); return; }
    piezas.forEach(function (p) {
      caja.appendChild(el('a', { 'class': 'ultimo-pieza', href: p.href }, [el('p', { 'class': 'exh-meta', text: p.k }), el('h3', { 'class': 'ultimo-t', text: p.t }),
        p.d ? el('p', { 'class': 'ultimo-d', text: p.d.length > 170 ? p.d.slice(0, 167).replace(/\s+\S*$/, '') + '…' : p.d }) : null, el('span', { 'class': 'ultimo-leer', text: 'read the story →' })]));
    });
  }
  // fotos que aparecen suave al entrar en pantalla (si algo falla, se ven igual)
  function fotosSuaves() {
    if (reduce || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('exh-visible'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    function marcar() {
      Array.prototype.forEach.call(document.querySelectorAll('.pc-foto img, .art-foto img, .mc-tarjeta img'), function (im) {
        if (im.__exhF) return; im.__exhF = true;
        if (im.getBoundingClientRect().top < innerHeight) return;
        im.classList.add('exh-suave'); io.observe(im);
      });
    }
    marcar();
    new MutationObserver(function () { clearTimeout(marcar.t); marcar.t = setTimeout(marcar, 150); }).observe(document.body, { childList: true, subtree: true });
  }

  /* ---------- vistas nuevas con datos reales ---------- */
  function archivo() {
    var d = D(), sec = el('section', { id: 'fashion-archive', 'class': 'exh-vista', 'aria-labelledby': 'fa-t' });
    var cab = cabecera('05', 'fashion archive', 'el archivo de moda', 'lo que se está usando en corea, japón y china, edición por edición, con sus fuentes. sin rumores: si no tiene fuente, no entra.', d.updated);
    cab.querySelector('h2').id = 'fa-t'; sec.appendChild(cab);
    (d.countries || []).forEach(function (c) {
      var moda = (c.brands || []).filter(function (b) { return /moda/i.test(b.t || ''); });
      sec.appendChild(bloque(c.name, [lista(c.fashion), moda.length ? lista(moda) : null, fuentes(c.sources)], 'exh-pais-' + c.key));
    });
    var idols = (d.idols || []).filter(function (i) { return i.items && i.items.length; });
    if (idols.length) sec.appendChild(bloque('looks de idols', [el('div', { 'class': 'exh-grilla' }, idols.map(function (i) {
      return el('article', { 'class': 'exh-ficha' }, [el('p', { 'class': 'exh-meta', text: i.tag || '' }), el('h4', { text: i.name }), lista(i.items), fuentes(i.sources)]);
    })), el('p', { 'class': 'exh-nota' }, ['el catálogo completo está en ', el('a', { href: '/idol-wears', text: '¿qué usa tu idol?' }), '.'])]));
    if ((d.dupes || []).length) sec.appendChild(bloque('alternativas (dupes)', [lista(d.dupes, true)]));
    sec.appendChild(bloque('notas del club', [slotClub('archivo')], 'exh-club'));
    return sec;
  }
  function beauty() {
    var d = D(), sec = el('section', { id: 'beauty-lab', 'class': 'exh-vista', 'aria-labelledby': 'bl-t' });
    var cab = cabecera('06', 'beauty lab', 'el laboratorio de belleza', 'maquillaje, skincare y cifras del mercado de belleza asiático. ingredientes y productos que están en tendencia, con fuente.', d.updated);
    cab.querySelector('h2').id = 'bl-t'; sec.appendChild(cab);
    (d.countries || []).forEach(function (c) {
      var marcas = (c.brands || []).filter(function (b) { return !/moda/i.test(b.t || ''); });
      sec.appendChild(bloque(c.name, [
        el('div', { 'class': 'exh-dos' }, [el('div', null, [el('p', { 'class': 'exh-k', text: 'maquillaje' }), lista(c.beauty)]), el('div', null, [el('p', { 'class': 'exh-k', text: 'skincare' }), lista(c.skincare)])]),
        marcas.length ? lista(marcas) : null,
        c.stats && c.stats.length ? el('dl', { 'class': 'exh-cifras' }, c.stats.map(function (s) { return el('div', null, [el('dt', { text: s.n }), el('dd', { text: s.l })]); })) : null,
        fuentes(c.sources)]));
    });
    var conBeauty = (d.idols || []).filter(function (i) { return (i.beautySources || []).length; });
    if (conBeauty.length) sec.appendChild(bloque('beauty de idols', conBeauty.map(function (i) { return el('div', { 'class': 'exh-ficha' }, [el('h4', { text: i.name }), lista(i.beauty), fuentes(i.beautySources)]); })));
    sec.appendChild(bloque('del club', [slotClub('beauty')], 'exh-club'));
    return sec;
  }
  function grupoLista(titulo, obj) {
    if (!obj) return null;
    var NOMS = { trends: 'en tendencia', premieres: 'estrenos', recs: 'recomendados', groups: 'grupos', debuts: 'debuts y regresos', songs: 'canciones' };
    var partes = Object.keys(obj).filter(function (k) { return Array.isArray(obj[k]) && obj[k].length; });
    if (!partes.length) return null;
    return bloque(titulo, [el('div', { 'class': 'exh-tres' }, partes.map(function (k) { return el('div', null, [el('p', { 'class': 'exh-k', text: NOMS[k] || k }), lista(obj[k], true)]); }))]);
  }
  function entretenimiento() {
    var d = D(), sec = el('section', { id: 'entertainment', 'class': 'exh-vista', 'aria-labelledby': 'en-t' });
    var cab = cabecera('07', 'entertainment', 'pantalla y música', 'anime, k-dramas, c-dramas, j-dramas y música: qué está en tendencia, qué se estrena y qué ver, con la fuente de cada dato.', (d.anime && d.anime.updated) || d.updated);
    cab.querySelector('h2').id = 'en-t'; sec.appendChild(cab);
    [grupoLista('anime', d.anime)].concat(Object.keys(d.dramas || {}).filter(function (k) { return BANDERA[k]; }).map(function (k) { return grupoLista('dramas · ' + BANDERA[k], d.dramas[k]); }))
      .concat(Object.keys(d.music || {}).filter(function (k) { return BANDERA[k]; }).map(function (k) { return grupoLista('música · ' + BANDERA[k], d.music[k]); }))
      .forEach(function (b) { if (b) sec.appendChild(b); });
    sec.appendChild(bloque('del club', [slotClub('entretenimiento')], 'exh-club'));
    return sec;
  }
  function experiencias() {
    var d = D(), sec = el('section', { id: 'experiences', 'class': 'exh-vista', 'aria-labelledby': 'ex-t' });
    var cab = cabecera('08', 'fashion experiences', 'experiencias', 'eventos, ferias y lugares para vivir la cultura asiática en argentina. las experiencias exclusivas del members club aparecen acá cuando se confirman.', d.updated);
    cab.querySelector('h2').id = 'ex-t'; sec.appendChild(cab);
    if ((d.events || []).length) sec.appendChild(bloque('próximos eventos', [lista(d.events, true), el('p', { 'class': 'exh-nota' }, ['todo el calendario está en ', el('a', { href: '/eventos', text: 'eventos' }), '.'])]));
    if ((d.places || []).length) sec.appendChild(bloque('lugares', [lista(d.places.map(function (p) { return { t: p.name, d: p.what, where: p.where, badge: p.kind, src: p.src, url: p.url }; }), true)]));
    sec.appendChild(bloque('experiencias del club', [slotClub('experiencias')], 'exh-club'));
    return sec;
  }
  function armarVistas() {
    if (!document.getElementById('root')) return false;
    [archivo, beauty, entretenimiento, experiencias].forEach(function (f) { try { insertar(f()); } catch (e) { console.error(e); } });
    try { window.dispatchEvent(new Event('sele:slots')); } catch (e) {}
    return true;
  }

  /* ---------- arranque ---------- */
  function listo() {
    portada(); fotosSuaves();
    if (!armarVistas()) return setTimeout(listo, 200);
    html.classList.add('exh-lista');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', listo); else listo();
  setTimeout(function () { html.classList.add('exh-lista'); }, 1500);
})();
