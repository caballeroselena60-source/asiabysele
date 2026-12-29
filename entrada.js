/* entrada.js · abre la web desde una dirección directa (/corea, /quizz/kr-pop, /members-club…)
   cada dirección tiene un archivo propio y mínimo con su título, su descripción y su enlace canónico. ese archivo carga este script,
   que trae index.html (la única copia de la web) y la abre ahí mismo, sin cambiar la dirección. así el servidor responde 200 y no 404.
   los archivos de cada dirección se generan con: node herramientas/rutas.js */
(function () {
  'use strict';
  function attr(sel, at) { var n = document.querySelector(sel); return n ? n.getAttribute(at) : ''; }
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }
  var tit = document.title, des = attr('meta[name="description"]', 'content'), can = attr('link[rel="canonical"]', 'href'), rob = attr('meta[name="robots"]', 'content');
  function poner(h, re, v) { return h.replace(re, function (m, a, b) { return a + esc(v) + b; }); }
  fetch('/index.html', { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (h) {
    h = poner(h, /(<title>)[^<]*(<\/title>)/, tit);
    h = poner(h, /(<meta name="description" content=")[^"]*(")/, des);
    h = poner(h, /(<link rel="canonical" href=")[^"]*(")/, can);
    h = poner(h, /(<meta property="og:title" content=")[^"]*(")/, tit);
    h = poner(h, /(<meta property="og:description" content=")[^"]*(")/, des);
    h = poner(h, /(<meta property="og:url" content=")[^"]*(")/, can);
    if (rob) h = h.replace('</title>', '</title>\n<meta name="robots" content="' + esc(rob) + '">');
    document.open(); document.write(h); document.close();
  }).catch(function () {
    // sin conexión o con un error: el camino de siempre, por el inicio
    try { sessionStorage.setItem('asb-ruta', location.pathname + location.search + location.hash); } catch (e) {}
    location.replace('/');
  });
})();
