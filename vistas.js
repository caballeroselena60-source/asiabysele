/* vistas.js · navegación directa de Asia by Sele
   Cada destino (portada, países, eventos, tienda, comunidad, quizz) se abre como una vista propia,
   con transición suave, sin tener que bajar por toda la página. Nada se borra: las secciones
   que no son de la vista activa solo se ocultan. También arma la sección QUIZZ. */
(function () {
  'use strict';
  if (window.__seleIr) return;
  var html = document.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // qué secciones forman cada vista (ids que ya existían en el sitio)
  var VISTAS = {
    inicio: { nom: 'inicio', ids: [] },
    corea: { nom: 'corea del sur', ids: ['corea', 'idols'] },
    japon: { nom: 'japón', ids: ['japon'] },
    china: { nom: 'china', ids: ['china'] },
    argentina: { nom: 'tiendas asiáticas en argentina', ids: ['cap-argentina', 'asia-en-argentina'] },
    eventos: { nom: 'eventos', ids: ['calendario'] },
    tienda: { nom: 'tienda', ids: ['tiendas', 'comprar-desde-asia', 'dupes'] },
    comunidad: { nom: 'comunidad', ids: ['cap-sele', 'sobre-mi', 'se-viene', 'lookbook', 'vota', 'suscribite', 'media-kit'] },
    quizz: { nom: 'quizz', ids: ['quizz', 'quiz'] },
    cuenta: { nom: 'mi cuenta', ids: ['cuenta'] },
    suscripcion: { nom: 'suscripción', ids: ['suscripcion'] },
    legal: { nom: 'legal', ids: ['legal'] },
    articulo: { nom: 'artículo', ids: ['articulo'] },
    idols: { nom: 'what your idol wears', ids: ['idol-wears'] },
    // rediseño 2026 (exhibicion.js y membresia.js arman estas secciones)
    archivo: { nom: 'fashion archive', ids: ['fashion-archive'] },
    beauty: { nom: 'beauty lab', ids: ['beauty-lab'] },
    entretenimiento: { nom: 'entertainment', ids: ['entertainment'] },
    experiencias: { nom: 'experiences', ids: ['experiences'] },
    membresia: { nom: 'members club', ids: ['members-club'] },
    club: { nom: 'members club', ids: ['club-contenido'] },
    admin: { nom: 'panel', ids: ['panel-admin'] }
  };
  // vistas sumadas desde extra.js (window.__seleVistasExtra = { clave: { nom, ruta, ids } }): así las secciones nuevas no tocan este archivo
  var EXTRA = window.__seleVistasExtra || {};
  Object.keys(EXTRA).forEach(function (k) { if (!VISTAS[k] && EXTRA[k] && EXTRA[k].ids) VISTAS[k] = { nom: EXTRA[k].nom || k, ids: EXTRA[k].ids }; });
  // atajos: nombres de vista y anclas viejas que apuntan a una vista
  var ALIAS = { inicio: 'inicio', home: 'inicio', 'asia-en-argentina': 'argentina', argentina: 'argentina', eventos: 'eventos', tienda: 'tienda', comunidad: 'comunidad', quizz: 'quizz', 'cap-argentina': 'argentina', 'cap-sele': 'comunidad', cuenta: 'cuenta', perfil: 'cuenta', ingresar: 'cuenta', registro: 'cuenta', suscripcion: 'suscripcion' };
  var dueno = {};
  Object.keys(VISTAS).forEach(function (v) { VISTAS[v].ids.forEach(function (id) { dueno[id] = v; }); });

  /* ---------- estilos de las vistas (se inyectan acá para no tocar el resto del diseño) ---------- */
  var css = '';
  Object.keys(dueno).forEach(function (id) { css += 'html[data-vista]:not([data-vista="' + dueno[id] + '"]) #' + id + '{display:none !important}'; });
  css += 'html[data-vista]:not([data-vista="inicio"]) #inicio{display:none !important}' +
    // en la portada no se muestran las secciones sueltas: solo la portada editorial y el pie
    'html[data-vista="inicio"] #root [data-vista-extra]{display:none !important}' +
    '.vista-cambio #root section,.vista-cambio #root .capitulo,.vista-cambio #root footer,.vista-cambio #quizz,.vista-cambio #articulo,.vista-cambio #cuenta,.vista-cambio #suscripcion,.vista-cambio #idol-wears,.vista-cambio .exh-vista,.vista-cambio #inicio{transition:opacity .18s ease,transform .18s ease}' +
    'html.vista-sale #root section,html.vista-sale #root .capitulo,html.vista-sale #root footer,html.vista-sale #quizz,html.vista-sale #articulo,html.vista-sale #cuenta,html.vista-sale #suscripcion,html.vista-sale #idol-wears,html.vista-sale .exh-vista{opacity:0;transform:translateY(10px)}' +
    'html.vista-sale #inicio{opacity:0}' +
    'html.vista-entra #root section,html.vista-entra #root .capitulo,html.vista-entra #quizz,html.vista-entra #articulo,html.vista-entra #cuenta,html.vista-entra #suscripcion,html.vista-entra #idol-wears,html.vista-entra .exh-vista{animation:vistaEntra .42s cubic-bezier(.2,.8,.2,1) both}' +
    'html.vista-entra #inicio{animation:vistaFade .5s ease both}' +
    '@keyframes vistaFade{from{opacity:0}to{opacity:1}}' +
    '@keyframes vistaEntra{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}' +
    // botón para volver al inicio
    '.vista-volver{position:fixed;left:18px;bottom:76px;z-index:58;display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 16px 0 12px;border-radius:999px;border:1px solid #DCCBF2;background:rgba(255,255,255,.92);color:#4A2C5F;font:600 13px Poppins,system-ui,sans-serif;text-decoration:none;box-shadow:0 6px 18px rgba(74,44,95,.14);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);opacity:0;transform:translateY(8px);pointer-events:none;transition:opacity .3s ease,transform .3s ease}' +
    '.vista-volver:hover,.vista-volver:focus-visible{background:#4A2C5F;color:#FFFFFF;outline:none}' +
    'html[data-vista]:not([data-vista="inicio"]) .vista-volver{opacity:1;transform:none;pointer-events:auto}' +
    'html[data-vista="inicio"] .vista-volver{visibility:hidden}.vista-volver .vv-sep{opacity:.45}.vista-volver .vv-nom{font-weight:500;text-transform:lowercase}' +
    '@media (max-width:520px){.vista-volver .vv-sep,.vista-volver .vv-nom{display:none}}' +
    // marca en el menú la opción activa
    '.nv-links a.vista-activa,.nv-links button.vista-activa{color:#7A2E5C !important;box-shadow:inset 0 -2px 0 #7A2E5C}' +
    // QUIZZ
    '#quizz{position:relative;z-index:1;width:min(1180px,100%);max-width:1180px;margin:0 auto;margin-left:auto !important;margin-right:auto !important;box-sizing:border-box;padding:calc(var(--alto-menu,72px) + 28px) clamp(12px,3vw,24px) 0}' +
    '#quizz .qz{scroll-margin-top:90px;display:flex;flex-direction:column;gap:22px;background:rgba(255,255,255,.72);border:1px solid #E7D9DE;padding:clamp(28px,5vw,48px) clamp(16px,4vw,40px);box-sizing:border-box;font-family:Poppins,system-ui,sans-serif;color:#2E2238}' +
    '#quizz .qz-k{margin:0;font-size:12px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:#7A2E5C}' +
    '#quizz h2{margin:0;font-size:clamp(28px,5vw,44px);line-height:1.1;font-weight:700;color:#4A2C5F}' +
    '#quizz .qz-lead{margin:0;max-width:640px;font-size:15px;line-height:1.6;color:#5C4A55}' +
    '#quizz .qz-temas{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px}' +
    '#quizz .qz-grupos{display:flex;flex-direction:column;gap:22px}#quizz .qz-grupo{display:flex;flex-direction:column;gap:10px}' +
    '#quizz .qz-gt{margin:0;font-size:13px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#4A2C5F}' +
    '#quizz .qz-guardado{margin:0;font-size:13px;color:#4A2C5F}#quizz .qz-guardado a{color:#7A2E5C;font-weight:600}' +
    '#quizz .qz-tema{display:flex;flex-direction:column;align-items:flex-start;gap:4px;padding:16px;border-radius:18px;border:1px solid #E7D9DE;background:#FFFFFF;color:#2E2238;font:inherit;text-align:left;cursor:pointer;transition:transform .2s ease,box-shadow .2s ease,border-color .2s ease}' +
    '#quizz .qz-tema:hover,#quizz .qz-tema:focus-visible{transform:translateY(-3px);box-shadow:0 10px 24px rgba(74,44,95,.12);border-color:#C9B3EA;outline:none}' +
    '#quizz .qz-tema[aria-pressed="true"]{border-color:#7A2E5C;box-shadow:0 0 0 2px #7A2E5C inset}' +
    '#quizz .qz-ico{font-size:26px;line-height:1}#quizz .qz-tn{font-size:15px;font-weight:700;color:#4A2C5F}#quizz .qz-ts{font-size:12px;color:#5C4A55}' +
    '#quizz .qz-juego{display:flex;flex-direction:column;gap:14px;background:#FFFFFF;border-radius:22px;padding:clamp(18px,3vw,28px);border:1px solid #E7D9DE}' +
    '#quizz .qz-barra{height:6px;border-radius:9px;background:#EFE7F7;overflow:hidden}#quizz .qz-barra i{display:block;height:100%;background:linear-gradient(90deg,#C9A7EB,#7A2E5C);transition:width .4s ease}' +
    '#quizz .qz-meta{display:flex;justify-content:space-between;gap:10px;font-size:12px;color:#5C4A55}' +
    '#quizz .qz-p{margin:0;font-size:clamp(18px,2.6vw,22px);line-height:1.35;font-weight:700;color:#2E2238}' +
    '#quizz .qz-ops{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}' +
    '#quizz .qz-op{min-height:48px;padding:12px 16px;border-radius:14px;border:1px solid #DCCBF2;background:#FAF6FF;color:#2E2238;font:500 15px Poppins,system-ui,sans-serif;text-align:left;cursor:pointer;transition:background .2s ease,border-color .2s ease,transform .15s ease}' +
    '#quizz .qz-op:hover:not([disabled]){border-color:#7A2E5C;transform:translateY(-1px)}' +
    '#quizz .qz-op.bien{background:#E3F4E1;border-color:#5E9B57;color:#24451F}#quizz .qz-op.mal{background:#FBE4E6;border-color:#C0525E;color:#6A1F28}' +
    '#quizz .qz-op[disabled]{cursor:default}' +
    '#quizz .qz-exp{margin:0;padding:12px 14px;border-radius:12px;background:#F6F0FC;font-size:14px;line-height:1.55;color:#4A2C5F}' +
    '#quizz .qz-acc{display:flex;flex-wrap:wrap;gap:10px}' +
    '#quizz .qz-btn{min-height:44px;padding:0 20px;border-radius:999px;border:1px solid #4A2C5F;background:#4A2C5F;color:#FFFFFF;font:600 14px Poppins,system-ui,sans-serif;cursor:pointer}' +
    '#quizz .qz-btn.sec{background:#FFFFFF;color:#4A2C5F}' +
    '#quizz .qz-res{margin:0;font-size:clamp(22px,3vw,30px);font-weight:700;color:#4A2C5F}' +
    '#quizz .qz-fu{margin:0;font-size:12px;line-height:1.6;color:#5C4A55}#quizz .qz-fu a{color:#7A2E5C}' +
    '.pc-bloque .art{cursor:pointer}.pc-bloque .art:focus-visible{outline:2px solid #7A2E5C;outline-offset:2px}' +
    '#articulo{position:relative;z-index:1;width:min(820px,100%);margin:0 auto;margin-left:auto !important;margin-right:auto !important;box-sizing:border-box;padding:calc(var(--alto-menu,72px) + 28px) clamp(12px,3vw,24px) 130px;font-family:Poppins,system-ui,sans-serif;color:#2E2238}' +
    '#articulo .ar-caja{display:flex;flex-direction:column;gap:16px;background:rgba(255,255,255,.8);border:1px solid #E7D9DE;padding:clamp(24px,5vw,48px) clamp(16px,4vw,40px);box-sizing:border-box}' +
    '#articulo .ar-caja::before{content:"";display:block;height:4px;margin:calc(-1 * clamp(24px,5vw,48px)) calc(-1 * clamp(16px,4vw,40px)) 8px;background:linear-gradient(90deg,#F4C3D3,#E3D2F5,#C9DDF5)}' +
    '#articulo .ar-migas{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:13px;color:#5C4A55}#articulo .ar-migas a{color:#7A2E5C;text-decoration:none;font-weight:600}#articulo .ar-migas a:hover{text-decoration:underline}' +
    '#articulo .ar-meta{margin:0;font-size:12px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#7A2E5C}' +
    '#articulo h1{margin:0;font-size:clamp(28px,5vw,44px);line-height:1.12;font-weight:700;color:#4A2C5F}' +
    '#articulo .ar-txt{margin:0;font-size:17px;line-height:1.7;color:#2E2238}' +
    '#articulo .ar-foto{margin:0;display:flex;flex-direction:column;gap:6px}#articulo .ar-foto img{width:100%;max-height:420px;object-fit:cover;border-radius:16px}#articulo .ar-foto figcaption{font-size:12px;color:#5C4A55}' +
    '#articulo .ar-fuente{align-self:flex-start;color:#7A2E5C;font-weight:600}' +
    '#articulo .ar-mas-t{margin:12px 0 0;font-size:15px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#4A2C5F}' +
    '#articulo .ar-mas{margin:0;padding:0;list-style:none;display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px}' +
    '#articulo .ar-mas a{display:block;padding:12px 14px;border-radius:12px;background:#FAF6FF;border:1px solid #EFE7F7;color:#2E2238;text-decoration:none;font-size:14px;font-weight:600}#articulo .ar-mas a:hover{border-color:#7A2E5C}' +
    '#articulo .ar-acc{display:flex;flex-wrap:wrap;gap:10px;margin-top:6px}' +
    '#articulo .ar-btn{display:inline-flex;align-items:center;min-height:44px;padding:0 20px;border-radius:999px;border:1px solid #4A2C5F;background:#4A2C5F;color:#FFFFFF;font:600 14px Poppins,system-ui,sans-serif;text-decoration:none}#articulo .ar-btn.sec{background:#FFFFFF;color:#4A2C5F}';
  var st = document.createElement('style'); st.id = 'vistas-css'; st.textContent = css; document.head.appendChild(st);

  /* ---------- QUIZZ: cuestionarios (datos verificables, con fuente) ---------- */
  var W = 'https://es.wikipedia.org/wiki/', WE = 'https://en.wikipedia.org/wiki/';
  var GRUPOS = [
    { k: 'kr', nom: 'corea del sur', ico: '🇰🇷' },
    { k: 'jp', nom: 'japón', ico: '🇯🇵' },
    { k: 'cn', nom: 'china', ico: '🇨🇳' },
    { k: 'as', nom: 'asia en general', ico: '🌏' }
  ];
  var QUIZZES = [
    // ---------- corea del sur ----------
    { k: 'kr-pop', g: 'kr', ico: '🎤', nom: 'k-pop', sub: 'grupos, fandoms y récords', fu: [[WE + 'Dynamite_(BTS_song)', 'Dynamite (BTS)'], [W + 'Gangnam_Style', 'Gangnam Style'], [W + 'BTS', 'BTS']], qs: [
      ['¿con qué canción BTS llegó por primera vez al número 1 del Billboard Hot 100?', ['butter', 'dynamite', 'boy with luv', 'idol'], 1, '«dynamite» (2020) fue su primer número 1 en esa lista.'],
      ['¿qué canción de PSY se volvió un fenómeno mundial en 2012?', ['gentleman', 'gangnam style', 'daddy', 'that that'], 1, '«gangnam style» se viralizó en todo el mundo en 2012.'],
      ['¿cómo se llama el fandom de BLACKPINK?', ['army', 'once', 'blink', 'carat'], 2, 'los fans de blackpink se llaman blink.'],
      ['¿cómo se llama el fandom de BTS?', ['army', 'exo-l', 'midzy', 'my'], 0, 'los fans de bts se llaman army.'],
      ['¿qué es un «comeback» en el k-pop?', ['cuando un grupo se separa', 'el lanzamiento de música nueva de un artista', 'un concierto de despedida', 'un premio de fin de año'], 1, 'aunque el grupo no se haya ido, cada lanzamiento nuevo se llama comeback.']
    ] },
    { k: 'kr-dramas', g: 'kr', ico: '🎬', nom: 'k-dramas', sub: 'series que marcaron tendencia', fu: [[WE + 'Crash_Landing_on_You', 'Crash Landing on You'], [W + 'El_juego_del_calamar', 'El juego del calamar'], [WE + 'Guardian:_The_Lonely_and_Great_God', 'Goblin']], qs: [
      ['¿en qué k-drama una heredera surcoreana termina en corea del norte por un accidente en parapente?', ['goblin', 'crash landing on you', 'descendants of the sun', 'vincenzo'], 1, 'crash landing on you (aterrizaje de emergencia en tu corazón) se estrenó en 2019.'],
      ['«el juego del calamar» es una serie de…', ['japón', 'china', 'corea del sur', 'tailandia'], 2, 'es una serie surcoreana de netflix estrenada en 2021.'],
      ['en los k-dramas, ¿qué significa «oppa»?', ['abuela', 'la forma en que una chica llama a un hombre mayor cercano', 'profesor', 'hermana menor'], 1, 'oppa lo usan las mujeres para un hermano mayor, amigo o pareja mayor.'],
      ['en «goblin», ¿qué es el protagonista?', ['un vampiro', 'un dokkaebi (goblin) inmortal', 'un fantasma', 'un robot'], 1, 'kim shin es un dokkaebi que vive hace siglos y busca a su «novia» para poder descansar.'],
      ['en «descendants of the sun», los protagonistas son…', ['un capitán del ejército y una médica', 'dos chefs', 'un idol y su mánager', 'dos abogados'], 0, 'la historia sigue a un capitán de las fuerzas especiales y a una cirujana.']
    ] },
    { k: 'kr-fashion', g: 'kr', ico: '👗', nom: 'k-fashion', sub: 'barrios, prendas y pasarelas', fu: [[W + 'Hanbok', 'Hanbok'], [WE + 'Hongdae', 'Hongdae'], [W + 'Dongdaemun_Design_Plaza', 'Dongdaemun Design Plaza']], qs: [
      ['¿cómo se llama la vestimenta tradicional coreana?', ['kimono', 'qipao', 'hanbok', 'sari'], 2, 'el hanbok tiene una chaqueta corta (jeogori) y una falda amplia (chima) o pantalón (baji).'],
      ['¿cómo se llama la chaqueta corta del hanbok?', ['jeogori', 'obi', 'haori', 'chima'], 0, 'el jeogori es la chaqueta; la chima es la falda.'],
      ['¿qué barrio de seúl, junto a la universidad hongik, es famoso por su moda callejera y joven?', ['gangnam', 'hongdae', 'itaewon', 'jongno'], 1, 'hongdae es la zona de estudiantes, artistas y tiendas independientes.'],
      ['¿qué zona de seúl es conocida por sus mercados mayoristas de ropa que abren hasta la madrugada?', ['dongdaemun', 'insadong', 'yeouido', 'bukchon'], 0, 'dongdaemun concentra miles de locales de ropa y telas.'],
      ['¿qué edificio diseñado por zaha hadid es sede de la seoul fashion week?', ['lotte world tower', 'dongdaemun design plaza', 'n seoul tower', 'coex'], 1, 'el dongdaemun design plaza (DDP) recibe los desfiles de la semana de la moda de seúl.']
    ] },
    { k: 'kr-beauty', g: 'kr', ico: '💄', nom: 'k-beauty', sub: 'rutinas y productos', fu: [[WE + 'Korean_beauty', 'Korean beauty'], [WE + 'Aegyo', 'Aegyo']], qs: [
      ['¿qué es la «doble limpieza»?', ['lavarse la cara dos veces con agua fría', 'limpiar primero con aceite o bálsamo y después con un limpiador a base de agua', 'usar dos tónicos', 'exfoliar dos veces por día'], 1, 'el aceite saca maquillaje y protector; el limpiador al agua, el resto.'],
      ['una «sheet mask» es…', ['una mascarilla de tela empapada en sérum', 'un exfoliante de arcilla', 'una base de maquillaje', 'un parche para granitos'], 0, 'se deja unos minutos sobre la cara para hidratar.'],
      ['¿qué busca el efecto «glass skin»?', ['piel mate y sin brillo', 'piel muy hidratada, lisa y luminosa, como un vidrio', 'piel bronceada', 'piel con mucho rubor'], 1, 'se logra con hidratación por capas y buena protección solar.'],
      ['¿qué es el «aegyo sal»?', ['un tipo de labial', 'la bolsita debajo del ojo que se marca al sonreír', 'una mascarilla de arroz', 'un peinado'], 1, 'en corea se considera un rasgo tierno y muchas veces se resalta con maquillaje.'],
      ['¿qué es un «cushion»?', ['una almohada para dormir', 'una base líquida en una esponja dentro de un compacto con espejo', 'un tipo de rubor en polvo', 'un sérum para el pelo'], 1, 'el cushion compact se popularizó en corea y hoy lo hacen marcas de todo el mundo.']
    ] },
    { k: 'kr-cultura', g: 'kr', ico: '🏯', nom: 'cultura coreana', sub: 'idioma, comida y fiestas', fu: [[W + 'Corea_del_Sur', 'Corea del Sur'], [W + 'Hangul', 'Hangul'], [W + 'Chuseok', 'Chuseok']], qs: [
      ['¿cuál es la capital de corea del sur?', ['seúl', 'busan', 'incheon', 'daegu'], 0, 'seúl es la capital y la ciudad más grande del país.'],
      ['¿cómo se llama el alfabeto coreano?', ['kanji', 'hangul', 'hiragana', 'pinyin'], 1, 'el hangul es el alfabeto propio de corea.'],
      ['¿qué rey impulsó la creación del hangul en el siglo XV?', ['taejo', 'jeongjo', 'sejong el grande', 'gwanggaeto'], 2, 'el rey sejong el grande lo presentó en el siglo XV para que más personas pudieran leer y escribir.'],
      ['¿qué plato de verduras fermentadas es un emblema de la cocina coreana?', ['kimchi', 'sushi', 'dim sum', 'ramen'], 0, 'el kimchi suele hacerse con repollo y especias, y está en casi todas las comidas.'],
      ['¿qué es el chuseok?', ['la fiesta de la cosecha', 'el día de la independencia', 'un baile tradicional', 'una comida callejera'], 0, 'es una de las fiestas más grandes de corea: las familias se reúnen y honran a sus antepasados.']
    ] },
    // ---------- japón ----------
    { k: 'jp-anime', g: 'jp', ico: '🌸', nom: 'anime', sub: 'clásicos y nuevos favoritos', fu: [[W + 'One_Piece', 'One Piece'], [W + 'Studio_Ghibli', 'Studio Ghibli'], [W + 'Kimetsu_no_Yaiba', 'Kimetsu no Yaiba']], qs: [
      ['¿quién creó one piece?', ['akira toriyama', 'eiichiro oda', 'masashi kishimoto', 'tite kubo'], 1, 'eiichiro oda publica one piece desde 1997.'],
      ['¿qué estudio hizo «el viaje de chihiro»?', ['toei animation', 'studio ghibli', 'mappa', 'kyoto animation'], 1, 'es de studio ghibli, dirigida por hayao miyazaki, y ganó el oscar a mejor película animada.'],
      ['en «spy × family», ¿qué poder tiene anya?', ['volar', 'leer mentes', 'ser invisible', 'ver el futuro'], 1, 'anya puede leer la mente de las personas.'],
      ['¿qué significa «shōjo»?', ['anime y manga pensado para chicas jóvenes', 'anime de terror', 'anime para chicos', 'anime para adultos mayores'], 0, 'el shōjo apunta a chicas jóvenes; el shōnen, a chicos.'],
      ['¿cómo se llama el protagonista de demon slayer (kimetsu no yaiba)?', ['tanjiro kamado', 'izuku midoriya', 'yuji itadori', 'eren jaeger'], 0, 'tanjiro kamado se vuelve cazador de demonios para salvar a su hermana nezuko.']
    ] },
    { k: 'jp-pop', g: 'jp', ico: '🎧', nom: 'j-pop', sub: 'voces y canciones clave', fu: [[W + 'Hikaru_Utada', 'Hikaru Utada'], [WE + 'Yoasobi', 'YOASOBI'], [WE + 'Kenshi_Yonezu', 'Kenshi Yonezu']], qs: [
      ['¿qué cantante japonesa compuso los temas principales de los videojuegos kingdom hearts?', ['ayumi hamasaki', 'hikaru utada', 'namie amuro', 'lisa'], 1, 'hikaru utada cantó «simple and clean» y «hikari».'],
      ['¿qué dúo de j-pop se hizo famoso con «yoru ni kakeru»?', ['yoasobi', 'perfume', 'radwimps', 'king gnu'], 0, 'yoasobi convierte cuentos en canciones; «yoru ni kakeru» fue su primer gran hit.'],
      ['«kick back», de kenshi yonezu, fue el opening de…', ['jujutsu kaisen', 'chainsaw man', 'one piece', 'naruto'], 1, 'fue el opening de chainsaw man en 2022.'],
      ['¿qué es el «enka»?', ['un estilo de balada tradicional japonesa', 'un baile urbano', 'un instrumento de cuerda', 'un tipo de karaoke'], 0, 'el enka es una balada melancólica muy popular entre generaciones mayores.'],
      ['el karaoke se inventó en…', ['corea del sur', 'japón', 'china', 'estados unidos'], 1, 'el karaoke nació en japón en los años 70; la palabra significa «orquesta vacía».']
    ] },
    { k: 'jp-dramas', g: 'jp', ico: '📺', nom: 'j-dramas', sub: 'doramas y live actions', fu: [[WE + 'Asadora', 'Asadora'], [WE + 'Hana_Yori_Dango_(TV_series)', 'Hana Yori Dango'], [WE + 'Midnight_Diner', 'Midnight Diner']], qs: [
      ['¿qué es un «asadora»?', ['un drama matutino de la cadena NHK', 'un tipo de anime de terror', 'un reality de cocina', 'una película de samuráis'], 0, 'los asadora son novelas de la mañana de NHK que salen en capítulos cortos.'],
      ['«hana yori dango» (2005) cuenta la misma historia que el k-drama…', ['boys over flowers', 'goblin', 'true beauty', 'business proposal'], 0, 'las dos adaptan el mismo manga de yoko kamio.'],
      ['¿dónde transcurre «midnight diner (shinya shokudō)»?', ['en un hospital', 'en un pequeño restaurante que abre de noche', 'en una escuela', 'en un barco'], 1, 'cada capítulo gira en torno a un plato y a un cliente del local.'],
      ['en el mundo de los dramas, ¿qué es un «live action»?', ['un drama filmado en vivo', 'una adaptación con actores de un manga o anime', 'un programa de juegos', 'un videoclip'], 1, 'por ejemplo, las versiones con actores de mangas populares.'],
      ['entre fans, ¿qué significa «dorama»?', ['una novela gráfica', 'una serie de televisión asiática', 'un tipo de canción', 'un festival'], 1, 'viene de la palabra japonesa para «drama» y se usa para series asiáticas en general.']
    ] },
    { k: 'jp-fashion', g: 'jp', ico: '🎀', nom: 'j-fashion', sub: 'estilos y prendas', fu: [[WE + 'Lolita_fashion', 'Lolita fashion'], [W + 'Yukata', 'Yukata'], [W + 'Harajuku', 'Harajuku']], qs: [
      ['¿qué estilo japonés se inspira en la moda victoriana y rococó, con vestidos con volados?', ['gyaru', 'lolita', 'jirai kei', 'decora'], 1, 'el estilo lolita toma siluetas de época: faldas con volumen, encajes y moños.'],
      ['¿qué prenda japonesa de algodón liviano se usa en los festivales de verano?', ['yukata', 'hakama', 'furisode', 'hanfu'], 0, 'el yukata es más simple y fresco que el kimono.'],
      ['la moda gyaru es una subcultura que nació en…', ['seúl', 'japón', 'shanghái', 'taipéi'], 1, 'el gyaru nació en japón, sobre todo en shibuya.'],
      ['¿qué barrio de tokio es la cuna de la moda callejera kawaii?', ['harajuku', 'ginza', 'asakusa', 'roppongi'], 0, 'la calle takeshita, en harajuku, es el centro de la moda juvenil y colorida.'],
      ['¿qué es el «obi»?', ['un sombrero', 'el cinturón ancho del kimono', 'un tipo de sandalia', 'un abanico'], 1, 'el obi sujeta y decora el kimono; hay muchas formas de atarlo.']
    ] },
    { k: 'jp-cultura', g: 'jp', ico: '⛩️', nom: 'cultura japonesa', sub: 'ciudades, escritura y costumbres', fu: [[W + 'Japón', 'Japón'], [W + 'Monte_Fuji', 'Monte Fuji'], [W + 'Origami', 'Origami']], qs: [
      ['¿cuál es la capital de japón?', ['kioto', 'osaka', 'tokio', 'nagoya'], 2, 'tokio es la capital; kioto lo fue durante más de mil años.'],
      ['¿cuál es la montaña más alta de japón?', ['monte fuji', 'monte aso', 'monte takao', 'monte koya'], 0, 'el monte fuji es un volcán y el pico más alto del país.'],
      ['¿qué sistemas de escritura se usan en japonés?', ['solo kanji', 'hiragana, katakana y kanji', 'hangul y kanji', 'solo alfabeto latino'], 1, 'el japonés combina dos silabarios (hiragana y katakana) con los kanji.'],
      ['¿cómo se llama la costumbre de reunirse a mirar los cerezos en flor?', ['obon', 'tanabata', 'setsubun', 'hanami'], 3, 'hanami significa literalmente «mirar flores».'],
      ['el origami es el arte japonés de…', ['pintar con tinta', 'doblar papel', 'arreglar flores', 'escribir caligrafía'], 1, 'con un solo papel, sin cortar ni pegar, se arman figuras.']
    ] },
    // ---------- china ----------
    { k: 'cn-pop', g: 'cn', ico: '🎶', nom: 'c-pop', sub: 'mandopop y cantopop', fu: [[W + 'Jay_Chou', 'Jay Chou'], [WE + 'Teresa_Teng', 'Teresa Teng'], [WE + 'Mandopop', 'Mandopop']], qs: [
      ['jay chou, una de las grandes estrellas del mandopop, es de…', ['taiwán', 'corea del sur', 'japón', 'tailandia'], 0, 'jay chou nació en taiwán y es uno de los artistas más influyentes del pop en mandarín.'],
      ['¿qué es el «mandopop»?', ['pop cantado en chino mandarín', 'pop instrumental', 'pop de mongolia', 'un baile'], 0, 'el mandopop es el pop en mandarín, de china continental, taiwán y otras regiones.'],
      ['el «cantopop» se canta en…', ['mandarín', 'cantonés', 'japonés', 'inglés'], 1, 'el cantopop nació en hong kong y se canta en cantonés.'],
      ['teresa teng, leyenda del pop en chino, era de…', ['taiwán', 'singapur', 'corea del sur', 'filipinas'], 0, 'teresa teng nació en taiwán y sus baladas son clásicos en toda asia.'],
      ['¿cuál es la versión china de tiktok donde se viralizan muchos hits de c-pop?', ['weibo', 'douyin', 'wechat', 'bilibili'], 1, 'douyin es la app de videos cortos de china.']
    ] },
    { k: 'cn-dramas', g: 'cn', ico: '🎐', nom: 'c-dramas', sub: 'géneros y clásicos', fu: [[WE + 'Nirvana_in_Fire', 'Nirvana in Fire'], [WE + 'The_Untamed_(TV_series)', 'The Untamed'], [WE + 'Wuxia', 'Wuxia']], qs: [
      ['«nirvana in fire» es un drama histórico de…', ['corea del sur', 'china', 'japón', 'vietnam'], 1, 'es un c-drama de 2015 muy premiado.'],
      ['«the untamed» (chen qing ling) está basado en una novela de…', ['mo xiang tong xiu', 'jin yong', 'gu long', 'lu xun'], 0, 'adapta «mo dao zu shi», de mo xiang tong xiu.'],
      ['¿qué género mezcla artes marciales e historias de caballeros andantes?', ['wuxia', 'xianxia', 'romcom', 'thriller'], 0, 'el wuxia cuenta historias de héroes de las artes marciales.'],
      ['¿qué género trata de cultivadores, inmortales y magia, inspirado en el taoísmo?', ['wuxia', 'xianxia', 'mecha', 'slice of life'], 1, 'en el xianxia los personajes cultivan poderes para volverse inmortales.'],
      ['«meteor garden» (2001), clásico taiwanés, adaptó el mismo manga que…', ['hana yori dango', 'nana', 'sailor moon', 'naruto'], 0, 'es otra versión de la historia de «hana yori dango».']
    ] },
    { k: 'cn-fashion', g: 'cn', ico: '🧧', nom: 'c-fashion', sub: 'tradición y diseño', fu: [[WE + 'Cheongsam', 'Cheongsam'], [W + 'Hanfu', 'Hanfu'], [WE + 'Guo_Pei', 'Guo Pei']], qs: [
      ['el qipao, también llamado cheongsam, es un vestido tradicional de…', ['corea', 'japón', 'china', 'vietnam'], 2, 'el qipao es un vestido ceñido de cuello alto que se popularizó en shanghái.'],
      ['¿qué es el hanfu?', ['un plato típico', 'la vestimenta tradicional de la etnia han', 'un instrumento musical', 'un tipo de té'], 1, 'el hanfu es la ropa tradicional han y hoy volvió a ponerse de moda entre jóvenes.'],
      ['¿qué es la «falda cara de caballo» (mamianqun)?', ['una falda plisada tradicional china', 'un sombrero', 'una sandalia', 'un abrigo de invierno'], 0, 'es una falda con paneles lisos al frente y pliegues a los lados, hoy muy de moda.'],
      ['¿en qué ciudad se popularizó el qipao moderno en los años 20 y 30?', ['pekín', 'shanghái', 'xi’an', 'chengdu'], 1, 'shanghái era la capital de la moda de china en esa época.'],
      ['¿qué diseñadora china creó la capa amarilla que usó rihanna en la met gala 2015?', ['guo pei', 'vera wang', 'anna sui', 'jason wu'], 0, 'guo pei es una de las diseñadoras de alta costura más reconocidas de china.']
    ] },
    { k: 'cn-beauty', g: 'cn', ico: '🪷', nom: 'c-beauty', sub: 'maquillaje y rituales', fu: [[WE + 'Gua_sha', 'Gua sha'], [WE + 'Panax_ginseng', 'Ginseng']], qs: [
      ['el «gua sha» es…', ['una piedra plana para masajear la cara', 'un tipo de rubor', 'una mascarilla de té', 'un perfume'], 0, 'viene de una práctica tradicional china y hoy es parte de muchas rutinas.'],
      ['¿qué es el «huadian» en el maquillaje antiguo chino?', ['un adorno pintado o pegado en la frente', 'un labial rojo', 'un polvo blanco', 'un delineado'], 0, 'eran flores y formas pequeñas que decoraban el centro de la frente.'],
      ['¿qué marca china es famosa por sus labiales tallados con motivos tradicionales?', ['florasis', 'shiseido', 'innisfree', 'kosé'], 0, 'florasis (hua xi zi) se inspira en el arte y la artesanía tradicional china.'],
      ['el «maquillaje douyin» se hizo viral en…', ['instagram', 'la app china douyin', 'la tv japonesa', 'youtube coreano'], 1, 'es un estilo de looks muy rosados y brillantes que se popularizó en douyin.'],
      ['¿qué raíz de la medicina tradicional aparece en muchas cremas asiáticas?', ['ginseng', 'papa', 'remolacha', 'zanahoria'], 0, 'el ginseng se usa en cosmética asiática por sus propiedades revitalizantes.']
    ] },
    { k: 'cn-cultura', g: 'cn', ico: '🐼', nom: 'cultura china', sub: 'idioma, fiestas y símbolos', fu: [[W + 'República_Popular_China', 'República Popular China'], [W + 'Panda_gigante', 'Panda gigante'], [W + 'Festival_del_Medio_Otoño', 'Festival del Medio Otoño']], qs: [
      ['¿cuál es la capital de china?', ['shanghái', 'pekín', 'hong kong', 'cantón'], 1, 'pekín (beijing) es la capital; shanghái es la ciudad más poblada.'],
      ['¿cuál es el idioma oficial de china?', ['cantonés', 'chino mandarín', 'japonés', 'tibetano'], 1, 'el chino mandarín estándar (putonghua) es el idioma oficial.'],
      ['¿qué animal es un símbolo de china y de la conservación?', ['tigre de bengala', 'koala', 'panda gigante', 'oso polar'], 2, 'el panda gigante vive en los bosques de bambú del centro de china.'],
      ['¿cuál es la fiesta más importante del año en china?', ['el año nuevo lunar', 'el día de la independencia', 'halloween', 'el festival de invierno'], 0, 'el año nuevo lunar, o fiesta de la primavera, reúne a las familias y se festeja con sobres rojos y faroles.'],
      ['en el festival del medio otoño se comen…', ['dumplings', 'pasteles de luna', 'mochis', 'tteok'], 1, 'los pasteles de luna se comparten mientras se mira la luna llena.']
    ] },
    // ---------- asia en general ----------
    { k: 'as-moda', g: 'as', ico: '👘', nom: 'moda asiática', sub: 'estilos de corea, japón y china', fu: [[W + 'Hanbok', 'Hanbok'], [W + 'Kimono', 'Kimono'], [WE + 'Cheongsam', 'Cheongsam']], qs: [
      ['¿de qué país es el kimono?', ['corea del sur', 'japón', 'china', 'tailandia'], 1, 'el kimono es la prenda tradicional japonesa.'],
      ['¿de qué país es el hanbok?', ['corea del sur', 'japón', 'china', 'vietnam'], 0, 'el hanbok es la vestimenta tradicional coreana.'],
      ['¿de qué país es el qipao?', ['corea del sur', 'japón', 'china', 'mongolia'], 2, 'el qipao o cheongsam es un vestido tradicional chino.'],
      ['¿qué estilo japonés se inspira en la moda victoriana, con volados y encajes?', ['lolita', 'streetwear', 'minimalismo', 'grunge'], 0, 'el lolita toma siluetas de época.'],
      ['¿qué prenda tradicional volvió a la calle en china gracias a jóvenes en redes?', ['el hanfu', 'el poncho', 'el kilt', 'el sari'], 0, 'el movimiento hanfu crece entre jóvenes chinos.']
    ] },
    { k: 'as-belleza', g: 'as', ico: '✨', nom: 'belleza', sub: 'k-beauty, j-beauty y c-beauty', fu: [[WE + 'Korean_beauty', 'Korean beauty'], [WE + 'Gua_sha', 'Gua sha']], qs: [
      ['¿qué país popularizó las rutinas de skincare de muchos pasos?', ['corea del sur', 'francia', 'brasil', 'méxico'], 0, 'la famosa «rutina de 10 pasos» se asocia a la k-beauty.'],
      ['el gua sha viene de una práctica tradicional de…', ['japón', 'china', 'corea del sur', 'india'], 1, 'el gua sha es una técnica tradicional china.'],
      ['en el skincare japonés, el «lotion» es…', ['un tónico hidratante muy líquido', 'una crema corporal espesa', 'un protector solar', 'un perfume'], 0, 'en j-beauty se aplica después de limpiar para hidratar.'],
      ['¿qué describe la expresión «mochi skin»?', ['piel suave y elástica como un mochi', 'piel con mucho brillo dorado', 'piel bronceada', 'piel con pecas'], 0, 'es un ideal de piel suave y rebotante en la j-beauty.'],
      ['en una rutina de skincare de día, ¿cuál es el último paso?', ['tónico', 'sérum', 'protector solar', 'limpiador'], 2, 'el protector solar va al final de la rutina de la mañana.']
    ] },
    { k: 'as-musica', g: 'as', ico: '🎼', nom: 'música', sub: 'k-pop, j-pop y c-pop', fu: [[W + 'BTS', 'BTS'], [WE + 'Yoasobi', 'YOASOBI'], [W + 'Jay_Chou', 'Jay Chou']], qs: [
      ['bts es un grupo de…', ['corea del sur', 'japón', 'china', 'taiwán'], 0, 'bts debutó en seúl en 2013.'],
      ['yoasobi es un dúo de…', ['corea del sur', 'japón', 'china', 'tailandia'], 1, 'yoasobi es un dúo japonés.'],
      ['jay chou es de…', ['corea del sur', 'japón', 'taiwán', 'vietnam'], 2, 'jay chou nació en taiwán.'],
      ['¿qué es un «lightstick»?', ['un micrófono', 'la barra de luz oficial de cada fandom para los conciertos', 'un tipo de baile', 'un premio'], 1, 'cada grupo tiene su lightstick con un diseño propio.'],
      ['¿qué significa «comeback» en el k-pop?', ['una separación', 'el lanzamiento de música nueva', 'una gira de despedida', 'una audición'], 1, 'cada lanzamiento nuevo de un artista se llama comeback.']
    ] },
    { k: 'as-entretenimiento', g: 'as', ico: '🎞️', nom: 'entretenimiento', sub: 'series, cine y juegos', fu: [[WE + 'Parasite_(2019_film)', 'Parasite'], [W + 'El_viaje_de_Chihiro', 'El viaje de Chihiro'], [W + 'Nintendo', 'Nintendo']], qs: [
      ['¿qué película surcoreana ganó el oscar a mejor película en 2020?', ['parásitos', 'tren a busan', 'oldboy', 'minari'], 0, 'parásitos, de bong joon-ho, fue la primera película de habla no inglesa en ganarlo.'],
      ['«el juego del calamar» es una serie de…', ['japón', 'china', 'corea del sur', 'tailandia'], 2, 'es una serie surcoreana de netflix de 2021.'],
      ['¿qué estudio hizo «el viaje de chihiro»?', ['studio ghibli', 'pixar', 'mappa', 'toei animation'], 0, 'es de studio ghibli, dirigida por hayao miyazaki.'],
      ['¿qué empresa japonesa creó a mario?', ['sony', 'nintendo', 'sega', 'capcom'], 1, 'mario es el personaje más conocido de nintendo.'],
      ['en la tele coreana, un «variety show» es…', ['un noticiero', 'un programa de entretenimiento con juegos y desafíos', 'una telenovela', 'un documental'], 1, 'en los variety shows participan idols, actores y comediantes.']
    ] },
    { k: 'as-cultura', g: 'as', ico: '🏮', nom: 'cultura y tradiciones', sub: 'fiestas y costumbres', fu: [[W + 'Chuseok', 'Chuseok'], [W + 'Festival_del_Medio_Otoño', 'Festival del Medio Otoño'], [W + 'Origami', 'Origami']], qs: [
      ['¿qué es el chuseok en corea?', ['la fiesta de la cosecha', 'el día de la independencia', 'un baile tradicional', 'una comida callejera'], 0, 'es una de las fiestas más grandes de corea: las familias se reúnen y honran a sus antepasados.'],
      ['¿cómo se llama la ceremonia del té japonesa?', ['ikebana', 'chanoyu', 'kabuki', 'bonsái'], 1, 'el chanoyu o sadō es el arte de preparar y servir té matcha.'],
      ['en el festival del medio otoño chino se comen…', ['dumplings', 'pasteles de luna', 'mochis', 'tteok'], 1, 'los pasteles de luna se comparten mientras se mira la luna llena.'],
      ['el origami es el arte japonés de…', ['pintar con tinta', 'doblar papel', 'arreglar flores', 'escribir caligrafía'], 1, 'con un solo papel, sin cortar ni pegar, se arman figuras.'],
      ['en el año nuevo lunar es tradición regalar sobres rojos con…', ['dinero', 'semillas', 'cartas de amor', 'té'], 0, 'los sobres rojos con dinero se regalan para desear suerte.']
    ] }
  ];

  window.__seleQuizNombres = {};
  QUIZZES.forEach(function (q) { var g = GRUPOS.filter(function (x) { return x.k === q.g; })[0]; window.__seleQuizNombres[q.k] = q.nom + (g && q.g !== 'as' ? ' (' + g.nom + ')' : ''); });
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { if (k === 'text') e.textContent = attrs[k]; else if (k === 'on') Object.keys(attrs.on).forEach(function (ev) { e.addEventListener(ev, attrs.on[ev]); }); else e.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (c) { if (c) e.appendChild(c); });
    return e;
  }
  var qz = { tema: null, i: 0, bien: 0, resp: false };
  var cont, juego;
  function armarQuizz() {
    if (document.getElementById('quizz')) return;
    var raiz = document.getElementById('root'); if (!raiz) return;
    var temas = el('div', { 'class': 'qz-grupos' }, GRUPOS.map(function (g) {
      return el('div', { 'class': 'qz-grupo', role: 'group', 'aria-labelledby': 'qzg-' + g.k }, [
        el('h3', { id: 'qzg-' + g.k, 'class': 'qz-gt' }, [el('span', { 'aria-hidden': 'true', text: g.ico + ' ' }), document.createTextNode(g.nom)]),
        el('div', { 'class': 'qz-temas' }, QUIZZES.filter(function (q) { return q.g === g.k; }).map(function (q) {
          return el('button', { type: 'button', 'class': 'qz-tema', 'data-qz': q.k, 'aria-pressed': 'false', on: { click: function () { if (window.__seleNavegar) window.__seleNavegar('/quizz/' + q.k); else empezar(q.k); } } }, [
            el('span', { 'class': 'qz-ico', 'aria-hidden': 'true', text: q.ico }), el('span', { 'class': 'qz-tn', text: q.nom }), el('span', { 'class': 'qz-ts', text: q.sub + ' · ' + q.qs.length + ' preguntas' })]);
        }))]);
    }));
    juego = el('div', { 'class': 'qz-juego', 'aria-live': 'polite', hidden: '' });
    cont = el('section', { id: 'quizz', 'aria-labelledby': 'quizz-t' }, [el('div', { 'class': 'qz' }, [
      el('p', { 'class': 'qz-k', text: 'quizz ✧ jugá y aprendé' }),
      el('h2', { id: 'quizz-t', text: '¿cuánto sabés de asia?' }),
      el('p', { 'class': 'qz-lead', text: 'elegí un tema y respondé 5 preguntas. después de cada respuesta te cuento el dato completo. si iniciás sesión, tus resultados se guardan en tu perfil.' }),
      temas, juego])]);
    raiz.parentNode.insertBefore(cont, raiz);
  }
  function quiz() { for (var i = 0; i < QUIZZES.length; i++) if (QUIZZES[i].k === qz.tema) return QUIZZES[i]; return null; }
  function empezar(k, sinScroll) {
    qz = { tema: k, i: 0, bien: 0, resp: false };
    Array.prototype.forEach.call(cont.querySelectorAll('.qz-tema'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-qz') === k ? 'true' : 'false'); });
    pintar();
    if (!sinScroll) juego.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  }
  function pintar() {
    var q = quiz(); if (!q) return;
    juego.hidden = false; juego.innerHTML = '';
    if (qz.i >= q.qs.length) {
      var n = q.qs.length, msj = qz.bien === n ? 'perfecto, sabés un montón ♡' : qz.bien >= n - 2 ? '¡muy bien! casi todo perfecto ✧' : 'buen intento, ahora ya sabés más ✿';
      juego.appendChild(el('p', { 'class': 'qz-k', text: q.nom }));
      juego.appendChild(el('p', { 'class': 'qz-res', text: qz.bien + ' de ' + n + ' · ' + msj }));
      juego.appendChild(el('div', { 'class': 'qz-acc' }, [
        el('button', { type: 'button', 'class': 'qz-btn', text: 'jugar de nuevo', on: { click: function () { empezar(q.k); } } }),
        el('button', { type: 'button', 'class': 'qz-btn sec', text: 'compartir', on: { click: function (ev) {
          // comparte el resultado con el menú del teléfono; si no hay, lo copia
          var b = ev.currentTarget, url = location.origin + '/quizz/' + q.k, txt = 'hice ' + qz.bien + ' de ' + n + ' en el quizz de ' + q.nom + ' de Asia by Sele';
          if (navigator.share) return navigator.share({ title: 'Asia by Sele', text: txt, url: url }).catch(function () {});
          (navigator.clipboard ? navigator.clipboard.writeText(txt + ': ' + url) : Promise.reject()).then(function () { b.textContent = 'copiado'; }, function () { b.textContent = 'no se pudo copiar'; });
        } } }),
        el('button', { type: 'button', 'class': 'qz-btn sec', text: 'elegir otro tema', on: { click: function () { if (window.__seleNavegar) window.__seleNavegar('/quizz'); else juego.hidden = true; } } })]));
      var nota = el('p', { 'class': 'qz-guardado', 'aria-live': 'polite' });
      juego.appendChild(nota);
      if (window.__seleCuenta && window.__seleCuenta.guardarQuiz) {
        window.__seleCuenta.guardarQuiz(q.k, qz.bien, n).then(function (r) {
          if (r === 'ok') nota.textContent = '✓ guardado en tu perfil';
          else if (r === 'sin-sesion') { nota.appendChild(el('a', { href: '/ingresar', text: 'iniciá sesión' })); nota.appendChild(document.createTextNode(' para guardar tus resultados en tu perfil.')); }
        });
      }
      fuentes(q); return;
    }
    var p = q.qs[qz.i];
    juego.appendChild(el('div', { 'class': 'qz-meta' }, [el('span', { text: q.ico + ' ' + q.nom }), el('span', { text: 'pregunta ' + (qz.i + 1) + ' de ' + q.qs.length + ' · ' + qz.bien + ' bien' })]));
    var barra = el('div', { 'class': 'qz-barra', 'aria-hidden': 'true' }, [el('i')]); barra.firstChild.style.width = (qz.i / q.qs.length * 100) + '%';
    juego.appendChild(barra);
    juego.appendChild(el('p', { 'class': 'qz-p', text: p[0] }));
    var ops = el('div', { 'class': 'qz-ops' });
    p[1].forEach(function (o, j) {
      ops.appendChild(el('button', { type: 'button', 'class': 'qz-op', text: o, on: { click: function () { responder(j); } } }));
    });
    juego.appendChild(ops);
  }
  function responder(j) {
    var q = quiz(), p = q.qs[qz.i]; if (qz.resp) return; qz.resp = true;
    var ok = j === p[2]; if (ok) qz.bien++;
    Array.prototype.forEach.call(juego.querySelectorAll('.qz-op'), function (b, k) {
      b.disabled = true; if (k === p[2]) b.classList.add('bien'); else if (k === j) b.classList.add('mal');
      if (k === p[2]) b.textContent = '✓ ' + b.textContent; else if (k === j) b.textContent = '✕ ' + b.textContent;
    });
    juego.appendChild(el('p', { 'class': 'qz-exp', text: (ok ? '¡bien! ' : 'casi. ') + p[3] }));
    var sig = el('button', { type: 'button', 'class': 'qz-btn', text: qz.i + 1 < q.qs.length ? 'siguiente →' : 'ver resultado', on: { click: function () { qz.i++; qz.resp = false; pintar(); } } });
    juego.appendChild(el('div', { 'class': 'qz-acc' }, [sig]));
    sig.focus({ preventScroll: true });
  }
  function fuentes(q) {
    var p = el('p', { 'class': 'qz-fu' }); p.appendChild(document.createTextNode('fuentes: '));
    q.fu.forEach(function (f, i) { if (i) p.appendChild(document.createTextNode(' · ')); p.appendChild(el('a', { href: f[0], target: '_blank', rel: 'noopener', text: f[1] + ' ↗' })); });
    juego.appendChild(p);
  }

  /* ---------- botón para volver al inicio ---------- */
  var volver = el('a', { href: '/', 'class': 'vista-volver', 'aria-label': 'volver al inicio' }, [
    el('span', { 'aria-hidden': 'true', text: '←' }), el('span', { text: 'inicio' }), el('span', { 'class': 'vv-sep', 'aria-hidden': 'true', text: '·' }), el('span', { 'class': 'vv-nom' })]);
  function ubicarVolver() {
    var h = document.querySelector('header[aria-label="Encabezado"]');
    var b = h ? h.getBoundingClientRect().bottom : 64;
    b = Math.round(b); html.style.setProperty('--alto-nav', b + 'px');
    // en la identidad nueva el camino "inicio · sección" ocupa su propia línea arriba de cada página
    if (html.classList.contains('exh') && html.getAttribute('data-vista') !== 'inicio') b += 28;
    html.style.setProperty('--alto-menu', b + 'px');
  }

  /* ---------- el ruteo: cada sección, categoría, artículo y quizz tiene su propia dirección ---------- */
  var RUTA = { inicio: '/', corea: '/corea', japon: '/japon', china: '/china', argentina: '/tiendas-asiaticas', eventos: '/eventos', tienda: '/tienda', comunidad: '/comunidad', quizz: '/quizz', cuenta: '/cuenta', suscripcion: '/suscripcion', legal: '/legal', idols: '/idol-wears', archivo: '/fashion-archive', beauty: '/beauty', entretenimiento: '/entertainment', experiencias: '/experiences', membresia: '/members-club', club: '/club', admin: '/admin' };
  var DE_RUTA = { 'asia-en-argentina': 'argentina', argentina: 'argentina', registro: 'cuenta', ingresar: 'cuenta', perfil: 'cuenta', calendario: 'eventos', tiendas: 'tienda', membresias: 'membresia', membresia: 'membresia', planes: 'membresia', archivo: 'archivo', entretenimiento: 'entretenimiento', experiencias: 'experiencias' };
  Object.keys(EXTRA).forEach(function (k) { if (EXTRA[k] && /^\/[a-z0-9-]+$/.test(EXTRA[k].ruta || '') && !RUTA[k]) RUTA[k] = EXTRA[k].ruta; });
  Object.keys(RUTA).forEach(function (v) { if (v !== 'inicio') DE_RUTA[RUTA[v].slice(1)] = v; });
  var PAIS = { corea: 'kr', japon: 'jp', china: 'cn' }, PAIS_DE = { kr: 'corea', jp: 'japon', cn: 'china' };
  var actual = null, clave = null, pendiente = 0;
  function slug(t) { return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'articulo'; }
  function vistaDe(id) {
    if (!id) return { v: 'inicio', el: null };
    if (ALIAS[id] && !document.getElementById(id) || id === 'inicio') return { v: ALIAS[id], el: null };
    var e = document.getElementById(id);
    if (!e) return ALIAS[id] ? { v: ALIAS[id], el: null } : null;
    for (var n = e; n && n !== document.body; n = n.parentElement) {
      if (n.id && dueno[n.id]) return { v: dueno[n.id], el: (n === e && VISTAS[dueno[n.id]].ids[0] === n.id) ? null : e };
      if (n.id === 'inicio') return { v: 'inicio', el: null };
    }
    return null;
  }
  // un id viejo (#corea, #kr-moda, #suscribite…) → su dirección nueva
  function idARuta(id) {
    id = String(id || '').replace(/^#/, '');
    if (!id || id === 'inicio' || id === 'home') return '/';
    if (id === 'registro' || id === 'ingresar') return '/' + id;
    var m = /^(kr|jp|cn)-(.+)$/.exec(id), e = document.getElementById(id);
    if (m && e && (e.classList.contains('pc-bloque') || e.classList.contains('pc-intro'))) return '/' + PAIS_DE[m[1]] + (m[2] === 'intro' ? '' : '/' + m[2]);
    if (m && e) { var b = e.closest('.pc-bloque'); if (b) return idARuta(b.id); }
    var d = vistaDe(id);
    if (!d || !RUTA[d.v]) return null;
    return RUTA[d.v] + (d.el ? '#' + id : '');
  }
  function leerRuta() {
    var segs = location.pathname.split('/').filter(Boolean).map(function (s) { try { return decodeURIComponent(s); } catch (e) { return s; } });
    var h = location.hash.slice(1), token = /access_token=|type=recovery|error_description=/.test(h);
    if (!segs.length) {
      if (h && !token) { var nueva = idARuta(h); if (nueva && nueva !== '/') { try { history.replaceState(null, '', nueva); } catch (e) {} return leerRuta(); } }
      return { v: 'inicio', sub: '' };
    }
    var v = DE_RUTA[segs[0]];
    if (!v) return { v: 'inicio', sub: '', invalida: true };
    var r = { v: v, sub: segs[0], ancla: token ? '' : h };
    if (PAIS[segs[0]] && segs[1]) { r.cat = PAIS[segs[0]] + '-' + segs[1]; if (segs[2]) r.art = segs[2]; }
    if (v === 'quizz' && segs[1]) r.quiz = segs[1];
    if (v === 'idols') r.iw = segs.slice(1).join('/');
    if (v === 'club') r.quiz = segs[1] || '';
    return r;
  }
  function marcarMenu(v) {
    var pais = v === 'articulo' ? (location.pathname.split('/')[1] || '') : '';
    var mio = RUTA[v] || (pais ? '/' + pais : '');
    var enMas = /^(comunidad|eventos|tienda|quizz|idols)$/.test(v) || !!EXTRA[v];
    Array.prototype.forEach.call(document.querySelectorAll('.nv-links a, .nv-links .nv-btn'), function (a) {
      var href = a.getAttribute('href') || '', h = href.charAt(0) === '#' ? idARuta(href) : href;
      var on = a.classList.contains('nv-btn') ? (a.hasAttribute('data-mas') ? enMas : /^(corea|japon|china|argentina|articulo|idols)$/.test(v)) : (!a.closest('.nv-menu') && h === mio);
      a.classList.toggle('vista-activa', !!on);
      if (on && !a.classList.contains('nv-btn')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }
  // categorías dentro de cada país: la página del país muestra portada, intro y el menú de categorías;
  // cada categoría muestra solo su bloque
  var estiloCat = document.createElement('style'); estiloCat.id = 'vista-cat'; document.head.appendChild(estiloCat);
  function filtrarCategoria(r) {
    var css2 = '';
    if (PAIS[r.sub]) Array.prototype.forEach.call(document.querySelectorAll('#' + r.sub + ' .pc-nav a'), function (a) {
      if (r.cat ? a.getAttribute('href') === '#' + r.cat : /-intro$/.test(a.getAttribute('href'))) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    if (PAIS[r.sub] && !r.art) {
      var sec = '#' + r.sub;
      css2 += sec + ' .pc-nav{position:static !important;display:flex;flex-wrap:wrap;gap:8px;overflow:visible !important}' +
        sec + ' .pc-nav a{padding:10px 16px !important;border-radius:999px;background:#FFFFFF;border:1px solid #DCCBF2}';
      if (r.cat && document.getElementById(r.cat)) {
        css2 += sec + ' .pc-bloque:not(#' + r.cat + '),' + sec + ' .pc-intro,' + sec + ' .pc-pie{display:none !important}' +
          sec + ' .pc-portada{min-height:0 !important}' +
          sec + ' .pc-nav a[href="#' + r.cat + '"]{color:#75002D !important}';
      } else {
        css2 += sec + ' .pc-bloque,' + sec + ' .pc-pie{display:none !important}' +
          sec + ' .pc-nav a[href$="-intro"]{color:#75002D !important}';
      }
    }
    estiloCat.textContent = css2;
  }

  /* ---------- páginas de artículo ---------- */
  var artSec = null;
  function tarjetasDe(bloque) {
    var vistos = {};
    return Array.prototype.map.call(bloque.querySelectorAll('.art'), function (a) {
      var h = a.querySelector('h4'), base = slug(h ? h.textContent : ''), s = base;
      vistos[base] = (vistos[base] || 0) + 1; if (vistos[base] > 1) s = base + '-' + vistos[base];
      return { el: a, slug: s };
    });
  }
  function textoDe(n) { return n ? n.textContent.trim() : ''; }
  function renderArticulo(r) {
    if (!artSec) { artSec = el('section', { id: 'articulo', 'aria-live': 'polite' }); var raiz = document.getElementById('root'); raiz.parentNode.insertBefore(artSec, raiz); }
    artSec.innerHTML = '';
    var bloque = document.getElementById(r.cat), paisNom = VISTAS[r.v] ? VISTAS[r.v].nom : r.sub;
    var catNom = bloque ? textoDe(bloque.querySelector('h3')).replace(/^\d+\s*/, '') : r.cat;
    var lista = bloque ? tarjetasDe(bloque) : [], esta = null;
    lista.forEach(function (t) { if (t.slug === r.art) esta = t; });
    var rutaCat = '/' + r.sub + '/' + r.cat.split('-').slice(1).join('-');
    var caja = el('article', { 'class': 'ar-caja' });
    caja.appendChild(el('nav', { 'class': 'ar-migas', 'aria-label': 'estás en' }, [
      el('a', { href: '/', text: 'inicio' }), el('span', { 'aria-hidden': 'true', text: '›' }),
      el('a', { href: '/' + r.sub, text: paisNom }), el('span', { 'aria-hidden': 'true', text: '›' }),
      el('a', { href: rutaCat, text: catNom })]));
    if (!esta) {
      caja.appendChild(el('h1', { text: 'este artículo ya no está' }));
      caja.appendChild(el('p', { 'class': 'ar-txt', text: 'el contenido se actualiza todas las semanas y este artículo ya cambió. mirá lo último de esta categoría:' }));
    } else {
      var a = esta.el, meta = textoDe(a.querySelector('.art-meta')), foto = a.querySelector('.art-foto');
      if (meta) caja.appendChild(el('p', { 'class': 'ar-meta', text: meta }));
      caja.appendChild(el('h1', { text: textoDe(a.querySelector('h4')) }));
      if (foto) { var f = foto.cloneNode(true); f.className = 'ar-foto'; caja.appendChild(f); }
      var d = textoDe(a.querySelector('.art-txt p'));
      if (d) caja.appendChild(el('p', { 'class': 'ar-txt', text: d }));
      Array.prototype.forEach.call(a.querySelectorAll('.art-link'), function (l) {
        var c = l.cloneNode(true); c.removeAttribute('onclick'); c.className = 'ar-fuente'; caja.appendChild(c);
      });
      document.title = textoDe(a.querySelector('h4')) + ' · ' + paisNom + ' · Asia by Sele';
    }
    var otros = lista.filter(function (t) { return t !== esta; });
    if (otros.length) {
      caja.appendChild(el('h2', { 'class': 'ar-mas-t', text: 'más de ' + catNom }));
      caja.appendChild(el('ul', { 'class': 'ar-mas' }, otros.map(function (t) {
        return el('li', {}, [el('a', { href: rutaCat + '/' + t.slug, text: textoDe(t.el.querySelector('h4')) })]);
      })));
    }
    caja.appendChild(el('div', { 'class': 'ar-acc' }, [
      el('a', { href: rutaCat, 'class': 'qz-btn ar-btn', text: '← volver a ' + catNom }),
      el('a', { href: '/', 'class': 'qz-btn sec ar-btn', text: 'volver al inicio' })]));
    artSec.appendChild(caja);
  }

  /* ---------- accesibilidad: cada vista tiene una región principal y un título de nivel 1 ---------- */
  function fijar(n, k, v) { (n.__fijos || (n.__fijos = {}))[k] = 1; n.setAttribute(k, v); } // __fijos: el redibujo de index.html los respeta
  function soltar(n, k) { if (n.__fijos && n.__fijos[k]) { delete n.__fijos[k]; n.removeAttribute(k); } }
  var TIT = 'h1,h2,[role="heading"]';
  function secDe(vista) { var ids = vista === 'inicio' ? ['inicio'] : VISTAS[vista].ids, i, s; for (i = 0; i < ids.length; i++) if ((s = document.getElementById(ids[i])) && s.querySelector(TIT)) return s; return null; }
  function principal(vista) {
    var s = secDe(vista); if (!s) return null;
    Array.prototype.forEach.call(document.querySelectorAll('[role="main"]'), function (n) { if (n !== s) soltar(n, 'role'); });
    if (s.getAttribute('role') !== 'main') fijar(s, 'role', 'main');
    var h = s.querySelector('h1') || s.querySelector(TIT);
    if (h && h.tagName === 'H2' && h.getAttribute('aria-level') !== '1') { fijar(h, 'role', 'heading'); fijar(h, 'aria-level', '1'); }
    // las otras secciones de la misma vista quedan como regiones con nombre
    (vista === 'inicio' ? [] : VISTAS[vista].ids).forEach(function (id) {
      var o = document.getElementById(id), t = o && o !== s && o.querySelector('h1,h2,h3');
      if (o && o !== s && !o.hasAttribute('aria-labelledby') && !o.hasAttribute('aria-label')) { fijar(o, 'role', 'region'); fijar(o, 'aria-label', t ? t.textContent.trim() : VISTAS[vista].nom); }
    });
    // en estas páginas el título era h2 y los bloques h3: al subir el título, los bloques suben con él
    if (/^(archivo|beauty|entretenimiento|experiencias|quizz|argentina)$/.test(vista)) Array.prototype.forEach.call(s.querySelectorAll('h3:not([aria-level]),h4:not([aria-level])'), function (x) { fijar(x, 'role', 'heading'); fijar(x, 'aria-level', x.tagName === 'H3' ? '2' : '3'); });
    return h;
  }
  // al cambiar de sección, el teclado y el lector de pantalla siguen desde el título nuevo
  function enfocar(vista) {
    var h = principal(vista), a = document.activeElement; if (!h) return;
    if (a && a !== document.body && a.matches && a.matches('input,textarea,select') && a.getClientRects().length) return;
    fijar(h, 'tabindex', '-1'); try { h.focus({ preventScroll: true }); } catch (e) {}
  }
  // las secciones del club se arman cuando llegan: se revisa al insertarlas
  function cuidar(vista) {
    clearInterval(cuidar.t); var n = 0;
    cuidar.t = setInterval(function () { principal(actual); if (++n > 20) clearInterval(cuidar.t); }, 300);
  }
  // en una dirección directa el contenido se muestra recién con su sección armada
  function mostrar(vista) {
    mostrar.t0 = mostrar.t0 || Date.now(); // si la sección depende de la base (una nota del club), no se espera más de 0,7 s
    if (!html.classList.contains('espera')) return;
    var s = secDe(vista), armado = !html.classList.contains('exh') || html.classList.contains('exh-listo');
    if ((s || Date.now() - mostrar.t0 > 700) && armado) { html.classList.remove('espera'); return; }
    setTimeout(function () { mostrar(actual); }, 40);
  }

  /* ---------- aplicar una ruta ---------- */
  var TITULO = document.title;
  function irA(r, sinAnim) {
    var vista = r.art ? 'articulo' : r.v;
    var nuevaClave = [vista, r.cat || '', r.art || '', r.quiz || '', r.iw || ''].join('|');
    var cambia = nuevaClave !== clave;
    // dentro del catálogo de idols (grupo → integrante) no hay fundido ni salto arriba
    var dentroIdols = vista === 'idols' && actual === 'idols';
    var aplicar = function () {
      actual = vista; clave = nuevaClave;
      html.setAttribute('data-vista', vista);
      filtrarCategoria(r);
      if (vista === 'articulo') renderArticulo(r);
      else document.title = vista === 'inicio' ? TITULO : VISTAS[vista].nom.charAt(0).toUpperCase() + VISTAS[vista].nom.slice(1).replace('del sur', 'del Sur') + ' · Asia by Sele';
      volver.querySelector('.vv-nom').textContent = vista === 'articulo' ? 'artículo' : VISTAS[vista].nom;
      marcarMenu(vista); ubicarVolver();
      if (vista === 'quizz') { armarQuizz(); if (r.quiz && QUIZZES.some(function (q) { return q.k === r.quiz; })) { if (qz.tema !== r.quiz) empezar(r.quiz, true); } else if (juego) { juego.hidden = true; qz.tema = null; Array.prototype.forEach.call(cont.querySelectorAll('.qz-tema'), function (b) { b.setAttribute('aria-pressed', 'false'); }); } }
      try { window.dispatchEvent(new CustomEvent('sele:vista', { detail: { v: vista, id: r.sub || '' } })); } catch (e) {}
      principal(vista); cuidar(vista); mostrar(vista);
      if (cambia && !sinAnim && !dentroIdols && !r.ancla) setTimeout(function () { if (actual === vista) enfocar(vista); }, 60);
      var destino = r.ancla ? document.getElementById(r.ancla) : (vista === 'quizz' && r.quiz && juego && !juego.hidden ? juego : null);
      if (destino) requestAnimationFrame(function () { sivOrig.call(destino, { behavior: cambia ? 'auto' : 'smooth', block: destino === juego ? 'center' : 'start' }); });
      else if (cambia && !dentroIdols) window.scrollTo(0, 0);
      try { window.dispatchEvent(new Event('scroll')); } catch (e) {}
    };
    if (!cambia || sinAnim || reduce || dentroIdols) { aplicar(); return; }
    clearTimeout(pendiente);
    html.classList.add('vista-cambio', 'vista-sale');
    pendiente = setTimeout(function () {
      aplicar();
      html.classList.remove('vista-sale'); html.classList.add('vista-entra');
      pendiente = setTimeout(function () { html.classList.remove('vista-entra', 'vista-cambio'); }, 520);
    }, 180);
  }
  function navegar(ruta, opts) {
    opts = opts || {};
    try {
      var actualUrl = location.pathname + location.hash;
      if (ruta !== actualUrl) history[opts.reemplazar ? 'replaceState' : 'pushState'](null, '', ruta);
    } catch (e) { location.href = ruta; return; }
    var r = leerRuta();
    if (r.invalida) { location.href = ruta; return; } // no es una sección: la responde la página 404
    irA(r, opts.sinAnim);
  }
  // pública: la usan el menú y los links internos. devuelve true si la manejó.
  window.__seleIr = function (id, opts) {
    var ruta = idARuta(id);
    if (!ruta) return false;
    navegar(ruta, opts);
    return true;
  };
  window.__seleNavegar = navegar;
  // compatibilidad: si algún script intenta hacer scroll a una sección de otra vista, la abre
  var sivOrig = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function () {
    try {
      if (this.id && this.offsetParent === null && this.getClientRects().length === 0) {
        var ruta = idARuta(this.id);
        if (ruta && ruta.split('#')[0] !== location.pathname) { window.__seleIr(this.id); return; }
      }
    } catch (e) {}
    return sivOrig.apply(this, arguments);
  };
  window.addEventListener('popstate', function () { irA(leerRuta()); });
  // links: los "#seccion" viejos y las direcciones nuevas "/corea" abren su página sin recargar
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (a) {
      if (a.target && a.target !== '_self') return;
      var href = a.getAttribute('href');
      if (href.charAt(0) === '#') { if (window.__seleIr(href.slice(1))) e.preventDefault(); return; }
      if (href.charAt(0) === '/' && href.charAt(1) !== '/') {
        var seg = href.split(/[/?#]/)[1] || '';
        if (seg === '' || DE_RUTA[seg]) { e.preventDefault(); navegar(href); }
      }
      return;
    }
    // tocar una tarjeta de artículo abre su página
    var card = e.target && e.target.closest ? e.target.closest('.pc-bloque .art') : null;
    if (card && !e.target.closest('button, input, label')) abrirTarjeta(card);
  });
  function abrirTarjeta(card) {
    var b = card.closest('.pc-bloque'); if (!b) return;
    var m = /^(kr|jp|cn)-(.+)$/.exec(b.id); if (!m) return;
    var t = tarjetasDe(b).filter(function (x) { return x.el === card; })[0]; if (!t) return;
    navegar('/' + PAIS_DE[m[1]] + '/' + m[2] + '/' + t.slug);
  }
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.classList && e.target.classList.contains('art') && e.target.closest('.pc-bloque')) { e.preventDefault(); abrirTarjeta(e.target); }
  });
  // las tarjetas se pueden abrir con teclado (el sitio las redibuja, así que se marcan cada vez)
  function marcarTarjetas() {
    Array.prototype.forEach.call(document.querySelectorAll('.pc-bloque .art:not([tabindex])'), function (a) {
      a.setAttribute('tabindex', '0'); a.setAttribute('role', 'link');
      var h = a.querySelector('h4'); if (h) a.setAttribute('aria-label', 'abrir artículo: ' + h.textContent.trim());
    });
  }
  window.addEventListener('resize', ubicarVolver);

  function arrancar() {
    if (!document.getElementById('corea')) { if ((arrancar.n = (arrancar.n || 0) + 1) < 200) return setTimeout(arrancar, 50); }
    var navVolver = el('nav', { 'aria-label': 'volver' }, [volver]); document.body.appendChild(navVolver);
    armarQuizz();
    marcarTarjetas();
    var raiz = document.getElementById('root');
    if (raiz && 'MutationObserver' in window) new MutationObserver(function () { marcarTarjetas(); if (actual === 'articulo' || actual === 'corea' || actual === 'japon' || actual === 'china') { /* el filtro es css: sobrevive al redibujo */ } }).observe(raiz, { childList: true, subtree: true });
    var r = leerRuta();
    if (r.invalida) { try { history.replaceState(null, '', '/'); } catch (e) {} r = { v: 'inicio', sub: '' }; }
    irA(r, true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar); else arrancar();
})();
