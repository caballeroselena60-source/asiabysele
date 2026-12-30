/* etapa2.js · etapa 2 de asia by sele (dic 2026)
   - radar: todas las señales de moda, belleza y cultura de la semana, con filtros y fuentes (datos.js)
   - style generator: arma un look combinando tendencias reales de la semana (no inventa prendas ni marcas)
   - the asian edit, digital museum y atelier virtual: salas que muestran lo que se publica desde el panel
     (/admin): ediciones, exposiciones y colecciones. el acceso lo decide la base según el plan.
   las rutas se registran en extra.js (window.__seleVistasExtra). */
(function () {
  'use strict';
  if (window.__seleEtapa2) return;
  window.__seleEtapa2 = true;
  var html = document.documentElement;
  var PAISES = { kr: 'corea del sur', jp: 'japón', cn: 'china' };
  var NIVEL = { public: 'público', visitor: 'visitor', insider: 'insider', icon: 'icon' };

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
  function D() { return window.SELE_DATOS || {}; }
  function seccion(id, etiqueta) {
    var s = document.getElementById(id); if (s) return s;
    var raiz = document.getElementById('root'); if (!raiz) return null;
    s = el('section', { id: id, 'class': 'exh-vista', 'aria-label': etiqueta });
    raiz.parentNode.insertBefore(s, raiz); return s;
  }
  function cab(num, k, t, bajada, fecha) {
    return el('header', { 'class': 'exh-cab' }, [el('p', { 'class': 'exh-k' }, [num ? el('span', { 'class': 'exh-num', text: num }) : null, k]),
      el('h2', { 'class': 'exh-h', text: t }), bajada ? el('p', { 'class': 'exh-bajada', text: bajada }) : null,
      fecha ? el('p', { 'class': 'exh-fecha', text: 'edición actualizada el ' + fecha }) : null]);
  }
  function fuenteLink(src, url) {
    var u = seguro(url); if (!src && !u) return null;
    return el('p', { 'class': 'exh-fuente' }, ['fuente: ', u ? el('a', { href: u, target: '_blank', rel: 'noopener', text: src || 'ver nota' }) : src]);
  }
  function fuentesLista(lista) {
    lista = (lista || []).filter(function (f) { return f && seguro(f.url); });
    if (!lista.length) return null;
    return el('details', { 'class': 'exh-fuentes' }, [el('summary', { text: 'fuentes (' + lista.length + ')' }),
      el('ul', null, lista.map(function (f) { return el('li', null, [el('a', { href: f.url, target: '_blank', rel: 'noopener', text: f.name || f.url })]); }))]);
  }
  function sesion() { return window.__seleCuenta && window.__seleCuenta.sesion ? window.__seleCuenta.sesion() : null; }
  function cliente() { return window.__seleCuenta && window.__seleCuenta.cliente ? window.__seleCuenta.cliente() : Promise.reject(new Error('sin cuenta')); }

  /* ---------- RADAR ---------- */
  function senales() {
    var d = D(), out = [];
    (d.countries || []).forEach(function (c) {
      [['fashion', 'moda'], ['beauty', 'maquillaje'], ['skincare', 'skincare']].forEach(function (p) {
        (c[p[0]] || []).forEach(function (it) { out.push({ area: p[1], pais: c.key, t: (it.t || '').replace(/:$/, ''), d: it.d, fuentes: c.sources }); });
      });
      (c.stats || []).forEach(function (s) { out.push({ area: 'cifras', pais: c.key, t: s.n, d: s.l, fuentes: c.sources }); });
    });
    ((d.anime && d.anime.trends) || []).forEach(function (it) { out.push({ area: 'anime', pais: 'jp', t: it.name, d: it.what, badge: it.badge, src: it.src, url: it.url }); });
    Object.keys(d.dramas || {}).forEach(function (k) { if (PAISES[k]) ((d.dramas[k] || {}).trends || []).forEach(function (it) { out.push({ area: 'dramas', pais: k, t: it.name, d: it.what, badge: it.badge, src: it.src, url: it.url }); }); });
    Object.keys(d.music || {}).forEach(function (k) {
      if (!PAISES[k]) return; var m = d.music[k] || {};
      Object.keys(m).forEach(function (sub) { if (Array.isArray(m[sub])) m[sub].slice(0, 4).forEach(function (it) { if (it && it.name && !it.date) out.push({ area: 'música', pais: k, t: it.name, d: it.what, badge: it.badge, src: it.src, url: it.url }); }); });
    });
    return out;
  }
  var filtro = { pais: 'todos', area: 'todas' };
  function pintarRadar() {
    var s = seccion('radar', 'radar de tendencias'); if (!s) return;
    var d = D(), todas = senales();
    s.innerHTML = '';
    s.appendChild(cab('09', 'fashion & beauty radar', 'radar', 'todas las señales de la semana en un solo lugar: moda, maquillaje, skincare, anime, dramas y música de corea, japón y china. cada señal es un dato con fuente, no una opinión.', d.updated));
    var areas = ['todas'].concat(todas.map(function (x) { return x.area; }).filter(function (a, i, arr) { return arr.indexOf(a) === i; }));
    function chips(nombre, valores, etiquetas) {
      return el('div', { 'class': 'mc-periodo e2-chips', role: 'group', 'aria-label': 'filtrar por ' + nombre }, valores.map(function (v) {
        return el('button', { type: 'button', 'aria-pressed': filtro[nombre] === v ? 'true' : 'false', text: etiquetas ? etiquetas[v] || v : v, on: { click: function () { filtro[nombre] = v; pintarRadar(); } } });
      }));
    }
    s.appendChild(chips('pais', ['todos', 'kr', 'jp', 'cn'], { todos: 'todos', kr: 'corea', jp: 'japón', cn: 'china' }));
    s.appendChild(chips('area', areas));
    var vis = todas.filter(function (x) { return (filtro.pais === 'todos' || x.pais === filtro.pais) && (filtro.area === 'todas' || x.area === filtro.area); });
    s.appendChild(el('p', { 'class': 'exh-fecha', role: 'status', text: vis.length + ' señales' }));
    if (!vis.length) { s.appendChild(el('p', { 'class': 'exh-vacio', text: 'no hay señales con ese filtro esta semana.' })); return; }
    s.appendChild(el('ol', { 'class': 'exh-lista e2-radar' }, vis.map(function (x) {
      return el('li', null, [el('p', { 'class': 'exh-meta', text: x.area + ' · ' + PAISES[x.pais] + (x.badge ? ' · ' + x.badge : '') }), el('h4', { 'aria-level': '2', role: 'heading', text: x.t }), x.d ? el('p', { text: x.d }) : null,
        x.url ? fuenteLink(x.src, x.url) : fuentesLista(x.fuentes)]);
    })));
  }

  /* ---------- STYLE GENERATOR ---------- */
  var gen = { pais: 'kr', semilla: 0 };
  function elegir(lista, n) { if (!lista || !lista.length) return null; return lista[((n % lista.length) + lista.length) % lista.length]; }
  function pintarEstilo() {
    var s = seccion('style-generator', 'style generator'); if (!s) return;
    var d = D(), c = (d.countries || []).filter(function (x) { return x.key === gen.pais; })[0];
    s.innerHTML = '';
    s.appendChild(cab('10', 'style generator', 'tu look de la semana', 'elegí un país y te armo un look con lo que se está usando ahora: una tendencia de moda, un toque de maquillaje, un paso de skincare y la inspiración de un idol. todo sale de las tendencias reales de esta semana, con su fuente.', d.updated));
    s.appendChild(el('div', { 'class': 'mc-periodo e2-chips', role: 'group', 'aria-label': 'país del look' }, Object.keys(PAISES).map(function (k) {
      return el('button', { type: 'button', 'aria-pressed': gen.pais === k ? 'true' : 'false', text: PAISES[k], on: { click: function () { gen.pais = k; gen.semilla = 0; pintarEstilo(); } } });
    })));
    if (!c) { s.appendChild(el('p', { 'class': 'exh-vacio', text: 'esta semana no hay tendencias cargadas para ese país.' })); return; }
    var n = gen.semilla;
    var looks = [];
    (d.idols || []).forEach(function (i) { (i.items || []).forEach(function (it) { looks.push({ idol: i.name, t: it.t, d: it.d, fuentes: i.sources }); }); });
    var partes = [
      ['base', elegir(c.fashion, n), c.sources],
      ['maquillaje', elegir(c.beauty, n + 1), c.sources],
      ['skincare', elegir(c.skincare, n + 2), c.sources],
      ['inspiración idol', elegir(looks, n + 3), null]
    ].filter(function (p) { return p[1]; });
    var tarjeta = el('div', { 'class': 'e2-look' }, partes.map(function (p, i) {
      var it = p[1];
      return el('div', { 'class': 'e2-pieza' }, [el('p', { 'class': 'exh-k' }, [el('span', { 'class': 'exh-num', text: '0' + (i + 1) }), p[0]]),
        el('h4', { 'aria-level': '2', role: 'heading', text: (it.idol ? it.idol + ' — ' : '') + (it.t || '').replace(/:$/, '') }), it.d ? el('p', { text: it.d }) : null, fuentesLista(it.fuentes || p[2])]);
    }));
    s.appendChild(tarjeta);
    var guardar = el('button', { type: 'button', 'class': 'exh-btn sec', text: 'guardar este look ♡' });
    guardar.addEventListener('click', function () {
      if (!sesion()) { guardar.textContent = 'iniciá sesión para guardarlo'; return; }
      var titulo = ('look ' + PAISES[gen.pais] + ': ' + partes.map(function (p) { return (p[1].t || '').replace(/:$/, ''); }).join(' + ')).slice(0, 200);
      cliente().then(function (sb) { return sb.auth.getSession().then(function (r) { var u = r.data.session.user; return sb.from('favoritos').insert({ user_id: u.id, tipo: 'outfit', clave: ('look:' + gen.pais + ':' + d.updated + ':' + n).slice(0, 200), titulo: titulo, url: '/style-generator' }); }); })
        .then(function (r) { guardar.textContent = r && r.error ? (/duplicate|unique/i.test(r.error.message || '') ? 'ya estaba guardado' : 'no se pudo guardar') : 'guardado en mi cuenta ✓'; guardar.disabled = !(r && r.error); })
        .catch(function () { guardar.textContent = 'no se pudo guardar'; });
    });
    s.appendChild(el('div', { 'class': 'exh-acciones' }, [el('button', { type: 'button', 'class': 'exh-btn', text: 'otra combinación', on: { click: function () { gen.semilla++; pintarEstilo(); } } }), guardar]));
    s.appendChild(el('p', { 'class': 'exh-nota', text: 'el generador combina tendencias reales; no son productos recomendados ni publicidad.' }));
  }

  /* ---------- salas que se llenan desde el panel ---------- */
  var SALAS = {
    edit: { id: 'the-asian-edit', num: '11', k: 'the asian edit · revista digital del club', t: 'the asian edit', tipos: ['edicion'], bajada: 'la revista digital del members club: cada edición reúne moda, belleza y cultura de asia curadas por sele. la portada y el adelanto son públicos; la edición completa es para insider e icon.', vacio: 'la primera edición está en preparación. cuando se publique, aparece acá.' },
    museo: { id: 'digital-museum', num: '12', k: 'digital museum', t: 'the exhibition room', tipos: ['exposicion'], bajada: 'exposiciones digitales sobre la historia de la moda y la belleza en asia, con imágenes de archivo con licencia y sus créditos completos.', vacio: 'próximamente. este espacio abre con su primera exposición.' },
    forecast: { id: 'forecast-journal', num: '21', k: 'forecast journal', t: 'forecast journal', tipos: ['informe'], bajada: 'hacia dónde pueden ir la moda, la belleza y la cultura en corea, japón y china. los hechos, la interpretación y las predicciones van siempre separados.', vacio: 'próximamente. este espacio abre con su primer informe.' },
    vip: { id: 'vip-experiences', num: '22', k: 'vip experiences', t: 'vip experiences', tipos: ['experiencia'], bajada: 'actividades para aprender haciendo. cada una termina en un resultado tuyo, que se guarda.', vacio: 'próximamente. este espacio abre con su primera experiencia.' },
    ediciones_icon: { id: 'icon-editions', num: '23', k: 'icon editions', t: 'icon editions', tipos: ['edicion_icon'], bajada: 'una idea por número, con diseño propio y versión de colección.', vacio: 'próximamente. este espacio abre con su primera edición.' },
    // abre recién con 3 guías publicadas (mínimo aprobado); antes dice próximamente
    guias: { id: 'insider-guides', num: '14', k: 'insider guides', t: 'insider guides', tipos: ['guia'], min: 3, bajada: 'guías para resolver algo concreto: elegir, comprar, combinar o entender. con pasos para marcar, fuentes y fecha de revisión.', vacio: 'próximamente. este espacio abre con sus primeras guías publicadas.' },
    moodboards: { id: 'moodboard-studio', num: '15', k: 'moodboard studio', t: 'moodboard studio', tipos: ['moodboard'], min: 3, filtros: 1, bajada: 'referencias visuales listas para armar un look, una foto o un proyecto, con su paleta y los créditos de cada imagen.', vacio: 'próximamente. este espacio abre con sus primeros moodboards publicados.' },
    atelier: { id: 'atelier', num: '13', k: 'atelier virtual', t: 'atelier', tipos: ['coleccion', 'moodboard', 'idol_closet', 'beauty_library', 'guia'], bajada: 'colecciones, moodboards descargables, guías e idol closet del club, ordenados como un atelier.', vacio: 'el atelier abre con las primeras colecciones del club.' }
  };
  // filtros por país, tema y temporada. tema y temporada son parte del contenido: la base solo se los manda a quien puede leerlo
  function filtrar(sb, cont, cs, dibujar) {
    dibujar(cs);
    sb.from('contenidos_cuerpo').select('contenido_id,datos').in('contenido_id', cs.map(function (c) { return c.id; })).then(function (r) { return (r && r.data) || []; }, function () { return []; }).then(function (ds) {
      var de = {}; ds.forEach(function (x) { de[x.contenido_id] = x.datos || {}; });
      var P = { kr: 'corea del sur', jp: 'japón', cn: 'china' }, val = {}, F = [['pais', 'país', function (c) { return P[c.pais]; }], ['tema', 'tema', function (c) { return (de[c.id] || {}).tema; }], ['temporada', 'temporada', function (c) { return (de[c.id] || {}).temporada; }]];
      var fila = el('div', { 'class': 'e2-filtros' }, F.map(function (f) {
        var op = cs.map(f[2]).filter(function (v, i, l) { return v && l.indexOf(v) === i; }).sort(); if (op.length < 2) return null;
        var s = el('select', { on: { change: function () { val[f[0]] = s.value; dibujar(cs.filter(function (c) { return F.every(function (g) { return !val[g[0]] || g[2](c) === val[g[0]]; }); })); } } }, [el('option', { value: '', text: 'todos' })].concat(op.map(function (v) { return el('option', { value: v, text: v }); })));
        return el('label', null, [f[1], s]);
      }));
      if (fila.children.length && document.contains(cont)) cont.parentNode.insertBefore(fila, cont);
    });
  }
  // solo para la administradora: lo que todavía no se publicó en este espacio. la base no se lo manda a nadie más
  function borradores(sb, s, sala) {
    sb.from('contenidos').select('slug,titulo,estado').eq('publicado', false).in('tipo', sala.tipos).order('actualizado_at', { ascending: false }).limit(20).then(function (r) {
      var bs = ((r && r.data) || []).filter(function (c) { return c.estado !== 'archivado'; }); if (!bs.length || !document.contains(s) || s.querySelector('.e2-borradores')) return;
      s.appendChild(el('div', { 'class': 'e2-borradores' }, [el('h3', { text: 'tus borradores' }), el('p', { 'class': 'exh-nota', text: 'solo los ves vos, con tu cuenta de administración.' }), el('ul', { 'class': 'exh-lista' }, bs.map(function (c) { return el('li', null, [el('a', { href: '/club/' + c.slug, text: c.titulo })]); }))]));
    }, function () {});
  }
  function pintarSala(k) {
    var sala = SALAS[k], s = seccion(sala.id, sala.t); if (!s) return;
    s.innerHTML = '';
    s.appendChild(cab(sala.num, sala.k, sala.t, sala.bajada));
    var cont = el('div', { 'class': 'mc-tarjetas' }, [el('p', { 'class': 'exh-vacio', text: 'cargando…' })]);
    s.appendChild(cont);
    var base; cliente().then(function (sb) {
      base = sb; return sb.from('contenidos').select('id,pais,slug,tipo,titulo,bajada,portada_url,portada_credito,nivel_acceso,anticipado_hasta,publicado_at').eq('publicado', true).lte('publicado_at', new Date().toISOString()).in('tipo', sala.tipos).order('publicado_at', { ascending: false }).limit(60);
    }).then(function (r) {
      cont.innerHTML = '';
      var cs = (r && r.data) || [];
      borradores(base, s, sala);
      if (cs.length < (sala.min || 1)) {
        cont.className = '';
        cont.appendChild(el('p', { 'class': 'exh-vacio', text: sala.vacio }));
        cont.appendChild(el('div', { 'class': 'exh-acciones' }, [el('a', { 'class': 'exh-btn sec', href: '/members-club', text: 'conocé el members club' })]));
        return;
      }
      if (sala.filtros) filtrar(base, cont, cs, dibujar); else dibujar(cs);
    function dibujar(cs) { cont.innerHTML = ''; if (!cs.length) cont.appendChild(el('p', { 'class': 'exh-vacio', text: 'no hay nada con ese filtro. probá con otro.' })); cs.forEach(function (c) {
        cont.appendChild(el('a', { 'class': 'mc-tarjeta', href: '/club/' + c.slug }, [
          seguro(c.portada_url) ? el('img', { src: c.portada_url, alt: '', loading: 'lazy' }) : /^(idol_closet|beauty_library)$/.test(c.tipo) ? null : el('div', { 'class': 'e2-sin-foto', text: 'pendiente de material visual' }),
          seguro(c.portada_url) && c.portada_credito ? el('p', { 'class': 'exh-fuente', text: 'imagen: ' + c.portada_credito }) : null,
          el('p', { 'class': 'exh-meta', text: (NIVEL[c.nivel_acceso] || c.nivel_acceso) + ' · ' + ({ edicion: 'the asian edit', guia: 'insider guide', exposicion: 'the exhibition room', coleccion: "collector's archive", informe: 'forecast journal', experiencia: 'vip experiences', edicion_icon: 'icon editions' }[c.tipo] || c.tipo.replace('_', ' ')) }),
          el('h4', { text: c.titulo }), c.bajada ? el('p', { text: c.bajada }) : null]));
      }); }
    }).catch(function () { cont.innerHTML = ''; cont.appendChild(el('p', { 'class': 'exh-vacio', text: 'no pudimos cargar esta sala. revisá tu conexión.' })); });
  }

  /* ---------- estilos propios ---------- */
  var st = el('style', { id: 'etapa2-css' });
  st.textContent = '.e2-chips{margin:18px 10px 0 0;flex-wrap:wrap}.e2-chips+.e2-chips{margin-top:10px}' +
    '.e2-look{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));margin-top:32px;border:1px solid var(--exh-carbon,#1C1A1B);background:var(--exh-papel,#FBF8F2)}' +
    '.e2-pieza{padding:24px 22px}.e2-pieza+.e2-pieza{border-left:1px solid var(--exh-linea,rgba(28,26,27,.14))}' +
    '.e2-pieza h4{margin:0 0 8px;font:400 22px/1.15 var(--exh-serif,Georgia,serif);text-transform:lowercase}.e2-pieza p{margin:0;font:400 14px/1.55 var(--exh-sans,system-ui,sans-serif)}' +
    '@media (max-width:640px){.e2-pieza+.e2-pieza{border-left:0;border-top:1px solid var(--exh-linea,rgba(28,26,27,.14))}}' +
    '.e2-sin-foto{aspect-ratio:4/5;display:grid;place-items:center;margin-bottom:12px;background:var(--exh-marfil,#F4EFE6);color:var(--exh-taupe,#8B7F76);font:italic 400 14px var(--exh-serif,Georgia,serif);text-align:center;padding:12px}' +
    '.e2-filtros{display:flex;flex-wrap:wrap;gap:16px 28px;margin:32px 0}.e2-filtros label{display:grid;gap:6px;font:500 15px var(--exh-sans,system-ui,sans-serif)}.e2-filtros label::first-letter{text-transform:uppercase}.e2-filtros select{min-height:46px;min-width:180px;padding:0 12px;border:1px solid var(--exh-metal,#8A847C);background:transparent;font-size:16px;color:var(--exh-carbon,#252323)}' +
    '.e2-radar{margin-top:24px}.e2-borradores{margin-top:48px;padding-top:24px;border-top:1px solid var(--exh-linea,rgba(28,26,27,.14))}';
  document.head.appendChild(st);

  /* ---------- espacios con archivo propio: se cargan recién al abrirlos ---------- */
  var IDS = { insider: 'insider', archivo_insider: 'insider-archive', agenda: 'insider-calendar', beauty_library: 'beauty-library', closet: 'idol-closet', icon: 'icon', coleccionistas: 'collectors-archive', historia_icon: 'icon-history' };
  function bajar(n, t, tipo) { var a = el('a', { href: URL.createObjectURL(new Blob([t], { type: tipo + ';charset=utf-8' })), download: n }); document.body.appendChild(a); a.click(); a.remove(); }
  var APARTE = { icon: ['club-icon', function (h) { window.__seleIcon.entrada(h); }], coleccionistas: ['club-icon', function (h) { window.__seleIcon.estante(h); }], historia_icon: ['club-icon', function (h) { window.__seleIcon.historia(h); }], insider: ['club-archivo', function (h) { window.__seleArchivo.entrada(h); }], archivo_insider: ['club-archivo', function (h) { window.__seleArchivo.archivo(h); }], agenda: ['club-agenda', function (h) { window.__seleAgenda.pintar(h); }],
    beauty_library: ['club-ficha', function (h) { window.__seleFicha.espacio('beauty', h); }], closet: ['club-ficha', function (h) { window.__seleFicha.espacio('closet', h); }] };
  var pedidos = {}, abierta = '';
  function aparte(v) {
    var a = APARTE[v], id = IDS[v], h = { bajar: bajar, el: el, seccion: seccion, cab: cab, cliente: cliente }; abierta = v;
    if (!pedidos[a[0]]) pedidos[a[0]] = new Promise(function (ok, mal) { var j = document.createElement('script'); j.src = '/' + a[0] + '.js?v=20261231d'; j.onload = ok; j.onerror = function () { delete pedidos[a[0]]; mal(); }; document.head.appendChild(j); });
    pedidos[a[0]].then(function () { if (abierta === v) a[1](h); }, function () { var s = seccion(id, id); if (s) { s.innerHTML = ''; s.appendChild(el('p', { 'class': 'exh-vacio', text: 'no pudimos cargar esta página. revisá tu conexión y recargá.' })); } });
  }

  /* ---------- conexión con las vistas ---------- */
  function segun(v) {
    if (v === 'radar') pintarRadar();
    else if (v === 'estilo') pintarEstilo();
    else if (SALAS[v]) pintarSala(v);
    else if (APARTE[v]) aparte(v);
  }
  window.addEventListener('sele:vista', function (e) { segun(e.detail && e.detail.v); });
  function arranque() { if (!document.getElementById('root') || !window.SELE_DATOS) return setTimeout(arranque, 200); segun(html.getAttribute('data-vista')); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arranque); else arranque();
})();
