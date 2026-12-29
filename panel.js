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
    ['beauty_library', 'beauty library · ficha'], ['guia', 'insider guide'], ['exposicion', 'exhibition room · exposición'], ['coleccion', "collector's archive · colección"], ['novedad', 'novedad']
  ];
  var SECCIONES = [['editorial', 'editorial'], ['archivo', 'fashion archive'], ['beauty', 'beauty'], ['entretenimiento', 'entertainment'], ['experiencias', 'experiences'], ['corea', 'corea del sur'], ['japon', 'japón'], ['china', 'china'], ['argentina', 'argentina'], ['comunidad', 'comunidad']];
  var PAISES = [['', 'sin país'], ['kr', 'corea del sur'], ['jp', 'japón'], ['cn', 'china'], ['ar', 'argentina']];
  var NIVELES = [['public', 'todo el mundo'], ['visitor', 'visitor (cuenta gratis)'], ['insider', 'insider'], ['icon', 'icon']];
  var MB = 1048576, IMG = /^image\/(jpeg|png|webp|avif)$/;

  function nombre(lista, v) { var x = lista.filter(function (o) { return o[0] === v; })[0]; return x ? x[1] : v || ''; }
  function aSlug(t, max) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, max || 90).replace(/^-+|-+$/g, ''); }
  function https(u) { return /^https:\/\/\S+$/.test(u || ''); }
  function sel(n, ops, v) { return el('select', { name: n }, ops.map(function (o) { return el('option', { value: o[0], text: o[1], selected: o[0] === (v || '') || null }); })); }
  function campo(txt, nodo, ayuda) { return el('label', null, [txt, nodo, ayuda ? el('span', { 'class': 'pn-ayuda', text: ayuda }) : null]); }
  function grupo(titulo, kids) { return el('fieldset', { 'class': 'pn-grupo' }, [el('legend', { text: titulo })].concat(kids)); }
  function tilde(n, on, txt) { return el('label', { 'class': 'pn-tilde' }, [el('input', { type: 'checkbox', name: n, checked: on || null }), el('span', { text: txt })]); }
  function error(m) {
    m = m || '';
    if (/duplicate|unique/i.test(m)) return 'ya existe un contenido con esa dirección. cambiá la dirección y volvé a guardar.';
    if (/row-level|policy|permission/i.test(m)) return 'tu sesión no tiene permiso de administración. cerrá sesión y volvé a entrar.';
    if (/fetch|network/i.test(m)) return 'no hay conexión. lo que escribiste sigue acá: probá de nuevo en un rato.';
    return m;
  }

  function iniciar(caja, sb, util) {
    U = util; el = U.el; aviso = U.aviso;
    var filtros = { tipo: '', estado: '' }, todos = [];
    var lista = el('div'), form = el('form', { 'class': 'mc-form pn-form', novalidate: true });
    var fTipo = sel('ftipo', [['', 'todos los espacios']].concat(TIPOS), ''), fEstado = sel('festado', [['', 'todos los estados'], ['publicado', 'publicados'], ['borrador', 'borradores']], '');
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
      return sb.from('contenidos').select('id,slug,titulo,tipo,seccion,nivel_acceso,publicado,estado_visual,revision_editorial,actualizado_at').order('actualizado_at', { ascending: false }).then(function (r) {
        if (r.error) { lista.innerHTML = ''; lista.appendChild(el('p', { 'class': 'exh-vacio', text: 'no pudimos cargar los contenidos. recargá la página.' })); return; }
        todos = r.data || []; pintarLista();
      });
    }
    function pintarLista() {
      lista.innerHTML = '';
      var cs = todos.filter(function (c) { return (!filtros.tipo || c.tipo === filtros.tipo) && (!filtros.estado || (filtros.estado === 'publicado') === c.publicado); });
      if (!cs.length) { lista.appendChild(el('p', { 'class': 'exh-vacio', text: todos.length ? 'no hay contenidos con ese filtro.' : 'todavía no hay contenidos. completá el formulario para crear el primero.' })); return; }
      lista.appendChild(el('div', { 'class': 'mc-scroll' }, [el('table', { 'class': 'mc-tabla' }, [el('thead', null, [el('tr', null, ['título', 'espacio', 'nivel', 'estado', 'imagen', ''].map(function (h) { return el('th', { text: h }); }))]),
        el('tbody', null, cs.map(function (c) {
          return el('tr', null, [el('td', { text: c.titulo }), el('td', { text: nombre(TIPOS, c.tipo) }), el('td', { text: c.nivel_acceso }), el('td', { text: c.publicado ? 'publicado' : 'borrador' }),
            el('td', { text: c.estado_visual === 'sin_imagen_nota_breve' ? 'nota breve' : c.estado_visual === 'pendiente' ? 'pendiente' : c.revision_editorial ? 'revisada' : 'sin revisar' }),
            el('td', null, [el('button', { type: 'button', 'class': 'cu-link', text: 'editar', 'aria-label': 'editar ' + c.titulo, on: { click: function () { if (seguir()) editar(c.id); } } })])]);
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

    function armar(c, cu) {
      sucio = false; form.innerHTML = '';
      var g = function (n) { var i = form.querySelector('[name="' + n + '"]'); return i ? i.value.trim() : ''; };
      var t = function (n) { var i = form.querySelector('[name="' + n + '"]'); return !!(i && i.checked); };
      var descargas = (Array.isArray(cu.descargas) ? cu.descargas : []).slice();
      var fuentes0 = JSON.stringify(normal(c.fuentes));
      function normal(fs) { return (Array.isArray(fs) ? fs : []).map(function (f) { return { nombre: f.nombre || f.name || '', url: f.url || '' }; }); }
      function cambio() { sucio = true; aviso2 = 0; revisar(); }

      /* imagen principal */
      var prev = el('img', { 'class': 'pn-prev', alt: '' });
      function verPrev() { var u = g('portada'); prev.hidden = !https(u); if (https(u) && prev.getAttribute('src') !== u) prev.src = u; }
      function desmarcar(n) { var i = form.querySelector('[name="' + n + '"]'); if (i) i.checked = false; }
      var iUrl = el('input', { name: 'portada', type: 'url', value: c.portada_url || '', placeholder: 'https://…', on: { input: function () { desmarcar('revision'); verPrev(); } } });

      /* galería */
      var gal = el('div', { 'class': 'pn-filas' });
      function filaGal(x) {
        x = x || {};
        var im = el('img', { 'class': 'pn-prev', alt: '', src: U.seguro(x.url), hidden: !x.url || null });
        var url = el('input', { 'data-k': 'url', value: x.url || '', placeholder: 'https://…', on: { input: function () { im.hidden = !https(url.value); if (https(url.value)) im.src = url.value; } } });
        var f = el('div', { 'class': 'pn-item' }, [im, botonSubir('subir imagen', 'image/jpeg,image/png,image/webp,image/avif', function (a) { return subirImagen(a).then(function (u) { url.value = u; im.src = u; im.hidden = false; cambio(); }); }),
          campo('dirección de la imagen', url)].concat([['autor', 'autor'], ['fuente', 'fuente'], ['licencia', 'licencia'], ['original', 'enlace al original'], ['alt', 'texto alternativo']].map(function (k) { return campo(k[1], el('input', { 'data-k': k[0], value: x[k[0]] || '' })); }),
          [el('button', { type: 'button', 'class': 'cu-link', text: 'quitar de la galería', on: { click: function () { f.remove(); cambio(); } } })]));
        gal.appendChild(f);
      }
      function leerGal() {
        return Array.prototype.map.call(gal.children, function (f) {
          var o = {}; Array.prototype.forEach.call(f.querySelectorAll('[data-k]'), function (i) { o[i.getAttribute('data-k')] = i.value.trim(); });
          o.credito = [o.autor, o.fuente, o.licencia].filter(Boolean).join(' · '); return o;
        });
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
        var i = form.querySelector('[name="slug"]'); if (i) i.readOnly = descargas.length > 0;
      }

      var check = el('ul', { 'class': 'pn-check', 'aria-label': 'antes de publicar' });
      var bBorr = el('button', { type: 'button', 'class': 'cu-btn sec', text: c.publicado ? 'pasar a borrador' : 'guardar borrador', on: { click: function () { guardar(false); } } });
      var bPub = el('button', { type: 'submit', 'class': 'cu-btn', text: c.publicado ? 'guardar cambios' : 'publicar' });

      [el('h4', { 'class': 'pn-t', text: c.id ? 'editar: ' + c.titulo : 'contenido nuevo' }),
        c.id && c.publicado ? el('p', { 'class': 'pn-ayuda' }, ['publicado el ' + U.fecha(c.publicado_at) + '. ', el('a', { href: '/club/' + c.slug, text: 'ver en la web' })]) : null,
        grupo('ficha', [
          campo('título', el('input', { name: 'titulo', value: c.titulo || '', maxlength: '160' })),
          campo('dirección', el('input', { name: 'slug', value: c.slug || '', maxlength: '90', placeholder: 'se arma sola con el título' }), 'minúsculas, números y guiones. con archivos subidos no se puede cambiar.'),
          campo('espacio', sel('tipo', TIPOS, c.tipo || 'articulo')), campo('sala donde aparece', sel('seccion', SECCIONES, c.seccion || 'editorial')), campo('país', sel('pais', PAISES, c.pais)),
          campo('bajada', el('textarea', { name: 'bajada', maxlength: '400' }, [c.bajada || '']), 'hasta 400 caracteres')]),
        grupo('quién lo ve', [
          campo('nivel', sel('nivel', NIVELES, c.nivel_acceso || 'public')),
          campo('acceso anticipado para insider e icon hasta', el('input', { type: 'date', name: 'anticipado', value: c.anticipado_hasta ? new Date(new Date(c.anticipado_hasta).getTime() - 10800000).toISOString().slice(0, 10) : '' }), 'opcional. después de esa fecha se abre para el nivel elegido.'),
          campo('adelanto para quien no tiene acceso', el('textarea', { name: 'previa', maxlength: '1200' }, [c.vista_previa || '']), 'este texto es público. hasta 1200 caracteres.')]),
        grupo('contenido completo', [campo('texto', el('textarea', { name: 'cuerpo', 'class': 'pn-cuerpo' }, [cu.cuerpo || '']), 'separá los párrafos con una línea en blanco. solo lo recibe quien tiene acceso.')]),
        grupo('imagen principal', [prev,
          botonSubir('subir imagen (jpg, png, webp o avif, hasta 10 mb)', 'image/jpeg,image/png,image/webp,image/avif', function (a) { return subirImagen(a).then(function (u) { iUrl.value = u; desmarcar('revision'); verPrev(); cambio(); }); }),
          campo('o pegá su dirección', iUrl),
          campo('autor', el('input', { name: 'autor', value: c.portada_autor || '' })), campo('fuente', el('input', { name: 'ifuente', value: c.portada_fuente || '', placeholder: 'museo, archivo, agencia, banco de imágenes' })),
          campo('licencia', el('input', { name: 'licencia', value: c.portada_licencia || '', placeholder: 'ej: CC BY-SA 4.0, dominio público, autorización por escrito' })), campo('enlace a la licencia', el('input', { name: 'licenciaurl', type: 'url', value: c.portada_licencia_url || '', placeholder: 'opcional' })),
          campo('enlace a la imagen original', el('input', { name: 'original', type: 'url', value: c.portada_original || '', placeholder: 'https://…' })),
          campo('texto alternativo', el('input', { name: 'alt', value: c.portada_alt || '' }), 'describí lo que se ve, para quien no puede ver la imagen.'),
          tilde('revision', c.revision_editorial, 'miré la imagen y confirmo que representa este contenido, no tiene marca de agua y la licencia permite usarla'),
          c.revision_editorial_at ? el('p', { 'class': 'pn-ayuda', text: 'última revisión: ' + U.fecha(c.revision_editorial_at) }) : null]),
        grupo('galería', [gal, el('button', { type: 'button', 'class': 'cu-btn sec', text: 'agregar imagen', on: { click: function () { filaGal(); cambio(); } } })]),
        grupo('archivos para descargar', [des]),
        grupo('fuentes', [fue, el('button', { type: 'button', 'class': 'cu-btn sec', text: 'agregar fuente', on: { click: function () { filaFue(); } } }), tilde('verificadas', c.fuentes_verificadas, 'abrí cada fuente y confirmo que respalda lo que dice el texto')]),
        el('div', { 'class': 'pn-pub' }, [el('h4', { 'class': 'pn-t', text: 'antes de publicar' }), check, el('div', { 'class': 'mc-fila' }, [bPub, bBorr,
          c.id ? el('button', { type: 'button', 'class': 'cu-link', text: 'borrar', on: { click: function (ev) { borrar(ev.target); } } }) : null])])
      ].forEach(function (k) { if (k) form.appendChild(k); });

      (Array.isArray(cu.galeria) ? cu.galeria : []).forEach(filaGal);
      normal(c.fuentes).forEach(filaFue); if (!fue.children.length) filaFue();
      pintarDes(); verPrev(); revisar();
      form.oninput = cambio; form.onchange = cambio;

      // mismas reglas que la base, para avisar antes de enviar
      function faltan() {
        var breve = g('tipo') === 'nota_breve', img = !!g('portada'), fs = leerFue(), gs = leerGal(), r = [];
        r.push(['título', !!g('titulo')]);
        if (breve) { r.push(['una nota breve es pública o para visitor', /^(public|visitor)$/.test(g('nivel'))]); r.push(['al menos una fuente con nombre y enlace', fs.length > 0 && fs.every(function (f) { return f.nombre && /^https?:\/\/\S+$/.test(f.url); })]); r.push(['fuentes verificadas', t('verificadas')]); }
        else if (fs.length) r.push(['cada fuente con nombre y enlace', fs.every(function (f) { return f.nombre && /^https?:\/\/\S+$/.test(f.url); })]);
        if (!breve || img) {
          r.push(['imagen principal', https(g('portada'))]); r.push(['autor, fuente y licencia', !!(g('autor') && g('ifuente') && g('licencia'))]); r.push(['enlace a la imagen original', https(g('original'))]);
          r.push(['texto alternativo de 15 caracteres o más', g('alt').length >= 15]); r.push(['revisión editorial de la imagen', t('revision')]);
        }
        if (gs.length) r.push(['galería con atribución completa', gs.every(galOk)]);
        return r;
      }
      function galOk(x) { return https(x.url) && https(x.original) && x.autor && x.fuente && x.licencia && x.alt.length >= 15; }
      function revisar() {
        var r = faltan(); check.innerHTML = '';
        r.forEach(function (x) { check.appendChild(el('li', { 'class': x[1] ? 'ok' : '' }, [el('span', { 'aria-hidden': 'true', text: x[1] ? '✓' : '○' }), x[0], el('span', { 'class': 'pn-sr', text: x[1] ? ' (listo)' : ' (falta)' })])); });
        bPub.disabled = !r.every(function (x) { return x[1]; });
      }

      function guardar(publicar) {
        if (bPub.dataset.va) return;
        var titulo = g('titulo'), slug = g('slug') || aSlug(titulo), fs = leerFue(), gs = leerGal();
        if (!titulo) return aviso(form, 'error', 'falta el título.');
        if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return aviso(form, 'error', 'la dirección solo puede tener minúsculas, números y guiones.');
        if (/^(insider|icon|visitor)$/.test(slug)) return aviso(form, 'error', 'esa dirección está reservada. usá otra.');
        if (g('portada') && !https(g('portada'))) return aviso(form, 'error', 'la dirección de la imagen tiene que empezar con https.');
        if (g('tipo') === 'nota_breve' && /^(insider|icon)$/.test(g('nivel'))) return aviso(form, 'error', 'una nota breve no puede ser contenido exclusivo. elegí otro espacio u otro nivel.');
        if (!gs.every(galOk)) return aviso(form, 'error', 'a una imagen de la galería le falta algún dato. completalo o quitala.');
        var ant = g('anticipado');
        var fila = { titulo: titulo, slug: slug, tipo: g('tipo'), seccion: g('seccion'), pais: g('pais') || null, nivel_acceso: g('nivel'), anticipado_hasta: ant ? new Date(ant + 'T23:59:59-03:00').toISOString() : null, bajada: g('bajada') || null, vista_previa: g('previa') || null,
          portada_url: g('portada') || null, portada_autor: g('autor') || null, portada_fuente: g('ifuente') || null, portada_licencia: g('licencia') || null, portada_licencia_url: g('licenciaurl') || null, portada_original: g('original') || null, portada_alt: g('alt') || null,
          portada_credito: g('portada') ? [g('autor'), g('ifuente'), g('licencia')].filter(Boolean).join(' · ') || null : null, fuentes: fs, publicado: publicar, revision_editorial: !!g('portada') && t('revision'), fuentes_verificadas: fs.length > 0 && t('verificadas') };
        // la base anula la revisión si cambia la imagen o las fuentes: primero se guarda como borrador y después con la revisión nueva
        var cambioImg = (c.portada_url || null) !== fila.portada_url, cambioFue = JSON.stringify(fs) !== fuentes0;
        var previo = !c.id || cambioImg || cambioFue, parcial = '';
        var paso1 = previo ? Object.assign({}, fila, { publicado: false, revision_editorial: false, fuentes_verificadas: false }) : null;
        bPub.dataset.va = '1'; bPub.disabled = bBorr.disabled = true; aviso(form, '', '');
        function ok(r) { if (r.error) throw r.error; return r; }
        Promise.resolve().then(function () {
          if (!paso1) return;
          return (c.id ? sb.from('contenidos').update(paso1).eq('id', c.id).select('*').single() : sb.from('contenidos').insert(paso1).select('*').single()).then(ok).then(function (r) { if (c.publicado) parcial = '. quedó guardado como borrador, fuera de la web, hasta que lo corrijas.'; else parcial = '. se guardó como borrador.'; c = r.data; fuentes0 = JSON.stringify(fs); });
        }).then(function () { return sb.from('contenidos_cuerpo').upsert({ contenido_id: c.id, cuerpo: form.querySelector('[name="cuerpo"]').value, galeria: gs, descargas: descargas }).then(ok); })
          .then(function () { return sb.from('contenidos').update(fila).eq('id', c.id).select('*').single().then(ok); })
          .then(function (r) {
            var cuerpo = form.querySelector('[name="cuerpo"]').value;
            armar(r.data, { cuerpo: cuerpo, galeria: gs, descargas: descargas });
            aviso(form, 'ok', publicar ? 'publicado ✓' : 'borrador guardado ✓'); cargar();
          }, function (e) { delete bPub.dataset.va; bBorr.disabled = false; revisar(); if (c.id) pintarDes(); aviso(form, 'error', 'no se pudo guardar: ' + error(e && e.message) + parcial); cargar(); });
      }
      form.onsubmit = function (ev) { ev.preventDefault(); if (!bPub.disabled) guardar(true); };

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
  window.__selePanel = { iniciar: iniciar };
})();
