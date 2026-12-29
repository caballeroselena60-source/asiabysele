/* visitor.js · lo que suma la cuenta gratis
   - votación real: un voto por cuenta (lo garantiza la base) y resultados en totales. si no hay una votación abierta, queda el enlace de siempre
   - eventos cargados desde el panel: se suman al calendario y a experiences, y se pueden guardar
   - guardar artículos de las páginas de país
   si las tablas "eventos" o "votaciones" no existen en la base, este archivo no cambia nada. */
(function () {
  'use strict';
  if (window.__seleVisitor) return;
  window.__seleVisitor = true;
  var MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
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
  function cliente() { return window.__seleCuenta && window.__seleCuenta.cliente ? window.__seleCuenta.cliente() : Promise.reject(new Error('sin cuenta.js')); }
  function guardar(f) { return window.__seleGuardar ? window.__seleGuardar(f) : null; }

  /* ---------- eventos del panel ---------- */
  function dia(s) { var p = s.split('-'); return [+p[2], MES[p[1] - 1], p[0]]; }
  function cuando(e) {
    if (!e.desde) return e.fecha_texto || '';
    var a = dia(e.desde); if (!e.hasta || e.hasta === e.desde) return a.join(' ');
    var b = dia(e.hasta); return (a[2] !== b[2] ? a.join(' ') : a[1] !== b[1] ? a[0] + ' ' + a[1] : a[0]) + ' al ' + b.join(' ');
  }
  function hoyAr() { return new Date(Date.now() - 10800000).toISOString().slice(0, 10); }
  function eventos() {
    cliente().then(function (sb) { return sb.from('eventos').select('*').eq('publicado', true).order('desde', { ascending: true }).limit(80); }).then(function (r) {
      var h = hoyAr(), es = (r.error ? [] : r.data || []).filter(function (e) { return !e.desde || (e.hasta || e.desde) >= h; });
      if (!es.length) return;
      var d = window.SELE_DATOS;
      if (d && Array.isArray(d.calendar)) {
        d.calendar = es.map(function (e) { return { date: cuando(e), kind: /^(k-pop|k-drama|anime)$/.test(e.categoria) ? e.categoria : 'evento', name: e.titulo, what: (e.descripcion || '') + (e.lugar ? ' ' + e.lugar + '.' : ''), src: e.fuente, url: e.fuente_url, link: e.enlace || '', linkLabel: 'más info →' }; }).concat(d.calendar);
        try { __pedirDibujo(); } catch (x) {}
      }
      (function agenda(n) {
        var s = document.getElementById('experiences'), b = s && s.querySelector('.exh-bloque'); if (!b) { if (n < 40) setTimeout(function () { agenda(n + 1); }, 250); return; }
        s.insertBefore(el('div', { 'class': 'exh-bloque', 'data-agenda': true }, [el('h3', { 'class': 'exh-h3', text: 'agenda' }), el('ol', { 'class': 'exh-lista' }, es.map(function (e) {
          return el('li', null, [el('p', { 'class': 'exh-meta', text: cuando(e) + (e.lugar ? ' · ' + e.lugar : '') }), el('h4', { text: e.titulo }), e.descripcion ? el('p', { text: e.descripcion }) : null,
            el('p', { 'class': 'exh-fuente' }, ['fuente: ', el('a', { href: e.fuente_url, target: '_blank', rel: 'noopener', text: e.fuente })]),
            guardar({ tipo: 'evento', clave: 'evento:' + e.id, titulo: e.titulo.slice(0, 200), url: '/experiences', fecha_evento: e.desde || null })]);
        }))]), b);
      })(0);
    }).catch(function () {});
  }

  /* ---------- votación ---------- */
  var caja = null, dentro = false;
  function ubicar() {
    var v = document.getElementById('vota'); if (!caja || !v || caja.parentNode === v) return;
    Array.prototype.forEach.call(v.children, function (c, i) { if (i > 0) c.style.display = 'none'; });
    v.appendChild(caja);
  }
  function pintarVoto(v, mio, res, msj) {
    var total = res.reduce(function (a, r) { return a + r.votos; }, 0), votos = {}; res.forEach(function (r) { votos[r.opcion] = r.votos; });
    var cerrada = new Date(v.cierra_at) < new Date(), ver = mio != null || cerrada;
    caja.innerHTML = '';
    caja.appendChild(el('h3', { text: v.pregunta }));
    caja.appendChild(el('div', { 'class': 'vt-ops' }, v.opciones.map(function (o, i) {
      var n = votos[i] || 0, p = total ? Math.round(n / total * 100) : 0;
      if (ver) return el('div', { 'class': 'vt-op' + (mio === i ? ' mio' : '') }, [el('span', { text: o + (mio === i ? ' (tu voto)' : '') }), el('span', { text: p + '%' }), el('i', { style: 'width:' + p + '%', 'aria-hidden': 'true' })]);
      return el('button', { type: 'button', 'class': 'vt-op', text: o, on: { click: function () { votar(v, i); } } });
    })));
    caja.appendChild(el('p', { 'class': 'exh-nota', role: 'status', text: msj || (cerrada ? 'votación cerrada. ' : ver ? '' : dentro ? 'un voto por cuenta. no se puede cambiar. ' : 'para votar necesitás una cuenta gratis. ') + (ver ? total + (total === 1 ? ' voto.' : ' votos.') : 'cierra el ' + new Date(v.cierra_at).toLocaleDateString('es-AR', { day: 'numeric', month: 'long' }) + '.') }));
    if (!ver && !dentro) caja.appendChild(el('div', { 'class': 'exh-acciones' }, [el('a', { 'class': 'exh-btn', href: '/registro', text: 'crear cuenta gratis' }), el('a', { 'class': 'exh-btn sec', href: '/ingresar', text: 'ya tengo cuenta' })]));
    ubicar();
  }
  function votar(v, i) {
    if (!dentro) return pintarVoto(v, null, [], 'primero ingresá a tu cuenta gratis.');
    Array.prototype.forEach.call(caja.querySelectorAll('button'), function (b) { b.disabled = true; });
    cliente().then(function (sb) { return sb.from('votos').insert({ votacion_id: v.id, opcion: i }); }).then(function (r) {
      if (r.error && !/duplicate|unique/i.test(r.error.message || '')) return pintarVoto(v, null, [], 'no pudimos guardar tu voto. puede que la votación haya cerrado: recargá la página.');
      votacion();
    }, function () { pintarVoto(v, null, [], 'no hay conexión. probá de nuevo en un rato.'); });
  }
  function votacion() {
    cliente().then(function (sb) { return sb.auth.getSession().then(function (g) { dentro = !!(g.data && g.data.session); return sb; }); }).then(function (sb) {
      return sb.from('votaciones').select('*').eq('publicada', true).order('abre_at', { ascending: false }).limit(1).then(function (r) {
        var v = !r.error && (r.data || [])[0]; if (!v || !Array.isArray(v.opciones)) return;
        if (!caja) { caja = el('div', { 'class': 'vt' }); var raiz = document.getElementById('root'); if (raiz) new MutationObserver(ubicar).observe(raiz, { childList: true, subtree: true }); }
        return Promise.all([sb.rpc('votacion_resultados', { p_votacion: v.id }), dentro ? sb.from('votos').select('opcion').eq('votacion_id', v.id).maybeSingle() : { data: null }]).then(function (x) {
          pintarVoto(v, x[1].data ? x[1].data.opcion : null, x[0].data || []);
        });
      });
    }).catch(function () {});
  }

  /* ---------- guardar artículos ---------- */
  function articulo() {
    var a = document.querySelector('#articulo .ar-acc'); if (!a || a.querySelector('.mc-guardar') || !document.querySelector('#articulo .ar-txt')) return;
    var h = document.querySelector('#articulo h1'); if (!h || /ya no está/.test(h.textContent)) return;
    var b = guardar({ tipo: 'articulo', clave: ('articulo:' + location.pathname).slice(0, 200), titulo: h.textContent.trim().slice(0, 200), url: location.pathname }); if (b) a.appendChild(b);
  }
  window.addEventListener('sele:vista', function () { setTimeout(articulo, 0); setTimeout(ubicar, 0); });
  window.addEventListener('sele:perfil', votacion); // recién ingresó: mostrar su voto
  function listo() { if (!window.__seleCuenta || !window.__seleGuardar) { if ((listo.n = (listo.n || 0) + 1) < 60) setTimeout(listo, 150); return; } eventos(); votacion(); articulo(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', listo); else listo();
})();
