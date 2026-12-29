# Asia by Sele — rediseño "The Digital Fashion Exhibition" + Members Club

Actualizado: 29/12/2026. Corresponde a la etapa 1 del plan: cuentas, membresías, panel, CMS, favoritos y seguridad, más el rediseño visual.

## Qué cambió en la web

| archivo | qué hace |
|---|---|
| `exhibicion.js` (nuevo) | Rediseño visual sin tocar `index.html`. Cambia la paleta a borgoña, carbón, marfil, plata, taupe y metal. Arma el menú nuevo (Home, Corea, Japón, China, Asia en Argentina, Fashion Archive, Beauty, Entertainment, Experiences, Community + "Más"). Agrega la entrada con seda animada y la anfitriona (`personaje.webp`), las cabeceras de galería por país y las vistas Fashion Archive, Beauty Lab, Entertainment y Experiences, armadas con los datos reales de `datos.js`. |
| `exhibicion.css` (nuevo) | Estilos del rediseño, con serif de alto contraste (Bodoni Moda) y sans (Inter). Todo lo visual va bajo `html.exh`. |
| `membresia.js` (nuevo) | Página Members Club, bloques nuevos de "mi cuenta", notas del club con contenido protegido, panel admin y CMS. |
| `extra.js` | Carga los 3 archivos nuevos. Con `?clasico` en la dirección vuelve el diseño anterior en ese navegador; con `?exhibicion` vuelve el nuevo. |
| `vistas.js` | Rutas nuevas: `/fashion-archive`, `/beauty`, `/entertainment`, `/experiences`, `/members-club`, `/club/<nota>`, `/admin`. El menú marca la sección activa. El botón de volver dice "inicio". |
| `cuenta.js` | Expone el cliente de supabase a `membresia.js` y avisa cuando se dibuja el perfil. Se corrigió el texto que decía "no hay planes pagos". |
| `sw.js` | La versión pasa a `asb-v9` y se suman los archivos nuevos a la copia guardada. |

No se borró nada. Quizzes, votación, calendario, islas 3D, idols, newsletter y login siguen funcionando igual (verificado en pruebas locales).

## Base de datos (supabase "asiabysele")

El detalle está en `supabase/migraciones/01_plataforma_membresias.sql`.

- **Planes** (`planes`): visitor $0; insider $4.990/mes o $49.900/año; icon $8.990/mes o $89.900/año.
  - Precio fundador: insider $3.490 (primeros 100); icon $6.490 (primeros 50).
  - Todo se edita desde `/admin`. El navegador nunca decide el precio: lo lee la función `mp-suscribir` de la base.
- **El contador de lugares fundadores** (`cupos_fundadores()`) cuenta solo membresías con pago confirmado.
- **La protección del contenido es en la base, no con CSS.**
  - La ficha de cada nota (`contenidos`) es pública.
  - El cuerpo (`contenidos_cuerpo`) solo lo devuelve supabase si `nivel_usuario()` alcanza el nivel requerido.
  - Las descargas viven en el bucket privado `exclusivo`.
- **Nadie puede darse una membresía a sí misma.** La tabla `membresias` no tiene permisos de escritura para usuarios. Solo escriben el webhook de mercado pago (con la clave de servicio) y la admin, con `admin_set_membresia`.
- **Calendario personalizado:** guardar eventos (favoritos tipo "evento") requiere insider o icon.
- **Admin:** solo `asiabysele@gmail.com`, y con el mail confirmado (tabla `admins` + `es_admin()`).

## Funciones (edge functions), todas activas

| función | para qué |
|---|---|
| `mp-suscribir` | Crea la suscripción en mercado pago y deja la membresía "pendiente". Sin credenciales responde "configuración pendiente" y no cobra nada. |
| `mp-webhook` | Recibe los avisos de mercado pago, verifica la firma y vuelve a consultar el pago a mercado pago antes de activar o cancelar. Volver de la pantalla de pago no activa nada. |
| `mp-cancelar` | Botón de baja: cancela la renovación y deja el acceso hasta el fin del período pago. |
| `cuenta-borrar` | Borra la cuenta propia al escribir BORRAR. No deja hacerlo si hay una suscripción paga activa. Los pagos quedan sin vínculo a la persona. |

Nunca se guardan datos de tarjetas: el cobro lo hace mercado pago.

## Lo que falta configurar (sin esto, los pagos NO funcionan)

1. **Mercado Pago:**
   - Crear la aplicación en el panel de developers y copiar el *access token* de producción.
   - En supabase → Edge Functions → Secrets, cargar `MP_ACCESS_TOKEN` y `MP_WEBHOOK_SECRET` (la clave secreta de webhooks que da mercado pago).
   - Opcional: `MP_BACK_URL`.
   - En mercado pago → Webhooks, poner esta dirección: `https://kjnvcwpqegoqtjfawrks.supabase.co/functions/v1/mp-webhook`, con los temas *suscripciones (preapproval)*, *pagos autorizados de suscripciones* y *pagos*.
   - Probar primero con usuarios de prueba de mercado pago.
2. **Cuenta admin:** registrarse en la web con `asiabysele@gmail.com` y confirmar el mail. Recién ahí se abre `/admin`.
3. **Login con Google (opcional):** activar el proveedor Google en supabase → Authentication → Providers (necesita credenciales de Google Cloud). Después, prender la opción en `/admin`.
4. **Textos legales:** sumar a `/legal` los términos del club: renovación automática, cómo cancelar (botón de baja, Res. 316/2018), arrepentimiento de 10 días (Ley 24.240) y datos personales (Ley 25.326). No se redactaron porque conviene que los revise un/a profesional.

## Pendiente (etapas siguientes, sin empezar)

- **Etapa 2:** Digital Museum, Virtual Fashion House, Style Generator, The Asian Edit y Radar.
- **Etapa 3:** Community Board, logros, desafíos, Vote Next Cover y mapa de eventos.
- **Etapa 4:** analytics, SEO e idiomas (es/en).
- **Credibilidad editorial:** etiquetas confirmado/rumor/análisis, correcciones, glosario y comparador.
- **Biblioteca de imágenes con créditos y licencias.** El CMS ya exige crédito y licencia para toda imagen de portada.
- **Infraestructura:** monitoreo, backups y pruebas de carga, primero en staging y nunca en producción sin autorización.
