# Asia by Sele: cómo está armada la web y el Members Club

Actualizado el 29/12/2026, etapa 1 (rama `etapa-1-fundamentos`, sin publicar).

## Archivos

| archivo | qué hace |
|---|---|
| `index.html` | La web, con su motor de plantillas. Es la única copia. |
| `entrada.js` y `<dirección>.html` | Cada dirección tiene su archivo mínimo, con título, descripción y enlace canónico. Cargan `index.html` sin cambiar la dirección. |
| `herramientas/rutas.js` | Genera esos archivos, `404.html` y `sitemap.xml`. Se corre con `node herramientas/rutas.js` cuando se suma una sección o un quizz. |
| `exhibicion.css`, `exhibicion.js` | Identidad: marfil, burgundy, Libre Caslon Condensed y Figtree. `?clasico` vuelve al diseño anterior en ese navegador. |
| `vistas.js`, `extra.js` | Direcciones, quizzes y carga de los demás archivos. |
| `cuenta.js` | Registro, ingreso y perfil. supabase-js va con versión fija. |
| `membresia.js` | Planes, bloques de la cuenta, notas del club y panel. |
| `panel.js` | Editor de contenidos, eventos y votaciones. Solo se descarga en `/admin`. |
| `visitor.js` | Votación, eventos del panel y guardar artículos. |
| `etapa2.js` | Radar, Style Generator, The Asian Edit, Digital Museum y Atelier. |
| `sw.js` | Copia guardada (`asb-v11`). |

## Venta cerrada

Los planes pagos dicen «Próximamente». El botón de compra aparece solo si en la tabla `config` existe `venta = {"activa": true}`. No se activa sin autorización expresa de Selena. Los precios no cambiaron.

## Base de datos

- `supabase/migraciones/`: lo que ya está activo.
- `supabase/propuestas/`: lo que todavía no se aplicó y su archivo para deshacerlo (hoy no hay nada pendiente).
- `supabase/functions/`: las funciones de Mercado Pago tal como están activas.

El acceso lo decide la base (RLS). La ficha de cada contenido es pública. El texto y los archivos solo se entregan si el nivel alcanza.

## Falta configurar

1. Registrarse con la cuenta administradora y confirmar el mail.
2. Mercado Pago: recién cuando se autorice. Las claves las carga Selena en Supabase.
3. Términos del club en `/legal`: renovación, botón de baja (Disposición 954/2025), arrepentimiento y datos personales. Conviene revisión profesional.
