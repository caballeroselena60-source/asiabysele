/* club-icon.js · la entrada de icon (/icon) con first access, collector's archive, forecast journal e icon history (etapa 3).
   first access: contenidos con "acceso anticipado hasta" en el futuro y "solo icon" en quién entra antes. la base los abre sola.
   dossier (tipo coleccion): datos.dossier {numero,version,fecha,indice[]}, la galería son las páginas de muestra. cada descarga se anota una vez.
   informe: datos.afirmaciones [{id,tipo:'hecho'|'interpretacion'|'prediccion',area,texto,fuente,url,confianza,desmiente}], datos.repaso [{texto,resultado,porque}].
   icon history junta lo que ya guardan "historial_lectura" y "progreso": cada persona recibe solo lo suyo */
(function () {
  'use strict';
  if (window.__seleIcon) return;
  var ICON = { exposicion: 'the exhibition room', coleccion: "collector's archive", informe: 'forecast journal', experiencia: 'vip experiences', edicion_icon: 'icon editions' };
  var ESPACIOS = [['/digital-museum', 'the exhibition room', 'exposiciones para recorrer pieza por pieza, con curaduría y contexto.', 'exposicion'], ['/collectors-archive', "collector's archive", 'dossiers numerados para conservar.', 'coleccion'], ['/forecast-journal', 'forecast journal', 'hacia dónde pueden ir la moda, la belleza y la cultura.', 'informe'],
    ['/vip-experiences', 'vip experiences', 'actividades que terminan en un resultado propio.', 'experiencia'], ['/icon-editions', 'icon editions', 'una idea por número, pensada como objeto de colección.', 'edicion_icon']];
  function fecha(s) { return new Date(s).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Argentina/Buenos_Aires' }); }
  function inicio(id, H, num, t, bajada) {
    var s = H.seccion(id, t); if (!s) return null; var mi = s.__turno = (s.__turno || 0) + 1; s.innerHTML = ''; s.appendChild(H.cab(num, id === 'icon' ? 'members club' : 'icon', t, bajada)); var c = s.appendChild(H.el('div', null, [H.el('p', { 'class': 'exh-vacio', text: 'cargando…' })]));
    function aviso(x) { if (mi !== s.__turno) return; c.innerHTML = ''; c.appendChild(H.el('p', { 'class': 'exh-vacio', text: x })); }
    return { caja: c, vale: function () { return mi === s.__turno; }, aviso: aviso, falla: function () { aviso('no pudimos cargar esta página. revisá tu conexión.'); } };
  }
  function publicados(sb) { return sb.from('contenidos').select('id,slug,tipo,titulo,bajada,vista_previa,portada_url,portada_alt,portada_credito,nivel_acceso,nivel_anticipo,anticipado_hasta,publicado_at').eq('publicado', true).lte('publicado_at', new Date().toISOString()).order('publicado_at', { ascending: false }).limit(1000).then(function (r) { if (r.error) throw r.error; return r.data || []; }); }

  function entrada(H) {
    var el = H.el, V = inicio('icon', H, '', 'icon', 'el club cultural: exposiciones, dossiers, informes y actividades. cada espacio abre cuando tiene contenido propio y verificado.'); if (!V) return;
    H.cliente().then(publicados).then(function (cs) {
      if (!V.vale()) return; V.caja.innerHTML = '';
      function hay(t) { return cs.some(function (c) { return c.tipo === t; }); }
      var antes = cs.filter(function (c) { return c.nivel_acceso !== 'icon' && c.nivel_anticipo === 3 && c.anticipado_hasta && new Date(c.anticipado_hasta) > new Date(); });
      if (antes.length) V.caja.appendChild(el('section', { 'class': 'in-first', 'aria-label': 'first access' }, [el('h3', { text: 'first access' }), el('p', { text: 'icon entra primero. después se abre.' }), el('ul', null, antes.map(function (c) { return el('li', null, [el('a', { href: '/club/' + c.slug, text: c.titulo }), el('span', { text: 'se abre ' + ({ 'public': 'a todo el público', visitor: 'a las cuentas gratis', insider: 'a insider' }[c.nivel_acceso]) + ' después del ' + fecha(c.anticipado_hasta) })]); }))]));
      function fila(t, d, e, h) { return el('li', null, [el('h3', null, [h ? el('a', { href: h, text: t }) : t]), el('p', { text: d }), el('span', { text: e })]); }
      V.caja.appendChild(el('ul', { 'class': 'in-espacios' }, ESPACIOS.map(function (e) { return fila(e[1], e[2], hay(e[3]) ? 'abierto' : 'próximamente', e[0]); }).concat([
        fila('icon history', 'tu recorrido por el club, solo para vos.', hay('exposicion') && hay('coleccion') ? 'abierto' : 'próximamente', '/icon-history'), fila('the inner circle', 'una mesa de conversación chica sobre lo que publica el club.', 'próximamente')])));
    }).catch(V.falla);
  }

  /* ---------- collector's archive: estantería ---------- */
  function usuario(sb) { return sb.auth.getSession().then(function (g) { return g.data && g.data.session && g.data.session.user; }); }
  function estante(H) {
    var el = H.el, V = inicio('collectors-archive', H, '20', "collector's archive", 'dossiers de diseñadores y archivos de tendencias, numerados y con versión, para armar tu propia colección de investigación.'); if (!V) return;
    H.cliente().then(function (sb) {
      return Promise.all([publicados(sb), usuario(sb).then(function (u) { return u ? sb.from('historial_lectura').select('clave').eq('user_id', u.id).limit(1000) : { data: [] }; })]);
    }).then(function (r) {
      if (!V.vale()) return; var cs = r[0].filter(function (c) { return c.tipo === 'coleccion'; }), ya = {}; (r[1].data || []).forEach(function (h) { ya[h.clave] = 1; });
      if (!cs.length) return V.aviso('próximamente. este espacio abre con su primer dossier.');
      V.caja.innerHTML = ''; V.caja.appendChild(el('ol', { 'class': 'ic-estante' }, cs.map(function (c) {
        return el('li', null, [c.portada_url ? el('figure', null, [el('img', { src: c.portada_url, alt: c.portada_alt || '', loading: 'lazy' }), c.portada_credito ? el('figcaption', { 'class': 'exh-fuente', text: 'imagen: ' + c.portada_credito }) : null]) : null,
          el('div', null, [el('h3', null, [el('a', { href: '/club/' + c.slug, text: c.titulo })]), c.bajada ? el('p', { text: c.bajada }) : null, c.vista_previa ? el('p', { 'class': 'pn-ayuda', text: c.vista_previa }) : null, ya['descarga:' + c.slug] ? el('p', { 'class': 'ic-ya', text: 'ya lo tenés' }) : null])]);
      })));
    }).catch(V.falla);
  }
  function dossier(caja, sb, uid, c, b, U) {
    var el = U.el, L = window.__seleLector, d = b.datos.dossier, F = L.fotos(caja, sb), est = el('p', { 'class': 'pn-ayuda', role: 'status' }), ya = el('p', { 'class': 'ic-ya', hidden: true });
    var clave = 'descarga:' + c.slug; function tengo(x) { ya.hidden = false; ya.textContent = 'Lo descargaste el ' + fecha(x) + '.'; }
    if (uid) sb.from('historial_lectura').select('visto_at').eq('user_id', uid).eq('clave', clave).maybeSingle().then(function (r) { if (r.data) tengo(r.data.visto_at); });
    caja.className = 'ic-dossier'; caja.innerHTML = '';
    L.crearParrafos(el)(b.cuerpo).concat([el('dl', { 'class': 'mc-ficha' }, [['número', d.numero], ['versión', d.version], ['fecha', d.fecha]].filter(function (k) { return k[1]; }).map(function (k) { return el('div', null, [el('dt', { text: k[0] }), el('dd', { text: k[1] })]); })),
      el('h3', { text: 'índice' }), el('ol', { 'class': 'ic-indice' }, (d.indice || []).map(function (t) { return el('li', { text: t }); })), b.galeria && b.galeria.length ? el('h3', { text: 'páginas de muestra' }) : null, b.galeria && b.galeria.length ? el('div', { 'class': 'ic-muestra' }, b.galeria.map(F.foto)) : null,
      ya, el('div', { 'class': 'exh-acciones' }, (b.descargas || []).map(function (x) {
        var bt = el('button', { type: 'button', 'class': 'exh-btn', text: 'descargar ' + (x.nombre || 'el dossier') });
        bt.addEventListener('click', function () {
          bt.disabled = true; est.textContent = 'preparando la descarga…';
          // el enlace vence a los dos minutos. la descarga se anota una sola vez: conserva la primera fecha
          sb.storage.from('exclusivo').createSignedUrl(x.ruta, 120, { download: true }).then(function (r) {
            bt.disabled = false; if (!r.data) { est.textContent = 'esta descarga no está disponible para tu plan.'; return; }
            est.textContent = 'descarga lista. el enlace vence en dos minutos.'; var a = el('a', { href: r.data.signedUrl }); document.body.appendChild(a); a.click(); a.remove();
            if (uid) sb.from('historial_lectura').insert({ user_id: uid, clave: clave, titulo: c.titulo.slice(0, 200), url: '/club/' + c.slug }).then(function (q) { if (!q.error) tengo(new Date()); });
          }, function () { bt.disabled = false; est.textContent = 'no pudimos preparar la descarga. probá de nuevo.'; });
        }); return bt;
      })), est]).forEach(function (k) { if (k) caja.appendChild(k); });
  }

  /* ---------- forecast journal ---------- */
  var TIPO = [['hecho', 'hechos', 'hecho'], ['interpretacion', 'interpretación', 'interpretación'], ['prediccion', 'predicciones', 'predicción']], CONF = { alta: 'confianza alta', media: 'confianza media', baja: 'confianza baja' };
  function informe(caja, sb, uid, c, b, U) {
    var el = U.el, d = b.datos, parr = window.__seleLector.crearParrafos(el), cols = {}, bots = [];
    function item(x) {
      return el('article', { 'class': 'fj-item', id: x.id }, [el('p', { 'class': 'exh-k', text: TIPO.filter(function (t) { return t[0] === x.tipo; })[0][2] + (x.area ? ' · ' + x.area : '') })].concat(parr(x.texto), x.tipo === 'hecho' ? [el('p', { 'class': 'exh-fuente' }, ['fuente: ', el('a', { href: U.seguro ? U.seguro(x.url) : x.url, target: '_blank', rel: 'noopener', text: x.fuente })])] : x.tipo === 'prediccion' ? [el('p', { 'class': 'fj-conf', text: CONF[x.confianza] || '' }), el('p', null, [el('strong', { text: 'qué la desmentiría: ' }), x.desmiente]),
        U.guardar({ tipo: 'articulo', clave: ('prediccion:' + c.slug + ':' + x.id).slice(0, 200), titulo: ('predicción: ' + x.texto).slice(0, 200), url: '/club/' + c.slug + '#' + x.id })] : []));
    }
    var zona = el('div', { 'class': 'fj-cols' }, TIPO.map(function (t) { var xs = d.afirmaciones.filter(function (x) { return x.tipo === t[0] && x.texto && (t[0] !== 'hecho' || /^https:\/\//.test(x.url || '')); }); return cols[t[0]] = el('section', { 'class': 'fj-' + t[0], hidden: !xs.length || null }, [el('h3', { text: t[1] })].concat(xs.map(item))); }));
    function filtrar(k) { TIPO.forEach(function (t) { cols[t[0]].hidden = !!k && k !== t[0] || cols[t[0]].children.length < 2; }); zona.classList.toggle('una', !!k); bots.forEach(function (x) { x[1].setAttribute('aria-pressed', String(x[0] === k)); }); }
    var barra = el('div', { 'class': 'mc-periodo', role: 'group', 'aria-label': 'tipo de afirmación' }, [['', 'todo']].concat(TIPO).map(function (t) { var x = el('button', { type: 'button', 'aria-pressed': String(!t[0]), text: t[1], on: { click: function () { filtrar(t[0]); } } }); bots.push([t[0], x]); return x; }));
    var RES = { acertada: 'Se cumplió', errada: 'No se cumplió', abierta: 'Todavía no se sabe' }, rs = (d.repaso || []).filter(function (x) { return x.texto; });
    caja.className = 'fj'; caja.innerHTML = '';
    parr(b.cuerpo).concat([barra, zona, rs.length ? el('section', { 'class': 'fj-repaso' }, [el('h3', { text: 'qué pasó con el informe anterior' }), el('table', { 'class': 'lg-tabla' }, [el('thead', null, [el('tr', null, ['dijimos', 'resultado', 'por qué'].map(function (h) { return el('th', { scope: 'col', text: h }); }))]), el('tbody', null, rs.map(function (x) { return el('tr', null, [el('th', { scope: 'row', text: x.texto }), el('td', { 'data-t': 'resultado', text: RES[x.resultado] }), el('td', { 'data-t': 'por qué', text: x.porque })]); }))])]) : null]).forEach(function (k) { if (k) caja.appendChild(k); });
    var h = location.hash.slice(1), m = h && document.getElementById(h); if (m && caja.contains(m)) m.scrollIntoView({ block: 'center' });
  }

  /* ---------- icon history ---------- */
  function historia(H) {
    var el = H.el, V = inicio('icon-history', H, '', 'icon history', 'tu recorrido por el club: lo que visitaste, descargaste y terminaste. solo lo ves vos.'); if (!V) return;
    H.cliente().then(function (sb) {
      return usuario(sb).then(function (u) {
        return Promise.all([publicados(sb), u ? sb.rpc('nivel_usuario') : { data: 0 }]).then(function (r) {
          var cs = r[0], nivel = r[1].data; if (Array.isArray(nivel)) nivel = nivel[0];
          if (!cs.some(function (c) { return c.tipo === 'exposicion'; }) || !cs.some(function (c) { return c.tipo === 'coleccion'; })) return V.aviso('próximamente. este espacio abre con la primera exposición y el primer dossier.');
          if (!u) return V.aviso('iniciá sesión para ver tu recorrido.');
          if (!(nivel >= 3)) return V.aviso('icon history es parte de icon.');
          return Promise.all([sb.from('historial_lectura').select('clave,titulo,url,visto_at').eq('user_id', u.id).order('visto_at', { ascending: false }).limit(1000), sb.from('progreso').select('contenido_id,datos,actualizado_at').eq('user_id', u.id).limit(1000)]).then(function (q) { if (V.vale()) pintar(sb, u, cs, q[0].data || [], q[1].data || []); });
        });
      });
    }).catch(V.falla);
    function pintar(sb, u, cs, hs, ps) {
      var por = {}, id = {}; cs.forEach(function (c) { por[c.slug] = c; id[c.id] = c; });
      var xs = hs.map(function (h) { var k = h.clave.split(':'), c = por[k[1]]; return c && ICON[c.tipo] && (k[0] === 'contenido' || k[0] === 'descarga') ? { f: h.visto_at, q: k[0] === 'descarga' ? 'descargaste' : 'visitaste', c: c, clave: h.clave } : null; })
        .concat(ps.map(function (p) { var c = id[p.contenido_id], he = (p.datos || {}).hechos || {}; return c && c.tipo === 'experiencia' && he.fin > 0 ? { f: new Date(he.fin).toISOString(), q: 'terminaste', c: c, id: p.contenido_id } : null; })).filter(Boolean).sort(function (a, b) { return a.f < b.f ? 1 : -1; });
      V.caja.innerHTML = '';
      if (!xs.length) return V.aviso('todavía no hay nada en tu recorrido. empieza con la primera pieza de icon que abras.');
      function anio(x) { return String(new Date(new Date(x.f).getTime() - 10800000).getUTCFullYear()); }
      var as = xs.map(anio).filter(function (a, i, l) { return l.indexOf(a) === i; }), l = el('ol', { 'class': 'in-lista ic-hist' }), s = el('select', { on: { change: ver } }, [el('option', { value: '', text: 'Todos' })].concat(as.map(function (a) { return el('option', { value: a, text: a }); })));
      function ver() { l.innerHTML = ''; xs.filter(function (x) { return !s.value || anio(x) === s.value; }).forEach(function (x) { l.appendChild(el('li', null, [el('a', { href: '/club/' + x.c.slug, text: x.c.titulo }), el('span', { text: x.q + ' · ' + ICON[x.c.tipo] + ' · ' + fecha(x.f) })])); }); }
      var est = el('p', { 'class': 'pn-ayuda', role: 'status' }), bo = el('button', { type: 'button', 'class': 'cu-link', text: 'borrar mi historial' });
      bo.addEventListener('click', function () {
        if (bo.dataset.ok !== '1') { bo.dataset.ok = '1'; bo.textContent = 'Tocá de nuevo para borrarlo para siempre'; est.textContent = 'se borran las visitas, las descargas anotadas y los resultados de tus experiencias. lo que guardaste en favoritos sigue igual.'; return; }
        bo.disabled = true; var cl = xs.filter(function (x) { return x.clave; }).map(function (x) { return x.clave; }), pr = xs.filter(function (x) { return x.id; }).map(function (x) { return x.id; });
        Promise.all([cl.length ? sb.from('historial_lectura').delete().eq('user_id', u.id).in('clave', cl) : {}, pr.length ? sb.from('progreso').delete().eq('user_id', u.id).in('contenido_id', pr) : {}]).then(function (r) {
          if (r[0].error || r[1].error) { bo.disabled = false; est.textContent = 'no se pudo borrar todo. probá de nuevo.'; return; }
          pr.forEach(function (i) { try { localStorage.removeItem('asb-progreso:' + u.id + ':' + i); } catch (e) {} }); V.aviso('listo, tu historial quedó borrado.');
        });
      });
      function csv(t) { t = String(t); if (/^[=+\-@]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; }
      [el('div', { 'class': 'e2-filtros' }, [el('label', null, ['año', s])]), l, el('div', { 'class': 'exh-acciones' }, [el('button', { type: 'button', 'class': 'exh-btn sec', text: 'exportar', on: { click: function () { H.bajar('icon-history.csv', '\ufefffecha,acción,espacio,título,dirección\r\n' + xs.map(function (x) { return [x.f.slice(0, 10), x.q, ICON[x.c.tipo], x.c.titulo, 'https://asiabysele.com.ar/club/' + x.c.slug].map(csv).join(','); }).join('\r\n'), 'text/csv'); } } }), bo]), est].forEach(function (k) { V.caja.appendChild(k); }); ver();
    }
  }
  window.__seleIcon = { entrada: entrada, estante: estante, dossier: dossier, informe: informe, historia: historia };
})();
