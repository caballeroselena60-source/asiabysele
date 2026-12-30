/* panel-icon.js · editores de los espacios de icon dentro del panel (etapa 3). lo carga panel.js, y solo entra quien administra.
   exposición (salas y piezas), dossier, informe (afirmaciones y repaso), experiencia (opciones, pasos y resultados) y diseño de una icon edition.
   K son las piezas que comparte panel.js: campo, grupo, sel, tilde, filaOrden, filaGal, leerImg, galOk, cambio, numerar… */
(function () {
  'use strict';
  if (window.__selePanelIcon) return;
  window.__selePanelIcon = function (K) {
    var el = K.el, campo = K.campo, g = K.g, t = K.t, d0 = K.d0, https = K.https, dudas = {};
    function area(n, v, max) { return el('textarea', { name: n, maxlength: max || null }, [v || '']); }
    function inp(n, v, max, at) { return el('input', Object.assign({ name: n, value: v == null ? '' : v, maxlength: max || null }, at || {})); }
    function renglones(n) { return g(n).split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
    /* una lista ordenable. campos: [clave, nombre, tipo, ayuda, máximo]; tipo: 'texto' | 'largo' | [[valor, nombre]…] | función que arma las opciones */
    function lista(etiqueta, desde, boton, campos, op) {
      op = op || {}; var cont = el('div', { 'class': 'pn-filas' }); K.listas.push([cont, etiqueta + ' ', desde]);
      function opciones(s, ops, v) { s.innerHTML = ''; ops.forEach(function (o) { s.appendChild(el('option', { value: o[0], text: o[1], selected: o[0] === v || null })); }); }
      function poner(x) {
        x = x || {}; var f = K.filaOrden(x);
        campos.forEach(function (k) {
          var n, v = x[k[0]] == null ? '' : String(x[k[0]]);
          if (k[2] === 'largo') n = el('textarea', { 'data-k': k[0], maxlength: k[4] || null }, [v]);
          else if (k[2] === 'texto') n = el('input', { 'data-k': k[0], value: v, maxlength: k[4] || '200' });
          else { n = el('select', { 'data-k': k[0] }); if (typeof k[2] === 'function') { n.__ops = k[2]; n.setAttribute('data-v', v); } opciones(n, typeof k[2] === 'function' ? k[2]() : k[2], v); }
          var c = campo(k[1], n, k[3]); c.setAttribute('data-c', k[0]); f.appendChild(c);
        });
        if (op.img) {
          var im = el('div', { 'class': 'pn-filas' }), mas = el('button', { type: 'button', 'class': 'cu-btn sec', text: 'agregar imagen', on: { click: function () { K.filaGal({}, im); mas.hidden = true; K.cambio(); } } });
          im.addEventListener('quitada', function () { mas.hidden = false; }); f.appendChild(im); f.appendChild(mas); if (x.img) { K.filaGal(x.img, im); mas.hidden = true; }
        }
        if (op.ver) { var ver = function () { op.ver(f, function (n) { return f.querySelector('[data-k="' + n + '"]').value; }); }; f.addEventListener('change', ver); ver(); }
        cont.appendChild(f); K.numerar();
      }
      function leer() {
        return Array.prototype.map.call(cont.children, function (f) {
          var o = { id: f.getAttribute('data-id') }; campos.forEach(function (k) { var c = f.querySelector('[data-c="' + k[0] + '"]'); if (!c.hidden) o[k[0]] = c.querySelector('[data-k]').value.trim(); });
          var i = f.querySelector('.pn-img'); if (i) o.img = K.leerImg(i); return o;
        }).filter(function (o) { return o.img || campos.some(function (k) { return (k[2] === 'texto' || k[2] === 'largo') && o[k[0]]; }); });
      }
      // las opciones que dependen de otra lista (la sala de una pieza) se actualizan sin perder lo elegido
      function refrescar() { Array.prototype.forEach.call(cont.querySelectorAll('select'), function (s) { if (!s.__ops) return; var ops = s.__ops(), v = s.value || s.getAttribute('data-v'), firma = JSON.stringify(ops); if (s.__firma === firma) return; s.__firma = firma; opciones(s, ops, v); s.setAttribute('data-v', s.value || v); }); }
      var bt = el('button', { type: 'button', 'class': 'cu-btn sec', text: boton, on: { click: function () { poner(op.nuevo ? op.nuevo() : {}); K.cambio(); cont.lastChild.querySelector('input,select,textarea').focus(); } } });
      return { nodos: [cont, bt], cont: cont, poner: poner, leer: leer, refrescar: refrescar };
    }
    function llenar(l, xs) { (Array.isArray(xs) ? xs : []).forEach(function (x) { l.poner(x); }); }
    function ayuda(x) { return el('p', { 'class': 'pn-ayuda', text: x }); }

    /* exposición */
    var salas = lista('sala', 1, 'agregar sala', [['titulo', 'nombre de la sala', 'texto', '', 120], ['texto', 'texto de sala', 'largo', 'separá los párrafos con una línea en blanco.']]);
    var piezas = lista('pieza', 1, 'agregar pieza', [['sala', 'sala', function () { return [['', 'elegí una']].concat(salas.leer().map(function (s, i) { return [s.id, (i + 1) + '. ' + (s.titulo || 'sin nombre')]; })); }], ['titulo', 'título de la pieza', 'texto'], ['autor', 'autoría', 'texto', 'si no se conoce, escribí «autoría desconocida».'], ['fecha', 'fecha o época', 'texto'], ['tecnica', 'técnica y materiales (opcional)', 'texto'], ['institucion', 'institución que la conserva', 'texto'], ['texto', 'texto de la pieza', 'largo'], ['pregunta', 'pregunta de observación (opcional)', 'texto', 'quien visita puede responderla en su libreta. no lleva puntaje.', 300]], { img: 1 });
    /* informe */
    var CONF = [['', 'elegí una'], ['alta', 'alta'], ['media', 'media'], ['baja', 'baja']];
    var afir = lista('afirmación', 1, 'agregar afirmación', [['tipo', 'tipo', [['hecho', 'hecho: se comprueba con una fuente'], ['interpretacion', 'interpretación: cómo lo leés'], ['prediccion', 'predicción: qué puede pasar']]], ['area', 'área', [['moda', 'moda'], ['belleza', 'belleza'], ['cultura', 'cultura']]], ['texto', 'texto', 'largo'], ['fuente', 'fuente', 'texto'], ['url', 'enlace de la fuente', 'texto', 'empieza con https.', 500], ['confianza', 'grado de confianza', CONF], ['desmiente', 'qué la desmentiría', 'largo', 'un hecho concreto que mostraría que la predicción estaba equivocada.']],
      { ver: function (f, v) { [['fuente', 'hecho'], ['url', 'hecho'], ['confianza', 'prediccion'], ['desmiente', 'prediccion']].forEach(function (k) { f.querySelector('[data-c="' + k[0] + '"]').hidden = v('tipo') !== k[1]; }); } });
    var repaso = lista('predicción anterior', 1, 'agregar al repaso', [['texto', 'qué dijimos', 'largo'], ['resultado', 'resultado', [['acertada', 'se cumplió'], ['errada', 'no se cumplió'], ['abierta', 'todavía no se sabe']]], ['porque', 'por qué', 'largo']]);
    /* experiencia */
    function comp(i) { return g('ex_c' + i) || 'dato ' + i; }
    var ops = lista('opción', 1, 'agregar opción', [['titulo', 'nombre', 'texto'], ['c1', 'primer dato', 'largo', '', 400], ['c2', 'segundo dato', 'largo', '', 400], ['c3', 'tercer dato', 'largo', '', 400], ['fuente', 'fuente', 'texto'], ['url', 'enlace de la fuente', 'texto', 'empieza con https.', 500]], { img: true });
    var pasos = lista('paso', 1, 'agregar paso', [['tipo', 'qué se hace', [['leer', 'leer'], ['elegir', 'elegir entre las opciones'], ['comparar', 'comparar dos opciones'], ['ordenar', 'ordenar lo elegido'], ['escribir', 'escribir el motivo de cada elección']]], ['titulo', 'título', 'texto', '', 120], ['texto', 'indicación', 'largo'], ['cantidad', 'cuántas se eligen', ['1', '2', '3', '4', '5', '6', '7', '8'].map(function (n) { return [n, n]; })]],
      { nuevo: function () { return { cantidad: '3' }; }, ver: function (f, v) { f.querySelector('[data-c="cantidad"]').hidden = v('tipo') !== 'elegir'; } });
    var cierres = lista('resultado', 1, 'agregar resultado posible', [['cuando', 'si en primer lugar quedó', function () { return [['', 'elegí una']].concat(ops.leer().filter(function (o) { return o.titulo; }).map(function (o) { return [o.id, o.titulo]; })); }], ['texto', 'texto del resultado', 'largo']]);

    var arte = Object.assign({ fondo: '#F3F0E8', tinta: '#252323', acento: '#75002D', composicion: 'clasica' }, d0.arte), dos = d0.dossier || {};
    function luz(h) { var c = [1, 3, 5].map(function (i) { var v = parseInt(h.substr(i, 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
    function contraste(a, b) { var x = luz(a), y = luz(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
    function color(n, txt) { return campo(txt, el('input', { type: 'color', name: 'ar_' + n, value: arte[n].toLowerCase() })); }

    var nodos = {
      exposicion: [K.grupo('salas', [ayuda('el texto de arriba es la presentación curatorial. acá van las salas, en el orden del recorrido.')].concat(salas.nodos)), K.grupo('piezas', [ayuda('cada pieza va en una sala y lleva su imagen con autor, licencia y enlace al original.')].concat(piezas.nodos)), K.grupo('bibliografía', [campo('libros y artículos', area('ex_biblio', (d0.biblio || []).join('\n')), 'uno por renglón. para un enlace: [título](https://…).')])],
      coleccion: [K.grupo('dossier', [campo('número', inp('do_numero', dos.numero, 20), 'ej: 01'), campo('versión', inp('do_version', dos.version, 20), 'ej: 1.0. si corregís el archivo, subí la versión.'), campo('fecha de esta versión', inp('do_fecha', dos.fecha, 40), 'ej: marzo 2027'), campo('índice', area('do_indice', (dos.indice || []).join('\n')), 'un tema por renglón. es público: ayuda a decidir si interesa.'), ayuda('las páginas de muestra van en la galería y el archivo completo en «archivos para descargar».')])],
      informe: [K.grupo('afirmaciones', [ayuda('una por bloque. un hecho exige fuente; una predicción, grado de confianza y qué la desmentiría.')].concat(afir.nodos)), K.grupo('repaso del informe anterior', repaso.nodos.concat([K.tilde('fj_primero', d0.primero, 'es el primer informe: todavía no hay nada que repasar')]))],
      experiencia: [K.grupo('la experiencia', [campo('para qué sirve', area('ex_finalidad', d0.finalidad, 400)), campo('cómo se hace', area('ex_instrucciones', d0.instrucciones, 600)), campo('duración en minutos', inp('ex_minutos', d0.minutos, null, { type: 'number', min: '1', max: '120' }))]),
        K.grupo('opciones', [ayuda('lo que se compara y se elige. los tres datos se llaman igual en todas. la foto es opcional y lleva autor, licencia y enlace al original.'), campo('nombre del primer dato', inp('ex_c1', (d0.campos || [])[0] || (d0.campos ? '' : 'idea'), 40)), campo('nombre del segundo dato', inp('ex_c2', (d0.campos || [])[1] || (d0.campos ? '' : 'técnica'), 40)), campo('nombre del tercer dato', inp('ex_c3', (d0.campos || [])[2] || (d0.campos ? '' : 'origen'), 40))].concat(ops.nodos)),
        K.grupo('pasos', [ayuda('una pantalla por paso, en este orden. ordenar y escribir usan lo que se eligió antes.')].concat(pasos.nodos)), K.grupo('resultados posibles', [ayuda('opcional. un texto distinto según lo que quede en primer lugar.')].concat(cierres.nodos)), K.grupo('prueba', [ayuda('guardá el borrador y recorrela desde «ver en la web» o su dirección, antes de publicar.'), K.tilde('ex_probada', d0.probada, 'la probaron 5 personas de principio a fin y el resultado les sirvió')])],
      edicion_icon: [K.grupo('diseño de este número', [ayuda('cambia solo esta edición. el panel avisa si el texto no se lee bien.'), color('fondo', 'fondo'), color('tinta', 'texto'), color('acento', 'títulos'), campo('composición', K.sel('ar_composicion', [['clasica', 'clásica'], ['centrada', 'centrada'], ['amplia', 'amplia: títulos muy grandes']], arte.composicion))])]
    };
    var datos = {
      exposicion: function () { return { salas: salas.leer(), piezas: piezas.leer(), biblio: renglones('ex_biblio') }; },
      coleccion: function () { return { dossier: { numero: g('do_numero'), version: g('do_version'), fecha: g('do_fecha'), indice: renglones('do_indice') } }; },
      informe: function () { return { afirmaciones: afir.leer(), repaso: repaso.leer(), primero: t('fj_primero') }; },
      experiencia: function () { return { finalidad: g('ex_finalidad'), instrucciones: g('ex_instrucciones'), minutos: g('ex_minutos'), campos: [g('ex_c1'), g('ex_c2'), g('ex_c3')], opciones: ops.leer(), pasos: pasos.leer(), cierres: cierres.leer(), probada: t('ex_probada') }; },
      edicion_icon: function () { return { arte: { fondo: g('ar_fondo'), tinta: g('ar_tinta'), acento: g('ar_acento'), composicion: g('ar_composicion') } }; }
    };
    var reglas = {
      exposicion: function (r) {
        var x = datos.exposicion();
        r.push(['3 salas o más, con nombre y texto', x.salas.length >= 3 && x.salas.every(function (s) { return s.titulo && s.texto; })]); r.push(['12 piezas o más', x.piezas.length >= 12]);
        r.push(['cada pieza con sala, título, autoría, fecha, institución y texto', x.piezas.length > 0 && x.piezas.every(function (p) { return p.sala && p.titulo && p.autor && p.fecha && p.institucion && p.texto; })]); r.push(['ninguna sala vacía', x.salas.length > 0 && x.salas.every(function (s) { return x.piezas.some(function (p) { return p.sala === s.id; }); })]);
        r.push(['cada pieza con su imagen y atribución completa', x.piezas.length > 0 && x.piezas.every(function (p) { return p.img && K.galOk(p.img); })]); r.push(['bibliografía', x.biblio.length > 0]);
      },
      coleccion: function (r, k) { var x = datos.coleccion().dossier; r.push(['número, versión y fecha', !!(x.numero && x.version && x.fecha)]); r.push(['índice de 3 temas o más', x.indice.length >= 3]); r.push(['al menos una página de muestra en la galería', k.galeria > 0]); r.push(['el archivo del dossier para descargar', k.descargas > 0]); },
      informe: function (r) {
        var x = datos.informe(), a = x.afirmaciones, de = function (n) { return a.filter(function (y) { return y.tipo === n; }); };
        r.push(['al menos un hecho, una interpretación y una predicción', !!(de('hecho').length && de('interpretacion').length && de('prediccion').length)]); r.push(['cada afirmación con su texto', a.length > 0 && a.every(function (y) { return y.texto; })]);
        r.push(['cada hecho con su fuente y enlace', de('hecho').every(function (y) { return y.fuente && https(y.url); })]); r.push(['cada predicción con confianza y qué la desmentiría', de('prediccion').every(function (y) { return y.confianza && y.desmiente; })]);
        r.push(['repaso del informe anterior', x.primero || x.repaso.length > 0 && x.repaso.every(function (y) { return y.texto && y.porque; })]);
      },
      experiencia: function (r) {
        var x = datos.experiencia(), el1 = x.pasos.map(function (p) { return p.tipo; }).indexOf('elegir'), usan = x.pasos.map(function (p, i) { return /^(ordenar|escribir)$/.test(p.tipo) ? i : 99; });
        r.push(['para qué sirve, cómo se hace y duración', !!(x.finalidad && x.instrucciones && +x.minutos > 0)]); r.push(['cada opción con nombre, sus datos y una fuente con enlace', x.opciones.length > 1 && x.opciones.every(function (o) { return o.titulo && o.fuente && https(o.url) && x.campos.every(function (n, i) { return !n || o['c' + (i + 1)]; }); })]);
        if (x.opciones.some(function (o) { return o.img; })) r.push(['cada foto con su atribución completa', x.opciones.every(function (o) { return !o.img || K.galOk(o.img); })]);
        r.push(['un solo paso de elegir, antes de ordenar o escribir', x.pasos.filter(function (p) { return p.tipo === 'elegir'; }).length === 1 && usan.every(function (i) { return i > el1; })]); r.push(['más opciones que las que se eligen', el1 >= 0 && x.opciones.length > +x.pasos[el1].cantidad]);
        r.push(['cada paso con título', x.pasos.length > 0 && x.pasos.every(function (p) { return p.titulo; })]); if (x.cierres.length) r.push(['cada resultado con su opción y su texto', x.cierres.every(function (c) { return c.cuando && c.texto; })]); r.push(['probada por 5 personas', x.probada]);
      },
      edicion_icon: function (r, k) { var a = datos.edicion_icon().arte; r.push(['el texto y los títulos se leen bien sobre el fondo', contraste(a.fondo, a.tinta) >= 4.5 && contraste(a.fondo, a.acento) >= 4.5]); r.push(['número de la edición', k.numero]); r.push(['la versión de colección para descargar', k.descargas > 0]); }
    };
    function refrescar() {
      piezas.refrescar(); cierres.refrescar();
      Array.prototype.forEach.call(ops.cont.children, function (f) { [1, 2, 3].forEach(function (i) { var l = f.querySelector('[data-c="c' + i + '"]'); l.firstChild.textContent = K.may(comp(i)); l.hidden = !g('ex_c' + i); }); });
    }
    return {
      nodos: Object.keys(nodos).map(function (k) { var n = el('div', { 'data-g': 'icon-' + k }, nodos[k]); return n; }), tipos: Object.keys(nodos),
      iniciar: function () { llenar(salas, d0.salas); llenar(piezas, d0.piezas); llenar(afir, d0.afirmaciones); llenar(repaso, d0.repaso); llenar(ops, d0.opciones); llenar(pasos, d0.pasos); llenar(cierres, d0.cierres); refrescar(); },
      refrescar: refrescar, datos: function (tipo) { return datos[tipo] ? datos[tipo]() : {}; }, faltan: function (tipo, r, k) { if (reglas[tipo]) reglas[tipo](r, k); },
      imagenes: function (tipo) { return (tipo === 'experiencia' ? ops.leer() : tipo === 'exposicion' ? piezas.leer() : piezas.leer().concat(ops.leer())).map(function (x) { return x.img; }).filter(Boolean); }
    };
  };
})();
