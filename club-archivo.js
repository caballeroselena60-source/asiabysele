/* club-archivo.js · la entrada de insider (/insider), first read e insider archive (/insider-archive) · etapa 2
   first read: notas públicas o de visitor con "acceso anticipado hasta" en el futuro. la base las abre sola cuando pasa esa fecha.
   archive: parte de los textos que la base entrega a cada persona. si la base no manda el cuerpo de un contenido, ese contenido no aparece */
(function () {
  'use strict';
  if (window.__seleArchivo) return;
  var P = { kr: 'corea del sur', jp: 'japón', cn: 'china', ar: 'argentina' };
  var NOM = { articulo: 'artículo', nota_breve: 'nota breve', edicion: 'the asian edit', guia: 'insider guides', moodboard: 'moodboard studio', beauty_library: 'beauty library', idol_closet: 'idol closet', exposicion: 'exposición', coleccion: 'colección', novedad: 'novedad', fashion_archive: 'fashion archive', beauty_finder: 'beauty finder', designer_spotlight: 'designer spotlight', shopping_guide: 'shopping guide', informe: 'informe', experiencia: 'experiencia', edicion_icon: 'edición icon' };
  var ESPACIOS = [['/the-asian-edit', 'the asian edit', 'la revista digital, para leer con profundidad un tema por edición.', 'edicion', 1], ['/insider-guides', 'insider guides', 'guías paso a paso para elegir, comprar, combinar o entender.', 'guia', 3], ['/moodboard-studio', 'moodboard studio', 'referencias visuales con paleta y créditos, listas para usar.', 'moodboard', 3],
    ['/beauty-library', 'beauty library', 'fichas de productos, ingredientes, marcas y rutinas, con la fuente de cada dato.', 'beauty_library', 16], ['/idol-closet', 'idol closet', 'qué usó cada artista y qué tan seguro es el dato.', 'idol_closet', 12], ['/insider-calendar', 'insider calendar', 'lanzamientos y eventos para armar tu agenda.', null, 20]];
  function plano(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function fecha(s) { return new Date(s).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', timeZone: 'America/Argentina/Buenos_Aires' }); }
  function hoy() { return new Date(Date.now() - 10800000).toISOString().slice(0, 10); }
  function inicio(id, H, num, t, bajada) { var s = H.seccion(id, t); if (!s) return null; var mi = s.__turno = (s.__turno || 0) + 1; s.innerHTML = ''; s.appendChild(H.cab(num, t, t, bajada)); var c = s.appendChild(H.el('div', null, [H.el('p', { 'class': 'exh-vacio', text: 'cargando…' })])); return { caja: c, vale: function () { return mi === s.__turno; }, falla: function () { if (mi !== s.__turno) return; c.innerHTML = ''; c.appendChild(H.el('p', { 'class': 'exh-vacio', text: 'no pudimos cargar esta página. revisá tu conexión.' })); } }; }

  function entrada(H) {
    var el = H.el, V = inicio('insider', H, '', 'insider', 'la revista privada del club, con sus herramientas. cada espacio abre cuando tiene contenido propio y verificado.'); if (!V) return;
    H.cliente().then(function (sb) {
      var ya = new Date().toISOString();
      return Promise.all([sb.from('contenidos').select('slug,tipo,titulo,bajada,nivel_acceso,anticipado_hasta,nivel_anticipo').eq('publicado', true).lte('publicado_at', ya).order('publicado_at', { ascending: false }).limit(1000), sb.from('eventos').select('desde,hasta').eq('publicado', true).limit(500)]);
    }).then(function (r) {
      if (!V.vale()) return; if (r[0].error) throw r[0].error;
      var cs = r[0].data || [], h = hoy(), ev = (r[1].data || []).filter(function (e) { return !e.desde || (e.hasta || e.desde) >= h; }).length;
      var antes = cs.filter(function (c) { return /^(public|visitor)$/.test(c.nivel_acceso) && c.nivel_anticipo !== 3 && c.anticipado_hasta && new Date(c.anticipado_hasta) > new Date(); });
      V.caja.innerHTML = '';
      if (antes.length) V.caja.appendChild(el('section', { 'class': 'in-first', 'aria-label': 'first read' }, [el('h3', { text: 'first read' }), el('p', { text: 'notas que el club lee antes. después se abren.' }), el('ul', null, antes.map(function (c) { return el('li', null, [el('a', { href: '/club/' + c.slug, text: c.titulo }), el('span', { text: 'se abre ' + (c.nivel_acceso === 'visitor' ? 'a las cuentas gratis' : 'a todo el público') + ' después del ' + fecha(c.anticipado_hasta) })]); }))]));
      V.caja.appendChild(el('ul', { 'class': 'in-espacios' }, ESPACIOS.map(function (e) {
        var n = e[3] ? cs.filter(function (c) { return c.tipo === e[3]; }).length : ev;
        return el('li', null, [el('h3', null, [el('a', { href: e[0], text: e[1] })]), el('p', { text: e[2] }), el('span', { text: n >= e[4] ? 'abierto' : 'próximamente' })]);
      }).concat([el('li', null, [el('h3', null, [el('a', { href: '/insider-archive', text: 'insider archive' })]), el('p', { text: 'un buscador para encontrar todo lo que podés leer con tu cuenta.' }), el('span', { text: cs.length ? 'abierto' : 'próximamente' })])])));
    }).catch(V.falla);
  }

  function archivo(H) {
    var el = H.el, V = inicio('insider-archive', H, '19', 'insider archive', 'buscá en todo lo que podés leer con tu cuenta: por palabra, espacio, tema, país o fecha.'); if (!V) return;
    H.cliente().then(function (sb) {
      return sb.auth.getSession().then(function (g) {
        var u = g.data && g.data.session && g.data.session.user;
        return Promise.all([sb.from('contenidos').select('id,slug,tipo,titulo,bajada,pais,publicado_at').eq('publicado', true).lte('publicado_at', new Date().toISOString()).order('publicado_at', { ascending: false }).limit(1000), sb.from('contenidos_cuerpo').select('contenido_id,temas:datos->temas,tema:datos->>tema').limit(1000), u ? sb.from('favoritos').select('clave').eq('user_id', u.id).eq('tipo', 'contenido') : { data: [] }]).then(function (r) {
          if (!V.vale()) return; if (r[0].error || r[1].error) throw r[0].error || r[1].error;
          if (!(r[0].data || []).length) { V.caja.innerHTML = ''; V.caja.appendChild(el('p', { 'class': 'exh-vacio', text: 'próximamente. este espacio abre con los primeros contenidos del club.' })); return; }
          var de = {}, fav = {}; (r[1].data || []).forEach(function (x) { de[x.contenido_id] = x; }); (r[2].data || []).forEach(function (f) { fav[f.clave] = 1; });
          var xs = (r[0].data || []).filter(function (c) { return de[c.id]; }).map(function (c) { var d = de[c.id]; return { c: c, temas: (Array.isArray(d.temas) ? d.temas : []).concat(d.tema ? [d.tema] : []).filter(function (v, i, l) { return l.indexOf(v) === i; }), fav: fav['contenido:' + c.slug] }; });
          buscador(H, V.caja, sb, xs, !!u);
        });
      });
    }).catch(V.falla);
  }
  function buscador(H, caja, sb, xs, conCuenta) {
    var el = H.el, val = {}, texto = {}, reloj = 0, turno = 0, res = el('ul', { 'class': 'in-lista' }), cuenta = el('p', { 'class': 'pn-ayuda', role: 'status' });
    caja.innerHTML = '';
    if (!xs.length) { caja.appendChild(el('p', { 'class': 'exh-vacio', text: conCuenta ? 'todavía no hay contenidos que puedas leer con tu cuenta.' : 'iniciá sesión para buscar en lo que podés leer.' })); if (!conCuenta) caja.appendChild(el('div', { 'class': 'exh-acciones' }, [el('a', { 'class': 'exh-btn sec', href: '/ingresar', text: 'iniciar sesión' })])); return; }
    var F = [['espacio', function (x) { return [NOM[x.c.tipo] || x.c.tipo]; }], ['tema', function (x) { return x.temas; }], ['país', function (x) { return [P[x.c.pais]]; }], ['año', function (x) { return [x.c.publicado_at.slice(0, 4)]; }]];
    // el título, la bajada y el tema se buscan acá; el texto completo lo busca la base, que solo mira lo que esta persona puede leer
    var q = el('input', { type: 'search', placeholder: 'palabra', on: { input: function () {
      pintar(); clearTimeout(reloj); var t = q.value.trim(), mi = ++turno; texto = {}; if (t.length < 3) return;
      reloj = setTimeout(function () { sb.from('contenidos_cuerpo').select('contenido_id').ilike('cuerpo', '%' + t.replace(/[\\%_]/g, '\\$&') + '%').limit(200).then(function (r) { if (mi !== turno) return; (r.data || []).forEach(function (x) { texto[x.contenido_id] = 1; }); pintar(); }, function () {}); }, 350);
    } } });
    var solo = el('input', { type: 'checkbox', on: { change: pintar } });
    caja.appendChild(el('div', { 'class': 'e2-filtros' }, [el('label', null, ['buscar', q])].concat(F.map(function (f, i) {
      var op = [].concat.apply([], xs.map(f[1])).filter(function (v, k, l) { return v && l.indexOf(v) === k; }).sort(); if (op.length < 2) return null;
      var s = el('select', { on: { change: function () { val[i] = s.value; pintar(); } } }, [el('option', { value: '', text: 'todos' })].concat(op.map(function (v) { return el('option', { value: v, text: v }); }))); return el('label', null, [f[0], s]);
    }), [conCuenta ? el('label', { 'class': 'in-solo' }, [solo, 'solo guardados']) : null]))); caja.appendChild(cuenta); caja.appendChild(res);
    function pintar() {
      var t = plano(q.value).split(/\s+/).filter(Boolean);
      var ys = xs.filter(function (x) { var h = plano([x.c.titulo, x.c.bajada, x.temas.join(' '), NOM[x.c.tipo]].join(' ')); return (texto[x.c.id] || t.every(function (p) { return h.indexOf(p) >= 0; })) && F.every(function (f, i) { return !val[i] || f[1](x).indexOf(val[i]) >= 0; }) && (!solo.checked || x.fav); });
      // con una palabra escrita, primero lo que coincide en el título, después en el tema, la bajada y el texto; a igual resultado, lo más nuevo
      if (t.length) ys = ys.map(function (x, i) {
        var ti = ' ' + plano(x.c.titulo), te = plano(x.temas.join(' ')), ba = plano(x.c.bajada), n = 0;
        t.forEach(function (p) { n += ti.indexOf(' ' + p) >= 0 ? 12 : ti.indexOf(p) >= 0 ? 8 : te.indexOf(p) >= 0 ? 5 : ba.indexOf(p) >= 0 ? 3 : 0; });
        return { x: x, n: n, i: i };
      }).sort(function (a, b) { return b.n - a.n || a.i - b.i; }).map(function (o) { return o.x; });
      cuenta.textContent = ys.length + (ys.length === 1 ? ' resultado' : ' resultados'); res.innerHTML = '';
      ys.forEach(function (x) { res.appendChild(el('li', null, [el('a', { href: '/club/' + x.c.slug, text: x.c.titulo }), el('span', { text: [NOM[x.c.tipo] || x.c.tipo, P[x.c.pais], x.temas.join(', '), new Date(x.c.publicado_at).toLocaleDateString('es-AR', { month: 'long', year: 'numeric', timeZone: 'America/Argentina/Buenos_Aires' })].filter(Boolean).join(' · ') })])); });
      if (!ys.length) res.appendChild(el('li', null, [el('p', { 'class': 'exh-vacio', text: 'no encontramos nada con esa búsqueda.' })]));
    }
    pintar();
  }
  window.__seleArchivo = { entrada: entrada, archivo: archivo };
})();
