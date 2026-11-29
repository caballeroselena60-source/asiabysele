// Datos de la semana de la web de Selena: se actualizan todos los sábados.
// DATA START
window.SELE_DATOS = {
      updated: '29/11/2026',
      shops: [],
      places: [
        { kind: 'museo', name: 'museo nacional de arte oriental', bg: '#FFB8A1', what: 'el primer museo de sudamérica dedicado al arte oriental: piezas de china, japón y más, con muestras que van rotando.', where: 'viamonte 525, 2° piso (centro cultural borges) · miércoles a domingo de 14 a 20 · gratis', src: 'Cultura Nación', url: 'https://www.argentina.gob.ar/node/351888' },
        { kind: 'centro cultural', name: 'centro cultural coreano', bg: '#FFC2D9', what: 'k-pop, k-culture y k-arts: talleres, muestras y actividades gratuitas. en 2026 cumplió 20 años en argentina.', where: 'maipú 972 (palacio bencich), microcentro', src: 'Tiempo Argentino', url: 'https://www.tiempoar.com.ar/ta_article/coreano-centro-cultural-20-anos/' },
        { kind: 'jardín', name: 'jardín japonés', bg: '#BFE3FF', what: 'el jardín japonés más grande fuera de japón: casa de té, bonsáis, talleres de ikebana y origami y festivales como el hi matsuri.', where: 'av. casares 3450, palermo · entrada paga', src: 'El Debate', url: 'https://www.eldebate.com/estilo-vida/viajar/20250616/increible-jardin-japones-buenos-aires-paz-oriental-barrio-donde-nacio-javier-milei_307097.html' },
        { kind: 'barrio', name: 'barrio chino', bg: '#FFE58A', what: 'el corazón de la comunidad china en buenos aires: comida, tiendas y el festejo de año nuevo chino más grande del país.', where: 'arribeños y alrededores, belgrano', src: 'Cadena 3', url: 'https://www.cadena3.com/noticia/sociedad/ano-nuevo-chino-2026-que-energia-trae-el-caballo-de-fuego_504788' }
      ],
      events: [
        { date: '4 al 6 dic 2026', tag: 'anime', name: 'argentina comic con', what: 'la convención de cultura pop más grande del país: anime, cosplay, doblaje, cómics y gaming. en ba ferial (ex costa salguero).', src: 'Cultura Geek', url: 'https://culturageek.com.ar/dominic-monaghan-argentina-comic-con/' },
        { date: 'enero 2027 (a confirmar)', tag: 'anime', name: 'buenos aires matsuri', what: 'festival japonés gratis en mercat villa crespo: feria con manga, anime y arte japonés, espacio para cosplay, bon odori y comida. la fecha 2027 todavía no salió.', src: 'Ciudad de Buenos Aires', url: 'https://buenosaires.gob.ar/desarrolloeconomico/gastronomia/buenos-aires-matsuri' },
        { date: '6 feb 2027', tag: '', name: 'año nuevo chino', what: 'empieza el año de la cabra. en buenos aires se festeja en el barrio chino con danzas del dragón y del león y comida típica (fechas de los festejos a confirmar).', src: 'Pixidia', url: 'https://pixidia.com/?p=96016' },
        { date: 'abril 2027 (a confirmar)', tag: 'anime', name: 'ani-con argentina', what: 'la mega convención de anime, manga, cosplay y cultura japonesa. la edición 2026 fue el 4 y 5 de abril en el centro de convenciones (figueroa alcorta 2099); la fecha 2027 todavía no salió.', src: 'Turismo BA', url: 'https://turismo.buenosaires.gob.ar/es/article/ani-con-argentina' },
        { date: 'todo el año', tag: '', name: 'talleres en el jardín japonés', what: 'ceremonia del té, ikebana, origami y visitas guiadas los fines de semana.', src: 'Bushdrum', url: 'https://bushdrum.com/ba/venue/8351/jardin-japones' }
      ],
      heroPhoto: { src: '', alt: '', credit: '' },
      calendar: [
        { date: '1 dic', kind: 'k-pop', name: 'exo-kase · «waking up the city»', what: 'primer mini álbum de exo-kase, a las 6 pm de corea.', src: 'Kpop Official', url: 'https://kpopofficial.com/album/exo-kase-waking-up-the-city/', link: 'https://kpopofficial.com/album/exo-kase-waking-up-the-city/', linkLabel: 'más info →' },
        { date: '4 al 6 dic', kind: 'evento', name: 'argentina comic con', what: 'anime, cosplay, doblaje, cómics y gaming en ba ferial (ex costa salguero). las entradas se venden por mundo ticket.', src: 'Cultura Geek', url: 'https://culturageek.com.ar/dominic-monaghan-argentina-comic-con/', link: 'https://culturageek.com.ar/dominic-monaghan-argentina-comic-con/', linkLabel: 'info y entradas →' },
        { date: '5 dic', kind: 'k-drama', name: 'gift y sacred jewel', what: 'dos estrenos el mismo día: «gift» (tvN, deportes y fantasía) y «sacred jewel» (jtbc / prime video, histórico con acción y romance).', src: 'Legit', url: 'https://www.legit.ng/entertainment/tv-shows/1739211-the-k-drama-releases-december-2026-watch-them/', link: '', linkLabel: '' },
        { date: '11 dic', kind: 'k-drama', name: 'tantara (netflix)', what: 'song hye-kyo y gong yoo juntos en un drama de época sobre la industria del espectáculo coreana después de la guerra.', src: "What's on Netflix", url: 'https://www.whats-on-netflix.com/news/k-dramas/tantara-netflix-period-k-drama-everything-we-know-so-far-preview/', link: '', linkLabel: '' },
        { date: '15 dic', kind: 'evento', name: 'k4os en el movistar arena', what: 'el grupo argentino de estilo k-pop da su primer show propio en el movistar arena (humboldt 450, villa crespo): «nothing lasts 4ever».', src: 'The Rio Times', url: 'https://www.riotimesonline.com/buenos-aires-k4os-movistar-arena-2026/', link: 'https://www.riotimesonline.com/buenos-aires-k4os-movistar-arena-2026/', linkLabel: 'info y entradas →' },
        { date: 'fin de dic (a confirmar)', kind: 'evento', name: 'kiyome y toque de campana', what: 'la ceremonia japonesa para despedir el año en el jardín japonés. en 2025 fue el 27 y 28 de diciembre; la fecha 2026 todavía no salió.', src: 'La Nación', url: 'https://www.lanacion.com.ar/sociedad/el-jardin-japones-despide-el-ano-con-la-ceremonia-del-kiyome-y-el-toque-de-campana-nid26122025/', link: 'https://buenosaires.gob.ar/parquetresdefebrero/jardin-japones', linkLabel: 'quiero ir →' },
        { date: 'enero 2027 (a confirmar)', kind: 'evento', name: 'buenos aires matsuri', what: 'festival japonés gratis en mercat villa crespo: feria con manga, anime y arte japonés, espacio para cosplay y comida.', src: 'Ciudad de Buenos Aires', url: 'https://buenosaires.gob.ar/desarrolloeconomico/gastronomia/buenos-aires-matsuri', link: 'https://buenosaires.gob.ar/desarrolloeconomico/gastronomia/buenos-aires-matsuri', linkLabel: 'quiero ir →' },
        { date: 'enero 2027', kind: 'anime', name: 'temporada de invierno', what: 'vuelven sakamoto days (netflix), shangri-la frontier (desde el 10/1), mashle y one-punch man.', src: 'Nerdsnack', url: 'https://nerdsnack.com/?p=9966', link: '', linkLabel: '' },
        { date: '6 feb 2027', kind: 'evento', name: 'año nuevo chino', what: 'empieza el año de la cabra; festejos en el barrio chino de belgrano (fechas a confirmar).', src: 'Pixidia', url: 'https://pixidia.com/?p=96016', link: '', linkLabel: '' },
        { date: 'abril 2027 (a confirmar)', kind: 'evento', name: 'ani-con argentina', what: 'la mega convención de anime, manga y cosplay. la edición 2026 fue el 4 y 5 de abril en el centro de convenciones (figueroa alcorta 2099).', src: 'Turismo BA', url: 'https://turismo.buenosaires.gob.ar/es/article/ani-con-argentina', link: 'https://animeconar.com', linkLabel: 'quiero ir →' },
        { date: 'todo el año', kind: 'evento', name: 'talleres en el jardín japonés', what: 'ceremonia del té, ikebana, origami y visitas guiadas los fines de semana.', src: 'Bushdrum', url: 'https://bushdrum.com/ba/venue/8351/jardin-japones', link: 'https://buenosaires.gob.ar/parquetresdefebrero/jardin-japones', linkLabel: 'quiero ir →' }
      ],
      customs: {
        rules: [
          'hasta usd 3.000 por envío, para uso personal (no para revender).',
          'franquicia de usd 400 por envío: no pagás aranceles de importación, pero sí iva. vale para correo y courier.',
          'la franquicia se puede usar hasta 5 envíos por año.',
          'máximo 3 unidades iguales del mismo producto por paquete.',
          'tip: juntá varias compras en un solo paquete para aprovechar mejor cada envío.'
        ],
        sources: [
          { name: 'ARCA', url: 'https://servicioscf.afip.gob.ar/publico/sitio/contenido/novedad/ver.aspx?id=5939' },
          { name: 'Derecho en Zapatillas', url: 'https://www.derechoenzapatillas.com/2026/envios-postales-franquicia-400-dolares-correo-courier/' },
          { name: 'Ámbito', url: 'https://www.ambito.com/economia/nuevo-regimen-compras-el-exterior-arca-tope-productos-que-se-pueden-comprar-y-otros-puntos-clave-n6305291' }
        ]
      },
      dupes: [
        { kind: 'skincare · esencia', orig: 'sk-ii facial treatment essence', dupe: 'cosrx galactomyces 95 tone balancing essence', why: 'tiene el mismo ingrediente estrella (galactomyces), en un 95%, a mucho menos precio.', src: 'Hwahae', url: 'https://www.hwahae.com/blog/2025/12/05/k-dupes' },
        { kind: 'skincare · sérum de noche', orig: 'estée lauder advanced night repair', dupe: 'missha time revolution night repair', why: 'otro best seller de noche con una fórmula parecida y un precio más amable.', src: 'Stylevana', url: 'https://www.stylevana.com/en_CA/blog/skincare-kbeauty-dupes' },
        { kind: 'maquillaje · labios', orig: 'fenty beauty poutsicle lip stain', dupe: 'romand dewyful water tint (06)', why: 'el mismo efecto de tinta jugosa en los labios, versión coreana.', src: 'Stylevana', url: 'https://stylevana.com/en_US/blog/kbeauty-viral-dupes' },
        { kind: 'maquillaje · polvo', orig: 'huda beauty easy bake loose powder', dupe: 'innisfree no sebum mineral powder', why: 'un polvo suelto clásico de corea para controlar el brillo.', src: 'Stylevana', url: 'https://stylevana.com/en_US/blog/kbeauty-viral-dupes' }
      ],
      poll: {
        question: '¿de qué hablo en el próximo reel?',
        options: ['guía de talles para comprar en corea', 'el maquillaje douyin paso a paso', 'qué usan los idols en el aeropuerto', 'skincare coreano para empezar']
      },
      reels: [],
      mediaKit: { followers: '1.900', date: '29/11/2026', reelsWeek: 0 },
      finder: [
        { "group": "bts", "bg": "#D9C9FF", "members": [
          {"name": "rm", "brands": [], "real": "", "src": [{"name": "The Star", "url": "https://www.thestar.com.my/lifestyle/style/2026/10/09/bts-proves-its-fashion-influence-remains-strong-on-the-arirang-world-tour"}], "style": [{"b": "bottega veneta", "k": "lujo", "d": "embajador de la casa italiana."}]},
          {"name": "jin", "brands": [{"b": "laneige", "k": "skincare coreano", "d": "primer embajador global hombre de la marca."}], "real": "", "src": [{"name": "Rolling Stone", "url": "https://www.rollingstone.com/product-recommendations/lifestyle/jin-laneige-campaign-photos-products-1235117059/"}, {"name": "The Star", "url": "https://www.thestar.com.my/lifestyle/style/2026/10/09/bts-proves-its-fashion-influence-remains-strong-on-the-arirang-world-tour"}], "style": [{"b": "gucci", "k": "lujo", "d": "embajador global de gucci."}]},
          {"name": "suga", "brands": [], "real": "no tiene campaña de belleza, pero el protector bean sun serum de mixsoon apareció en sus videos.", "src": [{"name": "Korea Herald", "url": "https://www.koreaherald.com/article/10823291"}, {"name": "The Star", "url": "https://www.thestar.com.my/lifestyle/style/2026/10/09/bts-proves-its-fashion-influence-remains-strong-on-the-arirang-world-tour"}], "style": [{"b": "valentino", "k": "lujo", "d": "embajador de valentino."}]},
          {"name": "j-hope", "brands": [], "real": "", "src": [{"name": "The Star", "url": "https://www.thestar.com.my/lifestyle/style/2026/10/09/bts-proves-its-fashion-influence-remains-strong-on-the-arirang-world-tour"}], "style": [{"b": "louis vuitton", "k": "lujo", "d": "embajador de la casa francesa."}]},
          {"name": "jimin", "brands": [{"b": "lador", "k": "pelo", "d": "embajador de esta marca coreana de cuidado capilar."}], "real": "el protector bean sun serum de mixsoon apareció en sus videos.", "src": [{"name": "Tatler Asia", "url": "https://www.tatlerasia.com/style/fashion/bts-jimin-brand-collaborations"}, {"name": "Korea Herald", "url": "https://www.koreaherald.com/article/10823291"}, {"name": "The Star", "url": "https://www.thestar.com.my/lifestyle/style/2026/10/09/bts-proves-its-fashion-influence-remains-strong-on-the-arirang-world-tour"}], "style": [{"b": "dior", "k": "lujo", "d": "embajador global de dior."}]},
          {"name": "v", "brands": [{"b": "tirtir", "k": "maquillaje coreano", "d": "embajador global de tirtir, la del cushion rojo."}, {"b": "yunth", "k": "skincare japonés", "d": "también es cara de esta marca japonesa."}], "real": "", "src": [{"name": "Tatler Asia", "url": "https://www.tatlerasia.com/style/fashion/bts-v-brand-collaborations"}, {"name": "The Star", "url": "https://www.thestar.com.my/lifestyle/style/2026/10/09/bts-proves-its-fashion-influence-remains-strong-on-the-arirang-world-tour"}, {"name": "Stylerave", "url": "https://www.stylerave.com/v-bts-champion-true-champion-campaign-fw26/"}], "style": [{"b": "celine", "k": "lujo", "d": "embajador global de celine."}, {"b": "champion", "k": "deportiva", "d": "nuevo embajador global de la marca."}]},
          {"name": "jung kook", "brands": [{"b": "chanel", "k": "perfumes y belleza", "d": "embajador de chanel en fragancias y belleza."}], "real": "el protector bean sun serum de mixsoon apareció en sus videos.", "src": [{"name": "GMA News", "url": "https://www.gmanetwork.com/news/lifestyle/shoppingandfashion/969352/jungkook-of-bts-is-luxury-brand-s-newest-global-ambassador-for-fragrances-and-beauty/story"}, {"name": "Korea Herald", "url": "https://www.koreaherald.com/article/10823291"}, {"name": "Stylerave", "url": "https://www.stylerave.com/calvin-klein-2026-holiday-campaign-jung-kook/embed/"}, {"name": "Tatler Asia", "url": "https://www.tatlerasia.com/lifestyle/entertainment/bts-members-brand-collaborations-2026"}], "style": [{"b": "calvin klein", "k": "denim y básicos", "d": "campaña holiday 2026 con denim, ropa interior y abrigos."}, {"b": "hublot", "k": "relojes", "d": "embajador global de la marca suiza en 2026."}]} ] },
        { "group": "blackpink", "bg": "#FFC2D9", "members": [
          {"name": "jennie", "brands": [{"b": "chanel", "k": "moda, maquillaje y perfumes", "d": "embajadora global de chanel desde hace años."}, {"b": "vaseline", "k": "cuidado del cuerpo", "d": "primera embajadora global de la línea vaseline body care."}], "real": "", "src": [{"name": "Paper", "url": "https://www.papermag.com/blackpink-lisa-mac"}, {"name": "Outlook Respawn", "url": "https://respawn.outlookindia.com/pop-culture/pop-culture-news/blackpink-jennie-vaseline-global-ambassador-gluta-hya-pro-derma"}], "style": [{"b": "chanel", "k": "lujo", "d": "embajadora de chanel en moda."}]},
          {"name": "jisoo", "brands": [{"b": "dior beauty", "k": "maquillaje y perfumes", "d": "embajadora global de dior y dior beauty desde 2021."}], "real": "", "src": [{"name": "First Classe", "url": "https://firstclasse.com.my/?p=140006"}, {"name": "IBTimes", "url": "https://www.ibtimes.com/blackpink-endorsement-list-which-luxury-brands-are-lisa-jisoo-jennie-rose-promoting-3603686"}], "style": [{"b": "dior", "k": "lujo", "d": "embajadora global de dior."}, {"b": "cartier", "k": "joyas", "d": "embajadora global de la joyería."}]},
          {"name": "rosé", "brands": [{"b": "ysl beauty", "k": "maquillaje", "d": "embajadora global desde 2025: labiales rouge pur couture y la love collection."}, {"b": "sulwhasoo", "k": "skincare coreano", "d": "embajadora global de la marca de skincare de lujo."}], "real": "dijo que sulwhasoo es una marca que usan su mamá y ella hace mucho tiempo.", "src": [{"name": "Tatler Asia", "url": "https://www.tatlerasia.com/style/fashion/blackpink-rosé-brand-collaborations"}, {"name": "Marketing Interactive", "url": "https://www.marketing-interactive.com/sulwhasoo-names-blackpink-s-rose-as-global-ambassador"}, {"name": "Tatler HK", "url": "https://today.line.me/hk/v3/article/60qoG8a"}], "style": [{"b": "saint laurent", "k": "lujo", "d": "embajadora global de saint laurent desde 2020."}, {"b": "levi’s", "k": "denim", "d": "embajadora global desde febrero de 2026."}]},
          {"name": "lisa", "brands": [{"b": "shiseido", "k": "skincare japonés", "d": "embajadora global desde febrero de 2026, cara del sérum ultimune."}, {"b": "m·a·c", "k": "maquillaje", "d": "fue embajadora global y tuvo su propia colección con la marca."}], "real": "antes de ser embajadora contó que siempre fue fan de m·a·c.", "src": [{"name": "Hypebae", "url": "https://hypebae.com/ph/2026/2/lisa-shiseido-global-ambassador-ultimune-serum-campaign"}, {"name": "Paper", "url": "https://www.papermag.com/blackpink-lisa-mac"}, {"name": "Tatler Asia", "url": "https://www.tatlerasia.com/lifestyle/entertainment/blackpink-lisa-brand-collaborations-2026"}], "style": [{"b": "louis vuitton", "k": "lujo", "d": "house ambassador desde julio de 2024 (antes fue de celine)."}, {"b": "bulgari", "k": "joyas", "d": "embajadora global desde 2020."}, {"b": "nike", "k": "deportiva", "d": "alianza global de largo plazo desde enero de 2026."}]} ] },
        { "group": "seventeen", "bg": "#BFE3FF", "members": [
          {"name": "s.coups", "brands": [{"b": "ongredients", "k": "skincare coreano", "d": "embajador para corea y japón desde agosto de 2026."}], "real": "", "src": [{"name": "K-Friday", "url": "https://www.kfriday.net/posts/k-pop/1399"}], "style": []},
          {"name": "jeonghan", "brands": [{"b": "banila co", "k": "skincare coreano", "d": "cara de la marca, con el bálsamo desmaquillante clean it zero."}, {"b": "sw19", "k": "perfume", "d": "embajador global desde octubre de 2026."}], "real": "", "src": [{"name": "KpopJuice", "url": "https://kpopjuice.com/en/article/e59a89b2d6573999ad19b678e1bda784"}, {"name": "Sports Kyunghyang", "url": "https://sports.khan.co.kr/en/article/202610011230007"}], "style": []},
          {"name": "joshua", "brands": [{"b": "real barrier", "k": "skincare coreano", "d": "embajador desde marzo de 2026 (marca de cuidado de la barrera de la piel)."}], "real": "", "src": [{"name": "KpopJuice", "url": "https://kpopjuice.com/en/article/d1ec8b917bdd3c3388554122db6539a2/"}], "style": []},
          {"name": "dk", "brands": [], "real": "", "src": [{"name": "Alvinology", "url": "https://alvinology.com/2026/01/10/skechers-welcomes-seventeens-dk-seungkwan-and-dino-as-new-regional-brand-ambassadors/"}], "style": [{"b": "skechers", "k": "zapatillas", "d": "embajador regional en asia-pacífico en 2026, junto a seungkwan y dino."}]},
          {"name": "seungkwan", "brands": [], "real": "", "src": [{"name": "Alvinology", "url": "https://alvinology.com/2026/01/10/skechers-welcomes-seventeens-dk-seungkwan-and-dino-as-new-regional-brand-ambassadors/"}], "style": [{"b": "skechers", "k": "zapatillas", "d": "embajador regional en asia-pacífico en 2026, junto a dk y dino."}]},
          {"name": "vernon", "brands": [], "real": "", "src": [{"name": "Sports Kyunghyang", "url": "https://sports.khan.co.kr/en/article/202608101732017"}], "style": [{"b": "marithé françois girbaud", "k": "casual", "d": "embajador global desde agosto de 2026."}]},
          {"name": "dino", "brands": [{"b": "azarine", "k": "skincare indonesio", "d": "embajador global de esta marca de skincare."}], "real": "", "src": [{"name": "Marketing Interactive", "url": "https://www.marketing-interactive.com/skincare-brand-azarine-taps-seventeen-s-dino-as-global-brand-ambassador"}, {"name": "Alvinology", "url": "https://alvinology.com/2026/01/10/skechers-welcomes-seventeens-dk-seungkwan-and-dino-as-new-regional-brand-ambassadors/"}], "style": [{"b": "skechers", "k": "zapatillas", "d": "embajador regional en asia-pacífico en 2026."}]} ] },
        { "group": "stray kids", "bg": "#FFE58A", "members": [
          {"name": "bang chan", "brands": [], "real": "", "src": [{"name": "Her World", "url": "https://www.herworld.com/style/stray-kids-members-and-all-their-biggest-brand-partnerships-right-now"}], "style": [{"b": "fendi", "k": "lujo", "d": "embajador de fendi desde 2024."}]},
          {"name": "hyunjin", "brands": [{"b": "givenchy beauty", "k": "maquillaje", "d": "embajador global desde 2025. en sus fotos usa el cushion prisme libre skin-caring glow."}], "real": "", "src": [{"name": "allkpop", "url": "https://www.allkpop.com/article/2025/08/stray-kids-hyunjin-stuns-as-givenchy-beauty-ambassador-in-new-w-korea-cover"}, {"name": "Tatler Asia", "url": "https://www.tatlerasia.com/lifestyle/entertainment/stray-kids-hyunjin-brand-ambassadorships"}, {"name": "Her World", "url": "https://www.herworld.com/style/stray-kids-members-and-all-their-biggest-brand-partnerships-right-now"}], "style": [{"b": "guess jeans", "k": "denim", "d": "embajador global desde 2026, campaña «modern heritage»."}, {"b": "cartier", "k": "joyas", "d": "embajador de la joyería francesa."}]},
          {"name": "han", "brands": [], "real": "", "src": [{"name": "Her World", "url": "https://www.herworld.com/style/stray-kids-members-and-all-their-biggest-brand-partnerships-right-now"}], "style": [{"b": "tod’s", "k": "lujo", "d": "embajador desde junio de 2026."}]},
          {"name": "felix", "brands": [{"b": "hera", "k": "maquillaje coreano", "d": "primer embajador hombre de la marca (reemplazó a jennie). cara del black cushion foundation."}], "real": "", "src": [{"name": "Tatler Asia", "url": "https://www.tatlerasia.com/style/fashion/stray-kids-felix-brand-collaborations"}], "style": [{"b": "louis vuitton", "k": "lujo", "d": "embajador de la casa francesa."}, {"b": "adidas", "k": "deportiva", "d": "embajador global desde marzo de 2026, cara de adidas originals."}]} ] },
        { "group": "twice", "bg": "#FFB8A1", "members": [
          {"name": "nayeon", "brands": [{"b": "fwee", "k": "maquillaje coreano", "d": "modelo de la marca, con la base spa glow uv tone up."}], "real": "", "src": [{"name": "KpopJuice", "url": "https://kpopjuice.com/en/article/886aaf50377a3fe18eca7b2f9ceee626"}, {"name": "Korea Times", "url": "https://www.koreatimes.co.kr/lifestyle/trends/20260108/twices-victorias-secret-collaboration-sparks-buzz"}, {"name": "KpopJuice", "url": "https://kpopjuice.com/en/article/a583cb7ce49f38b7a8f23fd6bf749de0/"}], "style": [{"b": "victoria’s secret pink", "k": "ropa", "d": "modelo de la marca en 2026 junto a jihyo, momo y tzuyu."}, {"b": "vivaia", "k": "zapatos", "d": "cara de la campaña primavera 2026."}]},
          {"name": "jihyo", "brands": [{"b": "milktouch", "k": "maquillaje coreano", "d": "cara de la marca; promocionó su tint nuevo en japón."}], "real": "", "src": [{"name": "KpopJuice", "url": "https://kpopjuice.com/en/article/36ea8b4e0dd730709d04a48512dc67bb/"}, {"name": "Korea Times", "url": "https://www.koreatimes.co.kr/lifestyle/trends/20260108/twices-victorias-secret-collaboration-sparks-buzz"}], "style": [{"b": "victoria’s secret pink", "k": "ropa", "d": "modelo de la marca en 2026."}]},
          {"name": "momo", "brands": [], "real": "", "src": [{"name": "Tatler Asia", "url": "https://www.tatlerasia.com/style/fashion/girl-group-idols-k-pop-luxury-fashion-ambassadors"}, {"name": "Korea Times", "url": "https://www.koreatimes.co.kr/lifestyle/trends/20260108/twices-victorias-secret-collaboration-sparks-buzz"}], "style": [{"b": "miu miu", "k": "lujo", "d": "embajadora de miu miu en japón."}, {"b": "onitsuka tiger", "k": "zapatillas", "d": "habitué de sus desfiles en la semana de la moda de milán."}, {"b": "victoria’s secret pink", "k": "ropa", "d": "modelo de la marca en 2026."}]},
          {"name": "sana", "brands": [], "real": "", "src": [{"name": "Tatler Asia", "url": "https://www.tatlerasia.com/style/fashion/twice-members-luxury-brand-collaborations"}], "style": [{"b": "prada", "k": "lujo", "d": "embajadora de prada."}, {"b": "graff", "k": "joyas", "d": "primera embajadora de graff en japón."}]},
          {"name": "mina", "brands": [{"b": "tfit", "k": "maquillaje", "d": "embajadora en corea y japón durante 2026."}, {"b": "sk-ii", "k": "skincare japonés", "d": "embajadora de la marca de la esencia pitera."}], "real": "", "src": [{"name": "KpopJuice", "url": "https://kpopjuice.com/en/article/a583cb7ce49f38b7a8f23fd6bf749de0/"}, {"name": "First Classe", "url": "https://firstclasse.com.my/?p=140006"}, {"name": "Billboard Brasil", "url": "https://billboard.com.br/mina-do-twice-e-nomeada-embaixadora-da-fendi/"}], "style": [{"b": "fendi", "k": "lujo", "d": "embajadora de fendi."}, {"b": "boucheron", "k": "joyas", "d": "trabajó con la joyería francesa."}]},
          {"name": "chaeyoung", "brands": [{"b": "dolce&gabbana beauty", "k": "maquillaje", "d": "cara de la campaña «fresh look» (2026)."}], "real": "", "src": [{"name": "ELLE Singapur", "url": "https://elle.com.sg/?p=60323"}, {"name": "Bella", "url": "https://www.bella.tw/articles/makeup/57531/twice-chaeyoung-dolce-gabbana-beauty"}], "style": [{"b": "etro", "k": "lujo", "d": "primera embajadora de etro en japón (desde 2023)."}]},
          {"name": "tzuyu", "brands": [{"b": "pond’s", "k": "skincare", "d": "embajadora global de la marca."}], "real": "", "src": [{"name": "Sportskeeda", "url": "https://www.sportskeeda.com/lifestyle/news-fans-appreciate-twice-tzuyu-s-look-latest-pond-s-campaign-words-can-t-describe-beautiful-are"}, {"name": "Korea Times", "url": "https://www.koreatimes.co.kr/lifestyle/trends/20260108/twices-victorias-secret-collaboration-sparks-buzz"}], "style": [{"b": "victoria’s secret pink", "k": "ropa", "d": "modelo de la marca en 2026."}]} ] },
        { "group": "ive", "bg": "#FFC2D9", "members": [
          {"name": "wonyoung", "brands": [{"b": "dr. althea", "k": "skincare coreano", "d": "embajadora global desde 2026."}, {"b": "miu miu beauty", "k": "perfume", "d": "embajadora del perfume miutine en corea y japón."}, {"b": "kérastase y dyson", "k": "pelo", "d": "embajadora de kérastase y de los secadores y planchitas de dyson."}], "real": "", "src": [{"name": "Tenasia", "url": "https://www.tenasia.com/amp/2026030350024"}, {"name": "Star News", "url": "https://www.starnewskorea.com/en/star/2026/04/02/2026040214284873056"}, {"name": "Tatler Asia", "url": "https://www.tatlerasia.com/lifestyle/entertainment/ive-wonyoung-brand-deals"}, {"name": "Fashionsnap", "url": "https://www.fashionsnap.com/article/2026-04-07/miumiu-fragrance-wonyoung/"}, {"name": "Sports Kyunghyang", "url": "https://sports.khan.co.kr/en/article/202602241019007"}], "style": [{"b": "miu miu", "k": "lujo", "d": "embajadora y curadora de su propia selección «miu miu select»."}, {"b": "bulgari y fred", "k": "joyas", "d": "embajadora de bulgari desde 2025 y de fred."}, {"b": "tommy jeans", "k": "denim", "d": "cara de la campaña primavera 2026."}, {"b": "rolarola", "k": "ropa coreana", "d": "musa de la marca por tercer año."}]} ] },
        { "group": "aespa", "bg": "#C8F0D8", "members": [
          {"name": "karina", "brands": [{"b": "chanel beauty", "k": "maquillaje", "d": "embajadora desde noviembre de 2025, con looks de «belleza natural»."}], "real": "", "src": [{"name": "allkpop", "url": "https://www.allkpop.com/article/2025/11/aespas-karina-reveals-first-chanel-beauty-pictorial-as-new-ambassador"}, {"name": "Soompi", "url": "https://www.soompi.com/article/1684733wpp/aespas-karina-officially-announced-as-brand-ambassador-for-prada"}, {"name": "WWD Japan", "url": "https://www.wwdjapan.com/articles/2403923"}, {"name": "KpopJuice", "url": "https://kpopjuice.com/en/article/17076ef63da1323bb0fdb4e0659600c4/"}], "style": [{"b": "prada", "k": "lujo", "d": "embajadora global de prada desde 2024."}, {"b": "gentle monster", "k": "anteojos", "d": "cara de la colección veggie 2026."}, {"b": "mark & lona", "k": "golf", "d": "primera embajadora mujer de la marca (2026)."}]},
          {"name": "giselle", "brands": [{"b": "senka", "k": "skincare japonés", "d": "embajadora global, la del limpiador en espuma perfect whip."}], "real": "", "src": [{"name": "KpopJuice", "url": "https://kpopjuice.com/en/article/17076ef63da1323bb0fdb4e0659600c4/"}, {"name": "Nylon", "url": "https://www.nylon.com/fashion/karina-aespa-prada-brand-ambassador-announcement"}], "style": [{"b": "loewe", "k": "lujo", "d": "cara de loewe (dato de 2024)."}]},
          {"name": "winter", "brands": [], "real": "", "src": [{"name": "KpopJuice", "url": "https://kpopjuice.com/en/article/873c8b44c8e734ae9b78b488223d57cc/"}], "style": [{"b": "polo ralph lauren", "k": "clásico", "d": "embajadora; tapa de esquire con la colección primavera-verano 2026."}]},
          {"name": "ningning", "brands": [], "real": "", "src": [{"name": "KpopJuice", "url": "https://kpopjuice.com/en/article/0e0db8109fe9325c9f21c8292ff32cc8/"}, {"name": "KpopJuice", "url": "https://kpopjuice.com/en/article/97a0e16ac7a634ffa5156b9b9f50bac8"}], "style": [{"b": "gucci", "k": "lujo", "d": "embajadora global desde abril de 2026."}, {"b": "matin kim", "k": "ropa coreana", "d": "embajadora para japón y corea."}]} ] },
        { "group": "enhypen", "bg": "#D9C9FF", "members": [
          {"name": "todo el grupo", "brands": [{"b": "mixsoon", "k": "skincare coreano", "d": "embajadores globales desde 2025."}, {"b": "dr.jart+", "k": "skincare coreano", "d": "fueron sus primeros embajadores globales (2023, línea cicapair)."}], "real": "dijeron que aceptaron mixsoon porque ya usaban y amaban sus productos.", "src": [{"name": "allkpop", "url": "https://www.allkpop.com/article/2025/02/enhypen-named-global-ambassador-for-k-beauty-brand-mixsoon"}, {"name": "PR Newswire", "url": "https://prnewswire.com/news-releases/drjart-announces-enhypen-as-its-first-global-ambassador-301970560.html"}, {"name": "allkpop", "url": "https://www.allkpop.com/article/2024/08/aespas-karina-joins-prada-as-the-latest-brand-ambassador"}], "style": [{"b": "prada", "k": "lujo", "d": "todo el grupo es embajador de prada."}]},
          {"name": "sunoo", "brands": [], "real": "", "src": [{"name": "Samsung C&T", "url": "https://news.samsungcnt.com/en/?p=52182"}], "style": [{"b": "8 seconds", "k": "ropa coreana", "d": "embajador global desde 2025."}]} ] },
        { "group": "txt", "bg": "#BFE3FF", "members": [
          {"name": "soobin", "brands": [], "real": "", "src": [{"name": "Harper's Bazaar SG", "url": "https://www.harpersbazaar.com.sg/celebrity/from-jimin-to-ji-chang-wook-see-which-korean-stars-are-designer-brand-ambassadors"}], "style": [{"b": "dolce&gabbana", "k": "lujo", "d": "embajador de la casa italiana."}]},
          {"name": "taehyun", "brands": [{"b": "centellian24", "k": "skincare coreano", "d": "embajador global desde 2026."}], "real": "", "src": [{"name": "Hypebae", "url": "https://hypebae.com/2026/2/taehyun-tomorrow-x-together-centellian24-global-ambassador-announcement"}], "style": []} ] },
        { "group": "le sserafim", "bg": "#FFE58A", "members": [
          {"name": "todo el grupo", "brands": [], "real": "", "src": [{"name": "The Glass Magazine", "url": "https://theglassmagazine.com/louis-vuitton-welcomes-le-sserafim-as-its-latest-brand-ambassadors"}], "style": [{"b": "louis vuitton", "k": "lujo", "d": "las cinco son house ambassadors de louis vuitton."}]},
          {"name": "kim chaewon", "brands": [{"b": "make up for ever", "k": "maquillaje", "d": "nombrada embajadora en 2023."}], "real": "contó que siempre le interesaron los productos de la marca.", "src": [{"name": "KBIZoom", "url": "https://kbizoom.com/le-sserafim-kim-chae-won-single-handedly-chosen-as-makeup-forever-korea-ambassador/"}, {"name": "Sports Kyunghyang", "url": "https://sports.khan.co.kr/en/article/202610150008007"}, {"name": "Asia Artist Awards", "url": "https://asiaartistawards.com/news/detail/101613/all"}], "style": [{"b": "matin kim", "k": "ropa coreana", "d": "embajadora de la temporada invierno 2026."}, {"b": "swarovski", "k": "joyas", "d": "embajadora en corea desde 2024."}]},
          {"name": "sakura", "brands": [{"b": "primera", "k": "skincare coreano", "d": "nombrada embajadora global en 2023."}], "real": "", "src": [{"name": "Asia Economy", "url": "https://www.asiae.co.kr/en/article/2023082309390413552"}], "style": []},
          {"name": "huh yunjin", "brands": [{"b": "m·a·c", "k": "maquillaje", "d": "nombrada embajadora en corea en 2024."}], "real": "", "src": [{"name": "Fashionsnap", "url": "https://www.fashionsnap.com/article/2024-04-26/lesserafim-mac/"}], "style": []},
          {"name": "kazuha", "brands": [], "real": "", "src": [{"name": "Hype MY", "url": "https://hype.my/2025/472295/from-kazuha-to-yeonjun-7-k-pop-idols-who-were-recently-appointed-as-brand-ambassadors/"}], "style": [{"b": "lululemon", "k": "deportiva", "d": "embajadora desde 2025."}]},
          {"name": "hong eunchae", "brands": [{"b": "calamee", "k": "skincare japonés", "d": "cara de esta marca de rohto para japón, corea y vietnam."}], "real": "", "src": [{"name": "WWD Japan", "url": "https://www.wwdjapan.com/?p=1605198"}], "style": []} ] },
        { "group": "jay park", "bg": "#FFE58A", "members": [
          {"name": "jay park", "brands": [], "real": "por ahora no encontré campañas suyas de maquillaje o skincare. cuando salga alguna, aparece acá ✧", "src": [{"name": "ELLE Singapur", "url": "https://elle.com.sg/life-culture/jay-park-october-cover-2025/"}], "style": [{"b": "gucci", "k": "lujo", "d": "embajador de gucci: en su tapa de elle singapur fue todo gucci."}]} ] },
        { "group": "lngshot", "bg": "#C8F0D8", "members": [
          {"name": "todo el grupo", "brands": [], "real": "por ahora no encontré campañas suyas de maquillaje o skincare. cuando salga alguna, aparece acá ✧", "src": [{"name": "Hypebeast", "url": "https://hypebeast.com/?post=6818862"}], "style": [{"b": "aape", "k": "streetwear", "d": "caras del drop «aape underground» otoño-invierno 2026."}]} ] }
      ],
      idols: [
        {
          name: 'jay park', tag: 'gucci', bg: '#FFE58A',
          items: [
            { t: 'embajador de gucci:', d: 'en su tapa de elle singapur (octubre 2025) fue todo gucci + su piercing en la nariz.' },
            { t: 'mcm 45 años:', d: 'estuvo en el evento por el aniversario de la marca en la tienda de cheongdam.' },
            { t: 'couple look con dayoung:', d: 'para «FLIRTY» no se vistieron iguales: los unió el color, las prendas y la onda.' }
          ],
          beauty: [
            { t: 'por ahora nada confirmado:', d: 'no encontré campañas suyas de maquillaje o skincare. cuando salga alguna, aparece acá ✧' }
          ],
          beautySources: [],
          sources: [
            { name: 'ELLE Singapur', url: 'https://elle.com.sg/life-culture/jay-park-october-cover-2025/' },
            { name: 'Hommes', url: 'https://www.hommessingapore.com/style/jacob-elordi-saltburn-euphoria-elvis-why-he-loves-to-carry-designer-handbags' },
            { name: 'Insight', url: 'https://www.insight.co.kr/news/363768' },
            { name: "Harper's Bazaar Korea", url: 'https://www.harpersbazaar.co.kr/article/1907856' }
          ]
        },
        {
          name: 'bts', tag: 'arirang tour', bg: '#D9C9FF',
          items: [
            { t: 'una casa de lujo por miembro:', d: 'rm-bottega veneta, jin-gucci, suga-valentino, j-hope-louis vuitton, jimin-dior, v-celine y jung kook-calvin klein.' },
            { t: 'jung kook × calvin klein:', d: 'campaña de holiday 2026 (9/11) con denim, ropa interior y abrigos elegidos por él.' },
            { t: 'v × champion:', d: 'nuevo embajador global de la marca deportiva.' }
          ],
          beauty: [
            { t: 'jin × laneige:', d: 'primer embajador global hombre de la marca de skincare coreana.' },
            { t: 'v × tirtir:', d: 'embajador global de tirtir (la del cushion rojo) y también de yunth, skincare japonés.' },
            { t: 'jung kook × chanel, jimin × lador:', d: 'jk es embajador de chanel en fragancias y belleza; jimin, de lador (cuidado del pelo).' },
            { t: 'el protector que usan de verdad:', d: 'el bean sun serum de mixsoon apareció en videos de suga, jimin y jung kook.' }
          ],
          beautySources: [
            { name: 'Rolling Stone', url: 'https://www.rollingstone.com/product-recommendations/lifestyle/jin-laneige-campaign-photos-products-1235117059/' },
            { name: 'Star News', url: 'https://www.starnewskorea.com/en/music/2026/08/27/2026082713532719678' },
            { name: 'Tatler Asia', url: 'https://www.tatlerasia.com/style/fashion/bts-v-brand-collaborations' },
            { name: 'GMA News', url: 'https://www.gmanetwork.com/news/lifestyle/shoppingandfashion/969352/jungkook-of-bts-is-luxury-brand-s-newest-global-ambassador-for-fragrances-and-beauty/story' },
            { name: 'Tatler Asia (Jimin)', url: 'https://www.tatlerasia.com/style/fashion/bts-jimin-brand-collaborations' },
            { name: 'Korea Herald', url: 'https://www.koreaherald.com/article/10823291' }
          ],
          sources: [
            { name: 'The Star', url: 'https://www.thestar.com.my/lifestyle/style/2026/10/09/bts-proves-its-fashion-influence-remains-strong-on-the-arirang-world-tour' },
            { name: 'Stylerave (CK)', url: 'https://www.stylerave.com/calvin-klein-2026-holiday-campaign-jung-kook/embed/' },
            { name: 'Stylerave (Champion)', url: 'https://www.stylerave.com/v-bts-champion-true-champion-campaign-fw26/' }
          ]
        },
        {
          name: 'lngshot', tag: 'aape fw26', bg: '#C8F0D8',
          items: [
            { t: 'caras de aape otra vez:', d: 'protagonizan «AAPE UNDERGROUND», el segundo drop de otoño-invierno 2026.' },
            { t: 'camuflado atigrado nuevo,', d: 'gráficos de zombies y un buzo con capucha de luchador.' },
            { t: 'piezas clave:', d: 'campera de aviador CWU-45P, cargo desmontable y denim con corte 3D, con lavados vintage y patchwork.' }
          ],
          beauty: [
            { t: 'por ahora nada confirmado:', d: 'no encontré campañas suyas de maquillaje o skincare. cuando salga alguna, aparece acá ✧' }
          ],
          beautySources: [],
          sources: [
            { name: 'Hypebeast', url: 'https://hypebeast.com/?post=6818862' }
          ]
        }
      ],
      countries: [
        {
          key: 'kr', glyph: '한', glyphFont: "'Noto Serif KR', serif", name: 'corea', sub: 'invierno en seúl', bg: '#FFC2D9',
          fashion: [
            { t: 'maximalismo de un detalle:', d: 'outfit básico + una sola prenda con estampado o color.' },
            { t: 'paisley:', d: 'el estampado del invierno en las apps de moda coreanas.' },
            { t: 'cuellos de piel y moños,', d: 'lo más visto en la semana de la moda de seúl otoño-invierno 2026.' }
          ],
          beauty: [
            { t: 'todo difuminado:', d: 'rubor y labios sin bordes, poco contraste y nada de contorno marcado.' },
            { t: 'labios «peanut butter»', d: 'y pestañas en puntitas separadas, efecto anime.' },
            { t: 'maquillaje-accesorio:', d: 'tints con charms, moños y llaveros para colgar de la cartera.' }
          ],
          skincare: [
            { t: 'pdrn:', d: 'el ingrediente regenerador más buscado; ahora importa cómo se absorbe, no solo que esté.' },
            { t: 'slow aging:', d: 'menos pasos y más suaves, enfocados en reparar la barrera de la piel.' },
            { t: 'k-pharmacy y máscaras de colágeno,', d: 'skincare de farmacia y mascarillas que siguen siendo un clásico.' }
          ],
          brands: [
            { t: 'moda:', d: 'musinsa standard, ader error, andersson bell, matin kim, mardi mercredi.' },
            { t: 'maquillaje:', d: 'tirtir, peripera, fwee, keym (el labial con moño).' },
            { t: 'skincare:', d: 'rejuran (pdrn), anua, laneige; muchas se consiguen en olive young.' }
          ],
          stats: [
            { n: '+54%', l: 'ventas de paisley en musinsa en octubre vs. 2025 (+73% en 29CM)' },
            { n: 'USD 34.700 M', l: 'mercado de ropa en 2025' }
          ],
          sources: [
            { name: 'Money Today', url: 'https://www.mt.co.kr/en/living/2026/11/15/2026111214393670016' },
            { name: 'FashionUnited', url: 'https://fashionunited.com/news/fashion/from-fur-collars-to-bow-details-key-trends-at-seoul-fashion-week-aw26/2026020970485' },
            { name: 'IMARC', url: 'https://www.imarcgroup.com/south-korea-apparel-market' },
            { name: 'NSS', url: 'https://www.nssgclub.com/en/beauty/44540/kbeauty-makeup-trends-2026' },
            { name: 'Bustle', url: 'https://www.bustle.com/beauty/korean-makeup-trends-2026' },
            { name: 'Daily Vanity', url: 'https://dailyvanity.sg/news/korean-makeup-trends-2026/' },
            { name: 'Grazia', url: 'https://graziamagazine.com/us/articles/korean-skin-experts-reveal-which-2026-k-beauty-trends-are-actually-worth-your-money-and-which-are-pure-hype-25497/' },
            { name: 'Cosmetics Business', url: 'https://cosmeticsbusiness.com/cosmetics-business-reveals-the-top-5-k-beauty-1' },
            { name: 'Spate', url: 'https://www.spate.nyc/blog/pdrn-in-skincare-what-the-consumer-data-tells-beauty-brands-about-the-next-big-active' },
            { name: 'Beauty321', url: 'https://www.beauty321.com/post/72198' }
          ]
        },
        {
          key: 'jp', glyph: '日', glyphFont: "'Noto Serif JP', serif", name: 'japón', sub: 'calles de tokio', bg: '#BFE3FF',
          fashion: [
            { t: 'denim en todo:', d: 'jeans, camisas y camperas, combinados entre sí.' },
            { t: 'kimono y hakama', d: 'mezclados con siluetas oversize y desestructuradas.' },
            { t: 'charms de peluche', d: 'en la cartera y plataformas negras.' }
          ],
          beauty: [
            { t: 'piel de vidrio:', d: 'hidratada y luminosa, sigue ganando en los premios @cosme 2026.' },
            { t: 'el contorno se vuelve rubor:', d: 'sombras en tonos de color natural, sin «sombra» marcada.' },
            { t: 'labios «torori»:', d: 'brillosos y jugosos, para acortar visualmente el centro de la cara.' }
          ],
          skincare: [
            { t: 'barrera y pdrn:', d: 'hidratación que repara, de lo más premiado en skincare en @cosme 2026.' },
            { t: 'retinol en crema:', d: 'la crema antiarrugas de elixir salió 2° en los premios @cosme 2026.' },
            { t: 'maquillaje que hidrata:', d: 'el 43,3% quiere que su maquillaje también humecte.' }
          ],
          brands: [
            { t: 'moda:', d: 'comme des garçons, human made, beams, uniqlo.' },
            { t: 'maquillaje:', d: 'rmk (gran premio @cosme 2026 con su labial dewy melt), kate.' },
            { t: 'skincare:', d: 'elixir, orbis (aceite de limpieza), cosme decorte.' }
          ],
          stats: [
            { n: 'USD 59.200 M', l: 'mercado de ropa de mujer en 2025' },
            { n: 'USD 83.200 M', l: 'lo que se proyecta para 2034' }
          ],
          sources: [
            { name: 'FashionUnited', url: 'https://fashionunited.com/news/fashion/tokyo-street-style-at-rakuten-fashion-week-ss27/2026090574447' },
            { name: 'IMARC', url: 'https://www.imarcgroup.com/report/en/japan-women-apparel-market' },
            { name: 'MAQUIA', url: 'https://maquia.hpplus.jp/makeup/news/114972/' },
            { name: 'Japanese Taste', url: 'https://japanesetaste.com/blogs/japanese-taste-blog/japan-s-most-popular-beauty-products-right-now-updated-yearly' },
            { name: 'FASHIONSNAP', url: 'https://www.fashionsnap.com/article/2026-11-18/atcosme-best-cosmetics-2026/' },
            { name: 'Tokyo Beauty Box', url: 'https://tokyobeautybox.com/blogs/beauty-alchemy/what-won-the-cosme-best-cosmetics-awards-2026' },
            { name: 'Have a Good Holiday', url: 'https://haveagood-holiday.com/en/articles/atcosme-best-cosme-award-2026-first-half' },
            { name: 'The Cool Hour', url: 'https://www.thecoolhour.com/tokyo-street-style-spring-2026-best-looks-from-japanese-designers-and-vintage-finds/' }
          ]
        },
        {
          key: 'cn', glyph: '中', glyphFont: "'Noto Serif JP', serif", name: 'china', sub: 'el boom del nuevo estilo chino', bg: '#FFB8A1',
          fashion: [
            { t: 'nuevo estilo chino:', d: 'prendas tradicionales con diseño actual, para usar todos los días.' },
            { t: 'falda «cara de caballo»:', d: 'una sola marca vendió más de 500.000 desde 2020.' },
            { t: 'brocados tradicionales', d: 'más livianos, y compras por live-streaming.' }
          ],
          beauty: [
            { t: 'maquillaje douyin:', d: 'pestañas dibujadas como de manga, mucho glitter y labios blur.' },
            { t: '«white peach»:', d: 'piel efecto húmedo, todavía más luminosa que la glass skin.' },
            { t: 'lip mud:', d: 'el labial de textura «barro» que inventó una marca china.' }
          ],
          skincare: [
            { t: '«morning c, night a»:', d: 'vitamina c de día y retinol de noche, la rutina que hizo líder a proya.' },
            { t: 'piel sensible:', d: 'skincare dermatológico contra la inflamación y la polución.' },
            { t: 'c-beauty manda:', d: 'las marcas chinas ya tienen el 57,4% del mercado en su país.' }
          ],
          brands: [
            { t: 'moda:', d: 'zhizaosi (faldas «cara de caballo»), heaven gaia.' },
            { t: 'maquillaje:', d: 'florasis (estética china tradicional), flower knows, judydoll, into you.' },
            { t: 'skincare:', d: 'proya (n° 1 en china), winona, kans.' }
          ],
          stats: [
            { n: '+220.000 M', l: 'yuanes en ropa de nuevo estilo chino en 2024' },
            { n: '+250.000 M', l: 'yuanes esperados para 2025' }
          ],
          sources: [
            { name: "People's Daily", url: 'https://en.people.cn/n3/2026/0122/c90000-20417414.html' },
            { name: "Harper's Bazaar Korea", url: 'https://www.harpersbazaar.co.kr/article/1902160' },
            { name: 'Mirai Skin', url: 'https://www.mirai-skin.com/blogs/news/douyin-makeup-the-chinese-beauty-trend-taking-over-2026' },
            { name: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/C-Beauty' },
            { name: 'Caixin', url: 'https://www.caixinglobal.com/2026-02-13/in-depth-chinas-beauty-brands-shine-online-as-foreign-rivals-falter-102414490.html' },
            { name: 'BeautyMatter', url: 'https://beautymatter.com/articles/china-beauty-predictions-for-2026' },
            { name: 'i-Click', url: 'https://www.i-click.com/resources/china-beauty-trends-2026-international-brands-cmo/' },
            { name: 'SCMP', url: 'https://www.scmp.com/lifestyle/fashion-beauty/article/3373273/k-beauty-rival-c-beauty-brands-take-global-market-lines-ulta-boots' },
            { name: 'Xinhua', url: 'https://ydyl.gansu.gov.cn/enggsydyl/news/topnews/202603/t20260305_34269.html' },
            { name: 'Frost & Sullivan vía The Star', url: 'https://www.thestar.com.my/business/business-news/2025/10/07/innovation-key-driver-in-chinas-rapidly-growing-skincare-market' }
          ]
        }
      ],
      market: {
        ecom: [
          { name: 'china', v: 702828, label: 'USD 702.828 M', color: '#FFB8A1' },
          { name: 'japón', v: 30709, label: 'USD 30.709 M', color: '#BFE3FF' },
          { name: 'corea', v: 24106, label: 'USD 24.106 M', color: '#FFC2D9' }
        ],
        growth: [
          { name: 'china', v: 4.5, label: '4,5% por año', note: 'mercado de ropa, 2026-2032', color: '#FFB8A1' },
          { name: 'japón', v: 3.86, label: '3,86% por año', note: 'ropa de mujer, 2026-2034', color: '#BFE3FF' },
          { name: 'corea', v: 2.75, label: '2,75% por año', note: 'mercado de ropa, 2026-2034', color: '#FFC2D9' }
        ],
        tiles: [
          { n: '45-50%', l: 'de la moda en corea y en china ya se vende online', bg: '#D9C9FF' },
          { n: 'USD 5.000 M', l: 'ropa de lujo en japón en 2025 (corea: USD 4.930 M en moda de lujo)', bg: '#FFE58A' },
          { n: '636 M', l: 'vistas del hashtag del maquillaje douyin en tiktok', bg: '#C8F0D8' },
          { n: '+60 billones', l: 'de wones: lo que superaría la moda online en corea en 2026', bg: '#FFC2D9' }
        ],
        sources: [
          { name: 'ECDB China', url: 'https://ecdb.com/resources/sample-data/market/cn/fashion' },
          { name: 'ECDB Japón', url: 'https://ecdb.com/resources/sample-data/market/jp/fashion' },
          { name: 'ECDB Corea', url: 'https://ecdb.com/resources/sample-data/market/kr/fashion' },
          { name: 'Ken Research', url: 'https://www.kenresearch.com/industry-reports/china-apparel-market.md' },
          { name: 'IMARC Japón', url: 'https://www.imarcgroup.com/report/en/japan-women-apparel-market' },
          { name: 'IMARC Corea', url: 'https://www.imarcgroup.com/south-korea-apparel-market' },
          { name: 'IMARC lujo Japón', url: 'https://www.imarcgroup.com/japan-luxury-apparel-market' },
          { name: 'IMARC lujo Corea', url: 'https://www.imarcgroup.com/south-korea-luxury-fashion-market' },
          { name: 'RADII', url: 'https://radii.co/?p=19740' },
          { name: 'FN News', url: 'https://en.fnnews.com/news/202609061200229124' }
        ]
      }
    };
// DATA END
