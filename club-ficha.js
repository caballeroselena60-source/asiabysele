/* club-ficha.js · beauty library e idol closet (etapa 2): el índice de cada espacio y la ficha
   lo carga etapa2.js al abrir el espacio y membresia.js al abrir una ficha. la base decide quién recibe los datos: quien no tiene acceso ve títulos y país.
   datos (contenidos_cuerpo.datos):
     beauty {clase, campos{}, afirmaciones [{texto, origen: marca|independiente, fuente, url}]}
     closet {artista, aparicion, fecha, prenda, marca, coleccion, certeza: confirmada|medio|probable} */
(function () {
  'use strict';
  if (window.__seleFicha) return;
  var P = { kr: 'corea del sur', jp: 'japón', cn: 'china', ar: 'argentina' };
  var CERTEZA = { confirmada: 'confirmada por la marca', medio: 'identificada por un medio', probable: 'probable' };
  var CLASE = { producto: 'producto', ingrediente: 'ingrediente', marca: 'marca', rutina: 'rutina' };
  function https(u) { return /^https:\/\//i.test(u || ''); }
  function plano(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function fecha(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s || '') ? s.split('-').reverse().join('/') : ''; }
  function lista(t) { return String(t || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean); }
  function unicos(l) { return l.filter(function (v, i) { return v && l.indexOf(v) === i; }).sort(function (a, b) { return plano(a) < plano(b) ? -1 : 1; }); }
  // de a tandas, para que la dirección del pedido no se haga demasiado larga
  function cuerpos(sb, ids) {
    var t = []; for (var i = 0; i < ids.length; i += 60) t.push(ids.slice(i, i + 60));
    return Promise.all(t.map(function (x) { return sb.from('contenidos_cuerpo').select('contenido_id,datos').in('contenido_id', x).then(function (r) { return r.data || []; }, function () { return []; }); })).then(function (r) { var o = {}; [].concat.apply([], r).forEach(function (x) { o[x.contenido_id] = x.datos || {}; }); return o; });
  }

  /* ---------- la ficha ---------- */
  function filas(el, fs) { fs = fs.filter(function (f) { return f[1]; }); return fs.length ? el('dl', { 'class': 'mc-ficha' }, fs.map(function (f) { return el('div', null, [el('dt', { text: f[0] }), el('dd', null, [f[1]])]); })) : null; }
  function afirmaciones(el, as, origen, titulo) {
    var l = as.filter(function (a) { return a.origen === origen; });
    return el('section', { 'class': 'fi-dicho' }, [el('h3', { text: titulo }), l.length ? el('ul', null, l.map(function (a) { return el('li', null, [el('p', { text: a.texto }), el('p', { 'class': 'exh-fuente' }, ['fuente: ', https(a.url) ? el('a', { href: a.url, target: '_blank', rel: 'noopener', text: a.fuente }) : a.fuente])]); })) : el('p', { 'class': 'pn-ayuda', text: 'sin datos de este tipo por ahora.' })]);
  }
  function ficha(caja, sb, uid, c, b, U) {
    var el = U.el, d = b.datos || {}; caja.className = 'fi'; caja.innerHTML = '';
    if (d.closet) {
      var k = d.closet;
      caja.appendChild(el('p', { 'class': 'fi-certeza fi-' + k.certeza }, [el('b', { text: 'certeza: ' }), CERTEZA[k.certeza] || 'sin indicar']));
      caja.appendChild(filas(el, [['artista', k.artista], ['aparición', k.aparicion], ['fecha', fecha(k.fecha)], ['prenda', k.prenda], ['marca', k.marca], ['colección', k.coleccion], ['país', P[c.pais]]]));
    } else if (d.beauty) {
      var q = d.beauty, as = Array.isArray(q.afirmaciones) ? q.afirmaciones : [];
      caja.appendChild(filas(el, [['ficha de', CLASE[q.clase]], ['país', P[c.pais]]].concat(Object.keys(q.campos || {}).map(function (n) { var v = q.campos[n]; return [n, https(v) ? el('a', { href: v, target: '_blank', rel: 'noopener', text: v.replace(/^https:\/\/(www\.)?|\/$/g, '') }) : v]; }))));
      caja.appendChild(el('div', { 'class': 'fi-dos' }, [afirmaciones(el, as, 'marca', 'lo que declara la marca'), afirmaciones(el, as, 'independiente', 'lo que dicen fuentes independientes')]));
      if (d.revisada) caja.appendChild(el('p', { 'class': 'pn-ayuda', text: 'datos revisados el ' + fecha(d.revisada) + '. es información de consulta: no reemplaza a una persona profesional de la salud.' }));
    }
    String(b.cuerpo || '').split(/\n{2,}/).forEach(function (p) { if (p.trim()) caja.appendChild(el('p', { 'class': 'fi-texto', text: p.trim() })); });
    caja.appendChild(el('p', { 'class': 'pn-ayuda' }, ['¿encontraste un error? ', el('a', { href: 'mailto:asiabysele@gmail.com?subject=' + encodeURIComponent('Error en la ficha: ' + c.titulo) + '&body=' + encodeURIComponent('Ficha: https://asiabysele.com.ar/club/' + c.slug + '\n\nQué dato está mal:\n\nFuente que lo muestra:\n'), text: 'avisanos con la fuente' }), '.']));
  }

  /* ---------- el índice de cada espacio ---------- */
  var ESPACIOS = {
    beauty: { id: 'beauty-library', tipo: 'beauty_library', min: 16, num: '16', t: 'beauty library', bajada: 'una obra de consulta sobre productos, ingredientes, marcas y rutinas de asia. cada dato lleva su fuente, y lo que declara la marca va separado de lo que dice una fuente independiente.',
      vacio: 'próximamente. este espacio abre con sus primeras 16 fichas.', buscar: 'producto, ingrediente o marca',
      filtros: [['ficha de', function (x) { return [CLASE[(x.d.beauty || {}).clase]]; }], ['categoría', function (x) { return [((x.d.beauty || {}).campos || {})['categoría']]; }], ['país', function (x) { return [P[x.c.pais]]; }], ['ingrediente', function (x) { return lista(((x.d.beauty || {}).campos || {})['ingredientes principales']); }]],
      meta: function (x) { var b = x.d.beauty; return b ? [CLASE[b.clase], (b.campos || {}).marca, P[x.c.pais]] : [P[x.c.pais]]; }, compara: function (x) { return x.d.beauty && x.d.beauty.clase === 'producto'; } },
    closet: { id: 'idol-closet', tipo: 'idol_closet', min: 12, num: '17', t: 'idol closet', bajada: 'qué usó cada artista, de qué marca es y qué tan seguro es el dato. sin fotos cuando no hay permiso, y siempre con la fuente.',
      vacio: 'próximamente. este espacio abre con sus primeras 12 fichas verificadas. mientras tanto, el buscador público está en what your idol wears.', enlace: ['/idol-wears', 'ir a what your idol wears'], buscar: 'artista, prenda o marca',
      filtros: [['artista', function (x) { return [(x.d.closet || {}).artista]; }], ['marca', function (x) { return [(x.d.closet || {}).marca]; }], ['prenda', function (x) { return [(x.d.closet || {}).tipo_prenda]; }], ['país', function (x) { return [P[x.c.pais]]; }]],
      meta: function (x) { var k = x.d.closet; return k ? [k.marca, k.prenda, P[x.c.pais]] : [P[x.c.pais]]; }, certeza: 1 }
  };
  function espacio(clave, H) {
    var E = ESPACIOS[clave], el = H.el, s = H.seccion(E.id, E.t); if (!s) return;
    var mi = s.__turno = (s.__turno || 0) + 1; s.innerHTML = ''; s.appendChild(H.cab(E.num, E.t, E.t, E.bajada));
    var caja = s.appendChild(el('div', { 'class': 'fi-indice' }, [el('p', { 'class': 'exh-vacio', text: 'cargando…' })]));
    H.cliente().then(function (sb) {
      return sb.from('contenidos').select('id,slug,titulo,bajada,pais,nivel_acceso,publicado_at').eq('publicado', true).eq('tipo', E.tipo).lte('publicado_at', new Date().toISOString()).order('titulo', { ascending: true }).limit(1000).then(function (r) {
        if (r.error) throw r.error; if (mi !== s.__turno) return;
        var cs = r.data || [];
        if (cs.length < E.min) { caja.innerHTML = ''; caja.appendChild(el('p', { 'class': 'exh-vacio', text: E.vacio })); caja.appendChild(el('div', { 'class': 'exh-acciones' }, [el('a', { 'class': 'exh-btn sec', href: E.enlace ? E.enlace[0] : '/members-club', text: E.enlace ? E.enlace[1] : 'conocé el members club' })])); return; }
        return cuerpos(sb, cs.map(function (c) { return c.id; })).then(function (ds) { if (mi === s.__turno) indice(E, H, caja, cs.map(function (c) { return { c: c, d: ds[c.id] || {}, abierta: !!ds[c.id] }; })); });
      });
    }).catch(function () { if (mi !== s.__turno) return; caja.innerHTML = ''; caja.appendChild(el('p', { 'class': 'exh-vacio', text: 'no pudimos cargar este espacio. revisá tu conexión.' })); });
  }
  function indice(E, H, caja, xs) {
    var el = H.el, val = {}, sel = [], res = el('div'), comp = el('div', { 'class': 'fi-compara' }), cuenta = el('p', { 'class': 'pn-ayuda', role: 'status' });
    var q = el('input', { type: 'search', placeholder: E.buscar, on: { input: pintar } });
    var fila = el('div', { 'class': 'e2-filtros' }, [el('label', null, ['buscar', q])].concat(E.filtros.map(function (f, i) {
      var op = unicos([].concat.apply([], xs.map(f[1]))); if (op.length < 2) return null;
      var s = el('select', { on: { change: function () { val[i] = s.value; pintar(); } } }, [el('option', { value: '', text: 'todos' })].concat(op.map(function (v) { return el('option', { value: v, text: v }); }))); return el('label', null, [f[0], s]);
    })));
    function pintar() {
      var t = plano(q.value).split(/\s+/).filter(Boolean);
      var ys = xs.filter(function (x) { var h = plano([x.c.titulo, x.c.bajada, JSON.stringify(x.d.closet || (x.d.beauty || {}).campos || '')].join(' ')); return t.every(function (p) { return h.indexOf(p) >= 0; }) && E.filtros.every(function (f, i) { return !val[i] || f[1](x).indexOf(val[i]) >= 0; }); });
      cuenta.textContent = ys.length + (ys.length === 1 ? ' ficha' : ' fichas'); res.innerHTML = '';
      if (!ys.length) return res.appendChild(el('p', { 'class': 'exh-vacio', text: 'no hay fichas con esa búsqueda. probá con otra palabra o sacá un filtro.' }));
      var g = {}; ys.sort(function (a, b) { return plano(a.c.titulo) < plano(b.c.titulo) ? -1 : 1; }).forEach(function (x) { var l = plano(x.c.titulo).charAt(0).toUpperCase(); if (!/[A-Z]/.test(l)) l = '#'; (g[l] = g[l] || []).push(x); });
      Object.keys(g).sort().forEach(function (l) {
        res.appendChild(el('section', { 'class': 'fi-letra' }, [el('h3', { text: l }), el('ul', null, g[l].map(function (x) {
          var ch = null; if (E.compara && E.compara(x)) { ch = el('input', { type: 'checkbox', checked: sel.indexOf(x) >= 0 || null, 'aria-label': 'comparar ' + x.c.titulo }); ch.addEventListener('change', function () { if (ch.checked) { sel.push(x); if (sel.length > 2) sel.shift(); } else sel.splice(sel.indexOf(x), 1); pintar(); comparar(); }); }
          var k = x.d.closet;
          return el('li', null, [el('a', { href: '/club/' + x.c.slug, text: x.c.titulo }), el('span', { 'class': 'fi-meta', text: E.meta(x).filter(Boolean).join(' · ') }), E.certeza ? el('span', { 'class': 'fi-marca' + (k ? ' fi-' + k.certeza : ''), text: k ? CERTEZA[k.certeza] || '' : /^certeza: ([^.]+)/i.test(x.c.bajada || '') ? /^certeza: ([^.]+)/i.exec(x.c.bajada)[1] : '' }) : ch ? el('label', { 'class': 'fi-marca' }, [ch, 'comparar']) : el('span')]);
        }))]));
      });
    }
    function comparar() {
      comp.innerHTML = ''; if (!sel.length) return;
      if (sel.length === 1) return comp.appendChild(el('p', { 'class': 'lg-retomar', text: 'elegiste ' + sel[0].c.titulo + '. marcá otro producto para compararlos.' }));
      function dichos(x, o) { return el('td', { 'data-t': x.c.titulo }, (x.d.beauty.afirmaciones || []).filter(function (a) { return a.origen === o; }).map(function (a) { return el('p', null, [a.texto + ' ', https(a.url) ? el('a', { href: a.url, target: '_blank', rel: 'noopener', text: '(' + a.fuente + ')' }) : '(' + a.fuente + ')']); }).concat([])); }
      var cl = unicos([].concat(Object.keys(sel[0].d.beauty.campos || {}), Object.keys(sel[1].d.beauty.campos || {})));
      function fila(n, f) { return el('tr', null, [el('th', { scope: 'row', text: n })].concat(sel.map(f))); }
      comp.appendChild(el('table', { 'class': 'lg-tabla' }, [el('caption', { text: 'Comparación' }), el('thead', null, [el('tr', null, [el('th', { scope: 'col', text: 'dato' })].concat(sel.map(function (x) { return el('th', { scope: 'col', text: x.c.titulo }); })))]), el('tbody', null, [fila('país', function (x) { return el('td', { 'data-t': x.c.titulo, text: P[x.c.pais] || '—' }); })].concat(cl.map(function (n) { return fila(n, function (x) { return el('td', { 'data-t': x.c.titulo, text: (x.d.beauty.campos || {})[n] || '—' }); }); }), [fila('lo que declara la marca', function (x) { return dichos(x, 'marca'); }), fila('fuentes independientes', function (x) { return dichos(x, 'independiente'); })]))]));
      comp.appendChild(el('button', { type: 'button', 'class': 'cu-link', text: 'cerrar la comparación', on: { click: function () { sel = []; comparar(); pintar(); } } }));
      comp.scrollIntoView({ block: 'center' });
    }
    caja.innerHTML = ''; [fila, comp, cuenta, xs.some(function (x) { return !x.abierta; }) ? el('p', { 'class': 'lg-retomar' }, ['los títulos son públicos. la ficha completa, con sus datos y fuentes, es para insider e icon. ', el('a', { href: '/members-club', text: 'conocé el members club' })]) : null, res].forEach(function (k) { if (k) caja.appendChild(k); });
    pintar();
  }
  window.__seleFicha = { ficha: ficha, espacio: espacio, cuerpos: cuerpos, plano: plano };
})();
