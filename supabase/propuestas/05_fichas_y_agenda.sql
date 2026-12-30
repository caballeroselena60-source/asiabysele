-- 05 · fichas sin foto y agenda con país y hora. PROPUESTA: no aplicada.
-- no borra ni cambia datos, niveles, precios ni quién puede ver qué.
-- 1) idol closet y beauty library pueden publicarse sin foto, y a cambio exigen siempre fuentes con enlace y verificadas.
--    si la ficha lleva foto, se le exige la misma atribución que a todo lo demás. el resto de los contenidos sigue igual.
-- 2) los eventos suman dos datos opcionales: país y hora (de argentina). los que ya existen quedan como están.
alter table public.contenidos drop constraint contenidos_estado_visual_check;
alter table public.contenidos add constraint contenidos_estado_visual_check check (estado_visual in ('pendiente', 'con_imagen', 'sin_imagen_nota_breve', 'sin_imagen_ficha'));

CREATE OR REPLACE FUNCTION public.validar_contenido()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
declare
  breve boolean := new.tipo = 'nota_breve';
  quien text := coalesce((select email from auth.users where id = auth.uid()), 'sistema');
  ficha boolean := new.tipo in ('idol_closet', 'beauty_library'); -- fichas de datos: pueden ir sin foto, nunca sin fuente
  f jsonb;
  hay_img boolean := nullif(btrim(coalesce(new.portada_url, '')), '') is not null;
begin
  if new.slug in ('insider', 'icon', 'visitor') then raise exception 'esa dirección está reservada'; end if;
  -- cambiar la imagen o las fuentes anula la revisión anterior: hay que volver a revisar
  if tg_op = 'UPDATE' and new.portada_url is distinct from old.portada_url and new.revision_editorial and old.revision_editorial then new.revision_editorial := false; end if;
  if tg_op = 'UPDATE' and new.fuentes is distinct from old.fuentes and new.fuentes_verificadas and old.fuentes_verificadas then new.fuentes_verificadas := false; end if;
  -- quién y cuándo revisó lo anota la base (no el navegador)
  if new.revision_editorial and (tg_op = 'INSERT' or not old.revision_editorial) then new.revision_editorial_por := quien; new.revision_editorial_at := now();
  elsif not new.revision_editorial then new.revision_editorial_por := null; new.revision_editorial_at := null; end if;
  if new.fuentes_verificadas and (tg_op = 'INSERT' or not old.fuentes_verificadas) then new.fuentes_verificadas_por := quien; new.fuentes_verificadas_at := now();
  elsif not new.fuentes_verificadas then new.fuentes_verificadas_por := null; new.fuentes_verificadas_at := null; end if;
  new.estado_visual := case when hay_img then 'con_imagen' when breve then 'sin_imagen_nota_breve' when ficha then 'sin_imagen_ficha' else 'pendiente' end;

  if breve and new.nivel_acceso in ('insider', 'icon') then
    raise exception 'el contenido exclusivo del members club no puede ser una nota breve: necesita imagen y atribución completa';
  end if;
  if not new.publicado then return new; end if;

  -- notas breves («brief update»): fuentes verificables obligatorias, imagen opcional
  if breve or ficha then
    if jsonb_typeof(new.fuentes) is distinct from 'array' or jsonb_array_length(new.fuentes) = 0 then
      raise exception 'este contenido necesita al menos una fuente con enlace a la información original';
    end if;
    for f in select * from jsonb_array_elements(new.fuentes) loop
      if coalesce(f->>'url', '') !~ '^https?://' or btrim(coalesce(f->>'nombre', f->>'name', '')) = '' then
        raise exception 'cada fuente necesita nombre y enlace (http o https)';
      end if;
    end loop;
    if not new.fuentes_verificadas then raise exception 'falta marcar que las fuentes fueron verificadas'; end if;
  end if;

  -- artículos editoriales, fashion archive, beauty finder, designer spotlight, shopping guide y club (o una nota breve que sume imagen)
  if not (breve or ficha) or hay_img then
    if not hay_img or new.portada_url !~ '^https://' then raise exception 'este tipo de contenido necesita una imagen principal (dirección https)'; end if;
    if btrim(coalesce(new.portada_autor, '')) = '' or btrim(coalesce(new.portada_fuente, '')) = '' or btrim(coalesce(new.portada_licencia, '')) = '' then
      raise exception 'falta la atribución de la imagen: autor, fuente y licencia';
    end if;
    if coalesce(new.portada_original, '') !~ '^https://' then raise exception 'falta el enlace a la imagen original (https)'; end if;
    if char_length(btrim(coalesce(new.portada_alt, ''))) < 15 then raise exception 'falta un texto alternativo descriptivo (15 caracteres o más)'; end if;
    if not new.revision_editorial then raise exception 'falta la revisión editorial: alguien tiene que confirmar que la imagen representa este contenido'; end if;
    if exists (select 1 from public.contenidos c where c.id <> new.id and c.publicado and (c.portada_url = new.portada_url or c.portada_original = new.portada_original)) then
      raise exception 'esa imagen ya está publicada en otro contenido: elegí una que corresponda a este';
    end if;
  end if;
  if new.publicado_at is null then new.publicado_at := now(); end if;
  return new;
end; $function$;

alter table public.eventos add column pais text check (pais is null or pais in ('kr', 'jp', 'cn', 'ar')), add column hora time;
alter table public.eventos add constraint eventos_hora_con_fecha check (hora is null or desde is not null);
