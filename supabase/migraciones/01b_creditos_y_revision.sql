-- 01b · columnas de créditos y revisión editorial de contenidos
-- Ya están en la base (29/12/2026). Este archivo se reconstruyó leyendo la base, para que el repositorio la refleje completa.
alter table public.contenidos
  add column if not exists portada_autor text,
  add column if not exists portada_fuente text,
  add column if not exists portada_licencia text,
  add column if not exists portada_licencia_url text,
  add column if not exists portada_original text,
  add column if not exists portada_alt text,
  add column if not exists revision_editorial boolean not null default false,
  add column if not exists revision_editorial_por text,
  add column if not exists revision_editorial_at timestamptz,
  add column if not exists fuentes_verificadas boolean not null default false,
  add column if not exists fuentes_verificadas_por text,
  add column if not exists fuentes_verificadas_at timestamptz,
  add column if not exists estado_visual text not null default 'pendiente' check (estado_visual in ('pendiente','con_imagen','sin_imagen_nota_breve'));
alter table public.contenidos drop constraint if exists contenidos_tipo_check;
alter table public.contenidos add constraint contenidos_tipo_check check (tipo in ('articulo','edicion','guia','moodboard','idol_closet','beauty_library','exposicion','coleccion','novedad','nota_breve','fashion_archive','beauty_finder','designer_spotlight','shopping_guide'));
