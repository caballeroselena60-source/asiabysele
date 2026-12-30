/* club-experiencia.js · vip experiences (etapa 3). un paso por pantalla, sin puntos ni premios; se puede salir y retomar.
   datos: finalidad, instrucciones, minutos, campos [3 nombres], opciones [{id,titulo,c1,c2,c3,fuente,url,img}],
   pasos [{id,tipo:'leer'|'elegir'|'comparar'|'ordenar'|'escribir',titulo,texto,cantidad}], cierres [{cuando:id de opción,texto}].
   lo elegido y lo escrito va a la tabla "progreso". necesita club-lector.js */
(function () {
  'use strict';
  if (window.__seleExperiencia) return;
  function experiencia(caja, sb, uid, c, b, U) {
    var el = U.el, L = window.__seleLector, d = b.datos, p = L.progreso(sb, uid, c.id), parr = L.crearParrafos(el), F = L.fotos(caja, sb);
    var ops = d.opciones.filter(function (o) { return o && o.titulo; }), pasos = d.pasos.filter(function (x) { return x && x.tipo; }), campos = (d.campos || []).map(function (n, i) { return [n, 'c' + (i + 1)]; }).filter(function (k) { return k[0]; });
    var st, actual = -1, hoja = el('div', { 'class': 'ex-hoja', tabindex: '-1', role: 'group' }), donde = el('p', { 'class': 'rv-donde', role: 'status' }), falta = el('p', { 'class': 'pn-ayuda', role: 'status' });
    function leer() { try { st = JSON.parse(p.nota('estado')) || {}; } catch (e) { st = {}; } st.sel = (st.sel || []).filter(function (id) { return op(id); }); st.txt = st.txt || {}; }
    function guardar() { p.escribir('estado', JSON.stringify(st)); }
    function op(id) { return ops.filter(function (o) { return o.id === id; })[0]; }
    function elegidas() { return st.sel.map(op); }
    function fuente(o) { return /^https:\/\//.test(o.url || '') ? el('p', { 'class': 'exh-fuente' }, ['fuente: ', el('a', { href: o.url, target: '_blank', rel: 'noopener', text: o.fuente || 'ver' })]) : null; }
    function datos(o) { return el('dl', { 'class': 'sa-ficha' }, campos.filter(function (k) { return o[k[1]]; }).map(function (k) { return el('div', null, [el('dt', { text: k[0] }), el('dd', { text: o[k[1]] })]); })); }
    // la foto es opcional: sin foto, la ficha queda como antes
    function imagen(o) { return o.img ? F.foto(o.img) : null; }
    function tope() { var x = pasos.filter(function (y) { return y.tipo === 'elegir'; })[0]; return x ? Math.max(1, +x.cantidad || 3) : 0; }

    var PASO = {
      leer: function () { return []; },
      elegir: function () {
        return [el('ul', { 'class': 'ex-ops' }, ops.map(function (o) {
          var ch = el('input', { type: 'checkbox' }); ch.checked = st.sel.indexOf(o.id) >= 0;
          ch.addEventListener('change', function () { if (ch.checked) { if (st.sel.length >= tope()) { ch.checked = false; falta.textContent = 'ya elegiste ' + tope() + '. sacá una para cambiarla.'; return; } st.sel.push(o.id); } else st.sel = st.sel.filter(function (i) { return i !== o.id; }); guardar(); estado(); });
          return el('li', null, [el('label', null, [ch, el('b', { text: o.titulo })]), imagen(o), datos(o), fuente(o)]);
        }))];
      },
      comparar: function () {
        var t = el('div'), s = [0, 1].map(function (n) { var v = (st.par || [])[n] || (elegidas()[n] || ops[n] || ops[0]).id, x = el('select', { 'aria-label': n ? 'segunda' : 'primera', on: { change: ver } }, ops.map(function (o) { return el('option', { value: o.id, text: o.titulo, selected: o.id === v || null }); })); return x; });
        function ver() { st.par = [s[0].value, s[1].value]; guardar(); var A = op(s[0].value), B = op(s[1].value); t.innerHTML = ''; t.appendChild(el('table', { 'class': 'lg-tabla' }, [el('thead', null, [el('tr', null, ['dato', A.titulo, B.titulo].map(function (h) { return el('th', { scope: 'col', text: h }); }))]), el('tbody', null, (A.img || B.img ? [el('tr', { 'class': 'ex-fotos' }, [el('th', { scope: 'row', text: 'foto' }), el('td', { 'data-t': A.titulo }, [imagen(A) || 'sin foto']), el('td', { 'data-t': B.titulo }, [imagen(B) || 'sin foto'])])] : []).concat(campos.map(function (k) { return el('tr', null, [el('th', { scope: 'row', text: k[0] }), el('td', { 'data-t': A.titulo, text: A[k[1]] || 'sin dato' }), el('td', { 'data-t': B.titulo, text: B[k[1]] || 'sin dato' })]); })))])); }
        ver(); return [el('div', { 'class': 'ex-par' }, s), t];
      },
      ordenar: function () {
        var l = el('ol', { 'class': 'ex-orden' });
        function pintar(foco) {
          l.innerHTML = ''; elegidas().forEach(function (o, i) {
            function mov(n, t) { return el('button', { type: 'button', 'class': 'cu-link', 'data-m': o.id + n, text: t, disabled: i + n < 0 || i + n >= st.sel.length || null, 'aria-label': t + ' ' + o.titulo, on: { click: function () { st.sel.splice(i, 1); st.sel.splice(i + n, 0, o.id); guardar(); pintar(o.id + n); } } }); }
            l.appendChild(el('li', null, [el('b', { text: o.titulo }), el('span', null, [mov(-1, 'subir'), mov(1, 'bajar')])]));
          });
          if (foco) { var f = l.querySelector('[data-m="' + foco + '"]'); if (f && f.disabled) f = f.parentNode.querySelector('button:not(:disabled)'); if (f) f.focus(); }
        }
        pintar(); return [l];
      },
      escribir: function () { return elegidas().map(function (o) { var ta = el('textarea', { rows: '3', maxlength: '600' }); ta.value = st.txt[o.id] || ''; ta.addEventListener('input', function () { st.txt[o.id] = ta.value; guardar(); estado(); }); return el('label', { 'class': 'sa-nota' }, [el('span', { text: o.titulo }), ta]); }); }
    };
    function listo(x) {
      if (x.tipo === 'elegir') return st.sel.length === tope() ? '' : 'elegí ' + tope() + '. llevás ' + st.sel.length + '.';
      if (x.tipo === 'escribir') return elegidas().every(function (o) { return (st.txt[o.id] || '').trim(); }) ? '' : 'escribí al menos una frase en cada una.';
      return '';
    }
    var ant = el('button', { type: 'button', 'class': 'rv-paso', text: '← Anterior', on: { click: function () { ir(actual - 1); } } }), sig = el('button', { type: 'button', 'class': 'exh-btn', text: 'siguiente', on: { click: function () { var f = pasos[actual] && listo(pasos[actual]); if (f) { falta.textContent = f; return; } ir(actual + 1); } } });
    function estado() { var x = pasos[actual]; falta.textContent = x ? listo(x) : ''; }
    function ir(i, quieto) {
      // un paso no se saltea: si algo de antes quedó sin completar, se vuelve ahí
      for (var k = 0; k < i && k < pasos.length; k++) if (listo(pasos[k])) { i = k; break; }
      actual = i; hoja.innerHTML = ''; var x = pasos[i];
      (i < 0 ? inicio() : x ? [el('h3', { text: x.titulo || '' })].concat(parr(x.texto), PASO[x.tipo] ? PASO[x.tipo]() : []) : final()).forEach(function (n) { if (n) hoja.appendChild(n); });
      donde.textContent = i < 0 ? '' : x ? 'paso ' + (i + 1) + ' de ' + pasos.length : 'tu resultado';
      ant.hidden = i < 0; sig.hidden = i >= pasos.length; sig.textContent = i < 0 ? 'Empezar' : i === pasos.length - 1 ? 'Ver mi resultado' : 'Siguiente'; estado();
      if (quieto) return;
      p.ir(x ? x.id : i < 0 ? 'inicio' : 'fin'); if (!x && i >= 0 && !p.hecho('fin')) p.marcar('fin', true);
      hoja.focus({ preventScroll: true }); if (caja.getBoundingClientRect().top < 0) caja.scrollIntoView({ block: 'start' });
    }
    function inicio() { return parr(b.cuerpo).concat([el('dl', { 'class': 'sa-ficha' }, [['para qué sirve', d.finalidad], ['cómo se hace', d.instrucciones], ['duración', d.minutos ? 'unos ' + d.minutos + ' minutos. podés salir y seguir después' : '']].filter(function (k) { return k[1]; }).map(function (k) { return el('div', null, [el('dt', { text: k[0] }), el('dd', { text: k[1] })]); }))]); }
    function cierre() { return (d.cierres || []).filter(function (x) { return x.cuando === st.sel[0] && x.texto; })[0]; }
    function final() {
      var ci = cierre(), es = elegidas(), rei = el('button', { type: 'button', 'class': 'cu-link', text: 'empezar de nuevo' });
      rei.addEventListener('click', function () { if (rei.dataset.ok !== '1') { rei.dataset.ok = '1'; rei.textContent = 'Tocá de nuevo para borrar este resultado'; return; } st = { sel: [], txt: {} }; guardar(); p.marcar('fin', false); ir(-1); });
      var tx = c.titulo + '\n\n' + es.map(function (o, i) { return (i + 1) + '. ' + o.titulo + '\n' + campos.map(function (k) { return o[k[1]] ? k[0] + ': ' + o[k[1]] + '\n' : ''; }).join('') + (st.txt[o.id] ? 'mi motivo: ' + st.txt[o.id] + '\n' : '') + (o.url ? 'fuente: ' + (o.fuente || '') + ' ' + o.url : ''); }).join('\n\n') + (ci ? '\n\n' + ci.texto : '');
      return [el('h3', { text: 'tu selección' })].concat(ci ? parr(ci.texto) : [], [el('ol', { 'class': 'ex-final' }, es.map(function (o) { return el('li', null, [el('h4', { text: o.titulo }), imagen(o), st.txt[o.id] ? el('p', { 'class': 'ex-motivo', 'data-crudo': '1', text: st.txt[o.id] }) : null, datos(o), fuente(o)]); })),
        el('div', { 'class': 'exh-acciones' }, [el('button', { type: 'button', 'class': 'exh-btn', text: 'descargar mi resultado', on: { click: function () { L.bajarTexto(c.slug + '.txt', tx); } } }), el('button', { type: 'button', 'class': 'exh-btn sec', text: 'imprimir', on: { click: function () { window.print(); } } }), rei])]);
    }
    leer(); caja.className = 'ex'; caja.innerHTML = '';
    [el('div', { 'class': 'ex-barra' }, [donde, el('a', { href: '/vip-experiences', text: 'Salir y seguir después' })]), hoja, falta, el('div', { 'class': 'exh-acciones ex-nav' }, [ant, sig])].forEach(function (k) { caja.appendChild(k); }); ir(-1, true);
    p.abrir().then(function () { leer(); var id = p.cap(), i = id === 'fin' && p.hecho('fin') ? pasos.length : pasos.map(function (x) { return x.id; }).indexOf(id); if (i > 0) ir(i, true); });
    window.addEventListener('pagehide', p.ya); document.addEventListener('visibilitychange', function () { if (document.hidden) p.ya(); });
  }
  window.__seleExperiencia = { experiencia: experiencia };
})();
