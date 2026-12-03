/* what your idol wears · ¿qué usa tu idol?
   catálogo con datos verificados: cada ficha tiene la nota que la respalda.
   - IDOL WORN: la prenda/accesorio que la fuente dice que usó.
   - SIMILAR STYLE: un producto parecido (no es el que usó).
   - GET THE LOOK: búsquedas para armar el outfit con prendas parecidas.
   - BRANDS: marcas de las que la fuente dice que es embajador/a.
   para sumar fichas: agregá objetos a FICHAS. "img" acepta una imagen propia o con permiso
   (no se usan fotos de idols ni imágenes copiadas de tiendas). */
(function () {
  'use strict';

  var ESCENAS = [
    { k: 'kpop', nom: 'K-POP', pais: 'corea del sur' },
    { k: 'jpop', nom: 'J-POP', pais: 'japón' },
    { k: 'cpop', nom: 'C-POP', pais: 'china' }
  ];
  // identidad visual de cada grupo: colores y tipografía (sin fotos de personas reales)
  var GRUPOS = [
    { k: 'blackpink', nom: 'BLACKPINK', esc: 'kpop', col: ['#1C1420', '#F4A7C3'], tinta: '#FFFFFF', des: 'debut 2016 · YG Entertainment',
      miem: [['jisoo', 'Jisoo'], ['jennie', 'Jennie'], ['rose', 'Rosé'], ['lisa', 'Lisa']] },
    { k: 'bts', nom: 'BTS', esc: 'kpop', col: ['#3B2560', '#B79BE0'], tinta: '#FFFFFF', des: 'debut 2013 · BIGHIT MUSIC',
      miem: [['rm', 'RM'], ['jin', 'Jin'], ['suga', 'SUGA'], ['j-hope', 'j-hope'], ['jimin', 'Jimin'], ['v', 'V'], ['jung-kook', 'Jung Kook']] },
    { k: 'newjeans', nom: 'NewJeans', esc: 'kpop', col: ['#BFD9F2', '#F6F1E6'], tinta: '#22355A', des: 'debut 2022 · ADOR',
      miem: [['minji', 'Minji'], ['hanni', 'Hanni'], ['danielle', 'Danielle'], ['haerin', 'Haerin'], ['hyein', 'Hyein']] },
    { k: 'snow-man', nom: 'Snow Man', esc: 'jpop', col: ['#DCE8F7', '#FFFFFF'], tinta: '#2C3E66', des: 'debut 2020 · STARTO ENTERTAINMENT',
      miem: [['iwamoto-hikaru', 'Hikaru Iwamoto'], ['fukazawa-tatsuya', 'Tatsuya Fukazawa'], ['raul', 'Raul'], ['watanabe-shota', 'Shota Watanabe'], ['mukai-koji', 'Koji Mukai'], ['abe-ryohei', 'Ryohei Abe'], ['meguro-ren', 'Ren Meguro'], ['miyadate-ryota', 'Ryota Miyadate'], ['sakuma-daisuke', 'Daisuke Sakuma']] },
    { k: 'number-i', nom: 'Number_i', esc: 'jpop', col: ['#2A2A2E', '#C9B27C'], tinta: '#F6EFDF', des: 'debut 2024 · TOBE',
      miem: [['hirano-sho', 'Sho Hirano'], ['kishi-yuta', 'Yuta Kishi'], ['jinguji-yuta', 'Yuta Jinguji']] },
    { k: 'tfboys', nom: 'TFBOYS', esc: 'cpop', col: ['#F2B880', '#FBE3C9'], tinta: '#5A2E12', des: 'debut 2013 · TF Entertainment',
      miem: [['karry-wang', 'Wang Junkai (Karry Wang)'], ['roy-wang', 'Wang Yuan (Roy Wang)'], ['jackson-yee', 'Yi Yangqianxi (Jackson Yee)']] }
  ];

  var CATS = [
    { k: 'todo', nom: 'todo' }, { k: 'fashion', nom: 'Fashion', d: 'prendas y outfits' }, { k: 'shoes', nom: 'Shoes', d: 'calzado' },
    { k: 'bags', nom: 'Bags', d: 'bolsos y carteras' }, { k: 'accessories', nom: 'Accessories', d: 'joyería, anteojos, cinturones y más' },
    { k: 'brands', nom: 'Brands', d: 'marcas y diseñadores' }, { k: 'look', nom: 'Get the Look', d: 'alternativas para recrear el look' }
  ];
  var TAGS = { worn: 'IDOL WORN', similar: 'SIMILAR STYLE', look: 'GET THE LOOK', marca: 'BRAND' };

  // tiendas oficiales (página de la marca, no un producto puntual)
  var WEB = {
    'Chanel': 'https://www.chanel.com', 'Dior': 'https://www.dior.com', 'Saint Laurent': 'https://www.ysl.com', 'Louis Vuitton': 'https://www.louisvuitton.com',
    'Celine': 'https://www.celine.com', 'Bvlgari': 'https://www.bulgari.com', 'Cartier': 'https://www.cartier.com', 'Tiffany & Co.': 'https://www.tiffany.com',
    'Calvin Klein': 'https://www.calvinklein.com', 'Bottega Veneta': 'https://www.bottegaveneta.com', 'Gucci': 'https://www.gucci.com', 'Valentino': 'https://www.valentino.com',
    'Burberry': 'https://www.burberry.com', 'Fendi': 'https://www.fendi.com', 'Dolce&Gabbana': 'https://www.dolcegabbana.com', 'Jaeger-LeCoultre': 'https://www.jaeger-lecoultre.com',
    'Emporio Armani': 'https://www.armani.com', 'Bally': 'https://www.bally.com', 'Pomellato': 'https://www.pomellato.com', 'Christian Louboutin': 'https://www.christianlouboutin.com',
    'Swatch': 'https://www.swatch.com', 'Armani Beauty': 'https://www.armanibeauty.com', 'YSL Beauty': 'https://www.yslbeauty.com', 'Chanel Beauty': 'https://www.chanel.com'
  };
  function ml(q) { return { t: 'buscar en Mercado Libre', u: 'https://listado.mercadolibre.com.ar/' + q.toLowerCase().replace(/[^a-z0-9ñáéíóú ]/g, '').trim().replace(/\s+/g, '-') }; }

  // fuentes (las mismas notas se usan en varias fichas)
  var F = {
    dazed21: { t: 'Dazed, 2021', u: 'https://www.dazeddigital.com/fashion/article/52211/1/blackpink-jennie-jisoo-rose-lisa-style-dior-celine-chanel-saint-laurent/slide-4' },
    cartierJisoo: { t: 'Yahoo / Hypebae: Jisoo, embajadora de Cartier', u: 'https://www.yahoo.com/now/blackpink-jisoo-named-global-ambassador-021847321.html' },
    lisaLV: { t: 'Hypebeast, julio 2024', u: 'https://hypebeast.com/2024/7/blackpink-lisa-louis-vuitton-ambassador-announcement' },
    elleIn: { t: 'ELLE India, 2025', u: 'https://elle.in/fashion/the-k-pop-effect-how-korean-idols-became-fashions-most-powerful-ambassadors-9470511' },
    jennieMet: { t: 'SCMP (según Vogue), 2023', u: 'https://scmp.com/magazines/style/celebrity/article/3219389/inside-karl-lagerfelds-love-k-pop-stars-blackpinks-jennie-who-debuted-2023-met-gala-big-bangs-g' },
    jennieMetW: { t: 'W Magazine, 2023', u: 'https://wmagazine.com/fashion/every-karl-lagerfeld-reference-archive-look-met-gala-2023' },
    roseMet21: { t: 'WWD vía Yahoo, 2021', u: 'https://www.yahoo.com/lifestyle/blackpink-ros-debuts-met-gala-005430803.html' },
    roseMet21j: { t: 'RUSSH, 2021', u: 'https://russh.com/?p=139541' },
    roseMet21n: { t: 'NYLON, 2021', u: 'https://www.nylon.com/fashion/blackpink-rose-2021-met-gala-red-carpet-look-outfit' },
    roseMet25: { t: 'ELLE vía AOL, 2025', u: 'https://www.aol.com/blackpink-ros-brings-drama-saint-010200815.html' },
    lisaMetV: { t: 'Vogue Hong Kong, 2025', u: 'https://www.voguehk.com/?p=509894' },
    lisaMetE: { t: 'ELLE vía AOL, 2025', u: 'https://www.aol.com/lifestyle/lisa-brings-no-pants-look-230200342.html' },
    lisaMetM: { t: 'Marie Claire Australia, 2025', u: 'https://www.marieclaire.com.au/fashion/lisa-met-gala-2025/' },
    btsHs: { t: 'Highsnobiety, 2023', u: 'https://highsnobiety.com/p/bts-brand-ambassadors' },
    rmBv: { t: 'Sportskeeda, 2023', u: 'https://sportskeeda.com/pop-culture/news-first-only-bts-rm-becomes-first-ever-celebrity-ambassador-fashion-brand-bottega-veneta' },
    jhopeFw23: { t: 'ABS-CBN Metro.Style, 2023', u: 'https://abs-cbn.com/fashion/metrostylewatch/bts-members-luxury-brand-partnerships/34740' },
    tatler26: { t: 'Tatler Asia, 2026', u: 'https://www.tatlerasia.com/style/fashion/asian-male-luxury-brand-ambassadors-2026' },
    nj24: { t: 'allkpop, enero 2024', u: 'https://www.allkpop.com/article/2024/01/every-newjeans-member-ascends-to-the-role-of-global-ambassador-for-their-respective-brands' },
    haerinDenim: { t: 'Hypebeast, mayo 2024', u: 'https://hypebeast.com/2024/5/newjeans-haerin-dior-amabassador-campaign' },
    meguroFendi: { t: 'Inside Retail Asia, enero 2025', u: 'https://insideretail.asia/2025/01/14/fendi-appoints-its-first-japanese-global-menswear-ambassador' },
    meguroBv: { t: 'FASHIONSNAP, noviembre 2025', u: 'https://www.fashionsnap.com/article/2025-11-22/snow-man-bvlgari-meguroren/' },
    iwamotoDg: { t: 'Dolce&Gabbana (comunicado oficial)', u: 'https://world.dolcegabbana.com/news/dolce-gabbana-new-ambassador-hikaru-iwamoto' },
    hiranoLv: { t: 'Hype MY, 2025', u: 'https://hype.my/from-twices-mina-to-freen-sarocha-5-asian-stars-named-brand-ambassadors-for-luxury-brands/' },
    yeeTiffany: { t: 'The Business of Fashion', u: 'https://www.businessoffashion.com/news/china/yi-yangqianxi-gets-a-promotion-from-tiffany-co' },
    yeeArmani: { t: 'Dao Insights', u: 'https://daoinsights.com/news/emporio-armani-launches-jackson-yee-collab/' },
    yeeJlc: { t: 'SCMP Style', u: 'https://www.scmp.com/magazines/style/celebrity/article/3200654/style-edit-jackson-yee-jaeger-lecoultres-new-ambassador-sporting-reverso-tribute-duoface-calendar' },
    royBally: { t: 'WWD vía Yahoo, 2023', u: 'https://www.yahoo.com/lifestyle/bally-taps-roy-wang-global-160500832.html' },
    royPomellato: { t: 'Jing Daily, julio 2025', u: 'https://jingdaily.com/intels/2025-07/31/pomellato-names-singer-roy-wang-as-global-brand-face' },
    karryCl: { t: 'First Classe', u: 'https://firstclasse.com.my/?p=81741' },
    karrySwatch: { t: 'China Daily, 2019', u: 'https://global.chinadaily.com.cn/a/201904/01/WS5ca1dcafa3104842260b3bdf.html' }
  };

  // ---------- fichas ----------
  // g: grupo, m: integrante, cat, tag, nom, marca, ev (dónde / cuándo), precio, fu (fuente), ti (tienda), tipo (para buscar)
  var FICHAS = [];
  function marca(g, m, marcaNom, rol, fu) {
    FICHAS.push({ g: g, m: m, cat: 'brands', tag: 'marca', nom: rol + ' de ' + marcaNom, marca: marcaNom, fu: fu, ti: WEB[marcaNom] ? { t: 'web oficial de ' + marcaNom, u: WEB[marcaNom] } : null, tipo: 'embajadora embajador marca' });
  }
  // BLACKPINK
  marca('blackpink', 'jennie', 'Chanel', 'cara de la casa', F.dazed21);
  marca('blackpink', 'jennie', 'Calvin Klein', 'embajadora', F.elleIn);
  marca('blackpink', 'jisoo', 'Dior', 'embajadora global (moda y belleza)', F.dazed21);
  marca('blackpink', 'jisoo', 'Cartier', 'embajadora global', F.cartierJisoo);
  marca('blackpink', 'rose', 'Saint Laurent', 'embajadora global', F.dazed21);
  marca('blackpink', 'rose', 'Tiffany & Co.', 'embajadora', F.cartierJisoo);
  marca('blackpink', 'lisa', 'Celine', 'embajadora (desde 2020)', F.dazed21);
  marca('blackpink', 'lisa', 'Bvlgari', 'embajadora (joyería)', F.cartierJisoo);
  marca('blackpink', 'lisa', 'Louis Vuitton', 'house ambassador (desde julio 2024)', F.lisaLV);
  FICHAS.push(
    { g: 'blackpink', m: 'jennie', cat: 'fashion', tag: 'worn', nom: 'minivestido blanco de satén con moño negro y camelia (look 164, otoño 1990, recreado)', marca: 'Chanel', ev: 'Met Gala · 1 de mayo de 2023', fu: F.jennieMet, fu2: F.jennieMetW, ti: null, nota: 'pieza de archivo recreada para ella: no está a la venta', tipo: 'vestido minivestido strapless satén blanco gala alfombra roja' },
    { g: 'blackpink', m: 'jennie', cat: 'look', tag: 'look', nom: 'vestido strapless blanco corto + moño negro en la cintura + broche de camelia', marca: 'búsqueda sugerida', ev: 'para recrear su look de la Met Gala 2023', fu: F.jennieMet, ti: ml('vestido strapless blanco corto'), nota: 'son prendas parecidas, no las que usó', tipo: 'vestido blanco camelia broche moño' },
    { g: 'blackpink', m: 'rose', cat: 'fashion', tag: 'worn', nom: 'minivestido negro con gran moño blanco (colección invierno 2021)', marca: 'Saint Laurent', ev: 'Met Gala · 13 de septiembre de 2021', fu: F.roseMet21, ti: { t: 'web oficial de Saint Laurent', u: WEB['Saint Laurent'] }, nota: 'temporada pasada: puede no estar disponible', tipo: 'vestido negro corto little black dress moño gala' },
    { g: 'blackpink', m: 'rose', cat: 'accessories', tag: 'worn', nom: 'gargantilla negra y plateada con motivo de trébol + aros statement (otoño-invierno 2021-22)', marca: 'Saint Laurent', ev: 'Met Gala 2021', fu: F.roseMet21j, ti: { t: 'web oficial de Saint Laurent', u: WEB['Saint Laurent'] }, nota: 'temporada pasada: puede no estar disponible', tipo: 'gargantilla choker aros joyería' },
    { g: 'blackpink', m: 'rose', cat: 'look', tag: 'look', nom: 'stilettos negros de punta con pulsera al tobillo', marca: 'búsqueda sugerida', ev: 'para recrear su look de la Met Gala 2021 (la fuente no nombra la marca de los zapatos)', fu: F.roseMet21n, ti: ml('stilettos negros pulsera tobillo'), nota: 'prenda parecida, no la que usó', tipo: 'zapatos stilettos tacos negros calzado' },
    { g: 'blackpink', m: 'rose', cat: 'fashion', tag: 'worn', nom: 'traje negro a medida con cola, hecho para ella por Anthony Vaccarello', marca: 'Saint Laurent', ev: 'Met Gala · 5 de mayo de 2025', fu: F.roseMet25, ti: null, nota: 'pieza a medida: no está a la venta', tipo: 'traje sastre negro tailoring blazer gala' },
    { g: 'blackpink', m: 'rose', cat: 'look', tag: 'look', nom: 'traje sastre negro + tacos rojos', marca: 'búsqueda sugerida', ev: 'para recrear su look de la Met Gala 2025', fu: F.roseMet25, ti: ml('traje sastre negro mujer'), nota: 'prendas parecidas, no las que usó', tipo: 'traje sastre tacos rojos' },
    { g: 'blackpink', m: 'lisa', cat: 'fashion', tag: 'worn', nom: 'blazer corsé de encaje negro con botones joya + body', marca: 'Louis Vuitton', ev: 'Met Gala · 5 de mayo de 2025', fu: F.lisaMetV, ti: null, nota: 'look de alfombra roja: no está a la venta', tipo: 'blazer corsé encaje body gala' },
    { g: 'blackpink', m: 'lisa', cat: 'accessories', tag: 'worn', nom: 'medias transparentes negras con monograma LV', marca: 'Louis Vuitton', ev: 'Met Gala 2025', fu: F.lisaMetV, ti: { t: 'web oficial de Louis Vuitton', u: WEB['Louis Vuitton'] }, tipo: 'medias monograma' },
    { g: 'blackpink', m: 'lisa', cat: 'bags', tag: 'worn', nom: 'cartera Louis Vuitton (la fuente no da el modelo)', marca: 'Louis Vuitton', ev: 'Met Gala 2025', fu: F.lisaMetE, ti: { t: 'web oficial de Louis Vuitton', u: WEB['Louis Vuitton'] }, tipo: 'cartera bolso' },
    { g: 'blackpink', m: 'lisa', cat: 'accessories', tag: 'worn', nom: 'joyas Bvlgari (la fuente no da el modelo)', marca: 'Bvlgari', ev: 'Met Gala 2025', fu: F.lisaMetM, ti: { t: 'web oficial de Bvlgari', u: WEB['Bvlgari'] }, tipo: 'joyería collar' }
  );
  // BTS
  marca('bts', 'rm', 'Bottega Veneta', 'embajador', F.rmBv);
  marca('bts', 'jin', 'Gucci', 'embajador', F.elleIn);
  marca('bts', 'suga', 'Valentino', 'embajador', F.btsHs);
  marca('bts', 'j-hope', 'Louis Vuitton', 'house ambassador', F.btsHs);
  marca('bts', 'jimin', 'Dior', 'embajador global', F.btsHs);
  marca('bts', 'jimin', 'Tiffany & Co.', 'embajador', F.btsHs);
  marca('bts', 'v', 'Celine', 'embajador', F.btsHs);
  marca('bts', 'v', 'Cartier', 'embajador', F.rmBv);
  marca('bts', 'jung-kook', 'Calvin Klein', 'embajador global', F.btsHs);
  marca('bts', 'jung-kook', 'Chanel Beauty', 'embajador (fragancias y belleza, 2025)', F.tatler26);
  FICHAS.push(
    { g: 'bts', m: 'j-hope', cat: 'fashion', tag: 'worn', nom: 'look de gamuza con patchwork abstracto', marca: 'Louis Vuitton', ev: 'desfile Louis Vuitton hombre otoño-invierno 2023, París', fu: F.jhopeFw23, ti: { t: 'web oficial de Louis Vuitton', u: WEB['Louis Vuitton'] }, nota: 'temporada pasada: puede no estar disponible', tipo: 'campera gamuza patchwork' },
    { g: 'bts', m: 'j-hope', cat: 'look', tag: 'look', nom: 'campera de gamuza con patchwork', marca: 'búsqueda sugerida', ev: 'para recrear su look de París 2023', fu: F.jhopeFw23, ti: ml('campera gamuza patchwork'), nota: 'prenda parecida, no la que usó', tipo: 'campera gamuza' }
  );
  // NewJeans
  marca('newjeans', 'minji', 'Chanel', 'house ambassador', F.nj24);
  marca('newjeans', 'hanni', 'Gucci', 'embajadora global', F.nj24);
  marca('newjeans', 'hanni', 'Armani Beauty', 'embajadora global', F.nj24);
  marca('newjeans', 'danielle', 'Burberry', 'embajadora global', F.nj24);
  marca('newjeans', 'danielle', 'YSL Beauty', 'embajadora global', F.nj24);
  marca('newjeans', 'danielle', 'Celine', 'embajadora', F.haerinDenim);
  marca('newjeans', 'haerin', 'Dior', 'embajadora global (joyería)', F.nj24);
  marca('newjeans', 'hyein', 'Louis Vuitton', 'house ambassador', F.nj24);
  FICHAS.push(
    { g: 'newjeans', m: 'haerin', cat: 'fashion', tag: 'worn', nom: 'denim Dior Oblique en jacquard (campaña)', marca: 'Dior', ev: 'campaña Dior, mayo 2024', fu: F.haerinDenim, ti: { t: 'web oficial de Dior', u: WEB['Dior'] }, tipo: 'denim jean campera jacquard' }
  );
  // Snow Man
  marca('snow-man', 'meguro-ren', 'Fendi', 'embajador global de moda masculina', F.meguroFendi);
  marca('snow-man', 'meguro-ren', 'Bvlgari', 'embajador (noviembre 2025)', F.meguroBv);
  marca('snow-man', 'iwamoto-hikaru', 'Dolce&Gabbana', 'embajador en Japón', F.iwamotoDg);
  FICHAS.push(
    { g: 'snow-man', m: 'meguro-ren', cat: 'fashion', tag: 'worn', nom: 'colección hombre primavera-verano 2025 (campaña global)', marca: 'Fendi', ev: 'campaña global Fendi SS25', fu: F.meguroFendi, ti: { t: 'web oficial de Fendi', u: WEB['Fendi'] }, tipo: 'campaña colección hombre' }
  );
  // Number_i
  marca('number-i', 'hirano-sho', 'Louis Vuitton', 'embajador', F.hiranoLv);
  // TFBOYS
  marca('tfboys', 'jackson-yee', 'Tiffany & Co.', 'embajador global', F.yeeTiffany);
  marca('tfboys', 'jackson-yee', 'Emporio Armani', 'embajador global', F.yeeArmani);
  marca('tfboys', 'roy-wang', 'Bally', 'embajador global', F.royBally);
  marca('tfboys', 'roy-wang', 'Pomellato', 'embajador global (2025)', F.royPomellato);
  marca('tfboys', 'karry-wang', 'Christian Louboutin', 'primer embajador en China', F.karryCl);
  FICHAS.push(
    { g: 'tfboys', m: 'jackson-yee', cat: 'accessories', tag: 'worn', nom: 'reloj Reverso Tribute Duoface Calendar en oro rosa', marca: 'Jaeger-LeCoultre', ev: 'su primera aparición como embajador de la marca', fu: F.yeeJlc, ti: { t: 'web oficial de Jaeger-LeCoultre', u: WEB['Jaeger-LeCoultre'] }, tipo: 'reloj oro rosa' },
    { g: 'tfboys', m: 'jackson-yee', cat: 'fashion', tag: 'worn', nom: 'cápsula Emporio Armani × Jackson Yee', marca: 'Emporio Armani', ev: 'colaboración lanzada un 30 de julio', fu: F.yeeArmani, ti: { t: 'web oficial de Armani', u: WEB['Emporio Armani'] }, tipo: 'colaboración cápsula ropa' },
    { g: 'tfboys', m: 'karry-wang', cat: 'accessories', tag: 'worn', nom: 'colección de relojes en colaboración con Wang Junkai', marca: 'Swatch', ev: 'lanzamiento en China, 2019', fu: F.karrySwatch, ti: { t: 'web oficial de Swatch', u: WEB['Swatch'] }, nota: 'edición 2019: puede no estar disponible', tipo: 'reloj colaboración' }
  );

  // ---------- utilidades ----------
  function el(t, a, h) {
    var n = document.createElement(t);
    if (a) Object.keys(a).forEach(function (k) {
      if (k === 'text') n.textContent = a[k]; else if (k === 'on') Object.keys(a.on).forEach(function (ev) { n.addEventListener(ev, a.on[ev]); });
      else if (a[k] != null) n.setAttribute(k, a[k]);
    });
    (h || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  function norm(s) { return (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function grupo(k) { for (var i = 0; i < GRUPOS.length; i++) if (GRUPOS[i].k === k) return GRUPOS[i]; return null; }
  function miembro(g, m) { if (!g) return null; for (var i = 0; i < g.miem.length; i++) if (g.miem[i][0] === m) return g.miem[i]; return null; }
  function ir(ruta) { if (window.__seleNavegar) window.__seleNavegar(ruta); else location.href = ruta; }
  function link(ruta, attrs, hijos) { attrs = attrs || {}; attrs.href = ruta; return el('a', attrs, hijos); }

  // ---------- estado ----------
  var est = { esc: '', g: '', m: '', q: '', cat: 'todo', tag: 'todas' };
  var sec, cuerpo;

  function css() {
    var s = document.createElement('style'); s.id = 'idol-wears-css';
    s.textContent =
      '#idol-wears{position:relative;z-index:1;width:min(1120px,100%);margin:0 auto;margin-left:auto !important;margin-right:auto !important;box-sizing:border-box;padding:calc(var(--alto-menu,72px) + 28px) clamp(12px,3vw,24px) 130px;font-family:Poppins,system-ui,sans-serif;color:#2E2238}' +
      '#idol-wears .iw-cab{display:flex;flex-direction:column;gap:10px;padding:clamp(24px,5vw,44px) clamp(16px,4vw,40px);background:rgba(255,255,255,.82);border:1px solid #E7D9DE}' +
      '#idol-wears .iw-kick{margin:0;font-size:12px;font-weight:700;letter-spacing:.22em;color:#7A2E5C}' +
      '#idol-wears h1{margin:0;font-size:clamp(30px,5.5vw,52px);line-height:1.05;font-weight:700;color:#4A2C5F}' +
      '#idol-wears .iw-intro{margin:0;max-width:680px;font-size:16px;line-height:1.65}' +
      '#idol-wears .iw-leyenda{display:flex;flex-wrap:wrap;gap:8px 16px;margin:4px 0 0;padding:0;list-style:none;font-size:13px;color:#5C4A55}' +
      '#idol-wears .iw-migas{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:18px 0 0;font-size:13px;color:#5C4A55}#idol-wears .iw-migas a{color:#7A2E5C;font-weight:600;text-decoration:none}#idol-wears .iw-migas a:hover{text-decoration:underline}' +
      '#idol-wears .iw-paso{margin:28px 0 0}#idol-wears .iw-paso-t{margin:0 0 12px;font-size:13px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#4A2C5F}#idol-wears .iw-paso-t span{color:#7A2E5C;margin-right:8px}' +
      '#idol-wears .iw-escenas{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}' +
      '#idol-wears .iw-esc{display:flex;flex-direction:column;gap:2px;min-height:64px;justify-content:center;padding:12px 16px;border:1px solid #DCCBF2;background:#FFFFFF;color:#4A2C5F;text-decoration:none;border-radius:16px}#idol-wears .iw-esc strong{font-size:20px;letter-spacing:.06em}#idol-wears .iw-esc small{font-size:12px;color:#5C4A55}' +
      '#idol-wears .iw-esc[aria-current]{background:#4A2C5F;border-color:#4A2C5F;color:#FFFFFF}#idol-wears .iw-esc[aria-current] small{color:#EADCF5}' +
      '#idol-wears .iw-grupos{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}' +
      '#idol-wears .iw-grupo{position:relative;display:flex;flex-direction:column;justify-content:flex-end;gap:4px;min-height:150px;padding:16px;border-radius:18px;text-decoration:none;overflow:hidden;border:2px solid transparent}' +
      '#idol-wears .iw-grupo strong{font-size:26px;line-height:1.05;letter-spacing:.02em}#idol-wears .iw-grupo small{font-size:12px;opacity:.85}#idol-wears .iw-grupo[aria-current]{border-color:#7A2E5C;box-shadow:0 0 0 3px #F4C3D3}' +
      '#idol-wears .iw-grupo .iw-cuenta{position:absolute;top:12px;right:12px;font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.85);color:#4A2C5F}' +
      '#idol-wears .iw-miem{display:flex;flex-wrap:wrap;gap:8px}' +
      '#idol-wears .iw-chip{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 16px;border-radius:999px;border:1px solid #DCCBF2;background:#FFFFFF;color:#4A2C5F;font:600 14px Poppins,system-ui,sans-serif;text-decoration:none;cursor:pointer}' +
      '#idol-wears .iw-chip[aria-current],#idol-wears .iw-chip[aria-pressed="true"]{background:#4A2C5F;border-color:#4A2C5F;color:#FFFFFF}#idol-wears .iw-chip small{font-weight:500;opacity:.75}' +
      '#idol-wears .iw-filtros{display:flex;flex-direction:column;gap:12px;margin:28px 0 0;padding:16px;border-radius:18px;background:#FAF6FF;border:1px solid #EFE7F7}' +
      '#idol-wears .iw-busca{display:flex;flex-direction:column;gap:6px;font-size:13px;font-weight:600;color:#4A2C5F}#idol-wears .iw-busca input{min-height:46px;padding:0 16px;border-radius:12px;border:1px solid #CDBBE4;font:15px Poppins,system-ui,sans-serif;color:#2E2238;background:#FFFFFF}#idol-wears .iw-busca input:focus{outline:2px solid #7A2E5C;outline-offset:1px}' +
      '#idol-wears .iw-fila{display:flex;flex-wrap:wrap;gap:8px}' +
      '#idol-wears .iw-res-t{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:8px;margin:28px 0 12px}#idol-wears .iw-res-t h2{margin:0;font-size:20px;color:#4A2C5F}#idol-wears .iw-res-t p{margin:0;font-size:13px;color:#5C4A55}' +
      '#idol-wears .iw-fichas{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px;margin:0;padding:0;list-style:none}' +
      '#idol-wears .iw-ficha{display:flex;flex-direction:column;background:#FFFFFF;border:1px solid #E7D9DE;border-radius:18px;overflow:hidden}' +
      '#idol-wears .iw-img{position:relative;aspect-ratio:4/3;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:4px;padding:12px;text-align:center}' +
      '#idol-wears .iw-img img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}' +
      '#idol-wears .iw-img .iw-mono{font-family:"Playfair Display",Georgia,serif;font-size:30px;line-height:1.1;font-weight:700}#idol-wears .iw-img .iw-tipo{font-size:11px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;opacity:.8}' +
      '#idol-wears .iw-tag{position:absolute;top:10px;left:10px;font-size:10.5px;font-weight:700;letter-spacing:.12em;padding:5px 10px;border-radius:999px}' +
      '#idol-wears .t-worn{background:#4A2C5F;color:#FFFFFF}#idol-wears .t-similar{background:#E3D2F5;color:#3B2560}#idol-wears .t-look{background:#F4C3D3;color:#5A1E3E}#idol-wears .t-marca{background:#FFFFFF;color:#4A2C5F;border:1px solid #DCCBF2}' +
      '#idol-wears .iw-info{display:flex;flex-direction:column;gap:6px;padding:14px 16px 16px;flex:1}' +
      '#idol-wears .iw-marca{margin:0;font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#7A2E5C}' +
      '#idol-wears .iw-nom{margin:0;font-size:16px;line-height:1.35;font-weight:600;color:#2E2238}' +
      '#idol-wears .iw-quien{margin:0;font-size:13px}#idol-wears .iw-quien a{color:#4A2C5F;font-weight:600}' +
      '#idol-wears .iw-ev,#idol-wears .iw-precio,#idol-wears .iw-nota{margin:0;font-size:13px;color:#5C4A55;line-height:1.5}#idol-wears .iw-nota{font-style:italic}' +
      '#idol-wears .iw-links{display:flex;flex-direction:column;gap:6px;margin-top:auto;padding-top:8px;border-top:1px solid #F1E8EC;font-size:13px}#idol-wears .iw-links a{color:#7A2E5C;font-weight:600}' +
      '#idol-wears .iw-vacio{padding:28px;border-radius:18px;background:#FFFFFF;border:1px dashed #CDBBE4;text-align:center;font-size:15px;line-height:1.6}' +
      '#idol-wears .iw-aviso{margin:28px 0 0;font-size:12.5px;line-height:1.6;color:#5C4A55}' +
      '@media (max-width:560px){#idol-wears .iw-escenas{grid-template-columns:1fr 1fr 1fr;gap:6px}#idol-wears .iw-esc{padding:10px;min-height:56px}#idol-wears .iw-esc strong{font-size:16px}#idol-wears .iw-esc small{display:none}#idol-wears .iw-grupos{grid-template-columns:1fr 1fr}#idol-wears .iw-grupo{min-height:120px}#idol-wears .iw-grupo strong{font-size:20px}}';
    document.head.appendChild(s);
  }

  function rutaDe(esc, g, m) { return '/idol-wears' + (esc ? '/' + esc : '') + (g ? '/' + g : '') + (m ? '/' + m : ''); }

  function filtradas() {
    var q = norm(est.q);
    return FICHAS.filter(function (f) {
      var g = grupo(f.g);
      if (est.esc && g.esc !== est.esc) return false;
      if (est.g && f.g !== est.g) return false;
      if (est.m && f.m !== est.m) return false;
      if (est.cat !== 'todo' && f.cat !== est.cat) return false;
      if (est.tag !== 'todas' && f.tag !== est.tag) return false;
      if (q) {
        var mi = miembro(g, f.m);
        var txt = norm([g.nom, mi ? mi[1] : '', f.marca, f.nom, f.tipo, f.ev, CATS.filter(function (c) { return c.k === f.cat; })[0].nom].join(' '));
        if (q.split(/\s+/).some(function (p) { return txt.indexOf(p) < 0; })) return false;
      }
      return true;
    });
  }

  function ficha(f) {
    var g = grupo(f.g), mi = miembro(g, f.m), catNom = CATS.filter(function (c) { return c.k === f.cat; })[0].nom;
    var iniciales = f.tag === 'look' ? 'get the look' : f.marca;
    var img = el('div', { 'class': 'iw-img', style: 'background:linear-gradient(135deg,' + g.col[0] + ',' + g.col[1] + ');color:' + g.tinta }, [
      f.img ? el('img', { src: f.img, alt: f.nom, loading: 'lazy' }) : null,
      f.img ? null : el('span', { 'class': 'iw-mono', 'aria-hidden': 'true', text: iniciales }),
      f.img ? null : el('span', { 'class': 'iw-tipo', 'aria-hidden': 'true', text: catNom }),
      el('span', { 'class': 'iw-tag t-' + f.tag, text: TAGS[f.tag] })]);
    var info = el('div', { 'class': 'iw-info' }, [
      el('p', { 'class': 'iw-marca', text: f.marca }),
      el('h3', { 'class': 'iw-nom', text: f.nom }),
      el('p', { 'class': 'iw-quien' }, [link(rutaDe(g.esc, g.k, f.m), { text: mi ? mi[1] : '' }), ' · ', link(rutaDe(g.esc, g.k), { text: g.nom })]),
      f.ev ? el('p', { 'class': 'iw-ev', text: f.ev }) : null,
      f.tag !== 'marca' ? el('p', { 'class': 'iw-precio', text: f.precio ? 'precio: ' + f.precio : 'precio: no publicado en la fuente' }) : null,
      f.nota ? el('p', { 'class': 'iw-nota', text: f.nota }) : null]);
    var links = el('div', { 'class': 'iw-links' }, [
      el('span', {}, ['fuente: ', el('a', { href: f.fu.u, target: '_blank', rel: 'noopener noreferrer', text: f.fu.t + ' ↗' })]),
      f.fu2 ? el('span', {}, ['otra fuente: ', el('a', { href: f.fu2.u, target: '_blank', rel: 'noopener noreferrer', text: f.fu2.t + ' ↗' })]) : null,
      f.ti ? el('span', {}, [f.tag === 'look' ? 'dónde buscar: ' : 'dónde conseguirlo: ', el('a', { href: f.ti.u, target: '_blank', rel: 'noopener noreferrer', text: f.ti.t + ' ↗' })]) : el('span', { text: 'no se vende' })]);
    info.appendChild(links);
    return el('li', { 'class': 'iw-ficha' }, [img, info]);
  }

  function pintar() {
    if (!cuerpo) return;
    cuerpo.innerHTML = '';
    var g = grupo(est.g), mi = miembro(g, est.m), esc = ESCENAS.filter(function (e) { return e.k === est.esc; })[0];
    // migas
    var migas = [link('/', { text: 'inicio' }), el('span', { 'aria-hidden': 'true', text: '›' }), link('/idol-wears', { text: 'what your idol wears' })];
    if (esc) migas.push(el('span', { 'aria-hidden': 'true', text: '›' }), link(rutaDe(esc.k), { text: esc.nom }));
    if (g) migas.push(el('span', { 'aria-hidden': 'true', text: '›' }), link(rutaDe(g.esc, g.k), { text: g.nom }));
    if (mi) migas.push(el('span', { 'aria-hidden': 'true', text: '›' }), el('span', { text: mi[1] }));
    cuerpo.appendChild(el('nav', { 'class': 'iw-migas', 'aria-label': 'estás en' }, migas));
    // 1. escena
    cuerpo.appendChild(el('div', { 'class': 'iw-paso' }, [
      el('h2', { 'class': 'iw-paso-t' }, [el('span', { text: '1' }), 'elegí la escena']),
      el('div', { 'class': 'iw-escenas' }, ESCENAS.map(function (e) {
        return link(est.esc === e.k ? '/idol-wears' : rutaDe(e.k), { 'class': 'iw-esc', 'aria-current': est.esc === e.k ? 'page' : null }, [el('strong', { text: e.nom }), el('small', { text: e.pais })]);
      }))]));
    // 2. grupo
    var gs = GRUPOS.filter(function (x) { return !est.esc || x.esc === est.esc; });
    cuerpo.appendChild(el('div', { 'class': 'iw-paso' }, [
      el('h2', { 'class': 'iw-paso-t' }, [el('span', { text: '2' }), 'elegí el grupo']),
      el('div', { 'class': 'iw-grupos' }, gs.map(function (x) {
        var n = FICHAS.filter(function (f) { return f.g === x.k; }).length;
        return link(rutaDe(x.esc, x.k), { 'class': 'iw-grupo', 'aria-current': est.g === x.k ? 'page' : null, style: 'background:linear-gradient(150deg,' + x.col[0] + ',' + x.col[1] + ');color:' + x.tinta },
          [el('span', { 'class': 'iw-cuenta', text: n + (n === 1 ? ' ficha' : ' fichas') }), el('strong', { text: x.nom }), el('small', { text: x.des })]);
      }))]));
    // 3. integrante
    if (g) {
      cuerpo.appendChild(el('div', { 'class': 'iw-paso' }, [
        el('h2', { 'class': 'iw-paso-t' }, [el('span', { text: '3' }), 'elegí integrante']),
        el('div', { 'class': 'iw-miem' }, [link(rutaDe(g.esc, g.k), { 'class': 'iw-chip', 'aria-current': !est.m ? 'page' : null, text: 'todo ' + g.nom })].concat(g.miem.map(function (m) {
          var n = FICHAS.filter(function (f) { return f.g === g.k && f.m === m[0]; }).length;
          return link(rutaDe(g.esc, g.k, m[0]), { 'class': 'iw-chip', 'aria-current': est.m === m[0] ? 'page' : null }, [m[1], el('small', { text: '(' + n + ')' })]);
        })))]));
    }
    // filtros
    var input = el('input', { type: 'search', value: est.q, placeholder: 'ej: chanel, vestido, rosé, reloj, gala…', autocomplete: 'off' });
    input.addEventListener('input', function () { est.q = input.value; pintarRes(); });
    var filaCat = el('div', { 'class': 'iw-fila', role: 'group', 'aria-label': 'categorías' }, CATS.map(function (c) {
      return el('button', { type: 'button', 'class': 'iw-chip', 'aria-pressed': est.cat === c.k ? 'true' : 'false', title: c.d || null, text: c.nom, on: { click: function () { est.cat = c.k; marcar(filaCat, c.k); pintarRes(); } }, 'data-k': c.k });
    }));
    var tags = [['todas', 'todas las etiquetas'], ['worn', 'IDOL WORN'], ['similar', 'SIMILAR STYLE'], ['look', 'GET THE LOOK'], ['marca', 'BRAND']];
    var filaTag = el('div', { 'class': 'iw-fila', role: 'group', 'aria-label': 'etiquetas' }, tags.map(function (t) {
      return el('button', { type: 'button', 'class': 'iw-chip', 'aria-pressed': est.tag === t[0] ? 'true' : 'false', text: t[1], on: { click: function () { est.tag = t[0]; marcar(filaTag, t[0]); pintarRes(); } }, 'data-k': t[0] });
    }));
    cuerpo.appendChild(el('div', { 'class': 'iw-filtros' }, [el('label', { 'class': 'iw-busca' }, ['buscá por grupo, integrante, marca, prenda, accesorio u outfit', input]), filaCat, filaTag]));
    cuerpo.appendChild(el('div', { 'class': 'iw-res', 'aria-live': 'polite' }));
    pintarRes();
    cuerpo.appendChild(el('p', { 'class': 'iw-aviso', text: 'cada ficha sale de una nota publicada (link en "fuente"). las embajadas de marca cambian: figuran con la fecha de la nota. no hay fotos de idols ni imágenes copiadas de tiendas; los links de compra llevan a la web oficial de la marca o a una búsqueda, y no son links de afiliado. ¿viste un dato desactualizado? escribime desde contacto.' }));
  }
  function marcar(fila, k) { Array.prototype.forEach.call(fila.children, function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-k') === k ? 'true' : 'false'); }); }
  function pintarRes() {
    var res = cuerpo.querySelector('.iw-res'); if (!res) return;
    res.innerHTML = '';
    var lista = filtradas(), g = grupo(est.g), mi = miembro(g, est.m);
    var titulo = mi ? 'lo que usa ' + mi[1] : g ? 'lo que usa ' + g.nom : 'todas las fichas';
    res.appendChild(el('div', { 'class': 'iw-res-t' }, [el('h2', { text: titulo }), el('p', { text: lista.length + (lista.length === 1 ? ' ficha' : ' fichas') })]));
    if (!lista.length) {
      res.appendChild(el('div', { 'class': 'iw-vacio' }, [
        el('p', { style: 'margin:0 0 12px', text: mi && !est.q && est.cat === 'todo' && est.tag === 'todas' ? 'todavía no hay fichas verificadas de ' + mi[1] + '. solo publicamos prendas y marcas con una nota que lo confirme.' : 'no hay fichas con estos filtros.' }),
        el('button', { type: 'button', 'class': 'iw-chip', text: 'limpiar filtros', on: { click: function () { est.q = ''; est.cat = 'todo'; est.tag = 'todas'; pintar(); } } })]));
      return;
    }
    // orden: idol worn, similar, get the look, marcas
    var orden = { worn: 0, similar: 1, look: 2, marca: 3 };
    lista.sort(function (a, b) { return orden[a.tag] - orden[b.tag]; });
    res.appendChild(el('ul', { 'class': 'iw-fichas' }, lista.map(ficha)));
  }

  function armar() {
    if (sec) return;
    css();
    sec = el('section', { id: 'idol-wears', 'aria-labelledby': 'iw-titulo' });
    var cab = el('header', { 'class': 'iw-cab' }, [
      el('p', { 'class': 'iw-kick', text: 'WHAT YOUR IDOL WEARS' }),
      el('h1', { id: 'iw-titulo', text: '¿qué usa tu idol?' }),
      el('p', { 'class': 'iw-intro', text: 'la ropa, los accesorios y las marcas de los idols de corea, japón y china. elegí escena, grupo e integrante, y filtrá por categoría. separamos siempre lo que usaron de verdad de las ideas para recrear el look.' }),
      el('ul', { 'class': 'iw-leyenda' }, [
        el('li', {}, [el('strong', { text: 'IDOL WORN' }), ' lo usó (con fuente)']),
        el('li', {}, [el('strong', { text: 'SIMILAR STYLE' }), ' parecido, no es el mismo']),
        el('li', {}, [el('strong', { text: 'GET THE LOOK' }), ' para recrearlo']),
        el('li', {}, [el('strong', { text: 'BRAND' }), ' marca de la que es embajador/a'])])]);
    cuerpo = el('div', { 'class': 'iw-cuerpo' });
    sec.appendChild(cab); sec.appendChild(cuerpo);
    var raiz = document.getElementById('root');
    if (raiz && raiz.parentNode) raiz.parentNode.insertBefore(sec, raiz); else document.body.appendChild(sec);
  }

  function desdeRuta() {
    var segs = location.pathname.split('/').filter(Boolean);
    if (segs[0] !== 'idol-wears') return false;
    var e = segs[1] || '', g = segs[2] || '', m = segs[3] || '';
    if (e && !ESCENAS.some(function (x) { return x.k === e; })) { var gg = grupo(e); if (gg) { m = g; g = e; e = gg.esc; } else e = ''; }
    var go = grupo(g); if (!go || (e && go.esc !== e)) { g = ''; m = ''; }
    if (m && !miembro(grupo(g), m)) m = '';
    est.esc = e; est.g = g; est.m = m;
    return true;
  }

  window.addEventListener('sele:vista', function (ev) {
    if (!ev.detail || ev.detail.v !== 'idols') return;
    armar();
    if (desdeRuta()) pintar();
  });
  // por si vistas.js ya abrió la vista antes de que cargara este archivo
  function inicio() { armar(); if (document.documentElement.getAttribute('data-vista') === 'idols' && desdeRuta()) pintar(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inicio); else inicio();

  window.__seleIdols = { fichas: FICHAS, grupos: GRUPOS, ir: ir };
})();
