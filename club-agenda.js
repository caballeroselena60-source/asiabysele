/* club-agenda.js · insider calendar (etapa 2). usa los eventos que se cargan en el panel (tabla "eventos") y los guardados de cada cuenta.
   cualquiera ve y, con cuenta, guarda. insider suma: filtrar por sus intereses y pasar eventos a su calendario con aviso.
   la hora se carga en hora de argentina (utc-3, sin horario de verano) y viaja en utc: cada teléfono la muestra en su zona */
(function () {
  'use strict';
  if (window.__seleAgenda) return;
  var P = { kr: 'corea del sur', jp: 'japón', cn: 'china', ar: 'argentina' }, MIN = 20;
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  // qué intereses del perfil corresponden a cada categoría de evento
  var GUSTA = { 'k-pop': ['k-pop'], 'j-pop': ['j-pop'], 'c-pop': ['c-pop'], 'k-drama': ['dramas'], anime: ['anime'], moda: ['moda', 'tiendas'], beauty: ['beauty', 'skincare'], evento: ['eventos'], muestra: ['eventos'], feria: ['eventos', 'tiendas'] };
  function hoy() { return new Date(Date.now() - 10800000).toISOString().slice(0, 10); }
  function dos(n) { return (n < 10 ? '0' : '') + n; }
  function dia(s) { var p = s.split('-'); return +p[2] + ' de ' + MESES[p[1] - 1] + ' de ' + p[0]; }
  function hora(e) { return e.hora ? e.hora.slice(0, 5) : ''; }
  function cuando(e) { return !e.desde ? e.fecha_texto || '' : (e.hasta && e.hasta !== e.desde ? 'del ' + dia(e.desde) + ' al ' + dia(e.hasta) : dia(e.desde)) + (hora(e) ? ', ' + hora(e) + ' h de argentina' : ''); }
  function masDias(s, n) { return new Date(Date.parse(s + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10); }

  /* ---------- archivo .ics ---------- */
  function utc(d) { return d.toISOString().replace(/[-:]|\.\d{3}/g, ''); }
  function inicio(e) { return new Date(e.desde + 'T' + hora(e) + ':00-03:00'); }
  function txt(t) { return String(t || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  // cada renglón del formato puede medir hasta 75 bytes: los largos se cortan y siguen en el siguiente
  function doblar(l) { var r = '', n = 0; Array.from(l).forEach(function (ch) { var b = new Blob([ch]).size; if (n + b > 73) { r += '\r\n '; n = 1; } r += ch; n += b; }); return r; }
  function ics(es) {
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Asia by Sele//Insider Calendar//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    es.forEach(function (e) {
      L.push('BEGIN:VEVENT', 'UID:' + e.id + '@asiabysele.com.ar', 'DTSTAMP:' + utc(new Date()));
      if (hora(e)) { var a = inicio(e); L.push('DTSTART:' + utc(a), 'DTEND:' + utc(new Date(a.getTime() + 7200000))); }
      else L.push('DTSTART;VALUE=DATE:' + e.desde.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + masDias(e.hasta || e.desde, 1).replace(/-/g, ''));
      L.push('SUMMARY:' + txt(e.titulo), 'DESCRIPTION:' + txt(detalle(e)));
      if (e.lugar) L.push('LOCATION:' + txt(e.lugar)); if (e.enlace || e.fuente_url) L.push('URL:' + (e.enlace || e.fuente_url));
      // con hora: avisos un día y dos horas antes. sin hora (día completo): el día anterior a las 9
      (hora(e) ? ['-P1D', '-PT2H'] : ['-PT15H']).forEach(function (t) { L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + txt(e.titulo), 'TRIGGER:' + t, 'END:VALARM'); });
      L.push('END:VEVENT');
    });
    L.push('END:VCALENDAR'); return L.map(doblar).join('\r\n') + '\r\n';
  }
  function detalle(e) { return [e.descripcion, e.fuente ? 'Fuente: ' + e.fuente + (e.fuente_url ? ' ' + e.fuente_url : '') : '', 'Confirmá la fecha en la fuente antes de ir.'].filter(Boolean).join('\n'); }
  function google(e) {
    var f = hora(e) ? utc(inicio(e)) + '/' + utc(new Date(inicio(e).getTime() + 7200000)) : e.desde.replace(/-/g, '') + '/' + masDias(e.hasta || e.desde, 1).replace(/-/g, '');
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(e.titulo) + '&dates=' + f + '&details=' + encodeURIComponent(detalle(e)) + (e.lugar ? '&location=' + encodeURIComponent(e.lugar) : '');
  }

  function pintar(H) {
    var el = H.el, s = H.seccion('insider-calendar', 'insider calendar'); if (!s) return;
    var mi = s.__turno = (s.__turno || 0) + 1; s.innerHTML = '';
    s.appendChild(H.cab('18', 'insider calendar', 'insider calendar', 'lanzamientos, aperturas y eventos de corea, japón, china y argentina, cada uno con su fuente. guardá los que te interesan y armá tu agenda.'));
    var caja = s.appendChild(el('div', { 'class': 'ag' }, [el('p', { 'class': 'exh-vacio', text: 'cargando…' })]));
    H.cliente().then(function (sb) {
      return sb.auth.getSession().then(function (g) {
        var u = g.data && g.data.session && g.data.session.user;
        return Promise.all([sb.from('eventos').select('*').eq('publicado', true).order('desde', { ascending: true }).limit(500), u ? sb.from('favoritos').select('clave').eq('tipo', 'evento').eq('user_id', u.id) : { data: [] }, u ? sb.from('perfil_miembro').select('intereses,paises').eq('user_id', u.id).maybeSingle() : { data: null }, u ? sb.rpc('nivel_usuario') : { data: 0 }]).then(function (r) {
          if (mi !== s.__turno) return; if (r[0].error) throw r[0].error;
          var h = hoy(), es = (r[0].data || []).filter(function (e) { return !e.desde || (e.hasta || e.desde) >= h; });
          if (es.length < MIN) { caja.innerHTML = ''; caja.appendChild(el('p', { 'class': 'exh-vacio', text: 'próximamente. este espacio abre con sus primeros 20 eventos. mientras tanto, el calendario público está en events.' })); caja.appendChild(el('div', { 'class': 'exh-acciones' }, [el('a', { 'class': 'exh-btn sec', href: '/eventos', text: 'ir al calendario público' })])); return; }
          armar(H, caja, sb, es, u, r[1].data || [], r[2].data || {}, +r[3].data >= 2);
        });
      });
    }).catch(function () { if (mi !== s.__turno) return; caja.innerHTML = ''; caja.appendChild(el('p', { 'class': 'exh-vacio', text: 'no pudimos cargar el calendario. revisá tu conexión.' })); });
  }
  function armar(H, caja, sb, es, u, favs, perfil, insider) {
    var el = H.el, mios = {}, val = {}, vista = 'lista', mes = hoy().slice(0, 7), elegido = null, res = el('div'), est = el('p', { 'class': 'pn-ayuda', role: 'status' });
    favs.forEach(function (f) { mios[f.clave] = 1; }); function guardado(e) { return !!mios['evento:' + e.id]; }
    function leGusta(e) { var i = perfil.intereses || [], ps = perfil.paises || []; return (GUSTA[e.categoria] || []).some(function (x) { return i.indexOf(x) >= 0; }) || (e.pais && ps.indexOf(e.pais) >= 0); }
    var conGustos = (perfil.intereses || []).length + (perfil.paises || []).length > 0;
    function selector(n, k, f) { var op = es.map(f).filter(function (v, i, l) { return v && l.indexOf(v) === i; }).sort(); if (op.length < 2) return null; var s = el('select', { on: { change: function () { val[k] = s.value; dibujar(); } } }, [el('option', { value: '', text: 'todos' })].concat(op.map(function (v) { return el('option', { value: v, text: v }); }))); return el('label', null, [n, s]); }
    var ver = el('select', { on: { change: function () { val.ver = ver.value; dibujar(); } } }, [['', 'todo'], ['guardados', 'lo que guardé']].concat(insider && conGustos ? [['gustos', 'mis intereses']] : []).map(function (o) { return el('option', { value: o[0], text: o[1] }); }));
    var modo = el('div', { 'class': 'mc-periodo', role: 'group', 'aria-label': 'vista' }, ['lista', 'mes'].map(function (v) { return el('button', { type: 'button', text: v, 'aria-pressed': String(v === vista), on: { click: function () { vista = v; Array.prototype.forEach.call(modo.children, function (b, i) { b.setAttribute('aria-pressed', String(['lista', 'mes'][i] === v)); }); dibujar(); } } }); }));
    var todo = insider ? el('button', { type: 'button', 'class': 'exh-btn sec', text: 'pasar mi agenda al calendario', on: { click: function () { var g = es.filter(function (e) { return guardado(e) && e.desde; }); if (!g.length) { est.textContent = 'todavía no guardaste eventos con fecha.'; return; } bajar(g, 'mi-agenda'); } } }) : null;
    function bajar(l, n) { var a = el('a', { href: URL.createObjectURL(new Blob([ics(l)], { type: 'text/calendar;charset=utf-8' })), download: n + '.ics' }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000); est.textContent = 'abrí el archivo que se descargó para sumar ' + (l.length === 1 ? 'el evento' : l.length + ' eventos') + ' a tu calendario, con aviso.'; }
    function filtrados() { return es.filter(function (e) { return (!val.pais || P[e.pais] === val.pais) && (!val.cat || e.categoria === val.cat) && (val.ver !== 'guardados' || guardado(e)) && (val.ver !== 'gustos' || leGusta(e)); }); }
    function item(e) {
      var b = el('button', { type: 'button', 'class': 'cu-link', 'aria-pressed': String(guardado(e)), text: guardado(e) ? 'guardado ✓ quitar' : 'guardar ♡' });
      b.addEventListener('click', function () {
        if (!u) { est.textContent = 'para guardar necesitás una cuenta gratis.'; b.replaceWith(el('a', { href: '/registro', text: 'crear cuenta gratis' })); return; }
        var k = 'evento:' + e.id, si = guardado(e); b.disabled = true;
        (si ? sb.from('favoritos').delete().eq('user_id', u.id).eq('tipo', 'evento').eq('clave', k) : sb.from('favoritos').insert({ user_id: u.id, tipo: 'evento', clave: k, titulo: e.titulo.slice(0, 200), url: '/insider-calendar', fecha_evento: e.desde || null })).then(function (r) {
          b.disabled = false; if (r.error && !/duplicate|unique/i.test(r.error.message || '')) { est.textContent = 'no se pudo guardar. probá de nuevo.'; return; }
          if (si) delete mios[k]; else mios[k] = 1; b.textContent = si ? 'guardar ♡' : 'guardado ✓ quitar'; b.setAttribute('aria-pressed', String(!si)); if (val.ver === 'guardados') dibujar();
        });
      });
      return el('li', null, [el('p', { 'class': 'exh-meta', text: [cuando(e), e.categoria, P[e.pais], e.lugar].filter(Boolean).join(' · ') }), el('h4', { text: e.titulo }), e.descripcion ? el('p', { text: e.descripcion }) : null,
        el('p', { 'class': 'exh-fuente' }, ['fuente: ', el('a', { href: e.fuente_url, target: '_blank', rel: 'noopener', text: e.fuente }), e.enlace ? ' · ' : null, e.enlace ? el('a', { href: e.enlace, target: '_blank', rel: 'noopener', text: 'más información' }) : null]),
        el('div', { 'class': 'mc-fila ag-acc' }, [b, insider && e.desde ? el('a', { href: google(e), target: '_blank', rel: 'noopener', text: 'google calendar' }) : null, insider && e.desde ? el('button', { type: 'button', 'class': 'cu-link', text: 'iphone u otro calendario', on: { click: function () { bajar([e], 'evento-asia-by-sele'); } } }) : null])]);
    }
    function lista(l, vacio) { return l.length ? el('ol', { 'class': 'exh-lista' }, l.map(item)) : el('p', { 'class': 'exh-vacio', text: vacio }); }
    function dibujar() {
      var l = filtrados(); res.innerHTML = '';
      if (vista === 'lista') return res.appendChild(lista(l, val.ver === 'guardados' ? 'todavía no guardaste eventos.' : 'no hay eventos con ese filtro.'));
      var a = +mes.slice(0, 4), m = +mes.slice(5), n = new Date(Date.UTC(a, m, 0)).getUTCDate(), pri = (new Date(Date.UTC(a, m - 1, 1)).getUTCDay() + 6) % 7, celdas = [], i;
      function mover(k) { var d = new Date(Date.UTC(a, m - 1 + k, 1)); mes = d.toISOString().slice(0, 7); elegido = null; dibujar(); }
      function del(d) { return l.filter(function (e) { return e.desde && e.desde <= d && (e.hasta || e.desde) >= d; }); }
      for (i = 0; i < pri; i++) celdas.push(el('td'));
      for (i = 1; i <= n; i++) (function (d) { var t = del(d), nn = +d.slice(8); celdas.push(el('td', { 'class': d === hoy() ? 'hoy' : null }, [t.length ? el('button', { type: 'button', 'aria-pressed': String(elegido === d), 'aria-label': nn + ' de ' + MESES[m - 1] + ', ' + t.length + (t.length === 1 ? ' evento' : ' eventos'), on: { click: function () { elegido = d; dibujar(); } } }, [el('b', { text: String(nn) }), el('span', { 'class': 'ag-n', text: String(t.length) })].concat(t.slice(0, 2).map(function (e) { return el('span', { 'class': 'ag-t', text: e.titulo }); }))) : el('span', { text: String(nn) })])); })(mes + '-' + dos(i));
      while (celdas.length % 7) celdas.push(el('td'));
      var fs = []; for (i = 0; i < celdas.length; i += 7) fs.push(el('tr', null, celdas.slice(i, i + 7)));
      res.appendChild(el('div', { 'class': 'ag-cab' }, [el('button', { type: 'button', 'class': 'rv-paso', 'aria-label': 'mes anterior', text: '←', disabled: mes <= hoy().slice(0, 7) || null, on: { click: function () { mover(-1); } } }), el('h3', { text: MESES[m - 1] + ' ' + a }), el('button', { type: 'button', 'class': 'rv-paso', 'aria-label': 'mes siguiente', text: '→', on: { click: function () { mover(1); } } })]));
      res.appendChild(el('table', { 'class': 'ag-mes' }, [el('thead', null, [el('tr', null, ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'].map(function (d) { return el('th', { scope: 'col' }, [el('abbr', { title: d, text: d.slice(0, 2) })]); }))]), el('tbody', null, fs)]));
      var sinDia = l.filter(function (e) { return !e.desde; });
      if (elegido) { res.appendChild(el('h3', { text: dia(elegido) })); res.appendChild(lista(del(elegido), 'no hay eventos ese día.')); }
      if (sinDia.length) { res.appendChild(el('h3', { text: 'sin día confirmado' })); res.appendChild(lista(sinDia, '')); }
    }
    caja.innerHTML = ''; [modo, el('div', { 'class': 'e2-filtros' }, [el('label', null, ['ver', ver]), selector('país', 'pais', function (e) { return P[e.pais]; }), selector('categoría', 'cat', function (e) { return e.categoria; })]),
      insider && !conGustos ? el('p', { 'class': 'pn-ayuda' }, ['para filtrar por tus intereses, ', el('a', { href: '/perfil', text: 'elegilos en tu perfil' }), '.']) : null, !insider ? el('p', { 'class': 'pn-ayuda', text: 'con insider sumás el filtro por tus intereses y pasás los eventos al calendario del celular, con aviso.' }) : null, todo ? el('div', { 'class': 'exh-acciones' }, [todo]) : null, est, res].forEach(function (k) { if (k) caja.appendChild(k); });
    dibujar();
  }
  window.__seleAgenda = { pintar: pintar, ics: ics, google: google };
})();
