// genera el archivo de cada dirección, 404.html y sitemap.xml. uso, desde la carpeta de la web: node herramientas/rutas.js
// si se suma una sección en vistas.js, un quizz o una categoría de país, se agrega acá y se vuelve a correr.
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..'), DOM = 'https://asiabysele.com.ar';
const N = 'noindex';
// dirección: [título, descripción, canónica o noindex]
const R = {
  'tiendas-asiaticas': ['Tiendas asiáticas en Argentina', 'Tiendas y lugares de cultura asiática en Argentina: moda, belleza, comida, música y cultura.'],
  eventos: ['Eventos asiáticos en Argentina', 'Calendario de eventos de cultura asiática en Argentina, con la fuente de cada fecha.'],
  tienda: ['Comprar moda y belleza de Asia', 'Tiendas, guía para comprar desde Asia, talles, aduana y alternativas accesibles.'],
  comunidad: ['Comunidad', 'Quién es Selena, votación del próximo reel, novedades por mail y contacto para marcas.'],
  quizz: ['Quizz de cultura asiática', 'Quizzes de K-Pop, K-Dramas, anime, moda, belleza y cultura de Corea del Sur, Japón y China.'],
  'idol-wears': ['¿Qué usa tu idol?', 'Ropa, maquillaje y skincare de idols, con la fuente de cada dato.'],
  'fashion-archive': ['Fashion Archive', 'Lo que se está usando en Corea del Sur, Japón y China, edición por edición y con sus fuentes.'],
  beauty: ['Beauty', 'Maquillaje, skincare y cifras del mercado de belleza de Corea del Sur, Japón y China, con fuente.'],
  entertainment: ['Entertainment', 'Anime, K-Dramas, C-Dramas, J-Dramas y música: qué está en tendencia, qué se estrena y qué ver.'],
  experiences: ['Experiences', 'Eventos, ferias y lugares para vivir la cultura asiática en Argentina.'],
  'members-club': ['Members Club', 'Visitor es gratis. Insider e Icon van a abrir cuando su contenido esté listo.'],
  radar: ['Radar de tendencias', 'Las tendencias de la semana en Corea del Sur, Japón y China, con su fuente.'],
  'style-generator': ['Style Generator', 'Armá un look a partir de tendencias reales de Corea del Sur, Japón y China.'],
  'the-asian-edit': ['The Asian Edit', 'La revista digital del Members Club.'],
  'digital-museum': ['The Exhibition Room', 'Exposiciones digitales de moda y cultura de Corea del Sur, Japón y China.'],
  'insider-guides': ['Insider Guides', 'Guías paso a paso del Members Club sobre moda y belleza de Corea del Sur, Japón y China.'],
  'moodboard-studio': ['Moodboard Studio', 'Moodboards del Members Club sobre moda y cultura de Corea del Sur, Japón y China, con paleta y créditos.'],
  insider: ['Insider', 'La revista privada del Members Club de Asia by Sele y sus espacios.'],
  'beauty-library': ['Beauty Library', 'Productos, ingredientes, marcas y rutinas de Asia, con la fuente de cada dato.'],
  'idol-closet': ['Idol Closet', 'Qué usó cada artista, de qué marca es y qué tan seguro es el dato, con su fuente.'],
  'insider-calendar': ['Insider Calendar', 'Lanzamientos y eventos de cultura asiática, con fuente, para armar tu agenda.'],
  'insider-archive': ['Insider Archive', 'Buscador de los contenidos del Members Club.', N],
  icon: ['Icon', 'El club cultural del Members Club de Asia by Sele y sus espacios.'],
  'collectors-archive': ["Collector's Archive", 'Dossiers numerados sobre diseño y tendencias de Corea del Sur, Japón y China.'],
  'forecast-journal': ['Forecast Journal', 'Informes sobre hacia dónde pueden ir la moda, la belleza y la cultura en Corea del Sur, Japón y China.'],
  'vip-experiences': ['VIP Experiences', 'Actividades del Members Club que terminan en un resultado propio.'],
  'icon-editions': ['Icon Editions', 'Publicaciones especiales del Members Club: una idea por número.'],
  'icon-history': ['Icon History', 'Tu recorrido por el Members Club.', N],
  atelier: ['Atelier', 'Colecciones, moodboards y guías del Members Club.'],
  legal: ['Legales y privacidad', 'Condiciones de uso, privacidad y créditos de Asia by Sele.'],
  suscripcion: ['Novedades por mail', 'Suscribite gratis para recibir las tendencias de la semana por mail.'],
  cuenta: ['Mi cuenta', 'Ingresá o creá tu cuenta gratis en Asia by Sele.', N], registro: ['Crear cuenta', 'Creá tu cuenta gratis en Asia by Sele.', N], ingresar: ['Ingresar', 'Ingresá a tu cuenta de Asia by Sele.', N], perfil: ['Mi perfil', 'Tu perfil en Asia by Sele.', N],
  club: ['Members Club', 'Contenido del Members Club de Asia by Sele.', N], admin: ['Panel', 'Panel de administración de Asia by Sele.', N]
};
// direcciones viejas o alternativas: misma página, con el enlace canónico a la principal
const ALIAS = { 'asia-en-argentina': 'tiendas-asiaticas', argentina: 'tiendas-asiaticas', calendario: 'eventos', tiendas: 'tienda', membresias: 'members-club', membresia: 'members-club', planes: 'members-club', archivo: 'fashion-archive', entretenimiento: 'entertainment', experiencias: 'experiences' };
const PAISES = { corea: 'Corea del Sur', japon: 'Japón', china: 'China' };
const CAT = { moda: 'Moda y tendencias', estilos: 'Estilos', belleza: 'Belleza', musica: 'Música', dramas: 'Dramas', disenio: 'Diseño y marcas', cultura: 'Cultura', novedades: 'Lo último', anime: 'Anime', hanfu: 'Hanfu y moda tradicional' };
const COMUNES = ['moda', 'estilos', 'belleza', 'musica', 'dramas', 'disenio', 'cultura', 'novedades'], PROPIAS = { corea: [], japon: ['anime'], china: ['hanfu'] };
for (const p in PAISES) {
  R[p] = [PAISES[p], `Moda, belleza, entretenimiento, diseño y cultura de ${PAISES[p]}, con fuentes.`];
  for (const c of COMUNES.concat(PROPIAS[p])) R[p + '/' + c] = [`${CAT[c]} de ${PAISES[p]}`, `${CAT[c]} de ${PAISES[p]}: las notas de esta semana, con la fuente de cada dato.`];
}
// los quizzes salen de vistas.js, para no escribirlos dos veces
const V = fs.readFileSync(path.join(RAIZ, 'vistas.js'), 'utf8');
const mayus = t => t.charAt(0).toUpperCase() + t.slice(1);
for (const m of V.matchAll(/\{ k: '([a-z-]+)', g: '[a-z]+', ico: '[^']*', nom: '([^']+)', sub: '([^']+)'/g)) R['quizz/' + m[1]] = [`Quizz de ${m[2]}`, `${mayus(m[3])}: 5 preguntas con sus fuentes.`];

const esc = t => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
function pagina(tit, des, can, rob) {
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(tit)} · Asia by Sele</title>
<meta name="description" content="${esc(des)}">
<link rel="canonical" href="${DOM}/${can}">${rob ? `\n<meta name="robots" content="${rob}">` : ''}
<meta property="og:title" content="${esc(tit)} · Asia by Sele">
<meta property="og:description" content="${esc(des)}">
<meta property="og:url" content="${DOM}/${can}">
<style>body{margin:0;background:#F3F0E8;color:#252323;font:17px/1.6 Figtree,system-ui,sans-serif}</style>
<script src="/entrada.js" defer></script>
</head>
<body><noscript><p style="padding:40px 24px">${esc(des)} Para ver la web hace falta activar JavaScript.</p></noscript></body>
</html>
`;
}
let n = 0;
function escribir(ruta, html) { const f = path.join(RAIZ, ruta + '.html'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); n++; }
for (const r in R) escribir(r, pagina(R[r][0], R[r][1], r, R[r][2] === N ? N : ''));
for (const a in ALIAS) escribir(a, pagina(R[ALIAS[a]][0], R[ALIAS[a]][1], ALIAS[a], ''));

const indexables = [''].concat(Object.keys(R).filter(r => R[r][2] !== N));
fs.writeFileSync(path.join(RAIZ, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + indexables.map(r => `<url><loc>${DOM}/${r}</loc></url>`).join('\n') + '\n</urlset>\n');

// 404: las direcciones que dependen del contenido (una nota, un idol) se abren por el inicio; el resto es una página de error de verdad
fs.writeFileSync(path.join(RAIZ, '404.html'), `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Página no encontrada · Asia by Sele</title>
<meta name="robots" content="noindex">
<script>
/* generado por herramientas/rutas.js. GitHub Pages muestra esta página cuando una dirección no tiene archivo propio.
   si es de una sección que existe (una nota del club, un artículo, un idol) se guarda y se abre desde el inicio. */
(function () {
  var DE = ${JSON.stringify(Object.keys(R).concat(Object.keys(ALIAS)).filter(r => !r.includes('/')))};
  var s = location.pathname.split('/').filter(Boolean)[0];
  if (DE.indexOf(s) < 0) return;
  document.documentElement.className = 'va';
  try { sessionStorage.setItem('asb-ruta', location.pathname + location.search + location.hash); } catch (e) {}
  location.replace('/');
})();
</script>
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500&family=Libre+Caslon+Condensed:ital,wght@0,400;1,400&display=swap" rel="stylesheet">
<style>
body{margin:0;background:#F3F0E8;color:#252323;font:17px/1.6 Figtree,system-ui,sans-serif}
.va body{visibility:hidden}
header,main{padding:20px clamp(18px,4.4vw,72px)}
header{border-bottom:1px solid rgba(37,35,35,.22);text-align:center}
header a,h1{font-family:'Libre Caslon Condensed',Georgia,serif;font-weight:400;color:#75002D;text-decoration:none}
header a{font-size:32px;line-height:1}
main{padding-top:clamp(40px,8vw,120px);padding-bottom:80px}
h1{margin:0;font-size:clamp(60px,12vw,200px);line-height:.86;letter-spacing:-.035em}
p{max-width:50ch;margin:28px 0}
ul{list-style:none;margin:0;padding:0;max-width:520px;border-top:1px solid #252323}
li a{display:flex;justify-content:space-between;padding:14px 0;border-bottom:1px solid rgba(37,35,35,.22);color:inherit;text-decoration:none}
li a:hover{color:#A50050}a:focus-visible{outline:2px solid #A50050;outline-offset:4px}
</style>
</head>
<body>
<header><a href="/">Asia by <i>Sele</i></a></header>
<main>
<h1>Página no<br><i>encontrada</i></h1>
<p>La dirección no existe o cambió. Podés seguir por acá:</p>
<ul><li><a href="/">Home <span aria-hidden="true">→</span></a></li><li><a href="/corea">South Korea <span aria-hidden="true">→</span></a></li><li><a href="/japon">Japan <span aria-hidden="true">→</span></a></li><li><a href="/china">China <span aria-hidden="true">→</span></a></li><li><a href="/fashion-archive">Fashion Archive <span aria-hidden="true">→</span></a></li></ul>
</main>
</body>
</html>
`);
console.log(n + ' direcciones, 404.html y sitemap.xml (' + indexables.length + ')');
