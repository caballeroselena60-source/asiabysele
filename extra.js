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
    if (t && t.tagName === 'IMG') { t.style.visibility = 'hidden'; var f = t.closest && t.closest('figure'); if (f) f.style.background = '#F4E6EC'; }
  }, true);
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
