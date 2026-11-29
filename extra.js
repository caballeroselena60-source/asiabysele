// Extras de la web (estadísticas de visitas, etc.).
// Se carga en cada página; si este archivo falta, la web funciona igual.

// Cloudflare Web Analytics: cuenta visitas de forma anónima, sin cookies.
(function () {
  try {
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) || location.protocol === 'file:') return;
    var s = document.createElement('script');
    s.type = 'module';
    s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    s.setAttribute('data-cf-beacon', '{"token": "102534d5aee74c31abdd9bd0f0d0b135"}');
    document.head.appendChild(s);
  } catch (e) {}
})();
