/* club-sala.js · the exhibition room (etapa 3). lo carga membresia.js al abrir una exposición que la persona puede ver.
   una pieza por vez, en sala oscura. recorrido guiado o libre (con plano), versión en texto, comparar dos piezas, marcar lo visitado y libreta de notas.
   datos (contenidos_cuerpo.datos): salas [{id,titulo,texto}], piezas [{id,sala,titulo,autor,fecha,institucion,tecnica,texto,pregunta,img}], biblio [renglones].
   lo visitado y las notas van a la tabla "progreso", con el mismo mecanismo que las guías. necesita club-lector.js */
(function () {
  'use strict';
  if (window.__seleSala) return;
  function sala(caja, sb, uid, c, b, U) {
    var el = U.el, L = window.__seleLector, d = b.datos, p = L.progreso(sb, uid, c.id), F = L.fotos(caja, sb);
    var salas = d.salas.filter(function (s) { return s && s.titulo; }), piezas = [], pasos = [];
    salas.forEach(function (s) {
      var ps = (d.piezas || []).filter(function (x) { return x && x.sala === s.id && x.titulo; }); if (!ps.length) return;
      pasos.push({ id: 'sala-' + s.id, sala: s, cuantas: ps.length }); ps.forEach(function (x) { piezas.push(x); pasos.push({ id: x.id, sala: s, pieza: x, n: piezas.length }); });
    });
    pasos.push({ id: 'fin', fin: 1 });
    var parr = L.crearParrafos(el), actual = -1, marcas = {};
    function lugar(id) { for (var i = 0; i < pasos.length; i++) if (pasos[i].id === id) return i; return -1; }
    function ficha(x) { return el('dl', { 'class': 'sa-ficha' }, [['autoría', x.autor], ['fecha', x.fecha], ['técnica', x.tecnica], ['institución', x.institucion], ['licencia de la imagen', x.img && x.img.licencia]].filter(function (k) { return k[1]; }).map(function (k) { return el('div', null, [el('dt', { text: k[0] }), el('dd', { text: k[1] })]); })); }

    /* ---------- entrada ---------- */
    var retomar = el('p', { 'class': 'lg-retomar', hidden: true }), donde = el('p', { 'class': 'rv-donde', role: 'status' });
    var bTexto = el('button', { type: 'button', 'class': 'exh-btn sec', text: 'versión en texto', 'aria-pressed': 'false', on: { click: function () { var si = texto.hidden; texto.hidden = !si; cuarto.hidden = true; bTexto.setAttribute('aria-pressed', String(si)); if (si && !texto.children.length) pintarTexto(); if (si) irA(texto); } } });
    var intro = el('div', { 'class': 'sa-intro' }, parr(b.cuerpo).concat([el('p', { 'class': 'pn-ayuda', text: salas.length + (salas.length === 1 ? ' sala y ' : ' salas y ') + piezas.length + ' piezas' }), retomar,
      el('div', { 'class': 'exh-acciones' }, [el('button', { type: 'button', 'class': 'exh-btn', text: 'recorrido guiado', on: { click: function () { plano.open = false; ir(0, true); } } }), el('button', { type: 'button', 'class': 'exh-btn sec', text: 'recorrido libre', on: { click: function () { abrir(); plano.open = true; irA(cuarto); plano.querySelector('summary').focus({ preventScroll: true }); if (actual < 0) ir(0); } } }), bTexto])]));

    /* ---------- la sala ---------- */
    var plano = el('details', { 'class': 'sa-plano' }, [el('summary', { text: 'plano' }), el('ol', null, pasos.filter(function (x) { return x.cuantas; }).map(function (x) {
      return el('li', null, [boton(x, x.sala.titulo), el('ol', null, pasos.filter(function (y) { return y.pieza && y.sala === x.sala; }).map(function (y) { return el('li', null, [boton(y, y.n + '. ' + y.pieza.titulo)]); }))]);
    }))]);
    function boton(x, t) { var bt = marcas[x.id] = el('button', { type: 'button' }, [el('span', { text: t }), x.pieza ? el('small') : null]); bt.addEventListener('click', function () { ir(lugar(x.id), true); }); return bt; }
    var ant = el('button', { type: 'button', 'class': 'rv-paso', text: '← Anterior', on: { click: function () { ir(actual - 1, true); } } }), sig = el('button', { type: 'button', 'class': 'rv-paso', text: 'siguiente →', on: { click: function () { ir(actual + 1, true); } } });
    var muro = el('div', { 'class': 'sa-muro', tabindex: '-1', role: 'group', 'aria-label': 'sala' });
    var cuarto = el('div', { 'class': 'sa-cuarto', hidden: true }, [el('div', { 'class': 'sa-barra' }, [ant, donde, sig]), plano, muro]), texto = el('div', { 'class': 'sa-texto', hidden: true });
    function abrir() { cuarto.hidden = false; texto.hidden = true; bTexto.setAttribute('aria-pressed', 'false'); }
    function irA(n) { if (n.getBoundingClientRect().top < 0 || n.getBoundingClientRect().top > window.innerHeight * 0.5) n.scrollIntoView({ block: 'start' }); }
    function ir(i, conFoco) {
      if (i < 0 || i >= pasos.length) return; actual = i; abrir();
      var x = pasos[i]; muro.innerHTML = ''; muro.className = 'sa-muro' + (x.pieza ? ' con-pieza' : '');
      (x.fin ? final() : x.pieza ? obra(x) : portal(x)).forEach(function (k) { if (k) muro.appendChild(k); });
      donde.textContent = x.fin ? 'fin del recorrido' : x.pieza ? 'pieza ' + x.n + ' de ' + piezas.length : 'sala ' + (salas.indexOf(x.sala) + 1) + ' de ' + salas.length;
      ant.disabled = !i; sig.disabled = i === pasos.length - 1;
      if (x.pieza && !p.hecho('pieza:' + x.id)) p.marcar('pieza:' + x.id, true);
      if (conFoco) p.ir(x.id);
      pintarMarcas();
      if (conFoco) { if (document.activeElement !== ant && document.activeElement !== sig || document.activeElement.disabled) muro.focus({ preventScroll: true }); irA(cuarto); }
    }
    function pintarMarcas() { pasos.forEach(function (x) { var m = marcas[x.id]; if (!m) return; if (pasos[actual] === x) m.setAttribute('aria-current', 'true'); else m.removeAttribute('aria-current'); if (x.pieza) m.lastChild.textContent = p.hecho('pieza:' + x.id) ? 'vista' : ''; }); }
    function portal(x) { return [el('h3', { text: x.sala.titulo })].concat(parr(x.sala.texto), [el('p', { 'class': 'pn-ayuda', text: x.cuantas + (x.cuantas === 1 ? ' pieza' : ' piezas') })]); }
    function obra(x) {
      var z = x.pieza, lado = el('div', { 'class': 'sa-lado' }, [el('h3', { text: z.titulo }), ficha(z)].concat(parr(z.texto)));
      if (z.pregunta) {
        var ta = el('textarea', { maxlength: '600', rows: '3' }); ta.value = p.nota('pieza:' + z.id);
        ta.addEventListener('input', function () { p.escribir('pieza:' + z.id, ta.value); });
        lado.appendChild(el('label', { 'class': 'sa-nota' }, [el('span', { text: z.pregunta }), ta]));
      }
      if (piezas.length > 1) {
        var s = el('select', { 'aria-label': 'comparar con otra pieza' }, [el('option', { value: '', text: 'Comparar con…' })].concat(piezas.filter(function (y) { return y !== z; }).map(function (y) { return el('option', { value: y.id, text: y.titulo }); })));
        s.addEventListener('change', function () { var o = piezas.filter(function (y) { return y.id === s.value; })[0]; if (o) comparar(z, o, s); }); lado.appendChild(s);
      }
      return [z.img ? F.foto(z.img) : null, lado];
    }
    function comparar(a, o, s) {
      var dl = el('dialog', { 'class': 'rv-dialogo sa-dos', 'aria-label': 'comparar dos piezas' }, [el('button', { type: 'button', 'class': 'exh-btn sec', text: 'cerrar', on: { click: function () { dl.close(); } } }), el('div', null, [a, o].map(function (z) { return el('section', null, [z.img ? F.foto(z.img) : null, el('h3', { text: z.titulo }), ficha(z)]); }))]);
      dl.addEventListener('close', function () { dl.remove(); s.value = ''; s.focus(); }); caja.appendChild(dl); dl.showModal();
    }
    function biblio() { return (Array.isArray(d.biblio) ? d.biblio : []).length ? [el('h4', { text: 'bibliografía' }), el('ul', { 'class': 'rv-creditos' }, d.biblio.map(function (t) { return el('li', null, parr(t)); }))] : []; }
    function notas() { return piezas.filter(function (z) { return z.pregunta && p.nota('pieza:' + z.id).trim(); }); }
    function final() {
      var ns = notas(), v = piezas.filter(function (z) { return p.hecho('pieza:' + z.id); }).length;
      return [el('h3', { text: v === piezas.length ? 'viste toda la muestra' : 'viste ' + v + ' de ' + piezas.length + ' piezas' })].concat(ns.length ? [el('h4', { text: 'tu libreta' }), el('dl', { 'class': 'sa-ficha' }, ns.map(function (z) { return el('div', null, [el('dt', { text: z.titulo }), el('dd', { text: p.nota('pieza:' + z.id) })]); })),
        el('button', { type: 'button', 'class': 'exh-btn sec', text: 'descargar la libreta', on: { click: function () { L.bajarTexto(c.slug + '-notas.txt', c.titulo + '\n\n' + ns.map(function (z) { return z.titulo + '\n' + z.pregunta + '\n' + p.nota('pieza:' + z.id); }).join('\n\n')); } } })] : [], biblio());
    }

    /* ---------- versión en texto: la muestra entera, con la descripción de cada imagen ---------- */
    function pintarTexto() {
      salas.forEach(function (s) {
        var ps = piezas.filter(function (x) { return x.sala === s.id; }); if (!ps.length) return;
        texto.appendChild(el('section', null, [el('h3', { text: s.titulo })].concat(parr(s.texto), ps.map(function (z) { return el('article', null, [el('h4', { text: z.titulo }), ficha(z), z.img && z.img.alt ? el('p', null, [el('strong', { text: 'imagen: ' }), z.img.alt]) : null].concat(parr(z.texto))); }))));
      });
      biblio().forEach(function (k) { texto.appendChild(k); });
    }
    caja.className = 'sa'; caja.innerHTML = ''; [intro, cuarto, texto].forEach(function (k) { caja.appendChild(k); });
    function tecla(e) {
      if (!document.contains(caja)) return document.removeEventListener('keydown', tecla);
      if (cuarto.hidden || caja.offsetParent === null || caja.querySelector('dialog[open]') || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.key === 'ArrowRight') ir(actual + 1, true); else if (e.key === 'ArrowLeft') ir(actual - 1, true); else return; e.preventDefault();
    }
    document.addEventListener('keydown', tecla);
    p.abrir().then(function () { var j = lugar(p.cap()); if (j > 0 && !pasos[j].fin) { retomar.hidden = false; retomar.appendChild(document.createTextNode('quedaste en ')); retomar.appendChild(el('button', { type: 'button', 'class': 'cu-link', text: pasos[j].pieza ? pasos[j].pieza.titulo : pasos[j].sala.titulo, on: { click: function () { ir(j, true); } } })); } pintarMarcas(); });
    window.addEventListener('pagehide', p.ya); document.addEventListener('visibilitychange', function () { if (document.hidden) p.ya(); });
  }
  window.__seleSala = { sala: sala };
})();
