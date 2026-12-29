/* cuenta.js · cuentas y suscripción de Asia by Sele (Supabase)
   - registro, inicio de sesión, recuperación y cambio de contraseña, cierre de sesión
   - perfil con datos, preferencias de mails y resultados del QUIZZ
   - suscripción gratuita al newsletter (con o sin cuenta). los planes pagos (members club) viven en membresia.js.
   Seguridad: las contraseñas las guarda Supabase cifradas; esta web solo usa la clave
   pública (publishable), pensada para ir en el navegador. Lo que cada persona puede ver o
   cambiar lo deciden las reglas (RLS) de la base de datos. */
(function () {
  'use strict';
  if (window.__seleCuenta) return;
  var SB_URL = 'https://kjnvcwpqegoqtjfawrks.supabase.co';
  var SB_KEY = 'sb_publishable_NuGSm2WIHENHHwGiKyS0-w_-sJitW5c';
  var SB_LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0'; // versión fija: una actualización ajena no puede romper el ingreso
  var CLAVE_SESION = 'sb-kjnvcwpqegoqtjfawrks-auth-token';
  var html = document.documentElement;
  var PREFS = [['novedades', 'últimas novedades'], ['moda', 'tendencias de moda'], ['musica', 'lanzamientos de k-pop, j-pop y c-pop'], ['dramas_anime', 'estrenos de dramas y anime'], ['eventos', 'eventos y actividades'], ['tiendas_ar', 'tiendas asiáticas en argentina']];

  /* ---------- estilos ---------- */
  var css =
    '#cuenta,#suscripcion{position:relative;z-index:1;width:min(760px,100%);max-width:760px;margin:0 auto;margin-left:auto !important;margin-right:auto !important;box-sizing:border-box;padding:calc(var(--alto-menu,72px) + 28px) clamp(12px,3vw,24px) 130px;font-family:Poppins,system-ui,sans-serif;color:#2E2238}' +
    '.cu-caja{display:flex;flex-direction:column;gap:18px;background:rgba(255,255,255,.78);border:1px solid #E7D9DE;padding:clamp(24px,5vw,44px) clamp(16px,4vw,36px);box-sizing:border-box}' +
    '.cu-k{margin:0;font-size:12px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:#7A2E5C}' +
    '.cu-caja h2{margin:0;font-size:clamp(26px,5vw,40px);line-height:1.1;font-weight:700;color:#4A2C5F}' +
    '.cu-caja h3{margin:0;font-size:17px;font-weight:700;color:#4A2C5F}' +
    '.cu-lead{margin:0;font-size:15px;line-height:1.6;color:#5C4A55}' +
    '.cu-tabs{display:flex;gap:6px;padding:4px;border-radius:999px;background:#F1E9FA;align-self:flex-start}' +
    '.cu-tab{min-height:40px;padding:0 18px;border:0;border-radius:999px;background:transparent;color:#4A2C5F;font:600 14px Poppins,system-ui,sans-serif;cursor:pointer}' +
    '.cu-tab[aria-selected="true"]{background:#4A2C5F;color:#FFFFFF}' +
    '.cu-form{display:flex;flex-direction:column;gap:14px}' +
    '.cu-fila{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media (max-width:520px){.cu-fila{grid-template-columns:1fr}}' +
    '.cu-campo{display:flex;flex-direction:column;gap:6px;font-size:13px;font-weight:600;color:#4A2C5F}' +
    '.cu-campo input{min-height:46px;padding:0 14px;border-radius:12px;border:1px solid #DCCBF2;background:#FFFFFF;color:#2E2238;font:400 16px Poppins,system-ui,sans-serif;box-sizing:border-box;width:100%}' +
    '.cu-campo input:focus{outline:2px solid #7A2E5C;outline-offset:1px;border-color:#7A2E5C}' +
    '.cu-campo input[aria-invalid="true"]{border-color:#C0525E;background:#FFF7F8}' +
    '.cu-ayuda{font-size:12px;font-weight:400;color:#5C4A55}' +
    '.cu-check{display:flex;gap:10px;align-items:flex-start;font-size:14px;line-height:1.5;color:#2E2238;cursor:pointer}' +
    '.cu-check input{width:20px;height:20px;margin:1px 0 0;flex:0 0 auto;accent-color:#7A2E5C}' +
    '.cu-check a{color:#7A2E5C}' +
    '.cu-prefs{display:grid;grid-template-columns:1fr 1fr;gap:8px 16px;padding:14px;border-radius:14px;background:#FAF6FF;border:1px solid #EFE7F7}@media (max-width:520px){.cu-prefs{grid-template-columns:1fr}}' +
    '.cu-btn{min-height:46px;padding:0 22px;border-radius:999px;border:1px solid #4A2C5F;background:#4A2C5F;color:#FFFFFF;font:600 15px Poppins,system-ui,sans-serif;cursor:pointer;align-self:flex-start}' +
    '.cu-btn.sec{background:#FFFFFF;color:#4A2C5F}.cu-btn[disabled]{opacity:.6;cursor:wait}' +
    '.cu-link{padding:0;border:0;background:none;color:#7A2E5C;font:600 14px Poppins,system-ui,sans-serif;text-decoration:underline;cursor:pointer;align-self:flex-start}' +
    '.cu-msj{margin:0;padding:12px 14px;border-radius:12px;font-size:14px;line-height:1.5}' +
    '.cu-msj.ok{background:#E3F4E1;color:#24451F}.cu-msj.error{background:#FBE4E6;color:#6A1F28}.cu-msj.info{background:#F1E9FA;color:#4A2C5F}' +
    '.cu-bloque{display:flex;flex-direction:column;gap:12px;padding:18px;border-radius:18px;background:#FFFFFF;border:1px solid #E7D9DE}' +
    '.cu-res{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px;font-size:14px}' +
    '.cu-res li{display:flex;justify-content:space-between;gap:10px;padding:8px 12px;border-radius:10px;background:#FAF6FF}' +
    '.cu-nota{margin:0;font-size:12px;line-height:1.6;color:#5C4A55}.cu-nota a{color:#7A2E5C}' +
    // menú: ingresar / mi perfil
    '.nv-cuenta{display:inline-flex;align-items:center;gap:6px;height:40px;padding:0 12px 0 10px;border-radius:999px;border:1px solid #DCCBF2;background:#FFFFFF;color:#3A2350;font:600 13px Poppins,sans-serif;text-decoration:none;white-space:nowrap}' +
    '.nv-cuenta:hover,.nv-cuenta:focus-visible{border-color:#7A2E5C;color:#7A2E5C;outline:none}' +
    '.nv-registro{display:inline-flex;align-items:center;height:40px;padding:0 14px;border-radius:999px;background:#4A2C5F;color:#FFFFFF;font:600 13px Poppins,sans-serif;text-decoration:none;white-space:nowrap}' +
    '.nv-perfil{display:none}html.con-sesion .nv-perfil{display:inline}html.con-sesion .nv-ingresar,html.con-sesion .nv-registro{display:none}' +
    '@media (max-width:820px){.nv-registro{display:none}.nv-cuenta{height:38px;padding:0 10px 0 8px;font-size:12.5px}}';
  var st = document.createElement('style'); st.id = 'cuenta-css'; st.textContent = css; document.head.appendChild(st);

  /* ---------- utilidades ---------- */
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'text') e.textContent = attrs[k];
      else if (k === 'on') Object.keys(attrs.on).forEach(function (ev) { e.addEventListener(ev, attrs.on[ev]); });
      else if (attrs[k] !== false && attrs[k] != null) e.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function campo(id, label, tipo, extra) {
    extra = extra || {};
    var input = el('input', { id: id, name: id, type: tipo, autocomplete: extra.ac || 'off', required: extra.req === false ? false : true, maxlength: extra.max || 120, inputmode: extra.im || false, 'aria-describedby': extra.ayuda ? id + '-ayuda' : false });
    return el('label', { 'class': 'cu-campo', 'for': id }, [label, input, extra.ayuda ? el('span', { id: id + '-ayuda', 'class': 'cu-ayuda', text: extra.ayuda }) : null]);
  }
  function check(id, kids, req) {
    return el('label', { 'class': 'cu-check', 'for': id }, [el('input', { type: 'checkbox', id: id, name: id, required: !!req })].concat(kids));
  }
  function msj(cont, tipo, texto) {
    var m = cont.querySelector('.cu-msj'); if (!m) { m = el('p', { 'class': 'cu-msj', role: tipo === 'error' ? 'alert' : 'status' }); cont.appendChild(m); }
    m.className = 'cu-msj ' + tipo; m.textContent = texto; m.hidden = !texto;
    if (texto) { var r = m.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight - 90) m.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    return m;
  }
  function valor(form, n) { var i = form.querySelector('[name="' + n + '"]'); return i ? (i.type === 'checkbox' ? i.checked : String(i.value || '').trim()) : ''; }
  function marcar(form, n, mal) { var i = form.querySelector('[name="' + n + '"]'); if (i) i.setAttribute('aria-invalid', mal ? 'true' : 'false'); return mal; }
  var MAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  function claveOk(p) { return p.length >= 8 && /[a-zA-Z]/.test(p) && /\d/.test(p); }
  function errorEnCriollo(e) {
    var m = String((e && (e.message || e.error_description || e.msg)) || e || '').toLowerCase();
    if (/invalid login credentials/.test(m)) return 'el mail o la contraseña no coinciden. revisalos y probá de nuevo.';
    if (/email not confirmed/.test(m)) return 'todavía no confirmaste tu mail: buscá el correo de confirmación (fijate en spam o promociones).';
    if (/already registered|already been registered|user already exists/.test(m)) return 'ya hay una cuenta con ese mail. probá iniciar sesión o recuperar tu contraseña.';
    if (/rate limit|too many|security purposes/.test(m)) return 'hiciste muchos intentos seguidos. esperá unos minutos y probá de nuevo.';
    if (/password should be|weak password|password is too/.test(m)) return 'la contraseña es muy débil: usá al menos 8 caracteres, con letras y números.';
    if (/same password|different from the old/.test(m)) return 'la contraseña nueva tiene que ser distinta de la anterior.';
    if (/duplicate|23505|already exists/.test(m)) return 'ese mail ya está suscripto ♡';
    if (/términos/.test(m)) return 'para crear la cuenta tenés que aceptar los términos y condiciones.';
    if (/failed to fetch|network|load failed/.test(m)) return 'no hay conexión. revisá tu internet y probá de nuevo.';
    return 'algo salió mal. probá de nuevo en un rato.';
  }
  function ocupado(btn, si, texto) { btn.disabled = si; if (texto) btn.textContent = texto; }

  /* ---------- cliente de supabase (se carga solo cuando hace falta) ---------- */
  var clienteP = null, sesion = null, perfil = null, recuperando = false;
  function cliente() {
    if (clienteP) return clienteP;
    clienteP = new Promise(function (ok, mal) {
      var listo = function () {
        try {
          var sb = window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: CLAVE_SESION } });
          sb.auth.onAuthStateChange(function (evento, s) {
            sesion = s || null;
            html.classList.toggle('con-sesion', !!sesion);
            if (evento === 'PASSWORD_RECOVERY') { recuperando = true; ir('cuenta'); }
            if (evento === 'SIGNED_OUT') perfil = null;
            pintar();
          });
          sb.auth.getSession().then(function (r) { sesion = (r && r.data && r.data.session) || null; html.classList.toggle('con-sesion', !!sesion); ok(sb); pintar(); });
        } catch (e) { mal(e); }
      };
      if (window.supabase && window.supabase.createClient) return listo();
      var s = document.createElement('script'); s.src = SB_LIB; s.async = true; s.crossOrigin = 'anonymous';
      s.onload = listo; s.onerror = function () { clienteP = null; mal(new Error('network')); };
      document.head.appendChild(s);
    });
    return clienteP;
  }
  function ir(id) { if (window.__seleIr) window.__seleIr(id); }

  // marca rápida (sin descargar nada) si ya había una sesión guardada
  try { if (localStorage.getItem(CLAVE_SESION)) html.classList.add('con-sesion'); } catch (e) {}
  var enLink = /access_token=|type=recovery|error_description=/.test(location.hash) || /[?&]cuenta=/.test(location.search);
  if (enLink || html.classList.contains('con-sesion')) cliente().catch(function () {});

  /* ---------- vista CUENTA ---------- */
  var cuenta, cajaCuenta, modo = 'ingresar';
  function armar() {
    if (document.getElementById('cuenta')) return;
    var raiz = document.getElementById('root'); if (!raiz) return;
    cajaCuenta = el('div', { 'class': 'cu-caja' });
    cuenta = el('section', { id: 'cuenta', 'aria-labelledby': 'cuenta-t' }, [cajaCuenta]);
    raiz.parentNode.insertBefore(cuenta, raiz);
    armarSuscripcion(raiz);
  }
  function encabezado(caja, k, t, lead) {
    caja.appendChild(el('p', { 'class': 'cu-k', text: k }));
    caja.appendChild(el('h2', { id: 'cuenta-t', text: t }));
    if (lead) caja.appendChild(el('p', { 'class': 'cu-lead', text: lead }));
  }
  function pintar() {
    if (!cajaCuenta) return;
    cajaCuenta.innerHTML = '';
    if (recuperando) return pintarNuevaClave();
    if (sesion) return pintarPerfil();
    if (modo === 'recuperar') return pintarRecuperar();
    encabezado(cajaCuenta, 'mi cuenta ✧ gratis', modo === 'registro' ? 'creá tu cuenta' : 'iniciá sesión', 'con tu cuenta guardás tus resultados del quizz y manejás qué mails querés recibir. crear la cuenta es gratis.');
    var tabs = el('div', { 'class': 'cu-tabs', role: 'tablist', 'aria-label': 'iniciar sesión o registrarse' }, [
      el('button', { type: 'button', role: 'tab', 'class': 'cu-tab', 'aria-selected': modo !== 'registro' ? 'true' : 'false', text: 'iniciar sesión', on: { click: function () { modo = 'ingresar'; pintar(); } } }),
      el('button', { type: 'button', role: 'tab', 'class': 'cu-tab', 'aria-selected': modo === 'registro' ? 'true' : 'false', text: 'registrarse', on: { click: function () { modo = 'registro'; pintar(); } } })]);
    cajaCuenta.appendChild(tabs);
    cajaCuenta.appendChild(modo === 'registro' ? formRegistro() : formIngreso());
  }
  function formIngreso() {
    var f = el('form', { 'class': 'cu-form', novalidate: true }, [
      campo('in-email', 'mail', 'email', { ac: 'email', im: 'email', max: 254 }),
      campo('in-clave', 'contraseña', 'password', { ac: 'current-password', max: 72 }),
      el('button', { type: 'submit', 'class': 'cu-btn', text: 'entrar' }),
      el('button', { type: 'button', 'class': 'cu-link', text: '¿olvidaste tu contraseña?', on: { click: function () { modo = 'recuperar'; pintar(); } } })]);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = valor(f, 'in-email').toLowerCase(), clave = valor(f, 'in-clave');
      var malo = marcar(f, 'in-email', !MAIL.test(email)) | marcar(f, 'in-clave', !clave);
      if (malo) return msj(f, 'error', 'completá tu mail y tu contraseña.');
      var b = f.querySelector('.cu-btn'); ocupado(b, true, 'entrando…'); msj(f, 'info', '');
      cliente().then(function (sb) { return sb.auth.signInWithPassword({ email: email, password: clave }); })
        .then(function (r) { if (r.error) throw r.error; sesion = r.data.session; html.classList.add('con-sesion'); pintar(); })
        .catch(function (err) { ocupado(b, false, 'entrar'); msj(f, 'error', errorEnCriollo(err)); });
    });
    return f;
  }
  function formRegistro() {
    var f = el('form', { 'class': 'cu-form', novalidate: true }, [
      el('div', { 'class': 'cu-fila' }, [campo('re-nombre', 'nombre', 'text', { ac: 'given-name', max: 80 }), campo('re-apellido', 'apellido', 'text', { ac: 'family-name', max: 80 })]),
      campo('re-email', 'mail', 'email', { ac: 'email', im: 'email', max: 254 }),
      el('div', { 'class': 'cu-fila' }, [
        campo('re-clave', 'contraseña', 'password', { ac: 'new-password', max: 72, ayuda: 'mínimo 8 caracteres, con letras y números' }),
        campo('re-clave2', 'repetí la contraseña', 'password', { ac: 'new-password', max: 72 })]),
      check('re-terminos', ['acepto los ', el('a', { href: '#legal', text: 'términos, condiciones y política de privacidad' }), '.'], true),
      check('re-news', ['quiero recibir el newsletter gratuito de asia by sele (opcional, podés darte de baja cuando quieras).']),
      el('button', { type: 'submit', 'class': 'cu-btn', text: 'crear mi cuenta' })]);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = { nombre: valor(f, 're-nombre'), apellido: valor(f, 're-apellido'), email: valor(f, 're-email').toLowerCase(), clave: valor(f, 're-clave'), clave2: valor(f, 're-clave2'), terminos: valor(f, 're-terminos'), news: valor(f, 're-news') };
      var errores = [];
      if (marcar(f, 're-nombre', !d.nombre)) errores.push('tu nombre');
      if (marcar(f, 're-apellido', !d.apellido)) errores.push('tu apellido');
      if (marcar(f, 're-email', !MAIL.test(d.email))) errores.push('un mail válido');
      if (marcar(f, 're-clave', !claveOk(d.clave))) errores.push('una contraseña de 8 caracteres o más, con letras y números');
      if (marcar(f, 're-clave2', d.clave !== d.clave2 || !d.clave2)) errores.push('la misma contraseña en los dos campos');
      if (errores.length) return msj(f, 'error', 'falta: ' + errores.join(', ') + '.');
      if (!d.terminos) return msj(f, 'error', 'para crear la cuenta tenés que aceptar los términos y condiciones.');
      var b = f.querySelector('.cu-btn'); ocupado(b, true, 'creando…'); msj(f, 'info', '');
      cliente().then(function (sb) {
        return sb.auth.signUp({ email: d.email, password: d.clave, options: { data: { nombre: d.nombre, apellido: d.apellido, terminos: true, newsletter: !!d.news }, emailRedirectTo: location.origin + '/?cuenta=confirmada' } });
      }).then(function (r) {
        if (r.error) throw r.error;
        // supabase no avisa si el mail ya existía (por privacidad): en ese caso no hay identidades nuevas
        if (r.data && r.data.user && r.data.user.identities && r.data.user.identities.length === 0) throw new Error('already registered');
        try { if (d.news) localStorage.setItem('asb-news-pendiente', '1'); } catch (e2) {}
        f.innerHTML = '';
        msj(f, 'ok', '¡listo, ' + d.nombre + '! te mandamos un mail a ' + d.email + ' para confirmar tu cuenta. abrí el link y después iniciá sesión. si no lo ves, fijate en spam o promociones.');
        if (r.data && r.data.session) { sesion = r.data.session; html.classList.add('con-sesion'); pintar(); }
      }).catch(function (err) { ocupado(b, false, 'crear mi cuenta'); msj(f, 'error', errorEnCriollo(err)); });
    });
    return f;
  }
  function pintarRecuperar() {
    encabezado(cajaCuenta, 'mi cuenta', 'recuperar contraseña', 'escribí el mail de tu cuenta y te mandamos un link para crear una contraseña nueva.');
    var f = el('form', { 'class': 'cu-form', novalidate: true }, [
      campo('rc-email', 'mail', 'email', { ac: 'email', im: 'email', max: 254 }),
      el('button', { type: 'submit', 'class': 'cu-btn', text: 'mandarme el link' }),
      el('button', { type: 'button', 'class': 'cu-link', text: '← volver a iniciar sesión', on: { click: function () { modo = 'ingresar'; pintar(); } } })]);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = valor(f, 'rc-email').toLowerCase();
      if (marcar(f, 'rc-email', !MAIL.test(email))) return msj(f, 'error', 'escribí un mail válido.');
      var b = f.querySelector('.cu-btn'); ocupado(b, true, 'enviando…');
      cliente().then(function (sb) { return sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/?cuenta=recuperar' }); })
        .then(function (r) { if (r.error) throw r.error; ocupado(b, false, 'mandarme el link'); msj(f, 'ok', 'si hay una cuenta con ese mail, en unos minutos te llega el link para cambiar la contraseña. revisá spam o promociones.'); })
        .catch(function (err) { ocupado(b, false, 'mandarme el link'); msj(f, 'error', errorEnCriollo(err)); });
    });
    cajaCuenta.appendChild(f);
  }
  function pintarNuevaClave() {
    encabezado(cajaCuenta, 'mi cuenta', 'elegí tu contraseña nueva', '');
    var f = el('form', { 'class': 'cu-form', novalidate: true }, [
      campo('nc-clave', 'contraseña nueva', 'password', { ac: 'new-password', max: 72, ayuda: 'mínimo 8 caracteres, con letras y números' }),
      campo('nc-clave2', 'repetila', 'password', { ac: 'new-password', max: 72 }),
      el('button', { type: 'submit', 'class': 'cu-btn', text: 'guardar contraseña' })]);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var c = valor(f, 'nc-clave'), c2 = valor(f, 'nc-clave2');
      if (marcar(f, 'nc-clave', !claveOk(c))) return msj(f, 'error', 'usá al menos 8 caracteres, con letras y números.');
      if (marcar(f, 'nc-clave2', c !== c2)) return msj(f, 'error', 'las dos contraseñas no coinciden.');
      var b = f.querySelector('.cu-btn'); ocupado(b, true, 'guardando…');
      cliente().then(function (sb) { return sb.auth.updateUser({ password: c }); })
        .then(function (r) { if (r.error) throw r.error; recuperando = false; pintar(); var m = msj(cajaCuenta, 'ok', 'listo, tu contraseña nueva quedó guardada ♡'); cajaCuenta.insertBefore(m, cajaCuenta.children[2] || null); })
        .catch(function (err) { ocupado(b, false, 'guardar contraseña'); msj(f, 'error', errorEnCriollo(err)); });
    });
    cajaCuenta.appendChild(f);
  }

  /* ---------- perfil ---------- */
  function pintarPerfil() {
    var u = sesion.user || {}, md = u.user_metadata || {};
    encabezado(cajaCuenta, 'mi perfil', 'hola, ' + ((perfil && perfil.nombre) || md.nombre || '') + ' ♡', 'tu cuenta de asia by sele. desde acá manejás tus datos, tu membresía y qué mails querés recibir.');
    var datos = el('form', { 'class': 'cu-bloque cu-form', novalidate: true }, [
      el('h3', { text: 'mis datos' }),
      el('div', { 'class': 'cu-fila' }, [campo('pf-nombre', 'nombre', 'text', { ac: 'given-name', max: 80 }), campo('pf-apellido', 'apellido', 'text', { ac: 'family-name', max: 80 })]),
      el('p', { 'class': 'cu-nota', text: 'mail de la cuenta: ' + (u.email || '') }),
      el('button', { type: 'submit', 'class': 'cu-btn sec', text: 'guardar mis datos' })]);
    var subs = el('form', { 'class': 'cu-bloque cu-form', novalidate: true }, [el('h3', { text: 'mis mails (newsletter gratuito)' }), el('p', { 'class': 'cu-nota', text: 'cargando…' })]);
    var res = el('div', { 'class': 'cu-bloque' }, [el('h3', { text: 'mis resultados del quizz' }), el('p', { 'class': 'cu-nota', text: 'cargando…' })]);
    var salir = el('button', { type: 'button', 'class': 'cu-btn sec', text: 'cerrar sesión', on: { click: function () {
      salir.disabled = true;
      cliente().then(function (sb) { return sb.auth.signOut(); }).then(function () { sesion = null; perfil = null; html.classList.remove('con-sesion'); modo = 'ingresar'; pintar(); msj(cajaCuenta, 'ok', 'cerraste sesión. ¡hasta pronto!'); });
    } } });
    [datos, subs, res, salir].forEach(function (x) { cajaCuenta.appendChild(x); });
    try { window.dispatchEvent(new CustomEvent('sele:perfil', { detail: { caja: cajaCuenta, antes: salir, user: u } })); } catch (e) {}
    cliente().then(function (sb) {
      // datos
      sb.from('perfiles').select('nombre,apellido').eq('id', u.id).maybeSingle().then(function (r) {
        perfil = r.data || { nombre: md.nombre || '', apellido: md.apellido || '' };
        datos.querySelector('[name="pf-nombre"]').value = perfil.nombre || '';
        datos.querySelector('[name="pf-apellido"]').value = perfil.apellido || '';
      });
      datos.addEventListener('submit', function (e) {
        e.preventDefault();
        var n = valor(datos, 'pf-nombre'), a = valor(datos, 'pf-apellido');
        if (marcar(datos, 'pf-nombre', !n) | marcar(datos, 'pf-apellido', !a)) return msj(datos, 'error', 'completá nombre y apellido.');
        sb.from('perfiles').update({ nombre: n, apellido: a }).eq('id', u.id).then(function (r) { if (r.error) return msj(datos, 'error', errorEnCriollo(r.error)); perfil = { nombre: n, apellido: a }; msj(datos, 'ok', 'datos guardados ✓'); });
      });
      // suscripción
      sb.from('suscripciones').select('*').eq('user_id', u.id).maybeSingle().then(function (r) {
        var s = r.data, pendiente = false;
        try { pendiente = localStorage.getItem('asb-news-pendiente') === '1' || md.newsletter === true; } catch (e) {}
        subs.innerHTML = ''; subs.appendChild(el('h3', { text: 'mis mails (newsletter gratuito)' }));
        subs.appendChild(el('p', { 'class': 'cu-nota', text: s && s.activa ? 'estás suscripta/o con ' + s.email + '. elegí qué querés recibir:' : 'no estás suscripta/o. elegí qué te interesa y activá el newsletter:' }));
        var prefs = el('div', { 'class': 'cu-prefs' }, PREFS.map(function (p) { var c = check('pf-' + p[0], [p[1]]); c.querySelector('input').checked = s ? !!s[p[0]] : true; return c; }));
        subs.appendChild(prefs);
        var cons = check('pf-consent', ['acepto recibir mails de asia by sele sobre los temas que marqué. puedo darme de baja cuando quiera.'], false);
        cons.querySelector('input').checked = !!(s && s.activa) || pendiente;
        subs.appendChild(cons);
        var acc = el('div', { 'class': 'cu-fila' }, [el('button', { type: 'submit', 'class': 'cu-btn', text: s && s.activa ? 'guardar preferencias' : 'activar newsletter' })]);
        if (s && s.activa) acc.appendChild(el('button', { type: 'button', 'class': 'cu-link', text: 'darme de baja', on: { click: function () {
          sb.from('suscripciones').update({ activa: false }).eq('user_id', u.id).then(function (r2) { if (r2.error) return msj(subs, 'error', errorEnCriollo(r2.error)); msj(subs, 'ok', 'listo, ya no vas a recibir mails. podés volver a activarlo cuando quieras.'); setTimeout(pintar, 1500); });
        } } }));
        subs.appendChild(acc);
        subs.onsubmit = function (e) {
          e.preventDefault();
          if (!valor(subs, 'pf-consent')) return msj(subs, 'error', 'para recibir mails tenés que marcar el consentimiento.');
          var fila = { user_id: u.id, email: u.email, nombre: (perfil && perfil.nombre) || md.nombre || null, consentimiento: true, activa: true };
          PREFS.forEach(function (p) { fila[p[0]] = valor(subs, 'pf-' + p[0]); });
          var q = s ? sb.from('suscripciones').update(fila).eq('user_id', u.id) : sb.from('suscripciones').insert(fila);
          q.then(function (r3) {
            if (r3.error) return msj(subs, 'error', /duplicate|23505/.test(r3.error.code + r3.error.message) ? 'ese mail ya estaba anotado sin cuenta. escribinos a asiabysele@gmail.com y lo unimos a tu perfil.' : errorEnCriollo(r3.error));
            try { localStorage.removeItem('asb-news-pendiente'); } catch (e) {}
            msj(subs, 'ok', 'preferencias guardadas ✓');
          });
        };
      });
      // resultados
      sb.from('quiz_resultados').select('quiz,correctas,total,creado_at').order('creado_at', { ascending: false }).limit(12).then(function (r) {
        res.innerHTML = ''; res.appendChild(el('h3', { text: 'mis resultados del quizz' }));
        var filas = r.data || [];
        if (!filas.length) { res.appendChild(el('p', { 'class': 'cu-nota' }, ['todavía no jugaste. ', el('a', { href: '/quizz', text: 'probá un quizz →' })])); return; }
        var nombres = window.__seleQuizNombres || {};
        res.appendChild(el('ul', { 'class': 'cu-res' }, filas.map(function (x) {
          var f = new Date(x.creado_at);
          return el('li', {}, [el('span', { text: (nombres[x.quiz] || x.quiz) + ' · ' + f.toLocaleDateString('es-AR') }), el('strong', { text: x.correctas + '/' + x.total })]);
        })));
      });
    }).catch(function (err) { msj(cajaCuenta, 'error', errorEnCriollo(err)); });
  }

  /* ---------- vista SUSCRIPCIÓN (sin cuenta) ---------- */
  function armarSuscripcion(raiz) {
    var caja = el('div', { 'class': 'cu-caja' });
    caja.appendChild(el('p', { 'class': 'cu-k', text: 'newsletter gratuito ✧' }));
    caja.appendChild(el('h2', { id: 'suscripcion-t', text: 'suscribite a asia by sele' }));
    caja.appendChild(el('p', { 'class': 'cu-lead', text: 'elegí qué querés recibir en tu mail. es gratis y te das de baja cuando quieras. no hace falta tener cuenta.' }));
    var f = el('form', { 'class': 'cu-form', novalidate: true }, [
      el('div', { 'class': 'cu-fila' }, [campo('su-nombre', 'nombre (opcional)', 'text', { ac: 'given-name', max: 80, req: false }), campo('su-email', 'mail', 'email', { ac: 'email', im: 'email', max: 254 })]),
      el('div', { 'class': 'cu-prefs', role: 'group', 'aria-label': 'qué querés recibir' }, PREFS.map(function (p) { var c = check('su-' + p[0], [p[1]]); c.querySelector('input').checked = true; return c; })),
      check('su-consent', ['acepto recibir mails de asia by sele sobre los temas que marqué. uso tu mail solo para esto: no lo vendo ni lo comparto. ', el('a', { href: '#legal', text: 'privacidad' })], true),
      el('button', { type: 'submit', 'class': 'cu-btn', text: 'suscribirme ♡' }),
      el('p', { 'class': 'cu-nota' }, ['¿querés guardar tus resultados del quizz y cambiar tus preferencias cuando quieras? ', el('a', { href: '/registro', text: 'creá tu cuenta gratis' }), '.'])]);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = valor(f, 'su-email').toLowerCase();
      if (marcar(f, 'su-email', !MAIL.test(email))) return msj(f, 'error', 'escribí un mail válido.');
      if (!PREFS.some(function (p) { return valor(f, 'su-' + p[0]); })) return msj(f, 'error', 'marcá al menos un tema.');
      if (!valor(f, 'su-consent')) return msj(f, 'error', 'para suscribirte tenés que aceptar recibir los mails.');
      var b = f.querySelector('.cu-btn'); ocupado(b, true, 'enviando…');
      var fila = { email: email, nombre: valor(f, 'su-nombre') || null, consentimiento: true };
      PREFS.forEach(function (p) { fila[p[0]] = valor(f, 'su-' + p[0]); });
      cliente().then(function (sb) {
        if (sesion) { fila.user_id = sesion.user.id; fila.activa = true; }
        return sb.from('suscripciones').insert(fila);
      }).then(function (r) {
        if (r.error) throw r.error;
        f.querySelectorAll('input').forEach(function (i) { i.disabled = true; });
        b.textContent = 'suscripta/o ✓';
        msj(f, 'ok', '¡gracias! ya quedaste anotada/o con ' + email + ' ♡');
      }).catch(function (err) { ocupado(b, false, 'suscribirme ♡'); msj(f, 'error', errorEnCriollo(err)); });
    });
    caja.appendChild(f);
    raiz.parentNode.insertBefore(el('section', { id: 'suscripcion', 'aria-labelledby': 'suscripcion-t' }, [caja]), raiz);
  }

  /* ---------- para el QUIZZ ---------- */
  window.__seleCuenta = {
    cliente: cliente,
    sesion: function () { return sesion; },
    repintar: function () { pintar(); },
    guardarQuiz: function (quiz, correctas, total) {
      var hay = false; try { hay = !!localStorage.getItem(CLAVE_SESION); } catch (e) {}
      if (!hay && !sesion) return Promise.resolve('sin-sesion');
      return cliente().then(function (sb) {
        if (!sesion) return 'sin-sesion';
        return sb.from('quiz_resultados').insert({ quiz: quiz, correctas: correctas, total: total }).then(function (r) { return r.error ? 'error' : 'ok'; });
      }).catch(function () { return 'error'; });
    }
  };

  /* ---------- conexión con las vistas ---------- */
  window.addEventListener('sele:vista', function (e) {
    var d = e.detail || {};
    if (d.v === 'cuenta' || d.v === 'suscripcion') {
      armar();
      if (d.id === 'registro' && !sesion) modo = 'registro';
      else if (d.id === 'ingresar' && !sesion) modo = 'ingresar';
      pintar();
      cliente().catch(function () { if (cajaCuenta) msj(cajaCuenta, 'error', 'no pudimos conectar con el servidor de cuentas. revisá tu internet y recargá la página.'); });
    }
  });
  function arrancar() {
    if (!document.getElementById('root')) return setTimeout(arrancar, 60);
    armar(); pintar();
    if (/[?&]cuenta=confirmada/.test(location.search)) { modo = 'ingresar'; ir('cuenta'); cliente().then(function () { if (!sesion) msj(cajaCuenta, 'ok', 'tu mail quedó confirmado ✓ ya podés iniciar sesión.'); }); }
    if (/[?&]cuenta=recuperar/.test(location.search) || /type=recovery/.test(location.hash)) { recuperando = true; ir('cuenta'); }
    // baja del newsletter con el link del mail: /?baja=<token>
    var mb = /[?&]baja=([0-9a-f-]{36})/i.exec(location.search);
    if (mb) {
      ir('suscripcion');
      var cajaS = document.querySelector('#suscripcion .cu-caja');
      cliente().then(function (sb) { return sb.rpc('baja_newsletter', { p_token: mb[1] }); }).then(function (r) {
        if (!cajaS) return;
        if (r.error) msj(cajaS, 'error', 'no pudimos procesar la baja. escribinos a asiabysele@gmail.com y lo hacemos a mano.');
        else msj(cajaS, 'ok', r.data ? 'listo, te diste de baja: no vas a recibir más mails de asia by sele. si fue sin querer, te podés volver a suscribir con este formulario.' : 'este mail ya estaba dado de baja. no vas a recibir más mails.');
        try { cajaS.scrollIntoView({ block: 'start' }); } catch (e) {}
      }).catch(function () { if (cajaS) msj(cajaS, 'error', 'no pudimos conectarnos. probá de nuevo en un rato.'); });
    }
    try { if (/[?&](cuenta|baja)=/.test(location.search)) history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar); else arrancar();
})();
