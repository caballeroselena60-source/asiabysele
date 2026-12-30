// Extras de la web: estadísticas de visitas, velocidad y que no se caiga.
// Se carga en cada página; si este archivo falta, la web funciona igual.
(function () { try {
  // 1) Estadísticas de visitas (Cloudflare Web Analytics, anónimas y sin cookies)
  if (!(/^(localhost|127\.0\.0\.1)$/.test(location.hostname) || location.protocol === 'file:')) {
    var s = document.createElement('script'); s.type = 'module';
    s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    s.setAttribute('data-cf-beacon', '{"token": "102534d5aee74c31abdd9bd0f0d0b135"}');
    document.head.appendChild(s);
  }
} catch (e) {} })();

(function () { try {
  // 2) Si una foto externa no carga, se esconde en vez de mostrar el ícono roto
  window.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t.tagName === 'IMG') { t.style.visibility = 'hidden'; var f = t.closest && t.closest('figure'); if (f) f.style.background = '#E2DCCF'; }
  }, true);
} catch (e) {} })();

(function () { try {
  // 2b) registro de fallas: solo el mensaje, el archivo y la sección. nunca quién fue ni qué escribió (la base vuelve a limpiar el texto).
  //     hasta 3 por visita, y solo de los archivos de esta web
  if (location.hostname === 'asiabysele.com.ar' || window.__probarFallas) {
    var van = 0, vistas = {};
    var avisar = function (men, url, linea) {
      men = String(men || '').slice(0, 300); var u = String(url || ''), arch = u.indexOf(location.origin) === 0 ? (u.slice(location.origin.length).split(/[?#]/)[0].split('/').pop() || 'index.html') : '';
      if (!men || !arch || van >= 3 || vistas[men]) return; vistas[men] = 1; van++;
      if (!/\.(js|html)$/.test(arch)) arch = 'index.html';
      fetch('https://kjnvcwpqegoqtjfawrks.supabase.co/rest/v1/rpc/registrar_error', { method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer',
        headers: { 'content-type': 'application/json', apikey: 'sb_publishable_NuGSm2WIHENHHwGiKyS0-w_-sJitW5c' },
        body: JSON.stringify({ p_mensaje: men, p_archivo: arch, p_linea: linea || 0, p_ruta: location.pathname, p_equipo: matchMedia('(max-width: 820px)').matches ? 'celular' : 'computadora' }) }).catch(function () {});
    };
    window.addEventListener('error', function (e) { if (e.message) avisar(e.message, e.filename, e.lineno); });
    window.addEventListener('unhandledrejection', function (e) {
      var r = e.reason; if (!r || !r.stack || /Failed to fetch|NetworkError|Load failed|AbortError/i.test(String(r))) return; // sin conexión no es una falla de la web
      var m = /(https?:\/\/[^\s)]+?):(\d+):\d+/.exec(r.stack); if (m) avisar(r.message, m[1], +m[2]);
    });
  }
} catch (e) {} })();

(function () { try {
  // 3) Las animaciones se pausan cuando no se ven (ahorra batería y hace que todo ande más fluido)
  var html = document.documentElement;
  document.addEventListener('visibilitychange', function () { html.classList.toggle('is-hidden', document.hidden); });
  if ('IntersectionObserver' in window) {
    var mirar = function () {
      var cover = document.querySelector('#inicio') || document.querySelector('.cover');
      if (!cover) { setTimeout(mirar, 500); return; }
      new IntersectionObserver(function (es) { html.classList.toggle('cover-off', !es[0].isIntersecting); }).observe(cover);
    };
    mirar();
  }
} catch (e) {} })();

(function () { try {
  // 4) Copia guardada de la web en el celu/compu: abre más rápido y funciona aunque falle la conexión
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); });
  }
} catch (e) {} })();

(function () { try {
  // 5) secciones nuevas: vistas.js las lee de acá (tiene que cargarse antes que vistas.js)
  window.__seleVistasExtra = {
    radar: { nom: 'radar', ruta: '/radar', ids: ['radar'] },
    estilo: { nom: 'style generator', ruta: '/style-generator', ids: ['style-generator'] },
    edit: { nom: 'the asian edit', ruta: '/the-asian-edit', ids: ['the-asian-edit'] },
    museo: { nom: 'digital museum', ruta: '/digital-museum', ids: ['digital-museum'] },
    guias: { nom: 'insider guides', ruta: '/insider-guides', ids: ['insider-guides'] },
    moodboards: { nom: 'moodboard studio', ruta: '/moodboard-studio', ids: ['moodboard-studio'] },
    insider: { nom: 'insider', ruta: '/insider', ids: ['insider'] },
    beauty_library: { nom: 'beauty library', ruta: '/beauty-library', ids: ['beauty-library'] },
    closet: { nom: 'idol closet', ruta: '/idol-closet', ids: ['idol-closet'] },
    agenda: { nom: 'insider calendar', ruta: '/insider-calendar', ids: ['insider-calendar'] },
    archivo_insider: { nom: 'insider archive', ruta: '/insider-archive', ids: ['insider-archive'] },
    icon: { nom: 'icon', ruta: '/icon', ids: ['icon'] },
    coleccionistas: { nom: "collector's archive", ruta: '/collectors-archive', ids: ['collectors-archive'] },
    forecast: { nom: 'forecast journal', ruta: '/forecast-journal', ids: ['forecast-journal'] },
    vip: { nom: 'vip experiences', ruta: '/vip-experiences', ids: ['vip-experiences'] },
    ediciones_icon: { nom: 'icon editions', ruta: '/icon-editions', ids: ['icon-editions'] },
    historia_icon: { nom: 'icon history', ruta: '/icon-history', ids: ['icon-history'] },
    atelier: { nom: 'atelier', ruta: '/atelier', ids: ['atelier'] }
  };
} catch (e) {} })();

(function () { try {
  // 6) dirección "luxury digital editorial" + members club (dic 2026).
  //    ?clasico vuelve al diseño anterior en este navegador; ?exhibicion lo vuelve a activar.
  var q = location.search, clasico = false;
  try {
    if (/[?&]clasico\b/.test(q)) localStorage.setItem('asb-clasico', '1');
    if (/[?&]exhibicion\b/.test(q)) localStorage.removeItem('asb-clasico');
    clasico = localStorage.getItem('asb-clasico') === '1';
  } catch (e) {}
  var v = '?v=20261231d';
  function js(src) { var s = document.createElement('script'); s.src = src + v; s.defer = true; document.head.appendChild(s); }
  // la hoja de estilos se carga siempre (las piezas del club la usan); los cambios de diseño solo aplican con exhibicion.js
  // index.html ya la trae en la cabecera; esto cubre una copia vieja guardada en el dispositivo
  if (!document.getElementById('exh-css-link')) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/exhibicion.css' + v; l.id = 'exh-css-link'; document.head.appendChild(l); }
  if (!clasico) {
    var h = document.documentElement; h.classList.add('exh');
    setTimeout(function () { h.classList.add('exh-listo'); }, 2500); // por si exhibicion.js no llega a cargar
    js('/exhibicion.js');
  }
  js('/membresia.js'); // las cuentas y el club funcionan con cualquiera de los dos diseños
  js('/visitor.js'); // votación, eventos del panel y guardar artículos
  js('/etapa2.js'); // radar, style generator, the asian edit, museo digital y atelier
} catch (e) {} })();
