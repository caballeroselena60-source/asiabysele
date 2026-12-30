/* club-lector.js · lectura por capítulos de insider guides (etapa 2)
   lo carga membresia.js solo cuando se abre una guía que la persona puede leer: la base ya decidió el permiso antes de mandar el texto.
   - índice lateral, resumen, capítulos, pasos que se marcan, tabla de decisión, fecha de revisión, retomar e imprimir
   - el progreso va a la tabla "progreso" y se conserva entre dispositivos. sin cuenta, o si esa tabla no existe, queda en este dispositivo
   datos de una guía (contenidos_cuerpo.datos): capitulos [{id,titulo,texto,pasos[]}], decision [{si,elegi,porque}], revisada, revisar (fechas aaaa-mm-dd) */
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

  /* ---------- progreso: {hechos:{clave: momento, negativo si se desmarcó}, cap:[id, momento]} ---------- */
  function unir(a, b) {
    var r = { hechos: Object.assign({}, a.hechos), cap: a.cap || null };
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
  window.__seleLector = { guia: guia, parrafos: parrafos, progreso: progreso };
})();
