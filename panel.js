/* panel.js · editor de contenidos del panel (/admin)
   lo carga membresia.js solo cuando entra la administradora: el resto de las visitas no lo descarga.
   - ficha, acceso, imagen principal con su atribución, galería, archivos para descargar y fuentes
   - lista "antes de publicar" con las mismas reglas que exige la base (validar_contenido); quien decide es la base
   - las imágenes públicas van a "editorial"; los archivos para miembros van a "exclusivo/<dirección>/" (privado) */
(function () {
  'use strict';
  if (window.__selePanel) return;
  var U, el, aviso;
  var TIPOS = [
    ['articulo', 'artículo editorial'], ['nota_breve', 'nota breve (puede ir sin foto)'], ['fashion_archive', 'fashion archive'], ['designer_spotlight', 'designer spotlight'],
    ['beauty_finder', 'beauty finder'], ['shopping_guide', 'shopping guide'], ['edicion', 'the asian edit · edición'], ['idol_closet', 'idol closet · ficha'], ['moodboard', 'moodboard studio'],
    ['beauty_library', 'beauty library · ficha'], ['guia', 'insider guide'], ['exposicion', 'exhibition room · exposición'], ['coleccion', "collector's archive · dossier"], ['novedad', 'novedad']
  ];
  var SECCIONES = [['editorial', 'editorial'], ['archivo', 'fashion archive'], ['beauty', 'beauty'], ['entretenimiento', 'entertainment'], ['experiencias', 'experiences'], ['corea', 'corea del sur'], ['japon', 'japón'], ['china', 'china'], ['argentina', 'argentina'], ['comunidad', 'comunidad']];
  var PAISES = [['', 'sin país'], ['kr', 'corea del sur'], ['jp', 'japón'], ['cn', 'china'], ['ar', 'argentina']];
  var NIVELES = [['public', 'todo el mundo'], ['visitor', 'visitor (cuenta gratis)'], ['insider', 'insider'], ['icon', 'icon']];
  var TIPOS_NUEVOS = [['informe', 'forecast journal · informe'], ['experiencia', 'vip experiences · experiencia'], ['edicion_icon', 'icon editions · edición']]; // necesitan la actualización 03 de la base
  var ESTADOS = [['borrador', 'borrador'], ['revision', 'en revisión'], ['programado', 'programado'], ['publicado', 'publicado'], ['archivado', 'archivado']];
  // cada espacio muestra solo lo que usa. "ficha" son los datos cortos que se ven arriba del texto
  var USA = {
    articulo: { galeria: 1 }, nota_breve: {}, novedad: {}, fashion_archive: { galeria: 1, ficha: ['prenda o pieza', 'época o temporada', 'colección o archivo'] },
    designer_spotlight: { galeria: 1, ficha: ['nombre', 'ciudad', 'desde', 'sitio oficial'] }, beauty_finder: { ficha: ['producto', 'marca', 'para qué se usa, según la marca', 'dónde se consigue'] },
    shopping_guide: { galeria: 1, ficha: ['dónde comprar', 'envío a argentina', 'precio de referencia y fecha'] }, edicion: { paginas: 1, ficha: ['número', 'tema'] },
    idol_closet: { galeria: 1, closet: 1 }, moodboard: { galeria: 1, moodboard: 1, ficha: ['materiales'] },
    beauty_library: { beauty: 1 }, guia: { galeria: 1, descargas: 1, capitulos: 1 }, exposicion: { ficha: ['curaduría', 'desde', 'hasta'] },
    coleccion: { galeria: 1, descargas: 1 }, informe: { descargas: 1, ficha: ['período'] }, experiencia: {}, edicion_icon: { paginas: 1, descargas: 1, ficha: ['número', 'tema'] }
  };
  var LICENCIAS = ['dominio público', 'CC0 1.0', 'CC BY 4.0', 'CC BY-SA 4.0', 'autorización por escrito de quien la hizo', 'foto propia', 'kit de prensa oficial, uso editorial'];
  var MB = 1048576, IMG = /^image\/(jpeg|png|webp|avif)$/;

  function nombre(lista, v) { var x = lista.filter(function (o) { return o[0] === v; })[0]; return x ? x[1] : v || ''; }
  function aSlug(t, max) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, max || 90).replace(/^-+|-+$/g, ''); }
  function https(u) { return /^https:\/\/\S+$/.test(u || ''); }
  function sel(n, ops, v) { return el('select', { name: n }, ops.map(function (o) { return el('option', { value: o[0], text: o[1], selected: o[0] === (v || '') || null }); })); }
  function may(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function campo(txt, nodo, ayuda) { return el('label', null, [may(txt), nodo, ayuda ? el('span', { 'class': 'pn-ayuda', text: may(ayuda) }) : null]); }
  function grupo(titulo, kids) { return el('fieldset', { 'class': 'pn-grupo' }, [el('legend', { text: may(titulo) })].concat(kids)); }
  function tilde(n, on, txt) { return el('label', { 'class': 'pn-tilde' }, [el('input', { type: 'checkbox', name: n, checked: on || null }), el('span', { text: may(txt) })]); }
  function error(m) {
    m = m || '';
    if (/duplicate|unique/i.test(m)) return 'ya existe un contenido con esa dirección. cambiá la dirección y volvé a guardar.';
    if (/row-level|policy|permission/i.test(m)) return 'tu sesión no tiene permiso de administración. cerrá sesión y volvé a entrar.';
    if (/fetch|network/i.test(m)) return 'no hay conexión. lo que escribiste sigue acá: probá de nuevo en un rato.';
    return m;
  }

  function iniciar(caja, sb, util) {
    U = util; el = U.el; aviso = U.aviso;
    // si la base ya tiene los estados (actualización 03), el editor suma revisión, programación, historial y ficha. si no, funciona como antes
    // con la actualización 05, las fichas (idol closet y beauty library) pueden publicarse sin foto, siempre con fuentes
    var nuevo = false, sinFoto = false, lugar = el('div'); caja.appendChild(lugar);
    Promise.all([sb.from('contenidos').select('estado').limit(1), sb.from('eventos').select('hora').limit(1), window.__selePanelIcon ? 0 : new Promise(function (ok, mal) { var j = document.createElement('script'); j.src = '/panel-icon.js?v=20261231c'; j.onload = ok; j.onerror = mal; document.head.appendChild(j); })]).then(function (r) { nuevo = !r[0].error; sinFoto = nuevo && !r[1].error; caja = lugar; montar(); }, function () { lugar.appendChild(el('p', { 'class': 'exh-vacio', text: 'no pudimos cargar el editor completo. revisá tu conexión y recargá la página.' })); });
    function montar() {
    var tipos = nuevo ? TIPOS.concat(TIPOS_NUEVOS) : TIPOS;
    var filtros = { tipo: '', estado: '' }, todos = [], vencidas = {}, temasUsados = [];
    var lista = el('div'), form = el('form', { 'class': 'mc-form pn-form', novalidate: true });
    var fTipo = sel('ftipo', [['', 'todos los espacios']].concat(tipos), ''), fEstado = sel('festado', [['', 'todos los estados']].concat(nuevo ? ESTADOS : [ESTADOS[3], ESTADOS[0]]), '');
    fTipo.addEventListener('change', function () { filtros.tipo = fTipo.value; pintarLista(); });
    fEstado.addEventListener('change', function () { filtros.estado = fEstado.value; pintarLista(); });
    fTipo.setAttribute('aria-label', 'filtrar por espacio'); fEstado.setAttribute('aria-label', 'filtrar por estado');
    caja.appendChild(el('div', { 'class': 'mc-fila pn-filtros' }, [fTipo, fEstado, el('button', { type: 'button', 'class': 'cu-btn', text: 'crear contenido', on: { click: function () { if (!seguir()) return; armar({}, {}); irAlForm(); } } })]));
    caja.appendChild(lista); caja.appendChild(form);

    var sucio = false, aviso2 = 0;
    // si hay cambios sin guardar, el primer toque avisa y el segundo sigue
    function seguir() {
      if (!sucio || Date.now() - aviso2 < 8000) { sucio = false; return true; }
      aviso2 = Date.now(); aviso(form, 'error', 'tenés cambios sin guardar. guardalos, o tocá de nuevo para descartarlos.'); irAlForm(true); return false;
    }
    function irAlForm(fin) { form.scrollIntoView({ block: fin ? 'end' : 'start' }); }
    window.addEventListener('beforeunload', function (e) { if (sucio) { e.preventDefault(); e.returnValue = ''; } });

    function cargar() {
      return sb.from('contenidos').select('id,slug,titulo,tipo,seccion,nivel_acceso,publicado,publicado_at,estado_visual,revision_editorial,actualizado_at' + (nuevo ? ',estado' : '')).order('actualizado_at', { ascending: false }).then(function (r) {
        if (r.error) { lista.innerHTML = ''; lista.appendChild(el('p', { 'class': 'exh-vacio', text: 'no pudimos cargar los contenidos. recargá la página.' })); return; }
        todos = r.data || []; pintarLista();
        // contenidos con la fecha de revisión cumplida, y los temas ya usados para no duplicarlos
        if (nuevo && todos.length) sb.from('contenidos_cuerpo').select('contenido_id,temas:datos->temas,revisar:datos->>revisar').limit(1000).then(function (q) {
          var hoy = new Date(Date.now() - 10800000).toISOString().slice(0, 10); vencidas = {};
          (q.data || []).forEach(function (x) { if (x.revisar && x.revisar < hoy) vencidas[x.contenido_id] = 1; (x.temas || []).forEach(function (t2) { if (temasUsados.indexOf(t2) < 0) temasUsados.push(t2); }); }); temasUsados.sort(); verTemas(); pintarLista();
        });
      });
    }
    function verTemas() { var p = form.querySelector('.pn-temas'); if (p) p.textContent = temasUsados.length ? 'temas que ya usaste: ' + temasUsados.join(', ') + '.' : ''; }
    function estadoDe(c) { return c.publicado ? (new Date(c.publicado_at) > new Date() ? 'programado' : 'publicado') : c.estado || 'borrador'; }
    function pintarLista() {
      lista.innerHTML = '';
      var cs = todos.filter(function (c) { return (!filtros.tipo || c.tipo === filtros.tipo) && (!filtros.estado || filtros.estado === estadoDe(c)); });
      if (!cs.length) { lista.appendChild(el('p', { 'class': 'exh-vacio', text: todos.length ? 'no hay contenidos con ese filtro.' : 'todavía no hay contenidos. completá el formulario para crear el primero.' })); return; }
      lista.appendChild(el('div', { 'class': 'mc-scroll' }, [el('table', { 'class': 'mc-tabla' }, [el('thead', null, [el('tr', null, ['título', 'espacio', 'nivel', 'estado', 'imagen', ''].map(function (h) { return el('th', { text: h }); }))]),
        el('tbody', null, cs.map(function (c) {
          return el('tr', null, [el('td', { text: c.titulo }), el('td', { text: nombre(tipos, c.tipo) }), el('td', { text: c.nivel_acceso }), el('td', { text: nombre(ESTADOS, estadoDe(c)) + (estadoDe(c) === 'programado' ? ' para el ' + hora(c.publicado_at) : '') + (vencidas[c.id] ? ' · toca revisar los datos' : '') }),
            el('td', { text: c.estado_visual === 'sin_imagen_nota_breve' ? 'nota breve' : c.estado_visual === 'sin_imagen_ficha' ? 'ficha sin foto' : c.estado_visual === 'pendiente' ? 'pendiente' : c.revision_editorial ? 'revisada' : 'sin revisar' }),
            el('td', null, [el('button', { type: 'button', 'class': 'cu-link', text: 'editar', 'aria-label': 'editar ' + c.titulo, on: { click: function () { if (seguir()) editar(c.id); } } }), ' ', el('a', { 'class': 'cu-link', style: 'margin-left:14px', href: '/club/' + c.slug, target: '_blank', rel: 'noopener', text: 'ver', 'aria-label': 'ver ' + c.titulo + ' en una pestaña nueva' })])]);
        }))])]));
    }
    function editar(id) {
      Promise.all([sb.from('contenidos').select('*').eq('id', id).maybeSingle(), sb.from('contenidos_cuerpo').select('*').eq('contenido_id', id).maybeSingle()]).then(function (r) {
        // si no se pudo leer el texto, no se abre: guardarlo vacío borraría lo que había
        if (r[0].error || r[1].error || !r[0].data) return aviso(caja, 'error', 'no pudimos abrir ese contenido. probá de nuevo.');
        armar(r[0].data, r[1].data || {}); irAlForm();
      });
    }

    // sube un archivo y devuelve su ruta. nombre al azar: nunca pisa otro archivo
    function subir(bucket, carpeta, f) {
      var p = f.name.split('.'), ext = p.length > 1 ? aSlug(p.pop(), 8) : '', azar = (window.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2)).slice(0, 13);
      var ruta = carpeta + '/' + azar + '-' + (aSlug(p.join('.'), 60) || 'archivo') + (ext ? '.' + ext : '');
      return sb.storage.from(bucket).upload(ruta, f, { contentType: f.type || 'application/octet-stream', cacheControl: '31536000' }).then(function (r) { if (r.error) throw r.error; return ruta; });
    }
    function botonSubir(txt, accept, alElegir) {
      var inp = el('input', { type: 'file', accept: accept, 'class': 'pn-file', 'aria-label': txt }), est = el('span', { 'class': 'pn-ayuda', role: 'status' });
      inp.addEventListener('change', function () {
        var f = inp.files && inp.files[0]; if (!f) return;
        inp.disabled = true; est.textContent = 'subiendo ' + f.name + '…';
        Promise.resolve().then(function () { return alElegir(f); }).then(function (m) { est.textContent = m || 'subido ✓'; }, function (e) { est.textContent = 'no se pudo subir: ' + error(e && e.message); })
          .then(function () { inp.disabled = false; inp.value = ''; });
      });
      return el('div', { 'class': 'pn-subir' }, [el('span', { text: txt }), inp, est]);
    }
    function subirImagen(f) {
      if (!IMG.test(f.type)) return Promise.reject(new Error('tiene que ser jpg, png, webp o avif'));
      if (f.size > 10 * MB) return Promise.reject(new Error('pesa más de 10 mb'));
      return subir('editorial', new Date().toISOString().slice(0, 7), f).then(function (ruta) { return sb.storage.from('editorial').getPublicUrl(ruta).data.publicUrl; });
    }

    function hora(s) { return new Date(s).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'America/Argentina/Buenos_Aires' }); }
    // "actual" llega solo al recuperar una versión: es lo que hay hoy en la base
    function armar(c, cu, actual) {
      sucio = false; form.innerHTML = '';
      var g = function (n) { var i = form.querySelector('[name="' + n + '"]'); return i ? i.value.trim() : ''; };
      var t = function (n) { var i = form.querySelector('[name="' + n + '"]'); return !!(i && i.checked); };
      var descargas = (Array.isArray(cu.descargas) ? cu.descargas : []).slice();
      var fuentes0 = JSON.stringify(normal(c.fuentes));
      function normal(fs) { return (Array.isArray(fs) ? fs : []).map(function (f) { return { nombre: f.nombre || f.name || '', url: f.url || '' }; }); }
      function cambio() { sucio = true; aviso2 = 0; IC.refrescar(); revisar(); }

      /* imagen principal */
      var prev = el('img', { 'class': 'pn-prev', alt: '' });
      function verPrev() { var u = g('portada'); prev.hidden = !https(u); if (https(u) && prev.getAttribute('src') !== u) prev.src = u; }
      function desmarcar(n) { var i = form.querySelector('[name="' + n + '"]'); if (i) i.checked = false; }
      var iUrl = el('input', { name: 'portada', type: 'url', value: c.portada_url || '', placeholder: 'https://…', on: { input: function () { desmarcar('revision'); verPrev(); } } });

      /* ficha: datos cortos según el espacio */
      var fic = el('div', { 'class': 'pn-filas' }), datos = {};
      ((cu.datos && Array.isArray(cu.datos.ficha)) ? cu.datos.ficha : []).forEach(function (x) { datos[x.t] = x.v; });
      function usa() { return USA[g('tipo')] || { galeria: 1, descargas: 1 }; }
      function leerFicha() { return Array.prototype.map.call(fic.querySelectorAll('input'), function (i) { return { t: i.getAttribute('data-t'), v: i.value.trim() }; }).filter(function (x) { return x.v; }); }
      function segunTipo() {
        var u = usa(), ver = function (n, si) { Array.prototype.forEach.call(form.querySelectorAll('[data-g="' + n + '"]'), function (x) { x.hidden = !si; }); };
        fic.innerHTML = '';
        // un dato que ya estaba cargado nunca se esconde, aunque el espacio cambie
        (u.ficha || []).concat(Object.keys(datos).filter(function (t2) { return datos[t2] && (u.ficha || []).indexOf(t2) < 0; })).forEach(function (t2) {
          fic.appendChild(campo(t2, el('input', { 'data-t': t2, value: datos[t2] || '', maxlength: '300', on: { input: function (e) { datos[t2] = e.target.value; } } })));
        });
        ver('ficha', nuevo && fic.children.length); ver('closet', nuevo && (u.closet || d0.closet)); ver('beauty', nuevo && (u.beauty || d0.beauty)); ver('temas', nuevo && !breveTipo()); ver('vigencia', nuevo && (u.capitulos || u.beauty || d0.revisada)); IC.tipos.forEach(function (k) { ver('icon-' + k, nuevo && g('tipo') === k); }); ver('moodboard', nuevo && (u.moodboard || pal.children.length)); ver('paginas', nuevo && (u.paginas || pag.children.length)); ver('capitulos', nuevo && (u.capitulos || cap.children.length)); ver('galeria', u.galeria || gal.children.length); ver('descargas', u.descargas || descargas.length);
      }

      /* capítulos, tabla de decisión y vigencia de una guía */
      var d0 = cu.datos || {}, cap = el('div', { 'class': 'pn-filas' }), dec = el('div', { 'class': 'pn-filas' }), pag = el('div', { 'class': 'pn-filas' }), pal = el('div', { 'class': 'pn-filas' });
      function breveTipo() { return g('tipo') === 'nota_breve'; }
      function esFicha() { return /^(idol_closet|beauty_library)$/.test(g('tipo')); }
      /* idol closet */
      var CL = [['artista', 'artista o grupo'], ['aparicion', 'aparición: dónde o cuándo lo usó'], ['fecha', 'fecha de la aparición (opcional)', 'date'], ['prenda', 'prenda'], ['tipo_prenda', 'tipo de prenda, para filtrar (ej: campera, zapatos, joyas)'], ['marca', 'marca'], ['coleccion', 'colección o temporada (opcional)']];
      var CERT = [['', 'elegí una'], ['confirmada', 'confirmada por la marca'], ['medio', 'identificada por un medio'], ['probable', 'probable']];
      function leerCloset() { var o = { certeza: g('cl_certeza') }; CL.forEach(function (k) { o[k[0]] = g('cl_' + k[0]); }); return o; }
      /* beauty library: un formulario corto por clase de ficha */
      var BE = { producto: ['marca', 'categoría', 'ingredientes principales', 'presentación'], ingrediente: ['categoría', 'también se lo llama', 'en qué productos aparece'], marca: ['categoría', 'ciudad', 'desde', 'sitio oficial'], rutina: ['categoría', 'momento del día', 'pasos'] };
      var beC = Object.assign({}, (d0.beauty || {}).campos), beF = el('div', { 'class': 'pn-filas' }), dichos = el('div', { 'class': 'pn-filas' });
      function pintarBe() {
        beF.innerHTML = ''; (BE[g('be_clase')] || []).forEach(function (n) { beF.appendChild(campo(n, el('input', { 'data-be': n, value: beC[n] || '', maxlength: '300', on: { input: function (e) { beC[n] = e.target.value; } } }), n === 'ingredientes principales' ? 'separados por comas, tal como figuran en el envase o en el sitio oficial.' : n === 'sitio oficial' ? 'empieza con https.' : null)); });
      }
      function filaDicho(x) {
        x = x || {};
        var f = el('div', { 'class': 'pn-item' }, [campo('dato', el('textarea', { 'data-k': 'texto', maxlength: '600' }, [x.texto || ''])), campo('quién lo dice', el('select', { 'data-k': 'origen' }, [['marca', 'lo declara la marca'], ['independiente', 'una fuente independiente']].map(function (o) { return el('option', { value: o[0], text: o[1], selected: o[0] === x.origen || null }); }))), campo('fuente', el('input', { 'data-k': 'fuente', value: x.fuente || '', maxlength: '120' })), campo('enlace de la fuente', el('input', { 'data-k': 'url', type: 'url', value: x.url || '', placeholder: 'https://…' })), el('button', { type: 'button', 'class': 'cu-link', text: 'quitar dato', on: { click: function () { f.remove(); cambio(); } } })]);
        dichos.appendChild(f);
      }
      function leerDichos() { return Array.prototype.map.call(dichos.children, function (f) { var o = {}; Array.prototype.forEach.call(f.querySelectorAll('[data-k]'), function (i) { o[i.getAttribute('data-k')] = i.value.trim(); }); return o; }).filter(function (o) { return o.texto || o.fuente || o.url; }); }
      function leerBeauty() { var c2 = {}; Array.prototype.forEach.call(beF.querySelectorAll('[data-be]'), function (i) { if (i.value.trim()) c2[i.getAttribute('data-be')] = i.value.trim(); }); return { clase: g('be_clase'), campos: c2, afirmaciones: leerDichos() }; }
      // palabras que prometen un resultado: se permiten solo en lo que declara la marca, que se muestra como tal
      function promesas() { var m = [g('titulo'), g('bajada'), g('previa'), form.querySelector('[name="cuerpo"]').value].concat(leerDichos().filter(function (x) { return x.origen !== 'marca'; }).map(function (x) { return x.texto; })).join(' ').match(/(^|[^a-záéíóúñ])(cura|curan|elimina|eliminan|garantiza|garantizan|garantizado|garantizada|milagros[oa]s?|rejuvenece|borra|100 ?% efectiv[oa])(?![a-záéíóúñ])/gi); return m ? m.map(function (x) { return x.trim(); }) : []; }
      function leerTemas() { return g('temas').split(',').map(function (t2) { return t2.trim().toLowerCase(); }).filter(function (t2, i, l) { return t2 && l.indexOf(t2) === i; }).slice(0, 8); }
      function filaPal(x) {
        x = x || {};
        var f = el('div', { 'class': 'pn-fuente pn-pal' }, [el('input', { type: 'color', 'data-k': 'hex', value: /^#[0-9a-f]{6}$/i.test(x.hex || '') ? x.hex : '#75002d', 'aria-label': 'color' }), el('input', { 'data-k': 'nombre', value: x.nombre || '', maxlength: '40', placeholder: 'nombre del color (opcional)', 'aria-label': 'nombre del color' }), el('button', { type: 'button', 'class': 'cu-link', text: 'quitar', on: { click: function () { f.remove(); cambio(); } } })]);
        pal.appendChild(f);
      }
      function leerPal() { return Array.prototype.map.call(pal.children, function (f) { return { hex: f.querySelector('[data-k="hex"]').value, nombre: f.querySelector('[data-k="nombre"]').value.trim() }; }); }
      function mover(f, n) { var o = n < 0 ? f.previousElementSibling : f.nextElementSibling; if (!o) return; f.parentNode.insertBefore(f, n < 0 ? o : o.nextSibling); numerar(); cambio(); }
      // las páginas arrancan en la 3: la portada y el índice se arman solos
      var listas = [[cap, 'capítulo ', 1], [pag, 'página ', 3]];
      function numerar() { listas.forEach(function (q) { Array.prototype.forEach.call(q[0].children, function (f, i) { f.querySelector('.pn-num').textContent = q[1] + (i + q[2]); f.querySelector('[data-m="-1"]').disabled = !i; f.querySelector('[data-m="1"]').disabled = i === q[0].children.length - 1; }); }); }
      function filaOrden(x) {
        var f = el('div', { 'class': 'pn-item', 'data-id': x.id || 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) });
        function mov(n, t) { return el('button', { type: 'button', 'class': 'cu-link', 'data-m': String(n), text: t, on: { click: function (e) { mover(f, n); (e.target.disabled ? f.querySelector('[data-m]:not(:disabled)') || e.target : e.target).focus(); } } }); }
        f.appendChild(el('div', { 'class': 'mc-fila' }, [el('strong', { 'class': 'pn-num' }), mov(-1, 'subir'), mov(1, 'bajar'), el('button', { type: 'button', 'class': 'cu-link', text: 'quitar', on: { click: function () { f.remove(); numerar(); cambio(); fijarSlug(); } } })]));
        return f;
      }
      /* páginas de the asian edit. qué pide cada tipo: [nombre, título, texto, lleva firma] */
      var PAG = { carta: ['carta editorial', 'título', 'texto', 1], articulo: ['artículo: primera página', 'título del artículo', 'texto', 1], texto: ['artículo: continuación', 'subtítulo (opcional)', 'texto', 0], foto: ['fotografía', 'título (opcional)', 'epígrafe (opcional)', 0], cita: ['frase destacada', 'de quién es', 'frase', 0] };
      function filaPag(x) {
        x = x || {};
        var f = filaOrden(x), tp = el('select', { 'data-k': 'tipo' }, Object.keys(PAG).map(function (k) { return el('option', { value: k, text: PAG[k][0], selected: k === x.tipo || null }); }));
        var lt = el('span'), lx = el('span'), firma = campo('texto de', el('input', { 'data-k': 'firma', value: x.autor || '', maxlength: '120' }), 'opcional. quién lo escribió.'), im = el('div', { 'class': 'pn-filas' });
        var mas = el('button', { type: 'button', 'class': 'cu-btn sec', text: 'agregar imagen a esta página', on: { click: function () { filaGal({}, im); ver(); cambio(); } } });
        function ver() { var q = PAG[tp.value]; lt.textContent = may(q[1]); lx.textContent = may(q[2]); firma.hidden = !q[3]; mas.hidden = im.children.length > 0 || tp.value === 'cita'; }
        [campo('tipo de página', tp), el('label', null, [lt, el('input', { 'data-k': 'titulo', value: x.titulo || '', maxlength: '160' })]), firma, el('label', null, [lx, el('textarea', { 'data-k': 'texto' }, [x.texto || ''])]), im, mas].forEach(function (k) { f.appendChild(k); });
        tp.addEventListener('change', ver); im.addEventListener('quitada', ver);
        if (x.img) filaGal(x.img, im);
        ver(); pag.appendChild(f); numerar();
      }
      function leerPag() {
        return Array.prototype.map.call(pag.children, function (f) {
          var v = function (k) { return f.querySelector('[data-k="' + k + '"]').value.trim(); }, i = f.querySelector('.pn-img'), o = { id: f.getAttribute('data-id'), tipo: v('tipo'), titulo: v('titulo'), texto: v('texto') };
          if (PAG[o.tipo][3] && v('firma')) o.autor = v('firma'); if (i) o.img = leerImg(i); return o;
        }).filter(function (x) { return x.titulo || x.texto || x.img; });
      }
      var IC = window.__selePanelIcon({ el: el, campo: campo, grupo: grupo, sel: sel, tilde: tilde, g: g, t: t, d0: d0, https: https, may: may, cambio: cambio, numerar: numerar, listas: listas, filaOrden: filaOrden, filaGal: function (x, y) { filaGal(x, y); }, leerImg: leerImg, galOk: galOk });
      function pagOk(x) { return (!x.img || galOk(x.img)) && (x.tipo === 'foto' ? !!x.img : x.tipo === 'texto' ? !!x.texto : x.tipo === 'cita' ? !!(x.texto && x.titulo) : !!(x.titulo && x.texto)); }
      function filaCap(x) {
        x = x || {}; var f = filaOrden(x);
        [          campo('título del capítulo', el('input', { 'data-k': 'titulo', value: x.titulo || '', maxlength: '120' })),
          campo('texto', el('textarea', { 'data-k': 'texto' }, [x.texto || '']), 'separá los párrafos con una línea en blanco. para un enlace: [texto](https://…) o [tiendas](/tiendas-asiaticas).'),
          campo('pasos para marcar', el('textarea', { 'data-k': 'pasos' }, [(x.pasos || []).join('\n')]), 'opcional. un paso por renglón.')].forEach(function (k) { f.appendChild(k); });
        cap.appendChild(f); numerar();
      }
      function leerCap() {
        return Array.prototype.map.call(cap.children, function (f) {
          var v = function (k) { return f.querySelector('[data-k="' + k + '"]').value.trim(); };
          return { id: f.getAttribute('data-id'), titulo: v('titulo'), texto: v('texto'), pasos: v('pasos').split('\n').map(function (t) { return t.trim(); }).filter(function (t, i, l) { return t && l.indexOf(t) === i; }) };
        }).filter(function (x) { return x.titulo || x.texto || x.pasos.length; });
      }
      function filaDec(x) {
        x = x || {};
        var f = el('div', { 'class': 'pn-fuente pn-dec' }, [['si', 'si buscás…'], ['elegi', 'elegí…'], ['porque', 'por qué']].map(function (k) { return el('input', { 'data-k': k[0], value: x[k[0]] || '', placeholder: k[1], 'aria-label': k[1], maxlength: '300' }); }).concat([el('button', { type: 'button', 'class': 'cu-link', text: 'quitar', on: { click: function () { f.remove(); cambio(); } } })]));
        dec.appendChild(f);
      }
      function leerDec() { return Array.prototype.map.call(dec.children, function (f) { var o = {}; Array.prototype.forEach.call(f.querySelectorAll('[data-k]'), function (i) { o[i.getAttribute('data-k')] = i.value.trim(); }); return o; }).filter(function (o) { return o.si || o.elegi || o.porque; }); }

      /* galería */
      var gal = el('div', { 'class': 'pn-filas' });
      function filaGal(x, donde) {
        x = x || {};
        var im = el('img', { 'class': 'pn-prev', alt: '', src: U.seguro(x.url), hidden: !x.url || null }), ruta = x.ruta || '';
        function verPrivada() { sb.storage.from('exclusivo').createSignedUrl(ruta, 3600).then(function (r) { if (r.data) { im.src = r.data.signedUrl; im.hidden = false; } }); }
        if (ruta) verPrivada();
        var priv = el('input', { type: 'hidden', 'data-k': 'ruta', value: ruta });
        var url = el('input', { 'data-k': 'url', value: x.url || '', placeholder: 'https://…', on: { input: function () { im.hidden = !https(url.value); if (https(url.value)) im.src = url.value; } } });
        var f = el('div', { 'class': 'pn-item pn-img' }, [im, botonSubir('subir imagen', 'image/jpeg,image/png,image/webp,image/avif', function (a) {
            // en un contenido insider o icon, las imágenes de la galería van a la carpeta privada
            if (nuevo && /^(insider|icon)$/.test(g('nivel'))) {
              if (!c.id) return Promise.reject(new Error('guardá primero el borrador: la carpeta privada lleva su dirección'));
              if (!IMG.test(a.type) || a.size > 10 * MB) return Promise.reject(new Error('tiene que ser jpg, png, webp o avif, de hasta 10 mb'));
              return subir('exclusivo', c.slug, a).then(function (r) { ruta = priv.value = r; url.value = ''; verPrivada(); fijarSlug(); cambio(); return 'subida a la carpeta privada ✓'; });
            }
            return subirImagen(a).then(function (u) { url.value = u; ruta = priv.value = ''; im.src = u; im.hidden = false; cambio(); });
          }),
          priv, campo('dirección de la imagen', url, 'si la subiste a la carpeta privada, queda vacío.')].concat([['autor', 'autor'], ['fuente', 'fuente'], ['licencia', 'licencia'], ['original', 'enlace al original'], ['alt', 'texto alternativo']].map(function (k) { return campo(k[1], el('input', { 'data-k': k[0], value: x[k[0]] || '' })); }),
          [el('button', { type: 'button', 'class': 'cu-link', text: donde ? 'quitar imagen' : 'quitar de la galería', on: { click: function () { f.remove(); if (donde) donde.dispatchEvent(new Event('quitada')); fijarSlug(); cambio(); } } })]));
        (donde || gal).appendChild(f);
      }
      function leerGal() {
        return Array.prototype.map.call(gal.children, leerImg);
      }
      function leerImg(f) {
          var o = {}; Array.prototype.forEach.call(f.querySelectorAll('[data-k]'), function (i) { o[i.getAttribute('data-k')] = i.value.trim(); });
          if (!o.ruta) delete o.ruta; if (!o.url) delete o.url; o.credito = [o.autor, o.fuente, o.licencia].filter(Boolean).join(' · '); return o;
      }

      /* fuentes */
      var fue = el('div', { 'class': 'pn-filas' });
      function filaFue(x) {
        x = x || {};
        var f = el('div', { 'class': 'pn-fuente' }, [el('input', { 'data-k': 'nombre', value: x.nombre || '', placeholder: 'medio o institución', 'aria-label': 'nombre de la fuente' }), el('input', { 'data-k': 'url', type: 'url', value: x.url || '', placeholder: 'https://…', 'aria-label': 'enlace de la fuente' }),
          el('button', { type: 'button', 'class': 'cu-link', text: 'quitar', on: { click: function () { f.remove(); desmarcar('verificadas'); cambio(); } } })]);
        f.addEventListener('input', function () { desmarcar('verificadas'); });
        fue.appendChild(f);
      }
      function leerFue() {
        return Array.prototype.map.call(fue.children, function (f) { return { nombre: f.querySelector('[data-k="nombre"]').value.trim(), url: f.querySelector('[data-k="url"]').value.trim() }; }).filter(function (f) { return f.nombre || f.url; });
      }

      /* descargas: solo cuando el contenido ya existe, porque la carpeta es su dirección */
      var des = el('div', { 'class': 'pn-filas' });
      function pintarDes() {
        des.innerHTML = '';
        if (!c.id) { des.appendChild(el('p', { 'class': 'pn-ayuda', text: 'guardá primero el borrador y después subí los archivos.' })); return; }
        descargas.forEach(function (d) {
          des.appendChild(el('div', { 'class': 'pn-fuente' }, [el('input', { value: d.nombre || '', 'aria-label': 'nombre visible del archivo', on: { input: function (e) { d.nombre = e.target.value.trim(); } } }), el('span', { 'class': 'pn-ayuda', text: d.peso ? (d.peso / MB).toFixed(1).replace('.', ',') + ' mb' : 'archivo privado' }),
            el('button', { type: 'button', 'class': 'cu-link', text: 'quitar', on: { click: function () { descargas.splice(descargas.indexOf(d), 1); pintarDes(); cambio(); } } })]));
        });
        des.appendChild(botonSubir('agregar archivo (hasta 50 mb)', '', function (a) {
          if (a.size > 50 * MB) return Promise.reject(new Error('pesa más de 50 mb'));
          return subir('exclusivo', c.slug, a).then(function (ruta) { descargas.push({ nombre: a.name.replace(/\.[^.]+$/, ''), ruta: ruta, peso: a.size }); setTimeout(pintarDes, 0); cambio(); return 'subido. falta guardar el contenido.'; });
        }));
        fijarSlug();
      }

      // la carpeta privada lleva el nombre de la dirección: con archivos adentro, no se cambia
      function fijarSlug() { var i = form.querySelector('[name="slug"]'); if (i) i.readOnly = descargas.length > 0 || leerGal().concat(IC.imagenes(), leerPag().map(function (x) { return x.img || {}; })).some(function (x) { return x.ruta; }); }

      var check = el('ul', { 'class': 'pn-check', 'aria-label': 'antes de publicar' });
      var bBorr = el('button', { type: 'button', 'class': 'cu-btn sec', text: c.publicado ? 'pasar a borrador' : 'guardar borrador', on: { click: function () { guardar('borrador'); } } });
      var bPub = el('button', { type: 'submit', 'class': 'cu-btn', text: c.publicado ? 'guardar cambios' : 'publicar' });
      var bRev = nuevo ? el('button', { type: 'button', 'class': 'cu-btn sec', text: 'enviar a revisión', on: { click: function () { guardar('revision'); } } }) : null;
      var bArch = nuevo && c.id && c.estado !== 'archivado' ? el('button', { type: 'button', 'class': 'cu-link', text: 'archivar', on: { click: function () { guardar('archivado'); } } }) : null;

      [el('h4', { 'class': 'pn-t', text: c.id ? 'editar: ' + c.titulo : 'contenido nuevo' }),
        c.id && c.publicado ? el('p', { 'class': 'pn-ayuda' }, [(estadoDe(c) === 'programado' ? 'programado para el ' + hora(c.publicado_at) : 'publicado el ' + U.fecha(c.publicado_at)) + '. ', el('a', { href: '/club/' + c.slug, text: 'ver en la web' })]) : null,
        grupo('ficha', [
          campo('título', el('input', { name: 'titulo', value: c.titulo || '', maxlength: '160' })),
          campo('dirección', el('input', { name: 'slug', value: c.slug || '', maxlength: '90', placeholder: 'se arma sola con el título' }), 'minúsculas, números y guiones. con archivos subidos no se puede cambiar.'),
          campo('espacio', sel('tipo', tipos, c.tipo || 'articulo')), campo('sala donde aparece', sel('seccion', SECCIONES, c.seccion || 'editorial')), campo('país', sel('pais', PAISES, c.pais)),
          campo('bajada', el('textarea', { name: 'bajada', maxlength: '400' }, [c.bajada || '']), 'hasta 400 caracteres')]),
        conG('ficha', grupo('datos', [fic, el('p', { 'class': 'pn-ayuda', text: 'completá solo lo que puedas respaldar con una fuente. lo vacío no se muestra.' })])),
        grupo('quién lo ve', [
          campo('nivel', sel('nivel', NIVELES, c.nivel_acceso || 'public')),
          campo('acceso anticipado hasta', el('input', { type: 'date', name: 'anticipado', value: c.anticipado_hasta ? new Date(new Date(c.anticipado_hasta).getTime() - 10800000).toISOString().slice(0, 10) : '' }), 'opcional. después de esa fecha se abre para el nivel elegido.'),
          nuevo ? campo('quién entra antes', sel('anticipo', [['2', 'insider e icon'], ['3', 'solo icon']], String(c.nivel_anticipo || 2))) : null,
          campo('adelanto para quien no tiene acceso', el('textarea', { name: 'previa', maxlength: '1200' }, [c.vista_previa || '']), 'este texto es público. hasta 1200 caracteres.')]),
        grupo('contenido completo', [campo('texto', el('textarea', { name: 'cuerpo', 'class': 'pn-cuerpo' }, [cu.cuerpo || '']), 'separá los párrafos con una línea en blanco. solo lo recibe quien tiene acceso.')]),
        conG('temas', campo('temas', el('input', { name: 'temas', value: (d0.temas || []).join(', '), maxlength: '300' }), 'separados por comas. sirven para encontrarlo en insider archive.')), conG('temas', el('p', { 'class': 'pn-ayuda pn-temas' })),
        conG('closet', grupo('idol closet', CL.map(function (k) { return campo(k[1], el('input', { name: 'cl_' + k[0], type: k[2] || 'text', value: (d0.closet || {})[k[0]] || '', maxlength: k[2] ? null : '160' })); }).concat([campo('certeza', sel('cl_certeza', CERT, (d0.closet || {}).certeza), 'se ve siempre, también para quien no es miembro. si dudás entre dos, elegí la menos segura.')]))),
        conG('beauty', el('div', null, [grupo('beauty library', [campo('ficha de', sel('be_clase', [['producto', 'producto'], ['ingrediente', 'ingrediente'], ['marca', 'marca'], ['rutina', 'rutina']], (d0.beauty || {}).clase)), beF]),
          grupo('datos con su fuente', [el('p', { 'class': 'pn-ayuda', text: 'cada dato dice quién lo afirma. lo que declara la marca se muestra aparte de lo que dice una fuente independiente. no se prometen resultados.' }), dichos, el('button', { type: 'button', 'class': 'cu-btn sec', text: 'agregar dato', on: { click: function () { filaDicho(); cambio(); } } })])])),
        el('div', null, IC.nodos),
        conG('moodboard', grupo('moodboard', [campo('tema', el('input', { name: 'tema', value: d0.tema || '', maxlength: '60' }), 'corto, para poder filtrar. usá siempre las mismas palabras.'), campo('temporada', sel('temporada', [['', 'elegí una']].concat(['primavera', 'verano', 'otoño', 'invierno', 'todo el año'].map(function (x) { return [x, x]; })), d0.temporada)),
          el('strong', { text: 'paleta' }), pal, el('button', { type: 'button', 'class': 'cu-btn sec', text: 'agregar color', on: { click: function () { filaPal(); cambio(); } } }),
          el('p', { 'class': 'pn-ayuda', text: 'cargá entre 6 y 12 imágenes en la galería, en el orden en que querés verlas. el archivo para descargar se arma solo, con la paleta y los créditos.' }),
          tilde('descargable', d0.descargable, 'revisé que la licencia de cada imagen permita incluirla en un archivo para descargar')])),
        conG('paginas', grupo('páginas de la edición', [el('p', { 'class': 'pn-ayuda', text: 'la portada sale de la imagen principal y el título. el índice y los créditos se arman solos con lo que cargues acá. para un enlace dentro del texto: [texto](https://…).' }), pag, el('p', { 'class': 'pn-ayuda pn-cuantas', role: 'status' }), el('button', { type: 'button', 'class': 'cu-btn sec', text: 'agregar página', on: { click: function () { filaPag({ tipo: pag.children.length ? 'texto' : 'carta' }); cambio(); pag.lastChild.querySelector('select').focus(); } } })])),
        conG('capitulos', el('div', null, [
          grupo('capítulos', [el('p', { 'class': 'pn-ayuda', text: 'el texto de arriba es el resumen que abre la guía. acá van los capítulos, en el orden en que se leen.' }), cap, el('button', { type: 'button', 'class': 'cu-btn sec', text: 'agregar capítulo', on: { click: function () { filaCap(); cambio(); cap.lastChild.querySelector('input').focus(); } } })]),
          grupo('tabla de decisión', [el('p', { 'class': 'pn-ayuda', text: 'opcional. una fila por cada caso: si buscás esto, elegí esto, y por qué.' }), dec, el('button', { type: 'button', 'class': 'cu-btn sec', text: 'agregar fila', on: { click: function () { filaDec(); cambio(); } } })]),
          ])),
        conG('vigencia', grupo('vigencia', [campo('datos revisados el', el('input', { type: 'date', name: 'revisada', value: d0.revisada || '' }), 'el día en que comprobaste precios, enlaces y condiciones. se muestra en la guía.'), campo('volver a revisar el', el('input', { type: 'date', name: 'revisar', value: d0.revisar || '' }), 'después de esa fecha, la lista del panel te lo recuerda.')])),
        grupo('imagen principal', [prev,
          botonSubir('subir imagen (jpg, png, webp o avif, hasta 10 mb)', 'image/jpeg,image/png,image/webp,image/avif', function (a) { return subirImagen(a).then(function (u) { iUrl.value = u; desmarcar('revision'); verPrev(); cambio(); }); }),
          campo('o pegá su dirección', iUrl),
          campo('autor', el('input', { name: 'autor', value: c.portada_autor || '' })), campo('fuente', el('input', { name: 'ifuente', value: c.portada_fuente || '', placeholder: 'museo, archivo, agencia, banco de imágenes' })),
          campo('licencia', el('input', { name: 'licencia', value: c.portada_licencia || '', list: 'pn-licencias', placeholder: 'elegí una o escribila' }), 'copiala de la página original. si no la encontrás, la imagen no se puede usar.'), el('datalist', { id: 'pn-licencias' }, LICENCIAS.map(function (x) { return el('option', { value: x }); })), campo('enlace a la licencia', el('input', { name: 'licenciaurl', type: 'url', value: c.portada_licencia_url || '', placeholder: 'opcional' })),
          campo('enlace a la imagen original', el('input', { name: 'original', type: 'url', value: c.portada_original || '', placeholder: 'https://…' })),
          nuevo ? campo('fecha de incorporación', el('input', { type: 'date', name: 'incorporada', value: c.portada_incorporada_at || '' }), 'si la dejás vacía, se anota la de hoy.') : null,
          nuevo ? campo('condiciones de uso', el('textarea', { name: 'condiciones', maxlength: '500' }, [c.portada_condiciones || '']), 'opcional. ej: solo uso editorial, citar siempre, vence en una fecha.') : null,
          campo('texto alternativo', el('input', { name: 'alt', value: c.portada_alt || '' }), 'describí lo que se ve, para quien no puede ver la imagen.'),
          tilde('revision', c.revision_editorial, 'miré la imagen y confirmo que representa este contenido, no tiene marca de agua y la licencia permite usarla'),
          c.revision_editorial_at ? el('p', { 'class': 'pn-ayuda', text: 'última revisión: ' + U.fecha(c.revision_editorial_at) }) : null]),
        conG('galeria', grupo('galería', [gal, el('button', { type: 'button', 'class': 'cu-btn sec', text: 'agregar imagen', on: { click: function () { filaGal(); cambio(); } } })])),
        conG('descargas', grupo('archivos para descargar', [des])),
        grupo('fuentes', [fue, el('button', { type: 'button', 'class': 'cu-btn sec', text: 'agregar fuente', on: { click: function () { filaFue(); } } }), tilde('verificadas', c.fuentes_verificadas, 'abrí cada fuente y confirmo que respalda lo que dice el texto')]),
        el('div', { 'class': 'pn-pub' }, [el('h4', { 'class': 'pn-t', text: 'antes de publicar' }), check,
          nuevo ? campo('publicar el', el('input', { type: 'datetime-local', name: 'cuando', value: c.publicado && c.publicado_at ? local(c.publicado_at) : '' }), 'hora de argentina. vacío: se publica al tocar el botón. con una fecha futura queda programado y se abre solo.') : null,
          el('div', { 'class': 'mc-fila' }, [bPub, bRev, bBorr, bArch,
          c.id ? el('button', { type: 'button', 'class': 'cu-link', text: 'borrar', on: { click: function (ev) { borrar(ev.target); } } }) : null]), nuevo && c.id ? historial() : null])
      ].forEach(function (k) { if (k) form.appendChild(k); });

      pintarBe(); form.querySelector('[name="be_clase"]').addEventListener('change', pintarBe); (((d0.beauty || {}).afirmaciones) || []).forEach(function (x) { filaDicho(x); });
      (Array.isArray(d0.paleta) ? d0.paleta : []).forEach(filaPal);
      (Array.isArray(d0.paginas) ? d0.paginas : []).forEach(function (x) { filaPag(x); });
      (Array.isArray(d0.capitulos) ? d0.capitulos : []).forEach(filaCap); (Array.isArray(d0.decision) ? d0.decision : []).forEach(filaDec);
      (Array.isArray(cu.galeria) ? cu.galeria : []).forEach(function (x) { filaGal(x); });
      normal(c.fuentes).forEach(filaFue); if (!fue.children.length) filaFue();
      if (actual) { c = actual; fuentes0 = JSON.stringify(normal(actual.fuentes)); desmarcar('revision'); desmarcar('verificadas'); }
      IC.iniciar(); verTemas(); pintarDes(); segunTipo(); verPrev(); revisar();
      form.oninput = cambio; form.onchange = cambio;
      form.querySelector('[name="tipo"]').addEventListener('change', segunTipo);
      if (actual) { sucio = true; aviso(form, 'ok', 'recuperaste una versión anterior. revisala y guardala: hasta entonces no cambia nada.'); }

      function conG(n, x) { x.setAttribute('data-g', n); return x; }
      function local(s) { return new Date(new Date(s).getTime() - 10800000).toISOString().slice(0, 16); }
      function momento() { var v = g('cuando'); return v ? new Date(v + ':00-03:00') : null; }
      function historial() {
        var d = el('details', { 'class': 'exh-fuentes' }, [el('summary', { text: 'versiones anteriores' })]), l = d.appendChild(el('div'));
        d.addEventListener('toggle', function () {
          if (!d.open || l.dataset.ok) return; l.dataset.ok = '1'; l.textContent = 'cargando…';
          sb.from('contenidos_versiones').select('*').eq('contenido_id', c.id).order('id', { ascending: false }).limit(50).then(function (r) {
            l.innerHTML = '';
            if (r.error || !(r.data || []).length) { delete l.dataset.ok; l.textContent = r.error ? 'no pudimos cargar las versiones.' : 'todavía no hay versiones.'; return; }
            l.appendChild(el('ul', null, r.data.map(function (v) {
              return el('li', null, [hora(v.guardado_at) + ' · ' + nombre(ESTADOS, v.ficha.estado) + ' · ' + v.ficha.titulo + ' ', el('button', { type: 'button', 'class': 'cu-link', text: 'recuperar', on: { click: function () {
                if (!seguir()) return;
                // la dirección, el estado y la fecha son los de hoy; el resto sale de la versión elegida
                armar(Object.assign({}, v.ficha, { id: c.id, slug: c.slug, estado: c.estado, publicado: c.publicado, publicado_at: c.publicado_at }), v.cuerpo || {}, c); irAlForm();
              } } })]);
            })));
          });
        });
        return d;
      }

      // mismas reglas que la base, para avisar antes de enviar
      function faltan() {
        var breve = g('tipo') === 'nota_breve', img = !!g('portada'), fs = leerFue(), gs = leerGal(), r = [];
        r.push(['título', !!g('titulo')]);
        if (breve) { r.push(['una nota breve es pública o para visitor', /^(public|visitor)$/.test(g('nivel'))]); r.push(['al menos una fuente con nombre y enlace', fs.length > 0 && fs.every(function (f) { return f.nombre && /^https?:\/\/\S+$/.test(f.url); })]); r.push(['fuentes verificadas', t('verificadas')]); }
        else if (fs.length) r.push(['cada fuente con nombre y enlace', fs.every(function (f) { return f.nombre && /^https?:\/\/\S+$/.test(f.url); })]);
        if (!(breve || sinFoto && esFicha()) || img) {
          r.push(['imagen principal', https(g('portada'))]); r.push(['autor, fuente y licencia', !!(g('autor') && g('ifuente') && g('licencia'))]); r.push(['enlace a la imagen original', https(g('original'))]);
          r.push(['texto alternativo de 15 caracteres o más', g('alt').length >= 15]); r.push(['revisión editorial de la imagen', t('revision')]);
        }
        var ps = leerPag(); form.querySelector('.pn-cuantas').textContent = ps.length ? 'van ' + (ps.length + 3) + ' páginas, contando portada, índice y créditos.' : 'todavía no hay páginas cargadas.';
        if (nuevo && esFicha()) r.push(['al menos una fuente, y las fuentes verificadas', fs.length > 0 && t('verificadas')]);
        if (nuevo && g('tipo') === 'idol_closet') { var k = leerCloset(); r.push(['artista, aparición, prenda, tipo de prenda y marca', !!(k.artista && k.aparicion && k.prenda && k.tipo_prenda && k.marca)]); r.push(['grado de certeza', !!k.certeza]); }
        if (nuevo && g('tipo') === 'beauty_library') {
          var be = leerBeauty(), pr = promesas(); r.push(['categoría' + (be.clase === 'producto' ? ', marca e ingredientes principales' : ''), !!(be.campos['categoría'] && (be.clase !== 'producto' || be.campos.marca && be.campos['ingredientes principales']))]);
          r.push(['al menos un dato, cada uno con su fuente y enlace', be.afirmaciones.length > 0 && be.afirmaciones.every(function (x) { return x.texto && x.fuente && https(x.url); })]);
          r.push(['ningún texto promete resultados' + (pr.length ? ' (revisá: ' + pr.join(', ') + ')' : ''), !pr.length]); r.push(['fechas de vigencia', !!g('revisada') && g('revisar') > g('revisada')]);
        }
        if (nuevo && g('tipo') === 'moodboard') {
          r.push(['tema y temporada', !!(g('tema') && g('temporada'))]); r.push(['3 colores o más en la paleta', pal.children.length >= 3]); r.push(['entre 6 y 12 imágenes en la galería', gs.length >= 6 && gs.length <= 12]); r.push(['licencias que permiten la descarga', t('descargable')]);
        }
        if (nuevo) IC.faltan(g('tipo'), r, { galeria: gs.length, descargas: descargas.length, numero: leerFicha().some(function (x) { return x.t === 'número'; }) });
        if (nuevo && /^(exposicion|coleccion|informe|experiencia|edicion_icon)$/.test(g('tipo'))) r.push(['nivel icon', g('nivel') === 'icon' || !!g('anticipado') && g('anticipo') === '3']);
        if (nuevo && g('tipo') === 'edicion_icon') { r.push(['12 páginas o más, contando portada, índice y créditos', ps.length >= 9]); r.push(['un ensayo: al menos una página de artículo', ps.some(function (x) { return x.tipo === 'articulo'; })]); r.push(['cada página completa, y sus imágenes con atribución', ps.length > 0 && ps.every(pagOk)]); }
        if (nuevo && g('tipo') === 'edicion') {
          r.push(['12 páginas o más, contando portada, índice y créditos', ps.length >= 9]); r.push(['una carta editorial y al menos 3 artículos', ps.some(function (x) { return x.tipo === 'carta'; }) && ps.filter(function (x) { return x.tipo === 'articulo'; }).length >= 3]);
          r.push(['cada página completa, y sus imágenes con atribución', ps.length > 0 && ps.every(pagOk)]);
        }
        if (nuevo && g('tipo') === 'guia') {
          var cs = leerCap(), ds = leerDec();
          r.push(['al menos un capítulo, cada uno con título y texto o pasos', cs.length > 0 && cs.every(function (x) { return x.titulo && (x.texto || x.pasos.length); })]);
          if (ds.length) r.push(['tabla de decisión: cada fila con «si buscás» y «elegí»', ds.every(function (x) { return x.si && x.elegi; })]);
          r.push(['al menos una fuente, y las fuentes verificadas', fs.length > 0 && t('verificadas')]); r.push(['fechas de vigencia', !!g('revisada') && g('revisar') > g('revisada')]);
        }
        if (gs.length) r.push(['galería con atribución completa', gs.every(galOk)]);
        return r;
      }
      function galOk(x) { return (https(x.url) || !!x.ruta) && https(x.original) && x.autor && x.fuente && x.licencia && x.alt.length >= 15; }
      function revisar() {
        var r = faltan(); check.innerHTML = '';
        r.forEach(function (x) { check.appendChild(el('li', { 'class': x[1] ? 'ok' : '' }, [el('span', { 'aria-hidden': 'true', text: x[1] ? '✓' : '○' }), x[0], el('span', { 'class': 'pn-sr', text: x[1] ? ' (listo)' : ' (falta)' })])); });
        bPub.disabled = !r.every(function (x) { return x[1]; });
        var m = nuevo && momento(); bPub.textContent = m && m > new Date() ? 'programar' : c.publicado ? 'guardar cambios' : 'publicar';
      }

      function guardar(estado) {
        if (bPub.dataset.va) return;
        var publicar = estado === 'publicado';
        var titulo = g('titulo'), slug = g('slug') || aSlug(titulo), fs = leerFue(), gs = leerGal();
        if (!titulo) return aviso(form, 'error', 'falta el título.');
        if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return aviso(form, 'error', 'la dirección solo puede tener minúsculas, números y guiones.');
        if (/^(insider|icon|visitor)$/.test(slug)) return aviso(form, 'error', 'esa dirección está reservada. usá otra.');
        if (g('portada') && !https(g('portada'))) return aviso(form, 'error', 'la dirección de la imagen tiene que empezar con https.');
        if (g('tipo') === 'nota_breve' && /^(insider|icon)$/.test(g('nivel'))) return aviso(form, 'error', 'una nota breve no puede ser contenido exclusivo. elegí otro espacio u otro nivel.');
        if (!leerPag().every(function (x) { return !x.img || galOk(x.img); })) return aviso(form, 'error', 'a la imagen de una página le falta algún dato. completalo o quitala.');
        if (/^(exposicion|experiencia)$/.test(g('tipo')) && !IC.imagenes(g('tipo')).every(galOk)) return aviso(form, 'error', 'a la imagen de una pieza u opción le falta algún dato. completalo o quitala.');
        if (!gs.every(galOk)) return aviso(form, 'error', 'a una imagen de la galería le falta algún dato. completalo o quitala.');
        var ant = g('anticipado');
        var fila = { titulo: titulo, slug: slug, tipo: g('tipo'), seccion: g('seccion'), pais: g('pais') || null, nivel_acceso: g('nivel'), anticipado_hasta: ant ? new Date(ant + 'T23:59:59-03:00').toISOString() : null, bajada: g('bajada') || null, vista_previa: g('previa') || null,
          portada_url: g('portada') || null, portada_autor: g('autor') || null, portada_fuente: g('ifuente') || null, portada_licencia: g('licencia') || null, portada_licencia_url: g('licenciaurl') || null, portada_original: g('original') || null, portada_alt: g('alt') || null,
          portada_credito: g('portada') ? [g('autor'), g('ifuente'), g('licencia')].filter(Boolean).join(' · ') || null : null, fuentes: fs, publicado: publicar, revision_editorial: !!g('portada') && t('revision'), fuentes_verificadas: fs.length > 0 && t('verificadas') };
        if (nuevo) {
          Object.assign(fila, { estado: estado, nivel_anticipo: +g('anticipo') || 2, portada_condiciones: g('condiciones') || null });
          if (g('incorporada')) fila.portada_incorporada_at = g('incorporada');
          if (publicar) fila.publicado_at = (momento() || (c.publicado && new Date(c.publicado_at) <= new Date() ? new Date(c.publicado_at) : new Date())).toISOString();
        }
        var datosFila = { cuerpo: form.querySelector('[name="cuerpo"]').value, galeria: gs, descargas: descargas };
        // la certeza va también en la bajada, que es pública: nunca se ve una ficha sin ella
        if (nuevo && g('tipo') === 'idol_closet' && g('cl_certeza')) fila.bajada = ('certeza: ' + nombre(CERT, g('cl_certeza')) + '. ' + g('bajada').replace(/^certeza: [^.]*\.\s*/i, '')).trim().slice(0, 400);
        // el número, la versión y el índice de un dossier son públicos: van en la bajada y en el adelanto
        if (nuevo && g('tipo') === 'coleccion' && g('do_numero')) { var ds0 = IC.datos('coleccion').dossier; fila.bajada = ('n.º ' + ds0.numero + (ds0.version ? ', versión ' + ds0.version : '') + '. ' + g('bajada').replace(/^n\.º [^.]*(\.\d+)*\.\s+/i, '')).trim().slice(0, 400); if (ds0.indice.length && (!g('previa') || /^índice: /i.test(g('previa')))) fila.vista_previa = ('índice: ' + ds0.indice.join('; ') + '.').slice(0, 1200); }
        if (nuevo) datosFila.datos = Object.assign({}, cu.datos || {}, { ficha: leerFicha(), temas: leerTemas() }, usa().closet ? { closet: leerCloset() } : {}, usa().beauty ? { beauty: leerBeauty() } : {}, usa().beauty || usa().capitulos || d0.revisada ? { revisada: g('revisada') || null, revisar: g('revisar') || null } : {}, usa().capitulos || cap.children.length || d0.capitulos ? { capitulos: leerCap(), decision: leerDec() } : {}, usa().paginas || pag.children.length ? { paginas: leerPag() } : {}, usa().moodboard || pal.children.length ? { paleta: leerPal(), tema: g('tema') || null, temporada: g('temporada') || null, descargable: t('descargable') } : {}, IC.datos(g('tipo')));
        // la base anula la revisión si cambia la imagen o las fuentes: primero se guarda como borrador y después con la revisión nueva
        var cambioImg = (c.portada_url || null) !== fila.portada_url, cambioFue = JSON.stringify(fs) !== fuentes0;
        var previo = !c.id || cambioImg || cambioFue, parcial = '';
        var paso1 = previo ? Object.assign({}, fila, { publicado: false, revision_editorial: false, fuentes_verificadas: false }, nuevo ? { estado: 'borrador' } : {}) : null;
        bPub.dataset.va = '1'; bPub.disabled = bBorr.disabled = true; aviso(form, '', '');
        function ok(r) { if (r.error) throw r.error; return r; }
        Promise.resolve().then(function () {
          if (!paso1) return;
          return (c.id ? sb.from('contenidos').update(paso1).eq('id', c.id).select('*').single() : sb.from('contenidos').insert(paso1).select('*').single()).then(ok).then(function (r) { if (c.publicado) parcial = '. quedó guardado como borrador, fuera de la web, hasta que lo corrijas.'; else parcial = '. se guardó como borrador.'; c = r.data; fuentes0 = JSON.stringify(fs); });
        }).then(function () { return sb.from('contenidos_cuerpo').upsert(Object.assign({ contenido_id: c.id }, datosFila)).then(ok); })
          .then(function () { return sb.from('contenidos').update(fila).eq('id', c.id).select('*').single().then(ok); })
          .then(function (r) {
            armar(r.data, datosFila);
            aviso(form, 'ok', publicar ? (estadoDe(r.data) === 'programado' ? 'programado para el ' + hora(r.data.publicado_at) + ' ✓' : 'publicado ✓') : estado === 'revision' ? 'enviado a revisión ✓' : estado === 'archivado' ? 'archivado ✓: ya no se ve en la web' : 'borrador guardado ✓'); cargar();
          }, function (e) { delete bPub.dataset.va; bBorr.disabled = false; revisar(); if (c.id) pintarDes(); aviso(form, 'error', 'no se pudo guardar: ' + error(e && e.message) + parcial); cargar(); });
      }
      form.onsubmit = function (ev) { ev.preventDefault(); if (!bPub.disabled) guardar('publicado'); };

      function borrar(b) {
        if (b.dataset.ok !== '1') { b.dataset.ok = '1'; b.textContent = 'tocá de nuevo para borrar para siempre'; return; }
        b.disabled = true;
        sb.from('contenidos').delete().eq('id', c.id).then(function (r) {
          if (r.error) { b.disabled = false; return aviso(form, 'error', 'no se pudo borrar: ' + error(r.error.message)); }
          armar({}, {}); aviso(form, 'ok', 'contenido borrado. los archivos subidos siguen guardados en supabase.'); cargar();
        });
      }
    }
    armar({}, {}); cargar();
    }
  }

  /* ---------- agenda y votaciones: aparecen cuando la base tiene sus tablas ---------- */
  function agenda(s, antes, sb) {
    var AR = function (v) { return new Date(v + ':00-03:00').toISOString(); }, loc = function (x) { return new Date(new Date(x).getTime() - 10800000).toISOString().slice(0, 16); };
    var CAT = ['evento', 'k-pop', 'j-pop', 'c-pop', 'k-drama', 'anime', 'moda', 'beauty', 'muestra', 'feria'].map(function (x) { return [x, x]; });
    function modulo(tabla, titulo, orden, campos, leer, resumen) {
      return sb.from(tabla).select('*').order(orden, { ascending: false }).limit(60).then(function (r) {
        if (r.error) return;
        var b = el('div', { 'class': 'exh-bloque' }, [el('h3', { 'class': 'exh-h3', text: titulo })]), l = el('div'), f = el('form', { 'class': 'mc-form', novalidate: true });
        b.appendChild(l); b.appendChild(f); s.insertBefore(b, antes.nextSibling);
        function lista(ds) {
          l.innerHTML = ''; if (!ds.length) l.appendChild(el('p', { 'class': 'cu-nota', text: 'todavía no hay nada cargado.' }));
          else l.appendChild(el('ul', { 'class': 'exh-lista' }, ds.map(function (d) { return el('li', null, [el('p', { 'class': 'exh-meta', text: resumen(d) }), el('h4', { text: d.titulo || d.pregunta }), el('button', { type: 'button', 'class': 'cu-link', text: 'editar', on: { click: function () { form(d); f.scrollIntoView({ block: 'center' }); } } }), tabla === 'eventos' ? el('button', { type: 'button', 'class': 'cu-link', style: 'margin-left:14px', text: 'copiar', on: { click: function () { form(Object.assign({}, d, { id: null, desde: null, hasta: null, publicado: false })); f.scrollIntoView({ block: 'center' }); aviso(f, 'ok', 'copiado. poné la fecha nueva y guardá.'); } } }) : null]); })));
        }
        function recargar() { sb.from(tabla).select('*').order(orden, { ascending: false }).limit(60).then(function (x) { if (!x.error) lista(x.data || []); }); }
        function form(d) {
          f.innerHTML = ''; f.appendChild(el('p', { 'class': 'exh-k', text: d.id ? 'editar' : 'agregar' }));
          campos(d, loc).filter(Boolean).forEach(function (k) { f.appendChild(k); });
          var no = d.id ? el('button', { type: 'button', 'class': 'cu-link', text: 'cancelar', on: { click: function () { form({}); } } }) : null;
          var br = d.id ? el('button', { type: 'button', 'class': 'cu-link', text: 'borrar', on: { click: function () {
            if (br.dataset.ok !== '1') { br.dataset.ok = '1'; br.textContent = 'tocá de nuevo para borrar para siempre'; return; }
            sb.from(tabla).delete().eq('id', d.id).then(function (x) { if (x.error) return aviso(f, 'error', 'no se pudo borrar: ' + error(x.error.message)); form({}); recargar(); });
          } } }) : null;
          f.appendChild(el('div', { 'class': 'mc-fila' }, [el('button', { type: 'submit', 'class': 'cu-btn', text: 'guardar' }), no, br]));
          f.onsubmit = function (ev) {
            ev.preventDefault();
            var v = function (n) { return f.querySelector('[name="' + n + '"]').value.trim(); }, p = f.querySelector('[name="publicado"]').checked, o = leer(v, p, AR);
            if (typeof o === 'string') return aviso(f, 'error', o);
            (d.id ? sb.from(tabla).update(o).eq('id', d.id) : sb.from(tabla).insert(o)).then(function (x) {
              if (x.error) return aviso(f, 'error', 'no se pudo guardar: ' + error(x.error.message));
              form({}); aviso(f, 'ok', p ? 'guardado y visible en la web ✓' : 'guardado como borrador ✓'); recargar();
            });
          };
        }
        lista(r.data || []); form({});
      });
    }
    function inp(n, v, at) { return el('input', Object.assign({ name: n, value: v == null ? '' : v }, at || {})); }
    modulo('votaciones', 'votaciones', 'abre_at', function (d) {
      return [campo('pregunta', inp('pregunta', d.pregunta, { maxlength: '200' })), campo('opciones', el('textarea', { name: 'opciones' }, [(d.opciones || []).join('\n')]), 'una por línea, de 2 a 6. con votos cargados ya no se pueden cambiar.'),
        campo('cierra el', inp('cierra', d.cierra_at ? loc(d.cierra_at) : '', { type: 'datetime-local' }), 'hora de argentina'), tilde('publicado', d.publicada, 'mostrar en la web')];
    }, function (v, p) {
      var ops = v('opciones').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
      if (v('pregunta').length < 5) return 'falta la pregunta.'; if (ops.length < 2 || ops.length > 6) return 'poné entre 2 y 6 opciones, una por línea.'; if (!v('cierra')) return 'falta cuándo cierra.';
      return { pregunta: v('pregunta'), opciones: ops, cierra_at: AR(v('cierra')), publicada: p };
    }, function (d) { return (d.publicada ? new Date(d.cierra_at) < new Date() ? 'cerrada' : 'abierta' : 'borrador') + ' · cierra ' + U.fecha(d.cierra_at); });
    var conHora = false; sb.from('eventos').select('hora').limit(1).then(function (r) { conHora = !r.error; }, function () {}).then(function () { modulo('eventos', 'eventos', 'creado_at', function (d) {
      return [campo('nombre', inp('titulo', d.titulo, { maxlength: '160' })), campo('tipo', sel('categoria', CAT, d.categoria || 'evento')), campo('descripción', el('textarea', { name: 'descripcion', maxlength: '600' }, [d.descripcion || ''])),
        campo('desde', inp('desde', d.desde, { type: 'date' })), campo('hasta', inp('hasta', d.hasta, { type: 'date' }), 'opcional'), campo('si no hay fecha confirmada', inp('fecha_texto', d.fecha_texto, { maxlength: '60', placeholder: 'ej: enero 2027 (a confirmar)' })),
        !conHora ? null : campo('hora de inicio', inp('hora', d.hora ? d.hora.slice(0, 5) : '', { type: 'time' }), 'opcional. hora de argentina.'), !conHora ? null : campo('país', sel('pais', PAISES, d.pais), 'de qué cultura es, o argentina si es un evento local.'), campo('lugar', inp('lugar', d.lugar, { maxlength: '160' })), campo('enlace de entradas o información', inp('enlace', d.enlace, { type: 'url', placeholder: 'https://…' }), 'opcional'), campo('fuente', inp('fuente', d.fuente, { placeholder: 'medio u organizador' })), campo('enlace de la fuente', inp('fuente_url', d.fuente_url, { type: 'url', placeholder: 'https://…' })),
        tilde('publicado', d.publicado, 'mostrar en la web')];
    }, function (v, p) {
      if (!v('titulo')) return 'falta el nombre.';
      if (p && !v('desde') && !v('fecha_texto')) return 'falta la fecha, o una aclaración si no está confirmada.';
      if (p && (!v('fuente') || !https(v('fuente_url')))) return 'para mostrarlo hace falta la fuente y su enlace (https).';
      if (v('hasta') && v('desde') && v('hasta') < v('desde')) return 'la fecha final es anterior a la de inicio.';
      if (v('enlace') && !https(v('enlace'))) return 'el enlace tiene que empezar con https.';
      var o = { publicado: p, categoria: v('categoria') }; ['titulo', 'descripcion', 'desde', 'hasta', 'fecha_texto', 'lugar', 'enlace', 'fuente', 'fuente_url'].forEach(function (k) { o[k] = v(k) || null; });
      if (conHora) { o.pais = v('pais') || null; o.hora = v('hora') || null; if (o.hora && !o.desde) return 'para poner la hora hace falta la fecha.'; }
      return o;
    }, function (d) { return (d.publicado ? 'visible' : 'borrador') + ' · ' + (d.desde ? d.desde.split('-').reverse().join('/') : d.fecha_texto || 'sin fecha'); }); });
  }
  window.__selePanel = { iniciar: iniciar, agenda: agenda };
})();
