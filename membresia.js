/* membresia.js · members club de asia by sele (dic 2026)
   - página de planes (los precios salen de la base, nunca del navegador)
   - mi cuenta: membresía, perfil del club, favoritos, colecciones, historial, pagos, novedades, borrar cuenta
   - contenido del club: la ficha es pública; el cuerpo solo llega si tu nivel alcanza (lo decide supabase, no este archivo)
   - panel admin: solo si es_admin() da verdadero en la base
   los pagos van por mercado pago a través de las funciones mp-suscribir / mp-webhook / mp-cancelar.
   volver de la pantalla de pago NO activa nada: la membresía se activa cuando mercado pago le confirma el pago al webhook. */
(function () {
  'use strict';
  if (window.__seleClub) return;
  window.__seleClub = true;
  var SB_URL = 'https://kjnvcwpqegoqtjfawrks.supabase.co', SB_KEY = 'sb_publishable_NuGSm2WIHENHHwGiKyS0-w_-sJitW5c';
  var html = document.documentElement;
  var NIVEL = { public: 0, visitor: 1, insider: 2, icon: 3 };
  var NOM_NIVEL = { public: 'público', visitor: 'visitor', insider: 'insider', icon: 'icon' };
  var ESTADO = { pendiente: 'esperando confirmación del pago', activa: 'activa', pago_rechazado: 'pago rechazado', cancelada: 'cancelada (sigue hasta la fecha de renovación)', vencida: 'vencida' };

  /* ---------- ayudantes ---------- */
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
  function pesos(n) { return '$' + Number(n || 0).toLocaleString('es-AR'); }
  function fecha(s) { if (!s) return '—'; var d = new Date(s); return isNaN(d) ? '—' : d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' }); }
  function seguro(u) { return /^https:\/\//i.test(u || '') ? u : null; }
  function aviso(caja, tipo, txt) {
    var v = caja.querySelector(':scope > .mc-aviso'); if (v) v.remove();
    if (!txt) return; caja.appendChild(el('p', { 'class': 'mc-aviso' + (tipo === 'ok' ? ' ok' : ''), role: tipo === 'ok' ? 'status' : 'alert', text: txt }));
  }
  function cliente() { return window.__seleCuenta && window.__seleCuenta.cliente ? window.__seleCuenta.cliente() : Promise.reject(new Error('sin cuenta.js')); }
  function sesion() { return window.__seleCuenta && window.__seleCuenta.sesion ? window.__seleCuenta.sesion() : null; }
  function conSesion() { return cliente().then(function (sb) { return sb.auth.getSession().then(function (r) { return { sb: sb, s: r.data && r.data.session }; }); }); }
  function funcion(nombre, cuerpo) {
    return conSesion().then(function (x) {
      if (!x.s) return { status: 401, data: { error: 'iniciá sesión' } };
      return fetch(SB_URL + '/functions/v1/' + nombre, { method: 'POST', headers: { Authorization: 'Bearer ' + x.s.access_token, apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo || {}) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { status: r.status, data: d }; }); });
    }).catch(function () { return { status: 0, data: { error: 'no hay conexión. probá de nuevo en un rato.' } }; });
  }
  function seccion(id, etiqueta) {
    var s = document.getElementById(id); if (s) return s;
    var raiz = document.getElementById('root'); if (!raiz) return null;
    s = el('section', { id: id, 'class': 'exh-vista', 'aria-label': etiqueta });
    raiz.parentNode.insertBefore(s, raiz); return s;
  }
  function cab(num, k, t, bajada) {
    return el('header', { 'class': 'exh-cab' }, [el('p', { 'class': 'exh-k' }, [num ? el('span', { 'class': 'exh-num', text: num }) : null, k]), el('h2', { 'class': 'exh-h', text: t }), bajada ? el('p', { 'class': 'exh-bajada', text: bajada }) : null]);
  }
  function bloque(t, kids) { return el('div', { 'class': 'exh-bloque' }, [el('h3', { 'class': 'exh-h3', text: t })].concat(kids)); }
  var cache = {};
  function una(clave, f) { if (!cache[clave]) cache[clave] = f().catch(function (e) { delete cache[clave]; throw e; }); return cache[clave]; }
  function planes() { return una('planes', function () { return cliente().then(function (sb) { return sb.from('planes').select('*').eq('activo', true).order('nivel'); }).then(function (r) { if (r.error) throw r.error; return r.data; }); }); }
  function config() { return una('config', function () { return cliente().then(function (sb) { return sb.from('config').select('clave,valor'); }).then(function (r) { var o = {}; (r.data || []).forEach(function (x) { o[x.clave] = x.valor || {}; }); return o; }); }); }
  function esAdmin() { return conSesion().then(function (x) { if (!x.s) return false; return x.sb.rpc('es_admin').then(function (r) { return r.data === true; }); }).catch(function () { return false; }); }
  function miMembresia() { return conSesion().then(function (x) { if (!x.s) return null; return x.sb.from('membresias').select('*').eq('user_id', x.s.user.id).maybeSingle().then(function (r) { return r.data; }); }); }

  /* ---------- MEMBERS CLUB ---------- */
  var periodo = 'mensual';
  function pintarClub() {
    var s = seccion('members-club', 'members club'); if (!s) return;
    s.innerHTML = '';
    s.appendChild(cab('', 'asia by selena — members club', 'members club', 'Discover more. Experience Asia differently. elegí cómo querés vivir la muestra: con una cuenta gratis o con un plan que abre las salas exclusivas.'));
    var toggle = el('div', { 'class': 'mc-periodo', role: 'group', 'aria-label': 'frecuencia de pago' }, ['mensual', 'anual'].map(function (p) {
      return el('button', { type: 'button', 'aria-pressed': p === periodo ? 'true' : 'false', text: p, on: { click: function () { periodo = p; pintarClub(); } } });
    }));
    s.appendChild(toggle);
    var grilla = el('div', { 'class': 'mc-planes' }, [el('p', { 'class': 'exh-vacio', style: 'padding:28px', text: 'cargando planes…' })]);
    s.appendChild(grilla);
    var avisos = el('div'); s.appendChild(avisos);
    Promise.all([planes(), config(), cliente().then(function (sb) { return sb.rpc('cupos_fundadores'); }).then(function (r) { return r.data || []; }).catch(function () { return []; }), miMembresia().catch(function () { return null; })]).then(function (res) {
      var ps = res[0], cfg = res[1], cupos = {}, mia = res[3];
      res[2].forEach(function (c) { cupos[c.plan] = c; });
      var promo = cfg.promo_fundadores && cfg.promo_fundadores.activa;
      grilla.innerHTML = '';
      ps.forEach(function (p) {
        var c = cupos[p.id], quedan = c ? Math.max(0, c.cupos - c.confirmados) : 0;
        var fundador = promo && periodo === 'mensual' && p.precio_fundador_mensual != null && c && quedan > 0;
        var precio = p.id === 'visitor' ? 0 : fundador ? p.precio_fundador_mensual : periodo === 'anual' ? p.precio_anual : p.precio_mensual;
        var activo = mia && mia.plan === p.id && /^(activa|cancelada)$/.test(mia.estado) && (!mia.renovacion_at || new Date(mia.renovacion_at) > new Date());
        var btn;
        if (p.id === 'visitor') btn = el('a', { href: sesion() ? '/cuenta' : '/registro', 'class': 'exh-btn sec', text: sesion() ? 'ya tenés tu cuenta' : 'crear cuenta gratis' });
        else if (activo) btn = el('span', { 'class': 'exh-btn sec', 'aria-disabled': 'true', text: 'es tu plan actual' });
        else btn = el('button', { type: 'button', 'class': 'exh-btn', text: 'unirme a ' + p.nombre.toLowerCase(), on: { click: function () { suscribir(p, btn, avisos); } } });
        grilla.appendChild(el('article', { 'class': 'mc-plan' + (p.id === 'insider' ? ' destacado' : '') }, [
          el('p', { 'class': 'exh-k', text: p.lema || '' }), el('h3', { text: p.nombre }),
          el('p', { 'class': 'mc-precio' }, [p.id === 'visitor' ? 'gratis' : pesos(precio), p.id === 'visitor' ? null : el('small', { text: periodo === 'anual' ? '/ año' : '/ mes' })]),
          fundador ? el('p', { 'class': 'mc-tachado' }, [el('s', { text: pesos(p.precio_mensual) }), 'precio fundador para los primeros ' + c.cupos]) : null,
          fundador ? el('p', { 'class': 'mc-cupos', text: 'quedan ' + quedan + ' de ' + c.cupos + ' lugares fundadores' }) : null,
          p.id !== 'visitor' && periodo === 'anual' && p.precio_mensual ? el('p', { 'class': 'mc-tachado', text: 'equivale a ' + pesos(Math.round(p.precio_anual / 12)) + ' por mes' }) : null,
          el('ul', null, (p.beneficios || []).map(function (b) { return el('li', { text: b }); })), btn]));
      });
      if (promo) avisos.appendChild(el('p', { 'class': 'mc-letra', text: 'el precio fundador es para los primeros lugares del plan mensual y se mantiene mientras sigas suscripta/o sin cortes. el contador muestra solo membresías con el pago confirmado.' }));
      avisos.appendChild(el('p', { 'class': 'mc-letra', text: 'precios finales en pesos argentinos. la suscripción se renueva sola cada ' + (periodo === 'anual' ? 'año' : 'mes') + ' por mercado pago y la cancelás cuando quieras desde mi cuenta (botón de baja): seguís teniendo acceso hasta el final del período pago. el club está en lanzamiento: el contenido exclusivo se publica de a poco, y cada pieza dice para qué plan es.' }));
    }).catch(function () { grilla.innerHTML = ''; aviso(avisos, 'error', 'no pudimos cargar los planes. revisá tu conexión y recargá la página.'); });
  }
  function suscribir(p, btn, caja) {
    if (!sesion()) { aviso(caja, 'error', 'primero iniciá sesión o creá tu cuenta gratis (con el mail confirmado). después volvé acá para elegir el plan.'); setTimeout(function () { if (window.__seleNavegar) window.__seleNavegar('/registro'); }, 2200); return; }
    btn.disabled = true; var txt = btn.textContent; btn.textContent = 'preparando el pago…';
    funcion('mp-suscribir', { plan: p.id, periodo: periodo }).then(function (r) {
      btn.disabled = false; btn.textContent = txt;
      if (r.data && r.data.init_point && /^https:\/\/([a-z0-9-]+\.)*mercadopago\.com(\.ar)?\//i.test(r.data.init_point)) { location.href = r.data.init_point; return; }
      if (r.status === 503) return aviso(caja, 'error', 'los pagos del club todavía no están habilitados (falta terminar la configuración de mercado pago). no se te cobró nada. avisamos por instagram y por mail cuando abra.');
      aviso(caja, 'error', (r.data && r.data.error) || 'no pudimos iniciar el pago. probá de nuevo en unos minutos.');
    });
  }

  /* ---------- MI CUENTA: lo que se suma al perfil de cuenta.js ---------- */
  var PAISES = [['kr', 'corea'], ['jp', 'japón'], ['cn', 'china']];
  var INTERESES = ['moda', 'beauty', 'skincare', 'k-pop', 'j-pop', 'c-pop', 'anime', 'dramas', 'eventos', 'tiendas'];
  function chk(nombre, valor, txt, on) { return el('label', { 'class': 'cu-check', style: 'display:inline-flex;gap:6px;align-items:center;margin-right:14px;text-transform:none;letter-spacing:0;font-size:14px' }, [el('input', { type: 'checkbox', name: nombre, value: valor, checked: on || null }), txt]); }
  function marcados(f, n) { return Array.prototype.map.call(f.querySelectorAll('input[name="' + n + '"]:checked'), function (i) { return i.value; }); }
  function enPerfil(e) {
    var caja = e.detail.caja, antes = e.detail.antes, u = e.detail.user;
    function poner(n) { caja.insertBefore(n, antes); return n; }
    // vuelta de mercado pago: solo informamos, no activamos nada
    if (/[?&]pago=volviste/.test(location.search)) poner(el('p', { 'class': 'mc-aviso ok', role: 'status', text: 'volviste de mercado pago. tu membresía se activa sola cuando mercado pago nos confirma el pago (suele tardar unos minutos). si ves "esperando confirmación", es eso.' }));
    var memb = poner(el('div', { 'class': 'cu-bloque mc-bloque' }, [el('h3', { text: 'mi membresía' }), el('p', { 'class': 'cu-nota', text: 'cargando…' })]));
    var club = poner(el('form', { 'class': 'cu-bloque mc-bloque mc-form', novalidate: true }, [el('h3', { text: 'mi perfil del club' }), el('p', { 'class': 'cu-nota', text: 'cargando…' })]));
    var favs = poner(el('div', { 'class': 'cu-bloque mc-bloque' }, [el('h3', { text: 'favoritos y colecciones' }), el('p', { 'class': 'cu-nota', text: 'cargando…' })]));
    var hist = poner(el('div', { 'class': 'cu-bloque mc-bloque' }, [el('h3', { text: 'lo último que leíste' })]));
    var nov = poner(el('div', { 'class': 'cu-bloque mc-bloque' }, [el('h3', { text: 'novedades para miembros' })]));
    var pag = poner(el('div', { 'class': 'cu-bloque mc-bloque' }, [el('h3', { text: 'historial de pagos' })]));
    var adm = poner(el('div', { hidden: true }));
    var borrar = poner(el('form', { 'class': 'cu-bloque mc-bloque mc-form', novalidate: true }, [el('h3', { text: 'borrar mi cuenta' }),
      el('p', { 'class': 'cu-nota', text: 'se borran tu cuenta, tu perfil, tus favoritos, tus resultados y tus mails guardados. no se puede deshacer. si tenés un plan pago activo, primero cancelalo.' }),
      el('label', null, ['escribí BORRAR para confirmar', el('input', { name: 'confirmar', autocomplete: 'off' })]),
      el('button', { type: 'submit', 'class': 'cu-btn sec', text: 'borrar mi cuenta para siempre' })]));
    borrar.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var v = borrar.querySelector('[name="confirmar"]').value.trim();
      if (v !== 'BORRAR') return aviso(borrar, 'error', 'escribí BORRAR (en mayúsculas) para confirmar.');
      var b = borrar.querySelector('button'); b.disabled = true;
      funcion('cuenta-borrar', { confirmar: 'BORRAR' }).then(function (r) {
        b.disabled = false;
        if (!r.data || !r.data.ok) return aviso(borrar, 'error', (r.data && r.data.error) || 'no pudimos borrar la cuenta ahora.');
        cliente().then(function (sb) { return sb.auth.signOut(); }).catch(function () {}).then(function () { try { localStorage.removeItem('sb-kjnvcwpqegoqtjfawrks-auth-token'); } catch (e2) {} location.href = '/?cuenta=borrada'; });
      });
    });
    conSesion().then(function (x) {
      var sb = x.sb; if (!x.s) return;
      // membresía
      Promise.all([miMembresia(), planes().catch(function () { return []; })]).then(function (r) {
        var m = r[0], nombres = {}; r[1].forEach(function (p) { nombres[p.id] = p.nombre; });
        memb.innerHTML = ''; memb.appendChild(el('h3', { text: 'mi membresía' }));
        var vigente = m && /^(activa|cancelada)$/.test(m.estado) && (!m.renovacion_at || new Date(m.renovacion_at) > new Date());
        var plan = vigente ? m.plan : 'visitor';
        memb.appendChild(el('dl', { 'class': 'exh-cifras', style: 'border:0' }, [
          el('div', null, [el('dt', { text: nombres[plan] || plan }), el('dd', { text: 'tu plan' + (vigente && m.fundador ? ' · precio fundador' : '') })]),
          el('div', null, [el('dt', { text: m ? (ESTADO[m.estado] || m.estado).split(' (')[0] : 'gratis' }), el('dd', { text: m ? (ESTADO[m.estado] || '') : 'cuenta gratuita, sin pagos' })]),
          m && m.renovacion_at ? el('div', null, [el('dt', { text: fecha(m.renovacion_at) }), el('dd', { text: m.estado === 'cancelada' ? 'acceso hasta' : 'próxima renovación' })]) : null]));
        var acc = el('div', { 'class': 'cu-fila' }, [el('a', { href: '/members-club', 'class': 'cu-btn', text: vigente && plan !== 'icon' ? 'mejorar mi plan' : vigente ? 'ver planes' : 'ver planes del club' })]);
        if (m && /^(activa|pendiente|pago_rechazado)$/.test(m.estado) && m.plan !== 'visitor') {
          var cancelar = el('button', { type: 'button', 'class': 'cu-link', text: 'cancelar mi suscripción', on: { click: function () {
            if (cancelar.dataset.ok !== '1') { cancelar.dataset.ok = '1'; cancelar.textContent = 'tocá de nuevo para confirmar la baja'; return; }
            cancelar.disabled = true;
            funcion('mp-cancelar', {}).then(function (rr) {
              cancelar.disabled = false;
              if (rr.data && rr.data.ok) { aviso(memb, 'ok', 'listo, cancelaste la renovación. ' + (rr.data.renovacion_at ? 'seguís con acceso hasta el ' + fecha(rr.data.renovacion_at) + '.' : '')); setTimeout(function () { window.__seleCuenta.repintar(); }, 2500); }
              else aviso(memb, 'error', (rr.data && rr.data.error) || 'no pudimos cancelar ahora. probá en unos minutos.');
            });
          } } });
          acc.appendChild(cancelar);
        }
        memb.appendChild(acc);
      });
      // perfil del club
      sb.from('perfil_miembro').select('*').eq('user_id', x.s.user.id).maybeSingle().then(function (r) {
        var p = r.data || {}, n = p.notificaciones || {};
        club.innerHTML = '';
        var foto = el('img', { 'class': 'mc-avatar', alt: 'tu foto de perfil', src: seguro(p.avatar_url) || 'data:image/gif;base64,R0lGODlhAQABAAAAACw=' });
        var archivo = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', name: 'foto' });
        [el('h3', { text: 'mi perfil del club' }),
          el('div', { 'class': 'mc-fila' }, [foto, el('label', null, ['foto (jpg, png o webp, hasta 2 mb)', archivo])]),
          el('label', null, ['nombre de usuario', el('input', { name: 'usuario', value: p.usuario || '', placeholder: 'ej: sele.fan', maxlength: '30', autocomplete: 'nickname' })]),
          el('p', { 'class': 'cu-nota', text: 'minúsculas, números, punto o guion bajo (3 a 30).' }),
          el('fieldset', { style: 'border:0;padding:0;margin:0' }, [el('legend', { 'class': 'exh-k', text: 'países que seguís' })].concat(PAISES.map(function (c) { return chk('paises', c[0], c[1], (p.paises || []).indexOf(c[0]) >= 0); }))),
          el('fieldset', { style: 'border:0;padding:0;margin:0' }, [el('legend', { 'class': 'exh-k', text: 'intereses' })].concat(INTERESES.map(function (i) { return chk('intereses', i, i, (p.intereses || []).indexOf(i) >= 0); }))),
          el('fieldset', { style: 'border:0;padding:0;margin:0' }, [el('legend', { 'class': 'exh-k', text: 'avisos' }), chk('notif', 'novedades', 'novedades del club', n.novedades !== false), chk('notif', 'eventos', 'eventos de mi calendario', n.eventos !== false)]),
          chk('sonido', '1', 'activar sonidos de la web (vienen apagados)', !!p.sonido),
          el('button', { type: 'submit', 'class': 'cu-btn', text: 'guardar mi perfil del club' })].forEach(function (k) { club.appendChild(k); });
        archivo.addEventListener('change', function () {
          var f = archivo.files && archivo.files[0]; if (!f) return;
          if (f.size > 2 * 1024 * 1024 || !/^image\/(jpeg|png|webp)$/.test(f.type)) return aviso(club, 'error', 'la foto tiene que ser jpg, png o webp y pesar menos de 2 mb.');
          var ruta = x.s.user.id + '/avatar.' + f.type.split('/')[1];
          sb.storage.from('avatares').upload(ruta, f, { upsert: true, contentType: f.type, cacheControl: '3600' }).then(function (rr) {
            if (rr.error) return aviso(club, 'error', 'no pudimos subir la foto.');
            var url = sb.storage.from('avatares').getPublicUrl(ruta).data.publicUrl + '?v=' + Date.now();
            p.avatar_url = url; foto.src = url;
            sb.from('perfil_miembro').upsert({ user_id: x.s.user.id, avatar_url: url }).then(function () { aviso(club, 'ok', 'foto actualizada ✓'); });
          });
        });
        club.onsubmit = function (ev) {
          ev.preventDefault();
          var us = club.querySelector('[name="usuario"]').value.trim().toLowerCase();
          if (us && !/^[a-z0-9_.]{3,30}$/.test(us)) return aviso(club, 'error', 'el usuario solo puede tener minúsculas, números, punto o guion bajo (3 a 30).');
          var nn = marcados(club, 'notif');
          sb.from('perfil_miembro').upsert({ user_id: x.s.user.id, usuario: us || null, paises: marcados(club, 'paises'), intereses: marcados(club, 'intereses'), notificaciones: { novedades: nn.indexOf('novedades') >= 0, eventos: nn.indexOf('eventos') >= 0 }, sonido: !!club.querySelector('[name="sonido"]:checked') })
            .then(function (rr) { aviso(club, rr.error ? 'error' : 'ok', rr.error ? (/duplicate|unique/i.test(rr.error.message || '') ? 'ese usuario ya está en uso.' : 'no pudimos guardar.') : 'perfil del club guardado ✓'); });
        };
      });
      // favoritos y colecciones
      function pintarFavs() {
        Promise.all([sb.from('favoritos').select('*').order('creado_at', { ascending: false }).limit(60), sb.from('colecciones').select('*').order('creado_at')]).then(function (r) {
          var fs = r[0].data || [], cs = r[1].data || [];
          favs.innerHTML = ''; favs.appendChild(el('h3', { text: 'favoritos y colecciones' }));
          if (!fs.length) favs.appendChild(el('p', { 'class': 'cu-nota', text: 'todavía no guardaste nada. tocá "guardar" en las notas del club o en los eventos de experiences.' }));
          else favs.appendChild(el('ul', { 'class': 'exh-lista' }, fs.map(function (f) {
            var sel = el('select', { 'aria-label': 'colección de ' + f.titulo, on: { change: function () { sb.from('favoritos').update({ coleccion_id: sel.value || null }).eq('id', f.id).then(function () {}); } } },
              [el('option', { value: '', text: 'sin colección' })].concat(cs.map(function (c) { return el('option', { value: c.id, text: c.nombre, selected: f.coleccion_id === c.id || null }); })));
            return el('li', null, [el('p', { 'class': 'exh-meta', text: f.tipo + (f.fecha_evento ? ' · ' + fecha(f.fecha_evento) : '') }), el('h4', null, [seguro(f.url) || /^\//.test(f.url || '') ? el('a', { href: f.url, text: f.titulo }) : f.titulo]),
              el('div', { 'class': 'mc-fila' }, [sel, el('button', { type: 'button', 'class': 'cu-link', text: 'quitar', on: { click: function () { sb.from('favoritos').delete().eq('id', f.id).then(pintarFavs); } } })])]);
          })));
          var nueva = el('form', { 'class': 'mc-fila', style: 'margin-top:14px' }, [el('input', { name: 'col', placeholder: 'nueva colección (ej: looks de invierno)', maxlength: '60', 'aria-label': 'nombre de la colección nueva', style: 'flex:1;min-width:200px;padding:10px' }), el('button', { type: 'submit', 'class': 'cu-btn sec', text: 'crear colección' })]);
          nueva.onsubmit = function (ev) { ev.preventDefault(); var n2 = nueva.querySelector('input').value.trim(); if (!n2) return; sb.from('colecciones').insert({ user_id: x.s.user.id, nombre: n2 }).then(pintarFavs); };
          if (cs.length) favs.appendChild(el('p', { 'class': 'cu-nota', text: 'tus colecciones: ' + cs.map(function (c) { return c.nombre; }).join(' · ') }));
          favs.appendChild(nueva);
        });
      }
      pintarFavs();
      sb.from('historial_lectura').select('*').order('visto_at', { ascending: false }).limit(10).then(function (r) {
        var hs = r.data || [];
        hist.appendChild(hs.length ? el('ul', { 'class': 'exh-lista' }, hs.map(function (h) { return el('li', null, [el('p', { 'class': 'exh-meta', text: fecha(h.visto_at) }), el('h4', null, [/^\//.test(h.url || '') ? el('a', { href: h.url, text: h.titulo }) : h.titulo])]); })) : el('p', { 'class': 'cu-nota', text: 'cuando leas notas del club, aparecen acá para que sigas donde dejaste.' }));
      });
      sb.from('novedades_miembros').select('*').order('publicado_at', { ascending: false }).limit(10).then(function (r) {
        var ns = r.data || [];
        nov.appendChild(ns.length ? el('ul', { 'class': 'exh-lista' }, ns.map(function (n2) { return el('li', null, [el('p', { 'class': 'exh-meta', text: fecha(n2.publicado_at) + ' · ' + n2.nivel_minimo }), el('h4', { text: n2.titulo }), n2.cuerpo ? el('p', { text: n2.cuerpo }) : null]); })) : el('p', { 'class': 'cu-nota', text: 'no hay novedades para tu plan por ahora.' }));
      });
      sb.from('pagos').select('creado_at,tipo,plan,periodo,monto,moneda,estado').order('creado_at', { ascending: false }).limit(30).then(function (r) {
        var ps = r.data || [];
        pag.appendChild(ps.length ? el('div', { 'class': 'mc-scroll' }, [el('table', { 'class': 'mc-tabla' }, [el('thead', null, [el('tr', null, ['fecha', 'movimiento', 'plan', 'monto', 'estado'].map(function (h) { return el('th', { text: h }); }))]),
          el('tbody', null, ps.map(function (p) { return el('tr', null, [fecha(p.creado_at), p.tipo || '', (p.plan || '') + (p.periodo ? ' · ' + p.periodo : ''), p.monto != null ? pesos(p.monto) : '—', p.estado || ''].map(function (c) { return el('td', { text: c }); })); }))])])
          : el('p', { 'class': 'cu-nota', text: 'no hay pagos registrados. nunca guardamos datos de tarjetas: los pagos los procesa mercado pago.' }));
      });
      esAdmin().then(function (ok) { if (!ok) return; adm.hidden = false; adm.className = 'cu-bloque mc-bloque'; adm.appendChild(el('h3', { text: 'administración' })); adm.appendChild(el('a', { href: '/admin', 'class': 'cu-btn', text: 'abrir el panel admin' })); });
    });
  }
  window.addEventListener('sele:perfil', enPerfil);

  /* ---------- favoritos rápidos ---------- */
  function botonGuardar(fav) {
    var b = el('button', { type: 'button', 'class': 'cu-link mc-guardar', style: 'margin-top:8px;font-size:12px', text: 'guardar ♡' });
    b.addEventListener('click', function () {
      if (!sesion()) { b.textContent = 'iniciá sesión para guardar'; return; }
      conSesion().then(function (x) {
        x.sb.from('favoritos').insert(Object.assign({ user_id: x.s.user.id }, fav)).then(function (r) {
          if (!r.error) { b.textContent = 'guardado ✓'; b.disabled = true; return; }
          b.textContent = fav.tipo === 'evento' && /row-level|policy/i.test(r.error.message || '') ? 'el calendario personal es para insider e icon' : /duplicate|unique/i.test(r.error.message || '') ? 'ya estaba guardado' : 'no se pudo guardar';
        });
      });
    });
    return b;
  }
  function eventosGuardables() {
    var sec = document.getElementById('experiences'); if (!sec || sec.__mc) return; sec.__mc = true;
    Array.prototype.forEach.call(sec.querySelectorAll('.exh-bloque:first-of-type .exh-lista > li'), function (li) {
      var h = li.querySelector('h4'), meta = li.querySelector('.exh-meta'); if (!h) return;
      var t = h.textContent.slice(0, 200), clave = ('evento:' + (meta ? meta.textContent : '') + ':' + t).slice(0, 200);
      li.appendChild(botonGuardar({ tipo: 'evento', clave: clave, titulo: t, url: '/experiences' }));
    });
  }

  /* ---------- contenidos del club en cada sala ---------- */
  function tarjeta(c) {
    return el('a', { 'class': 'mc-tarjeta', href: '/club/' + c.slug }, [
      seguro(c.portada_url) ? el('img', { src: c.portada_url, alt: '', loading: 'lazy' }) : null,
      el('p', { 'class': 'exh-meta', text: (NOM_NIVEL[c.nivel_acceso] || c.nivel_acceso) + (c.anticipado_hasta && new Date(c.anticipado_hasta) > new Date() ? ' · acceso anticipado' : '') + ' · ' + c.tipo.replace('_', ' ') }),
      el('h4', { text: c.titulo }), c.bajada ? el('p', { text: c.bajada }) : null]);
  }
  function llenarSlots() {
    var slots = document.querySelectorAll('.exh-club-slot:not([data-ok])'); if (!slots.length) return;
    cliente().then(function (sb) { return sb.from('contenidos').select('slug,tipo,seccion,pais,titulo,bajada,portada_url,nivel_acceso,anticipado_hasta,publicado_at').eq('publicado', true).order('publicado_at', { ascending: false }).limit(60); }).then(function (r) {
      var cs = r.data || [];
      Array.prototype.forEach.call(slots, function (s) {
        s.setAttribute('data-ok', '1');
        var mios = cs.filter(function (c) { return c.seccion === s.getAttribute('data-seccion'); });
        s.appendChild(mios.length ? el('div', { 'class': 'mc-tarjetas' }, mios.map(tarjeta)) : el('p', { 'class': 'exh-vacio' }, ['todavía no hay notas del club en esta sala. ', el('a', { href: '/members-club', text: 'conocé el members club' }), '.']));
      });
    }).catch(function () {});
  }

  /* ---------- una nota del club: /club/<slug> ---------- */
  function pintarContenido() {
    var s = seccion('club-contenido', 'contenido del club'); if (!s) return;
    var slug = (location.pathname.split('/')[2] || '').toLowerCase();
    s.innerHTML = ''; s.appendChild(el('p', { 'class': 'exh-vacio', text: 'cargando…' }));
    cliente().then(function (sb) {
      if (!slug) return sb.from('contenidos').select('slug,tipo,seccion,titulo,bajada,portada_url,nivel_acceso,anticipado_hasta').eq('publicado', true).order('publicado_at', { ascending: false }).limit(60).then(function (r) {
        s.innerHTML = ''; s.appendChild(cab('', 'members club', 'notas del club', 'todo lo que se publicó para el club. cada nota dice para qué plan es.'));
        s.appendChild((r.data || []).length ? el('div', { 'class': 'mc-tarjetas' }, r.data.map(tarjeta)) : el('p', { 'class': 'exh-vacio', text: 'todavía no hay notas publicadas.' }));
      });
      return sb.from('contenidos').select('*').eq('slug', slug).maybeSingle().then(function (r) {
        var c = r.data; s.innerHTML = '';
        if (!c) { s.appendChild(cab('', 'members club', 'no encontramos esta nota')); s.appendChild(el('p', null, [el('a', { href: '/club', text: 'ver todas las notas del club' })])); return; }
        document.title = c.titulo + ' · Asia by Sele';
        s.appendChild(cab('', (NOM_NIVEL[c.nivel_acceso] || '') + ' · ' + c.tipo.replace('_', ' '), c.titulo, c.bajada));
        if (seguro(c.portada_url)) s.appendChild(el('figure', { style: 'margin:24px 0' }, [el('img', { src: c.portada_url, alt: '', style: 'width:100%;max-height:70vh;object-fit:cover' }), c.portada_credito ? el('figcaption', { 'class': 'exh-fuente', text: 'imagen: ' + c.portada_credito }) : null]));
        var cuerpo = el('div', { 'class': 'mc-cuerpo' }); s.appendChild(cuerpo);
        sb.from('contenidos_cuerpo').select('*').eq('contenido_id', c.id).maybeSingle().then(function (rb) {
          var b = rb.data;
          if (b && b.cuerpo != null) {
            String(b.cuerpo).split(/\n{2,}/).forEach(function (par) { if (par.trim()) cuerpo.appendChild(el('p', { text: par.trim() })); });
            (Array.isArray(b.galeria) ? b.galeria : []).forEach(function (g) { if (seguro(g.url)) cuerpo.appendChild(el('figure', null, [el('img', { src: g.url, alt: g.alt || '', loading: 'lazy', style: 'width:100%' }), g.credito ? el('figcaption', { 'class': 'exh-fuente', text: 'imagen: ' + g.credito }) : null])); });
            (Array.isArray(b.descargas) ? b.descargas : []).forEach(function (d) {
              var a = el('a', { 'class': 'exh-btn sec', href: '#', text: 'descargar ' + (d.nombre || 'archivo'), style: 'margin:6px 8px 6px 0' });
              a.addEventListener('click', function (ev) { ev.preventDefault(); sb.storage.from('exclusivo').createSignedUrl(d.ruta, 120).then(function (rs) { if (rs.data) location.href = rs.data.signedUrl; else a.textContent = 'esta descarga no está disponible para tu plan'; }); });
              cuerpo.appendChild(a);
            });
            if (sesion()) conSesion().then(function (x) { if (x.s) x.sb.from('historial_lectura').upsert({ user_id: x.s.user.id, clave: 'contenido:' + c.slug, titulo: c.titulo.slice(0, 200), url: '/club/' + c.slug, visto_at: new Date().toISOString() }).then(function () {}); });
          } else {
            if (c.vista_previa) cuerpo.appendChild(el('p', { text: c.vista_previa }));
            var req = c.anticipado_hasta && new Date(c.anticipado_hasta) > new Date() && NIVEL[c.nivel_acceso] < 2 ? 'insider' : c.nivel_acceso;
            cuerpo.appendChild(el('div', { 'class': 'mc-candado' }, [el('p', { 'class': 'exh-k', text: 'contenido ' + (NOM_NIVEL[req] || req) }),
              el('h3', { text: req === 'visitor' ? 'creá tu cuenta gratis para leer la nota completa' : 'esta nota es para miembros ' + (req === 'icon' ? 'icon' : 'insider e icon') }),
              el('p', { 'class': 'cu-nota', text: c.anticipado_hasta && req !== c.nivel_acceso ? 'acceso anticipado: se abre para todes el ' + fecha(c.anticipado_hasta) + '.' : 'te mostramos un adelanto. el resto se abre con tu plan.' }),
              el('div', { 'class': 'exh-acciones' }, [el('a', { 'class': 'exh-btn', href: req === 'visitor' ? '/registro' : '/members-club', text: req === 'visitor' ? 'crear cuenta gratis' : 'ver planes' }), sesion() ? null : el('a', { 'class': 'exh-btn sec', href: '/cuenta', text: 'ya tengo cuenta' })])]));
          }
          var fs = (Array.isArray(c.fuentes) ? c.fuentes : []).filter(function (f) { return seguro(f.url); });
          if (fs.length) s.appendChild(el('details', { 'class': 'exh-fuentes', open: true }, [el('summary', { text: 'fuentes' }), el('ul', null, fs.map(function (f) { return el('li', null, [el('a', { href: f.url, target: '_blank', rel: 'noopener', text: f.nombre || f.name || f.url })]); }))]));
          s.appendChild(botonGuardar({ tipo: 'contenido', clave: 'contenido:' + c.slug, titulo: c.titulo.slice(0, 200), url: '/club/' + c.slug }));
        });
      });
    }).catch(function () { s.innerHTML = ''; s.appendChild(el('p', { 'class': 'exh-vacio', text: 'no pudimos cargar la nota. revisá tu conexión.' })); });
  }

  /* ---------- PANEL ADMIN (/admin) ---------- */
  function pintarAdmin() {
    var s = seccion('panel-admin', 'panel de administración'); if (!s) return;
    s.innerHTML = ''; s.appendChild(cab('', 'asia by sele · administración', 'panel'));
    esAdmin().then(function (ok) {
      if (!ok) { s.appendChild(el('p', { 'class': 'exh-vacio' }, ['esta página es solo para la administración del sitio. ', el('a', { href: '/cuenta', text: 'ir a mi cuenta' }), '.'])); return; }
      conSesion().then(function (x) { adminResumen(s, x.sb); adminMiembros(s, x.sb); adminPlanes(s, x.sb); adminContenidos(s, x.sb); adminNovedades(s, x.sb); adminWebhooks(s, x.sb); });
    });
  }
  function adminResumen(s, sb) {
    var b = s.appendChild(bloque('resumen', [el('p', { 'class': 'cu-nota', text: 'cargando…' })]));
    sb.rpc('admin_resumen').then(function (r) {
      var d = r.data || {}; b.lastChild.remove();
      var pp = d.por_plan || {};
      b.appendChild(el('dl', { 'class': 'exh-cifras' }, [['usuarios', d.usuarios], ['activos en 30 días', d.usuarios_30d], ['insider vigentes', pp.insider || 0], ['icon vigentes', pp.icon || 0], ['pagos confirmados', d.pagos_confirmados], ['ingresos confirmados', pesos(d.ingresos_confirmados)], ['newsletter activo', d.newsletter], ['contenidos', d.contenidos]].map(function (k) { return el('div', null, [el('dt', { text: String(k[1] == null ? 0 : k[1]) }), el('dd', { text: k[0] })]); })));
      b.appendChild(el('p', { 'class': 'cu-nota', text: 'los números salen de la base; los ingresos cuentan solo pagos confirmados por mercado pago.' }));
    });
  }
  function adminMiembros(s, sb) {
    var b = s.appendChild(bloque('miembros', [el('p', { 'class': 'cu-nota', text: 'cargando…' })]));
    sb.rpc('admin_miembros').then(function (r) {
      var ms = r.data || []; b.lastChild.remove();
      b.appendChild(el('div', { 'class': 'mc-scroll' }, [el('table', { 'class': 'mc-tabla' }, [el('thead', null, [el('tr', null, ['mail', 'nombre', 'alta', 'verificado', 'plan', 'estado', 'renueva', 'origen'].map(function (h) { return el('th', { text: h }); }))]),
        el('tbody', null, ms.map(function (m) { return el('tr', null, [m.email, m.nombre || '', fecha(m.alta_at), m.verificado ? 'sí' : 'no', (m.plan || 'visitor') + (m.fundador ? ' · fundador' : ''), m.estado || '—', fecha(m.renovacion_at), m.origen || '—'].map(function (c) { return el('td', { text: c }); })); }))])]));
      var f = el('form', { 'class': 'mc-form', style: 'margin-top:24px' }, [el('p', { 'class': 'exh-k', text: 'asignar una membresía a mano (cortesía, colaboración, corrección)' }),
        el('label', null, ['persona', el('select', { name: 'u' }, ms.map(function (m) { return el('option', { value: m.user_id, text: m.email }); }))]),
        el('label', null, ['plan', el('select', { name: 'p' }, ['visitor', 'insider', 'icon'].map(function (p) { return el('option', { value: p, text: p }); }))]),
        el('label', null, ['estado', el('select', { name: 'e' }, ['activa', 'cancelada', 'vencida'].map(function (p) { return el('option', { value: p, text: p }); }))]),
        el('label', null, ['vence el (vacío = sin vencimiento)', el('input', { type: 'date', name: 'r' })]),
        chk('f', '1', 'cuenta como fundador', false),
        el('button', { type: 'submit', 'class': 'cu-btn', text: 'guardar membresía' })]);
      f.onsubmit = function (ev) {
        ev.preventDefault(); var g = function (n) { return f.querySelector('[name="' + n + '"]').value; };
        sb.rpc('admin_set_membresia', { p_user: g('u'), p_plan: g('p'), p_estado: g('e'), p_fundador: !!f.querySelector('[name="f"]:checked'), p_renovacion: g('r') ? new Date(g('r') + 'T23:59:59-03:00').toISOString() : null })
          .then(function (rr) { aviso(f, rr.error ? 'error' : 'ok', rr.error ? 'no se pudo: ' + rr.error.message : 'membresía guardada ✓ (recargá para ver la tabla)'); });
      };
      b.appendChild(f);
    });
  }
  function adminPlanes(s, sb) {
    var b = s.appendChild(bloque('precios y configuración', []));
    Promise.all([sb.from('planes').select('*').order('nivel'), sb.from('config').select('*')]).then(function (r) {
      (r[0].data || []).filter(function (p) { return p.id !== 'visitor'; }).forEach(function (p) {
        var f = el('form', { 'class': 'mc-form', style: 'margin-bottom:28px' }, [el('p', { 'class': 'exh-k', text: p.nombre }),
          el('label', null, ['precio mensual (ars)', el('input', { type: 'number', min: '0', step: '1', name: 'pm', value: p.precio_mensual })]),
          el('label', null, ['precio anual (ars)', el('input', { type: 'number', min: '0', step: '1', name: 'pa', value: p.precio_anual })]),
          el('label', null, ['precio fundador mensual (ars)', el('input', { type: 'number', min: '0', step: '1', name: 'pf', value: p.precio_fundador_mensual == null ? '' : p.precio_fundador_mensual })]),
          el('label', null, ['lugares fundadores', el('input', { type: 'number', min: '0', step: '1', name: 'cf', value: p.cupos_fundador })]),
          el('label', null, ['beneficios (uno por línea)', el('textarea', { name: 'bn' }, [(p.beneficios || []).join('\n')])]),
          chk('ac', '1', 'plan a la venta', p.activo),
          el('button', { type: 'submit', 'class': 'cu-btn', text: 'guardar ' + p.nombre.toLowerCase() })]);
        f.onsubmit = function (ev) {
          ev.preventDefault(); var g = function (n) { return f.querySelector('[name="' + n + '"]').value; };
          sb.from('planes').update({ precio_mensual: parseInt(g('pm'), 10) || 0, precio_anual: parseInt(g('pa'), 10) || 0, precio_fundador_mensual: g('pf') === '' ? null : parseInt(g('pf'), 10), cupos_fundador: parseInt(g('cf'), 10) || 0, beneficios: g('bn').split('\n').map(function (x) { return x.trim(); }).filter(Boolean), activo: !!f.querySelector('[name="ac"]:checked') }).eq('id', p.id)
            .then(function (rr) { delete cache.planes; aviso(f, rr.error ? 'error' : 'ok', rr.error ? 'no se pudo: ' + rr.error.message : 'guardado ✓. las suscripciones que ya existen mantienen su precio.'); });
        };
        b.appendChild(f);
      });
      var cfg = {}; (r[1].data || []).forEach(function (c) { cfg[c.clave] = c.valor || {}; });
      var fc = el('form', { 'class': 'mc-form' }, [el('p', { 'class': 'exh-k', text: 'opciones' }),
        chk('promo', '1', 'promoción de precio fundador activa', !!(cfg.promo_fundadores || {}).activa),
        chk('google', '1', 'mostrar "entrar con google" (antes activá el proveedor google en supabase)', !!(cfg.login_google || {}).activo),
        el('button', { type: 'submit', 'class': 'cu-btn sec', text: 'guardar opciones' })]);
      fc.onsubmit = function (ev) {
        ev.preventDefault();
        sb.from('config').upsert([{ clave: 'promo_fundadores', valor: { activa: !!fc.querySelector('[name="promo"]:checked') } }, { clave: 'login_google', valor: { activo: !!fc.querySelector('[name="google"]:checked') } }])
          .then(function (rr) { delete cache.config; aviso(fc, rr.error ? 'error' : 'ok', rr.error ? 'no se pudo: ' + rr.error.message : 'opciones guardadas ✓'); });
      };
      b.appendChild(fc);
    });
  }
  var TIPOS = ['articulo', 'edicion', 'guia', 'moodboard', 'idol_closet', 'beauty_library', 'exposicion', 'coleccion', 'novedad'];
  var SECCIONES = ['archivo', 'beauty', 'entretenimiento', 'experiencias', 'corea', 'japon', 'china', 'argentina', 'comunidad'];
  function adminContenidos(s, sb) {
    var b = s.appendChild(bloque('contenidos (cms)', []));
    var lista = el('div'), form = el('form', { 'class': 'mc-form', style: 'margin-top:28px' });
    b.appendChild(lista); b.appendChild(form);
    function cargar() {
      sb.from('contenidos').select('id,slug,titulo,tipo,seccion,nivel_acceso,publicado,actualizado_at').order('actualizado_at', { ascending: false }).then(function (r) {
        lista.innerHTML = '';
        var cs = r.data || [];
        lista.appendChild(cs.length ? el('div', { 'class': 'mc-scroll' }, [el('table', { 'class': 'mc-tabla' }, [el('thead', null, [el('tr', null, ['título', 'sala', 'nivel', 'estado', ''].map(function (h) { return el('th', { text: h }); }))]),
          el('tbody', null, cs.map(function (c) { return el('tr', null, [el('td', { text: c.titulo }), el('td', { text: c.seccion || '' }), el('td', { text: c.nivel_acceso }), el('td', { text: c.publicado ? 'publicado' : 'borrador' }),
            el('td', null, [el('button', { type: 'button', 'class': 'cu-link', text: 'editar', on: { click: function () { editar(c.id); } } })])]); }))])]) : el('p', { 'class': 'cu-nota', text: 'no hay contenidos todavía. creá el primero abajo.' }));
      });
    }
    function editar(id) {
      if (!id) return armar({}, {});
      Promise.all([sb.from('contenidos').select('*').eq('id', id).maybeSingle(), sb.from('contenidos_cuerpo').select('*').eq('contenido_id', id).maybeSingle()]).then(function (r) { armar(r[0].data || {}, r[1].data || {}); form.scrollIntoView({ behavior: 'smooth' }); });
    }
    function sel(n, ops, v) { return el('select', { name: n }, ops.map(function (o) { return el('option', { value: o, text: o || '—', selected: o === (v || '') || null }); })); }
    function armar(c, cu) {
      form.innerHTML = '';
      [el('p', { 'class': 'exh-k', text: c.id ? 'editar contenido' : 'contenido nuevo' }),
        el('label', null, ['título', el('input', { name: 'titulo', value: c.titulo || '', maxlength: '160', required: true })]),
        el('label', null, ['dirección (slug: minúsculas y guiones)', el('input', { name: 'slug', value: c.slug || '', maxlength: '90', pattern: '[a-z0-9]+(-[a-z0-9]+)*' })]),
        el('label', null, ['tipo', sel('tipo', TIPOS, c.tipo || 'articulo')]),
        el('label', null, ['sala', sel('seccion', SECCIONES, c.seccion || 'archivo')]),
        el('label', null, ['país', sel('pais', ['', 'kr', 'jp', 'cn', 'ar'], c.pais)]),
        el('label', null, ['para quién', sel('nivel', ['public', 'visitor', 'insider', 'icon'], c.nivel_acceso || 'public')]),
        el('label', null, ['acceso anticipado para insider hasta (opcional)', el('input', { type: 'date', name: 'anticipado', value: c.anticipado_hasta ? c.anticipado_hasta.slice(0, 10) : '' })]),
        el('label', null, ['bajada (máx. 400)', el('textarea', { name: 'bajada', maxlength: '400' }, [c.bajada || ''])]),
        el('label', null, ['adelanto que ve todo el mundo (máx. 1200)', el('textarea', { name: 'previa', maxlength: '1200' }, [c.vista_previa || ''])]),
        el('label', null, ['cuerpo completo (protegido según el nivel). separá párrafos con una línea en blanco', el('textarea', { name: 'cuerpo', style: 'min-height:240px' }, [cu.cuerpo || ''])]),
        el('label', null, ['imagen de portada (url https, con permiso de uso)', el('input', { name: 'portada', value: c.portada_url || '' })]),
        el('label', null, ['crédito y licencia de la imagen (obligatorio si hay imagen): autor · fuente · licencia', el('input', { name: 'credito', value: c.portada_credito || '' })]),
        el('label', null, ['fuentes, una por línea: nombre | https://…', el('textarea', { name: 'fuentes' }, [(Array.isArray(c.fuentes) ? c.fuentes : []).map(function (f) { return (f.nombre || f.name || '') + ' | ' + f.url; }).join('\n')])]),
        chk('publicado', '1', 'publicado', !!c.publicado),
        el('div', { 'class': 'mc-fila' }, [el('button', { type: 'submit', 'class': 'cu-btn', text: 'guardar' }), c.id ? el('button', { type: 'button', 'class': 'cu-link', text: 'nuevo', on: { click: function () { armar({}, {}); } } }) : null,
          c.id ? el('button', { type: 'button', 'class': 'cu-link', text: 'borrar este contenido', on: { click: function (ev) { var bt = ev.target; if (bt.dataset.ok !== '1') { bt.dataset.ok = '1'; bt.textContent = 'tocá de nuevo para borrar'; return; } sb.from('contenidos').delete().eq('id', c.id).then(function () { armar({}, {}); cargar(); }); } } }) : null])].forEach(function (k) { form.appendChild(k); });
      form.onsubmit = function (ev) {
        ev.preventDefault(); var g = function (n) { return form.querySelector('[name="' + n + '"]').value.trim(); };
        var titulo = g('titulo'), slug = g('slug') || titulo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 90);
        if (!titulo) return aviso(form, 'error', 'falta el título.');
        if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return aviso(form, 'error', 'la dirección solo puede tener minúsculas, números y guiones.');
        if (g('portada') && !/^https:\/\//.test(g('portada'))) return aviso(form, 'error', 'la imagen tiene que ser una dirección https.');
        if (g('portada') && !g('credito')) return aviso(form, 'error', 'toda imagen necesita su crédito y licencia. si no los tenés, dejá la imagen vacía (queda "pendiente de material visual").');
        var fuentes = g('fuentes').split('\n').map(function (l) { var p = l.split('|'); return { nombre: (p[0] || '').trim(), url: (p.slice(1).join('|') || '').trim() }; }).filter(function (f) { return /^https?:\/\//.test(f.url); });
        var fila = { titulo: titulo, slug: slug, tipo: g('tipo'), seccion: g('seccion'), pais: g('pais') || null, nivel_acceso: g('nivel'), anticipado_hasta: g('anticipado') ? new Date(g('anticipado') + 'T23:59:59-03:00').toISOString() : null, bajada: g('bajada') || null, vista_previa: g('previa') || null, portada_url: g('portada') || null, portada_credito: g('credito') || null, fuentes: fuentes, publicado: !!form.querySelector('[name="publicado"]:checked') };
        if (fila.publicado && !c.publicado) fila.publicado_at = new Date().toISOString();
        var q = c.id ? sb.from('contenidos').update(fila).eq('id', c.id).select('id').single() : sb.from('contenidos').insert(fila).select('id').single();
        q.then(function (r) {
          if (r.error) return aviso(form, 'error', /duplicate|unique/i.test(r.error.message || '') ? 'ya existe un contenido con esa dirección.' : 'no se pudo guardar: ' + r.error.message);
          sb.from('contenidos_cuerpo').upsert({ contenido_id: r.data.id, cuerpo: form.querySelector('[name="cuerpo"]').value }).then(function (rc) {
            aviso(form, rc.error ? 'error' : 'ok', rc.error ? 'la ficha se guardó pero el cuerpo no: ' + rc.error.message : 'guardado ✓'); c.id = r.data.id; c.publicado = fila.publicado; cargar();
          });
        });
      };
    }
    cargar(); armar({}, {});
  }
  function adminNovedades(s, sb) {
    var b = s.appendChild(bloque('novedades para miembros', []));
    var f = el('form', { 'class': 'mc-form' }, [el('label', null, ['título', el('input', { name: 't', maxlength: '160' })]), el('label', null, ['texto', el('textarea', { name: 'c' })]),
      el('label', null, ['para', el('select', { name: 'n' }, ['visitor', 'insider', 'icon'].map(function (o) { return el('option', { value: o, text: o + ' y más' }); }))]), el('button', { type: 'submit', 'class': 'cu-btn', text: 'publicar novedad' })]);
    var l = el('div'); b.appendChild(f); b.appendChild(l);
    function cargar() { sb.from('novedades_miembros').select('*').order('publicado_at', { ascending: false }).limit(20).then(function (r) { l.innerHTML = ''; (r.data || []).forEach(function (n) { l.appendChild(el('p', { 'class': 'cu-nota' }, [fecha(n.publicado_at) + ' · ' + n.nivel_minimo + ' · ' + n.titulo + ' ', el('button', { type: 'button', 'class': 'cu-link', text: 'quitar', on: { click: function () { sb.from('novedades_miembros').delete().eq('id', n.id).then(cargar); } } })])); }); }); }
    f.onsubmit = function (ev) { ev.preventDefault(); var t = f.querySelector('[name="t"]').value.trim(); if (!t) return aviso(f, 'error', 'falta el título.'); sb.from('novedades_miembros').insert({ titulo: t, cuerpo: f.querySelector('[name="c"]').value.trim() || null, nivel_minimo: f.querySelector('[name="n"]').value }).then(function (r) { aviso(f, r.error ? 'error' : 'ok', r.error ? r.error.message : 'publicada ✓'); f.reset(); cargar(); }); };
    cargar();
  }
  function adminWebhooks(s, sb) {
    var b = s.appendChild(bloque('avisos de mercado pago', []));
    sb.from('webhook_eventos').select('recibido_at,tipo,recurso_id,firma_ok,procesado,error').order('recibido_at', { ascending: false }).limit(30).then(function (r) {
      var ws = r.data || [];
      b.appendChild(ws.length ? el('div', { 'class': 'mc-scroll' }, [el('table', { 'class': 'mc-tabla' }, [el('thead', null, [el('tr', null, ['recibido', 'tipo', 'recurso', 'firma', 'procesado', 'error'].map(function (h) { return el('th', { text: h }); }))]),
        el('tbody', null, ws.map(function (w) { return el('tr', null, [new Date(w.recibido_at).toLocaleString('es-AR'), w.tipo || '', w.recurso_id || '', w.firma_ok ? 'ok' : 'no', w.procesado ? 'sí' : 'no', w.error || ''].map(function (c) { return el('td', { text: c }); })); }))])])
        : el('p', { 'class': 'cu-nota', text: 'todavía no llegó ningún aviso. aparecen acá cuando mercado pago esté configurado y haya movimientos.' }));
    });
  }

  /* ---------- login con google (solo si se activa en el panel) ---------- */
  function botonGoogle() {
    var c = document.querySelector('#cuenta .cu-caja'); if (!c || sesion() || c.querySelector('.mc-google')) return;
    config().then(function (cfg) {
      if (!(cfg.login_google && cfg.login_google.activo) || c.querySelector('.mc-google')) return;
      c.appendChild(el('button', { type: 'button', 'class': 'cu-btn sec mc-google', style: 'margin-top:14px', text: 'entrar con google', on: { click: function () { cliente().then(function (sb) { sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + '/cuenta' } }); }); } } }));
    }).catch(function () {});
  }

  /* ---------- conexión con las vistas ---------- */
  function segun(v) {
    if (v === 'membresia') pintarClub();
    else if (v === 'club') pintarContenido();
    else if (v === 'admin') pintarAdmin();
    else if (v === 'experiencias') eventosGuardables();
    else if (v === 'cuenta') setTimeout(botonGoogle, 400);
    if (/^(archivo|beauty|entretenimiento|experiencias)$/.test(v)) llenarSlots();
  }
  window.addEventListener('sele:vista', function (e) { segun(e.detail && e.detail.v); });
  window.addEventListener('sele:slots', function () { var v = html.getAttribute('data-vista'); if (v) segun(v); });
  function arranque() { if (!document.getElementById('root')) return setTimeout(arranque, 200); var v = html.getAttribute('data-vista'); if (v) segun(v); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arranque); else arranque();
})();
