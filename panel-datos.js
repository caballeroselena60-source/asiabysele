/* panel-datos.js · estadísticas y registro de errores del panel (etapa 4). lo carga membresia.js y solo para la administradora.
   los datos llegan de admin_estadisticas y admin_errores: la base los entrega únicamente a la cuenta de administración */
(function () {
  'use strict';
  if (window.__selePanelDatos) return;
  var NIV = { 'public': 'Público', visitor: 'Visitor', insider: 'Insider', icon: 'Icon' };
  var MES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  function dia(s) { var p = String(s).split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
  function personas(n) { return n + (n === 1 ? ' persona' : ' personas'); }

  function iniciar(caja, sb, U) {
    var el = U.el, est = el('div'), err = el('div'); caja.appendChild(est); caja.appendChild(err);
    function titulo(t) { return el('h3', { 'class': 'exh-h3', text: t }); }
    function sub(t) { return el('h4', { 'class': 'exh-k pd-sub', text: t }); }
    function vacio(t) { return el('p', { 'class': 'cu-nota', text: t }); }
    function tabla(cab, filas) {
      return el('div', { 'class': 'mc-scroll', tabindex: '0', role: 'group', 'aria-label': cab[0] }, [el('table', { 'class': 'mc-tabla' }, [el('thead', null, [el('tr', null, cab.map(function (h) { return el('th', { scope: 'col', text: h }); }))]),
        el('tbody', null, filas.map(function (f) { return el('tr', null, f.map(function (c) { return el('td', null, [c && c.nodeType ? c : String(c)]); })); }))])]);
    }
    function nota(x) { return el('a', { href: '/club/' + x.slug, text: x.titulo }); }
    function falla(donde, t) { donde.innerHTML = ''; donde.appendChild(el('div', { 'class': 'exh-bloque' }, [titulo(t), vacio('no se pudo cargar. '), el('button', { type: 'button', 'class': 'cu-btn sec', text: 'volver a intentar', on: { click: cargar } })])); }
    function cargar() {
      sb.rpc('admin_estadisticas').then(function (r) {
        if (r.error || !r.data) return falla(est, 'estadísticas');
        var d = r.data, b = el('div', { 'class': 'exh-bloque' }, [titulo('estadísticas')]), meses = {};
        b.appendChild(sub('por revisar o por vencer'));
        b.appendChild(d.revisar.length ? tabla(['contenido', 'motivo'], d.revisar.map(function (x) { return [nota(x), x.estado === 'revision' ? 'Espera tu revisión' : 'Volver a revisar el ' + dia(x.vence)]; })) : vacio('nada pendiente en los próximos 30 días.'));
        b.appendChild(sub('más leídas por nivel'));
        b.appendChild(d.leidas.length ? tabla(['pieza', 'nivel', 'la leyeron'], d.leidas.map(function (x) { return [nota(x), NIV[x.nivel] || x.nivel, personas(x.personas)]; })) : vacio('todavía no hay lecturas de cuentas registradas.'));
        b.appendChild(sub('descargas'));
        b.appendChild(d.descargas.length ? tabla(['pieza', 'nivel', 'la descargaron'], d.descargas.map(function (x) { return [nota(x), NIV[x.nivel] || x.nivel, personas(x.personas)]; })) : vacio('todavía no hay descargas.'));
        b.appendChild(sub('miembros activos por mes'));
        d.activos.forEach(function (x) { (meses[x.mes] = meses[x.mes] || {})[x.nivel] = x.activos; });
        var ms = Object.keys(meses).sort().reverse();
        b.appendChild(ms.length ? tabla(['mes', 'visitor', 'insider', 'icon'], ms.map(function (m) { var p = m.split('-'); return [MES[+p[1] - 1] + ' ' + p[0]].concat([1, 2, 3].map(function (n) { return meses[m][n] || 0; })); })) : vacio('se empieza a contar desde hoy.'));
        b.appendChild(vacio('cuentan solo las personas con cuenta que abrieron algo del club. tus propias visitas no suman. las visitas anónimas están en Cloudflare.'));
        est.innerHTML = ''; est.appendChild(b);
      }, function () { falla(est, 'estadísticas'); });
      sb.rpc('admin_errores').then(function (r) {
        if (r.error || !r.data) return falla(err, 'errores de la web');
        var xs = r.data, b = el('div', { 'class': 'exh-bloque' }, [titulo('errores de la web')]);
        b.appendChild(vacio(xs.length ? 'fallas de los últimos 30 días. no guardan quién las tuvo. si una se repite, pasámela.' : 'sin fallas en los últimos 30 días.'));
        if (xs.length) b.appendChild(tabla(['falla', 'página', 'archivo', 'equipo', 'veces', 'última vez'], xs.map(function (x) { return [x.mensaje, x.ruta, x.archivo + (x.linea ? ':' + x.linea : ''), x.equipo, x.veces, U.fecha(x.ultima_at)]; })));
        err.innerHTML = ''; err.appendChild(b);
      }, function () { falla(err, 'errores de la web'); });
    }
    cargar();
  }
  window.__selePanelDatos = { iniciar: iniciar };
})();
