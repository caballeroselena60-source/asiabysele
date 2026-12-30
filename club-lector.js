/* club-lector.js · lectura de insider guides (por capítulos), the asian edit (por páginas) y moodboard studio · etapa 2
   lo carga membresia.js solo cuando se abre una guía, una edición o un moodboard que la persona puede leer: la base ya decidió el permiso antes de mandar el texto.
   - índice lateral, resumen, capítulos, pasos que se marcan, tabla de decisión, fecha de revisión, retomar e imprimir
   - el progreso va a la tabla "progreso" y se conserva entre dispositivos. sin cuenta, o si esa tabla no existe, queda en este dispositivo
   datos de una guía (contenidos_cuerpo.datos): capitulos [{id,titulo,texto,pasos[]}], decision [{si,elegi,porque}], revisada, revisar (fechas aaaa-mm-dd)
   datos de una edición: paginas [{id,tipo,titulo,texto,autor,img{url|ruta,credito,original,alt}}]. portada, índice y créditos se arman solos
   datos de un moodboard: paleta [{hex,nombre}], tema, temporada. las imágenes son la galería. la descarga se arma en el navegador de quien puede verlas */
(function () {
  'use strict';
  if (window.__seleLector) return;
  var el;

  // párrafos separados por una línea en blanco. [texto](/direccion) o [texto](https://…) arma un enlace; no se acepta otra cosa
  function parrafos(t) {
    return String(t || '').split(/\n{2,}/).filter(function (p) { return p.trim(); }).map(function (p) {
      var kids = [], re = /\[([^\]\n]+)\]\((\/(?!\/)[^\s)]*|https:\/\/[^\s)]+)\)/g, i = 0, m; p = p.trim();
      while ((m = re.exec(p))) { if (m.index > i) kids.push(p.slice(i, m.index)); kids.push(el('a', m[2].charAt(0) === '/' ? { href: m[2], text: m[1] } : { href: m[2], target: '_blank', rel: 'noopener', text: m[1] })); i = re.lastIndex; }
      if (i < p.length) kids.push(p.slice(i));
      return el('p', null, kids);
    });
  }
  // la marca de un paso va atada a su texto: si se reescribe el paso, vuelve a estar pendiente; si solo cambia de orden, no
  function clavePaso(cap, t) { var h = 5381, i; for (i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return cap + ':' + h.toString(36); }
  function fechaCorta(s) { var p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return p ? p[3] + '/' + p[2] + '/' + p[1] : ''; }
  function hoy() { return new Date(Date.now() - 10800000).toISOString().slice(0, 10); } // fecha en argentina

  function crearParrafos(e) { return function (t) { el = e; return parrafos(t); }; }
  function bajarTexto(nombre, t, tipo) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: (tipo || 'text/plain') + ';charset=utf-8' })); a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000); }
  // notas: {clave:[texto, momento]}. gana la última que se escribió, en cualquier dispositivo
  /* ---------- progreso: {hechos:{clave: momento, negativo si se desmarcó}, cap:[id, momento]} ---------- */
  function unir(a, b) {
    var r = { hechos: Object.assign({}, a.hechos), cap: a.cap || null }, n = Object.assign({}, a.notas);
    Object.keys(b.notas || {}).forEach(function (k) { if (!n[k] || b.notas[k][1] > n[k][1]) n[k] = b.notas[k]; }); if (Object.keys(n).length) r.notas = n;
    Object.keys(b.hechos || {}).forEach(function (k) { if (!r.hechos[k] || Math.abs(b.hechos[k]) > Math.abs(r.hechos[k])) r.hechos[k] = b.hechos[k]; });
    if (b.cap && (!r.cap || b.cap[1] > r.cap[1])) r.cap = b.cap;
    return r;
  }
  function progreso(sb, uid, id) {
    var llave = 'asb-progreso:' + (uid || 'sin-cuenta') + ':' + id, reloj = 0, est = { hechos: {}, cap: null }, nube = false;
    try { est = unir(est, JSON.parse(localStorage.getItem(llave)) || {}); } catch (e) {}
    function local() { try { localStorage.setItem(llave, JSON.stringify(est)); } catch (e) {} }
    function leer() { return sb.from('progreso').select('datos').eq('contenido_id', id).eq('user_id', uid).maybeSingle().then(function (r) { if (r.error) throw r.error; return (r.data && r.data.datos) || {}; }); }
    // antes de guardar se vuelve a leer: así dos dispositivos abiertos a la vez no se pisan
    function subir() { reloj = 0; return leer().then(function (d) { est = unir(est, d); return sb.from('progreso').upsert({ user_id: uid, contenido_id: id, datos: est, actualizado_at: new Date().toISOString() }); }).then(function (r) { nube = !(r && r.error); }, function () { nube = false; }); }
    return {
      abrir: function () { if (!uid) return Promise.resolve(false); return leer().then(function (d) { est = unir(est, d); nube = true; local(); return true; }, function () { return false; }); },
      hecho: function (k) { return est.hechos[k] > 0; }, cap: function () { return est.cap && est.cap[0]; },
      marcar: function (k, si) { est.hechos[k] = si ? Date.now() : -Date.now(); this.guardar(); },
      ir: function (c) { if (est.cap && est.cap[0] === c) return; est.cap = [c, Date.now()]; this.guardar(); },
      nota: function (k) { return est.notas && est.notas[k] ? est.notas[k][0] : ''; }, escribir: function (k, t) { (est.notas = est.notas || {})[k] = [String(t), Date.now()]; this.guardar(); },
      guardar: function () { local(); if (uid) { clearTimeout(reloj); reloj = setTimeout(subir, 700); } },
      ya: function () { if (reloj) { clearTimeout(reloj); subir(); } }, enNube: function () { return nube; }
    };
  }

  /* ---------- la guía ---------- */
  function guia(caja, sb, uid, c, b, U) {
    el = U.el;
    var d = b.datos || {}, caps = d.capitulos.filter(function (x) { return x && x.titulo; }), dec = (Array.isArray(d.decision) ? d.decision : []).filter(function (x) { return x.si && x.elegi; });
    var p = progreso(sb, uid, c.id), total = 0, casillas = [], enlaces = {}, secs = {};
    var suave = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    function saltar(id) { var s = secs[id]; if (!s) return; s.scrollIntoView({ behavior: suave, block: 'start' }); s.querySelector('h3').focus({ preventScroll: true }); }
    function enlace(id, txt) { var a = el('a', { href: '#' + id, text: txt }); a.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); saltar(id); }); return a; }

    var cuenta = el('p', { 'class': 'lg-cuenta', role: 'status' }), barra = el('progress', { 'class': 'lg-barra', max: '1', value: '0', 'aria-label': 'pasos hechos' }), retomar = el('div'), donde = el('p', { 'class': 'pn-ayuda lg-donde' });
    var todos = caps.map(function (x) { return [x.id, x.titulo]; }).concat(dec.length ? [['decision', 'qué elegir']] : []);
    var indice = el('nav', { 'class': 'lg-indice', 'aria-label': 'índice de la guía' }, [el('details', { open: window.innerWidth > 900 || null }, [el('summary', { text: 'índice' }), el('ol', null, todos.map(function (x) { var a = enlaces[x[0]] = enlace(x[0], x[1]); return el('li', null, [a]); }))]), cuenta, barra]);
    var texto = el('div', { 'class': 'lg-texto' });

    var resumen = parrafos(b.cuerpo), vieja = d.revisar && d.revisar < hoy();
    texto.appendChild(el('div', { 'class': 'lg-resumen' }, [resumen.length ? el('h3', { text: 'en resumen' }) : null].concat(resumen, [
      d.revisada ? el('p', { 'class': 'pn-ayuda', text: 'datos revisados el ' + fechaCorta(d.revisada) + (vieja ? '. ya toca revisarla de nuevo: confirmá precios y condiciones en las fuentes.' : '') }) : null, retomar])));
    caps.forEach(function (x, i) {
      var pasos = (Array.isArray(x.pasos) ? x.pasos : []).filter(Boolean);
      var s = secs[x.id] = el('section', { 'class': 'lg-cap', 'data-cap': x.id }, [el('h3', { tabindex: '-1' }, [el('span', { 'class': 'exh-num', text: (i < 9 ? '0' : '') + (i + 1) }), ' ' + x.titulo])].concat(parrafos(x.texto)));
      if (pasos.length) s.appendChild(el('ul', { 'class': 'lg-pasos' }, pasos.map(function (t) {
        var k = clavePaso(x.id, t), ch = el('input', { type: 'checkbox' }); total++; casillas.push([ch, k]);
        ch.addEventListener('change', function () { p.marcar(k, ch.checked); contar(); });
        return el('li', null, [el('label', null, [ch, el('span', { text: t })])]);
      })));
      texto.appendChild(s);
    });
    if (dec.length) texto.appendChild(secs.decision = el('section', { 'class': 'lg-cap', 'data-cap': 'decision' }, [el('h3', { tabindex: '-1', text: 'qué elegir' }), el('table', { 'class': 'lg-tabla' }, [
      el('thead', null, [el('tr', null, ['si buscás', 'elegí', 'por qué'].map(function (h) { return el('th', { scope: 'col', text: h }); }))]),
      el('tbody', null, dec.map(function (f) { return el('tr', null, [el('th', { scope: 'row', text: f.si }), el('td', { 'data-t': 'elegí', text: f.elegi }), el('td', { 'data-t': 'por qué', text: f.porque || '—' })]); }))])]));
    texto.appendChild(el('div', { 'class': 'exh-acciones lg-acciones' }, [el('button', { type: 'button', 'class': 'exh-btn sec', text: 'imprimir la guía', on: { click: function () { window.print(); } } })]));
    if (total) texto.appendChild(donde);
    caja.className = 'lg'; caja.innerHTML = ''; caja.appendChild(indice); caja.appendChild(texto);

    function contar() { var n = casillas.filter(function (x) { return x[0].checked; }).length; barra.hidden = !total; barra.max = total || 1; barra.value = n; cuenta.textContent = total ? n + ' de ' + total + (total === 1 ? ' paso hecho' : ' pasos hechos') : ''; }
    function poner() { casillas.forEach(function (x) { x[0].checked = p.hecho(x[1]); }); contar(); }
    poner();
    p.abrir().then(function (nube) {
      poner();
      donde.textContent = nube ? 'tus pasos quedan guardados en tu cuenta y los ves en cualquier dispositivo.' : uid ? 'tus pasos quedan guardados en este dispositivo.' : 'tus pasos quedan guardados en este dispositivo. con una cuenta los ves en todos.';
      var c0 = p.cap(), x = todos.filter(function (t) { return t[0] === c0; })[0];
      if (x && x !== todos[0]) retomar.appendChild(el('p', { 'class': 'lg-retomar' }, ['quedaste en ', enlace(x[0], x[1])]));
      if (!('IntersectionObserver' in window)) return;
      // el capítulo que cruza el tercio de arriba de la pantalla es el que se está leyendo
      var movio = false; window.addEventListener('scroll', function () { movio = true; }, { once: true, passive: true });
      var ob = new IntersectionObserver(function (es) {
        if (!document.contains(caja)) return ob.disconnect();
        es.forEach(function (e) { if (!e.isIntersecting) return; var id = e.target.getAttribute('data-cap'); Object.keys(enlaces).forEach(function (k) { if (k === id) enlaces[k].setAttribute('aria-current', 'true'); else enlaces[k].removeAttribute('aria-current'); }); if (movio) p.ir(id); });
      }, { rootMargin: '-30% 0px -65% 0px' });
      Object.keys(secs).forEach(function (k) { ob.observe(secs[k]); });
    });
    window.addEventListener('pagehide', p.ya); document.addEventListener('visibilitychange', function () { if (document.hidden) p.ya(); });
    return texto;
  }
  /* ---------- imágenes con su crédito, que se amplían (revista y moodboard) ---------- */
  function fotos(caja, sb) {
    var firmas = {};
    // las imágenes son privadas: el enlace dura una hora y se pide recién cuando se muestra la página
    function direccion(im) {
      if (!im.ruta) return Promise.resolve(/^https:\/\//i.test(im.url || '') ? im.url : null);
      var f = firmas[im.ruta]; if (f && Date.now() - f[1] < 3000000) return f[0];
      firmas[im.ruta] = [sb.storage.from('exclusivo').createSignedUrl(im.ruta, 3600).then(function (r) { if (!r.data) { delete firmas[im.ruta]; return null; } return r.data.signedUrl; }), Date.now()]; return firmas[im.ruta][0];
    }
    function foto(im) {
      var i = el('img', { alt: im.alt || '' }), bot = el('button', { type: 'button', 'class': 'rv-zoom', 'aria-label': 'ampliar imagen: ' + (im.alt || '') }, [i]);
      direccion(im).then(function (u) { if (u) i.src = u; else bot.replaceWith(el('p', { 'class': 'exh-vacio', text: 'no pudimos cargar esta imagen. recargá la página.' })); });
      bot.addEventListener('click', function () { ampliar(im, i.src); });
      return el('figure', null, [bot, im.credito ? el('figcaption', { 'class': 'exh-fuente', text: 'imagen: ' + im.credito }) : null]);
    }
    function ampliar(im, src) {
      var d = el('dialog', { 'class': 'rv-dialogo', 'aria-label': 'imagen ampliada' }, [el('button', { type: 'button', 'class': 'exh-btn sec', text: 'cerrar', on: { click: function () { d.close(); } } }), el('img', { src: src, alt: im.alt || '' }), el('p', { 'class': 'exh-fuente' }, ['imagen: ' + (im.credito || ''), /^https:\/\//i.test(im.original || '') ? ' · ' : null, /^https:\/\//i.test(im.original || '') ? el('a', { href: im.original, target: '_blank', rel: 'noopener', text: 'ver original' }) : null])]);
      d.addEventListener('click', function (e) { if (e.target === d) d.close(); }); d.addEventListener('close', function () { d.remove(); });
      caja.appendChild(d); d.showModal();
    }
    return { foto: foto, direccion: direccion };
  }

  /* ---------- the asian edit: revista por páginas ---------- */
  function revista(caja, sb, uid, c, b, U) {
    el = U.el;
    var p = progreso(sb, uid, c.id), actual = 0, slug = c.slug;
    var pags = [{ id: 'portada', tipo: 'portada', titulo: 'portada' }, { id: 'indice', tipo: 'indice', titulo: 'índice' }].concat(b.datos.paginas.filter(function (x) { return x && x.id && (x.titulo || x.texto || x.img); }), [{ id: 'creditos', tipo: 'creditos', titulo: 'Créditos' }]);
    var partes = pags.filter(function (x) { return x.titulo && /^(carta|articulo|creditos)$/.test(x.tipo); });
    function lugar(id) { for (var i = 0; i < pags.length; i++) if (pags[i].id === id) return i; return -1; }
    function doble() { return window.innerWidth > 900; }
    // en computadora la portada va sola y después de a dos, como una revista abierta; en celular, de a una
    function inicio(i) { return !doble() || i === 0 ? i : i - (i - 1) % 2; }
    function cuantas(i) { return doble() && i > 0 && i + 1 < pags.length ? 2 : 1; }
    var foto = fotos(caja, sb).foto;
    function enlace(x, txt) { var a = el('a', { href: '#' + x.id }, [txt || x.titulo]); a.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); menu.open = false; ir(lugar(x.id), true); }); return a; }
    function lista() { return el('ol', { 'class': 'rv-lista' }, partes.map(function (x) { return el('li', null, [enlace(x), el('span', { text: String(lugar(x.id) + 1) })]); })); }
    function pagina(x, n) {
      var a = el('article', { 'class': 'rv-pag rv-' + x.tipo, 'aria-label': 'página ' + (n + 1) }), kids = [];
      if (x.tipo === 'portada') kids = U.portada.concat([seguir]);
      else if (x.tipo === 'indice') kids = [el('h3', { text: 'índice' })].concat(parrafos(b.cuerpo), [lista()]);
      else if (x.tipo === 'creditos') {
        var fotos = pags.filter(function (y) { return y.img; });
        kids = [el('h3', { text: 'créditos' }), el('ul', { 'class': 'rv-creditos' }, [c.portada_credito ? el('li', { text: 'portada: ' + c.portada_credito }) : null].concat(pags.filter(function (y) { return y.autor && y.titulo; }).map(function (y) { return el('li', { text: '«' + y.titulo + '», texto de ' + y.autor }); }), fotos.map(function (y) { return el('li', { text: 'página ' + (lugar(y.id) + 1) + ', imagen: ' + (y.img.credito || '') }); })))];
      } else if (x.tipo === 'cita') kids = [el('blockquote', null, parrafos(x.texto).concat([x.titulo ? el('cite', { text: x.titulo }) : null]))];
      else kids = [x.tipo === 'foto' && x.img ? foto(x.img) : null, x.titulo ? el('h3', { text: x.titulo }) : null, x.autor ? el('p', { 'class': 'rv-autor', text: 'texto de ' + x.autor }) : null, x.tipo !== 'foto' && x.img ? foto(x.img) : null].concat(parrafos(x.texto), [
        x.tipo === 'articulo' ? U.guardar({ tipo: 'articulo', clave: ('edicion:' + slug + ':' + x.id).slice(0, 200), titulo: x.titulo.slice(0, 200), url: '/club/' + slug + '#' + x.id }) : null]);
      kids.forEach(function (k) { if (k) a.appendChild(k); });
      if (n) a.appendChild(el('p', { 'class': 'rv-num', 'aria-hidden': 'true', text: String(n + 1) }));
      return a;
    }
    var seguir = el('p', { 'class': 'lg-retomar', hidden: true }), hoja = el('div', { 'class': 'rv-hoja', tabindex: '-1', role: 'group', 'aria-label': 'páginas' }), donde = el('p', { 'class': 'rv-donde', role: 'status' });
    var ant = el('button', { type: 'button', 'class': 'rv-paso', 'aria-label': 'página anterior', text: '← Anterior', on: { click: function () { pasar(-1); } } }), sig = el('button', { type: 'button', 'class': 'rv-paso', 'aria-label': 'página siguiente', text: 'siguiente →', on: { click: function () { pasar(1); } } });
    var menu = el('details', { 'class': 'rv-menu' }, [el('summary', { text: 'índice' }), lista()]), barra = el('div', { 'class': 'rv-barra' }, [menu, donde, el('div', { 'class': 'rv-pasos' }, [ant, sig])]);
    function pasar(n) { ir(n > 0 ? actual + cuantas(actual) : actual - 1, true); }
    function ir(i, conFoco) {
      if (i < 0 || i >= pags.length) return; actual = inicio(i); var n = cuantas(actual), k;
      hoja.innerHTML = ''; hoja.className = 'rv-hoja' + (n === 2 ? ' doble' : '');
      for (k = 0; k < n; k++) hoja.appendChild(pagina(pags[actual + k], actual + k));
      donde.textContent = (n === 2 ? 'páginas ' + (actual + 1) + ' y ' + (actual + 2) : 'página ' + (actual + 1)) + ' de ' + pags.length;
      // si el foco estaba en el botón que se apaga, pasa a la hoja: con el teclado no se pierde el lugar
      ant.disabled = actual === 0; sig.disabled = actual + n >= pags.length;
      if (!conFoco) return;
      p.ir(pags[i].id); if (document.activeElement !== ant && document.activeElement !== sig || document.activeElement.disabled) hoja.focus({ preventScroll: true });
      if (caja.getBoundingClientRect().top < 0) caja.scrollIntoView({ block: 'start' });
    }
    caja.className = 'rv'; caja.innerHTML = '';
    // icon editions: cada número trae sus colores y su composición. el resto del sitio no cambia
    var arte = c.tipo === 'edicion_icon' && b.datos.arte;
    if (arte) { caja.className += ' rv-arte rv-' + (/^(clasica|centrada|amplia)$/.test(arte.composicion) ? arte.composicion : 'clasica'); [['fondo', '--exh-marfil'], ['tinta', '--exh-carbon'], ['acento', '--exh-borgona']].forEach(function (k) { if (/^#[0-9a-f]{6}$/i.test(arte[k[0]] || '')) caja.style.setProperty(k[1], arte[k[0]]); }); }
    if (c.tipo === 'edicion_icon') pasajes(); caja.appendChild(barra); caja.appendChild(hoja);
    var h = lugar(decodeURIComponent(location.hash.slice(1))); ir(h > 0 ? h : 0);
    p.abrir().then(function () { var j = lugar(p.cap()); if (j > 0) { seguir.hidden = false; seguir.appendChild(document.createTextNode('quedaste en ')); seguir.appendChild(enlace(pags[j], 'la página ' + (j + 1))); } });

    // guardar un pasaje: al seleccionar una frase aparece el botón
    function pasajes() {
      var pz = el('div', { 'class': 'rv-pasaje', role: 'status' }); setTimeout(function () { caja.appendChild(pz); }, 0);
      pz.addEventListener('pointerdown', function (e) { e.preventDefault(); });
      document.addEventListener('selectionchange', function r() {
        if (!document.contains(hoja)) return document.removeEventListener('selectionchange', r);
        var s = window.getSelection(), t = String(s).replace(/\s+/g, ' ').trim(); if (pz.contains(document.activeElement)) return;
        pz.innerHTML = ''; if (t.length < 15 || !hoja.contains(s.anchorNode) || !hoja.contains(s.focusNode)) return;
        var corto = '«' + (t.length > 196 ? t.slice(0, 195) + '…' : t) + '»', bt = U.guardar({ tipo: 'articulo', clave: clavePaso('pasaje:' + slug.slice(0, 90), t), titulo: corto, url: '/club/' + slug + '#' + pags[actual].id }); bt.textContent = 'Guardar este pasaje'; pz.appendChild(bt);
      });
    }
    function viva() { return document.contains(caja) && caja.offsetParent !== null && !caja.querySelector('dialog[open]'); }
    function tecla(e) {
      if (!document.contains(caja)) return document.removeEventListener('keydown', tecla);
      if (!viva() || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.key === 'ArrowRight') pasar(1); else if (e.key === 'ArrowLeft') pasar(-1); else return; e.preventDefault();
    }
    document.addEventListener('keydown', tecla);
    var x0 = null, y0 = 0;
    hoja.addEventListener('touchstart', function (e) { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
    hoja.addEventListener('touchend', function (e) { if (x0 === null) return; var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null; if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) pasar(dx < 0 ? 1 : -1); }, { passive: true });
    var ancho = doble();
    window.addEventListener('resize', function r() { if (!document.contains(caja)) return window.removeEventListener('resize', r); if (doble() !== ancho) { ancho = doble(); ir(actual); } });
    window.addEventListener('pagehide', p.ya); document.addEventListener('visibilitychange', function () { if (document.hidden) p.ya(); });
  }
  /* ---------- moodboard studio: composición, paleta y archivo con créditos ---------- */
  function moodboard(caja, sb, uid, c, b, U) {
    el = U.el;
    var d = b.datos || {}, im = b.galeria.filter(function (x) { return x && (x.ruta || x.url); }), F = fotos(caja, sb), est = el('p', { 'class': 'pn-ayuda', role: 'status' });
    var paleta = (Array.isArray(d.paleta) ? d.paleta : []).filter(function (x) { return /^#[0-9a-f]{6}$/i.test(x.hex || ''); });
    caja.className = 'mb'; caja.innerHTML = '';
    var intro = el('div', { 'class': 'mb-intro' }, parrafos(b.cuerpo).concat([d.tema || d.temporada ? el('p', { 'class': 'pn-ayuda', text: [d.tema, d.temporada].filter(Boolean).join(' · ') }) : null]));
    var colores = el('ul', { 'class': 'mb-paleta', 'aria-label': 'paleta' }, paleta.map(function (x) {
      var cod = x.hex.toUpperCase(), t = el('span', { text: cod }), bt = el('button', { type: 'button', 'aria-label': 'copiar el color ' + (x.nombre || '') + ' ' + cod }, [el('i', { style: 'background:' + cod, 'aria-hidden': 'true' }), x.nombre ? el('b', { text: x.nombre }) : null, t]);
      bt.addEventListener('click', function () { (navigator.clipboard ? navigator.clipboard.writeText(cod) : Promise.reject()).then(function () { t.textContent = 'copiado'; est.textContent = 'copiaste ' + cod + '.'; }, function () { est.textContent = 'no se pudo copiar. el código es ' + cod + '.'; }).then(function () { setTimeout(function () { t.textContent = cod; }, 1600); }); });
      return el('li', null, [bt]);
    }));
    var baja = el('button', { type: 'button', 'class': 'exh-btn', text: 'descargar el moodboard' });
    baja.addEventListener('click', function () {
      baja.disabled = true; est.textContent = 'preparando el archivo…';
      lamina(c, d, paleta, im, F).then(function (blob) {
        var a = el('a', { href: URL.createObjectURL(blob), download: c.slug + '.jpg' }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
        est.textContent = 'listo. el archivo incluye la paleta y los créditos de cada imagen.';
      }, function () { est.textContent = 'no pudimos preparar el archivo. revisá tu conexión y probá de nuevo.'; }).then(function () { baja.disabled = false; });
    });
    [intro, el('div', { 'class': 'mb-lienzo' }, im.map(F.foto)), paleta.length ? colores : null, el('div', { 'class': 'exh-acciones' }, [baja]), est].forEach(function (k) { if (k) caja.appendChild(k); });
  }
  // arma un jpg con las imágenes enteras y, debajo, paleta y créditos. si falta una sola imagen no entrega nada: el archivo nunca sale incompleto
  function lamina(c, d, paleta, im, F) {
    var A = 2400, M = 110, G = 36, cols = im.length > 8 ? 4 : 3, w = (A - 2 * M - G * (cols - 1)) / cols;
    return Promise.all(im.map(function (x) {
      return F.direccion(x).then(function (u) { if (!u) throw 0; return fetch(u); }).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (bl) {
        return new Promise(function (ok, mal) { var i = new Image(), u = URL.createObjectURL(bl); i.onload = function () { ok(i); }; i.onerror = mal; i.src = u; });
      });
    }).concat([document.fonts ? Promise.all([document.fonts.load('180px "Libre Caslon Condensed"'), document.fonts.load('30px Figtree')]).catch(function () {}) : null])).then(function (is) {
      is.pop();
      var cv = document.createElement('canvas'), x = cv.getContext('2d'), SE = '"Libre Caslon Condensed",Georgia,serif', SA = 'Figtree,Arial,sans-serif';
      function renglones(t, ancho) { var r = [], l = ''; String(t).split(/\s+/).forEach(function (p) { if (l && x.measureText(l + ' ' + p).width > ancho) { r.push(l); l = p; } else l = l ? l + ' ' + p : p; }); if (l) r.push(l); return r; }
      function dibujar(ya) {
        function texto(t, X, Y, f, color) { x.font = f; if (ya) { x.fillStyle = color; x.fillText(t, X, Y); } }
        var y = M + 130; x.font = '170px ' + SE; renglones(c.titulo, A - 2 * M).forEach(function (l) { texto(l, M, y, '170px ' + SE, '#75002D'); y += 160; });
        texto([d.tema, d.temporada].filter(Boolean).join(' · ').replace(/^./, function (l) { return l.toUpperCase(); }), M, y - 60, '34px ' + SA, '#252323');
        var alto = []; for (var k = 0; k < cols; k++) alto.push(y);
        is.forEach(function (i) { var k = alto.indexOf(Math.min.apply(null, alto)), h = w * i.naturalHeight / i.naturalWidth; if (ya) x.drawImage(i, M + k * (w + G), alto[k], w, h); alto[k] += h + G; });
        y = Math.max.apply(null, alto) + 40;
        var pw = paleta.length ? (A - 2 * M) / paleta.length : 0;
        paleta.forEach(function (p, k) { if (ya) { x.fillStyle = p.hex; x.fillRect(M + k * pw, y, pw, 150); x.strokeStyle = '#8A847C'; x.strokeRect(M + k * pw, y, pw, 150); } texto(p.hex.toUpperCase(), M + k * pw, y + 200, '30px ' + SA, '#252323'); });
        y += paleta.length ? 330 : 60;
        texto('Créditos', M, y, '60px ' + SE, '#75002D'); y += 56;
        x.font = '28px ' + SA;
        im.forEach(function (g, k) { x.font = '28px ' + SA; renglones((k + 1) + '. ' + (g.credito || '') + (g.original ? ' · ' + g.original : ''), A - 2 * M).forEach(function (l) { texto(l, M, y, '28px ' + SA, '#252323'); y += 40; }); });
        y += 30; texto('Asia by Sele · asiabysele.com.ar/club/' + c.slug, M, y, '28px ' + SA, '#5B5654');
        return y + M;
      }
      cv.width = A; cv.height = Math.ceil(dibujar(false)); x.fillStyle = '#F3F0E8'; x.fillRect(0, 0, A, cv.height); dibujar(true);
      return new Promise(function (ok, mal) { cv.toBlob(function (bl) { if (bl) ok(bl); else mal(); }, 'image/jpeg', 0.9); });
    });
  }
  window.__seleLector = { guia: guia, revista: revista, moodboard: moodboard, parrafos: parrafos, crearParrafos: crearParrafos, bajarTexto: bajarTexto, fotos: function (caja, sb) { return fotos(caja, sb); }, progreso: progreso };
})();
