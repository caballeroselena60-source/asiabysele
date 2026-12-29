-- Deshace 03_etapa1_fundamentos.sql y deja la base como estaba el 29/12/2026.
-- ATENCIÓN: borra lo que se haya cargado en eventos, votaciones, votos, historial y registro. Exportarlo antes si hace falta.
-- También quita de admins a quien no tenga el rol administradora (si no, pasaría a tener permisos totales).
-- Lo programado o archivado queda como borrador, para que nada se publique antes de tiempo.
begin;
do $$ declare t text; begin
  foreach t in array array['contenidos','eventos','votaciones','planes','config','membresias','admins'] loop
    execute format('drop trigger if exists zz_anotar on public.%I', t);
  end loop;
end $$;
drop trigger if exists contenidos_historial on public.contenidos;
update public.contenidos set estado = 'borrador' where publicado and publicado_at > now();
drop trigger if exists contenidos_estado on public.contenidos;

alter policy "contenidos: fichas publicadas" on public.contenidos using (publicado or public.es_admin());
create or replace function public.nivel_requerido(c public.contenidos) returns int language sql stable as $$
  select greatest(public.nivel_de(c.nivel_acceso), case when c.anticipado_hasta is not null and c.anticipado_hasta > now() then 2 else 0 end);
$$;
alter function public.nivel_requerido(public.contenidos) reset search_path;
alter policy "cuerpo: según membresía" on public.contenidos_cuerpo using (public.es_admin() or exists (
  select 1 from public.contenidos c where c.id = contenido_id and c.publicado and public.nivel_usuario() >= public.nivel_requerido(c)));
alter policy "exclusivo: según nivel" on storage.objects using (bucket_id = 'exclusivo' and (public.es_admin()
  or ((storage.foldername(name))[1] = 'insider' and public.nivel_usuario() >= 2) or ((storage.foldername(name))[1] = 'icon' and public.nivel_usuario() >= 3)));
alter policy "exclusivo: según el contenido" on storage.objects using (bucket_id = 'exclusivo' and exists (
  select 1 from public.contenidos c where c.slug = (storage.foldername(name))[1] and c.publicado and public.nivel_usuario() >= greatest(1, public.nivel_requerido(c))));
alter policy "favoritos: guardo" on public.favoritos with check (user_id = (select auth.uid()) and (tipo <> 'evento' or public.nivel_usuario() >= 2));

-- sin la columna rol, cualquier fila de admins tiene permisos totales: se quitan antes los roles que no son administradora
delete from public.admins where rol <> 'administradora';
create or replace function public.es_admin() returns boolean language sql stable security definer set search_path = public, auth as $$
  select exists (select 1 from auth.users u join public.admins a on a.email = lower(u.email) where u.id = auth.uid() and u.email_confirmed_at is not null);
$$;
create or replace function public.validar_galeria() returns trigger language plpgsql set search_path = public as $$
declare g jsonb;
begin
  if new.galeria is not null and jsonb_typeof(new.galeria) = 'array' then
    for g in select * from jsonb_array_elements(new.galeria) loop
      if coalesce(g->>'url', '') !~ '^https://' or coalesce(g->>'original', '') !~ '^https://'
         or btrim(coalesce(g->>'autor', '')) = '' or btrim(coalesce(g->>'fuente', '')) = '' or btrim(coalesce(g->>'licencia', '')) = ''
         or char_length(btrim(coalesce(g->>'alt', ''))) < 15 then
        raise exception 'cada imagen de la galería necesita url https, autor, fuente, licencia, enlace original y texto alternativo';
      end if;
    end loop;
  end if;
  return new;
end; $$;

drop function if exists public.votacion_resultados(uuid);
drop table if exists public.votos, public.votaciones, public.eventos, public.contenidos_versiones, public.registro_admin;
drop function if exists public.contenido_historial(), public.contenido_estado(), public.votacion_fija(), public.anotar_admin(), public.contenido_visible(public.contenidos);
update public.contenidos set tipo = 'articulo', publicado = false where tipo in ('informe','experiencia','edicion_icon');
alter table public.contenidos drop constraint if exists contenidos_tipo_check;
alter table public.contenidos add constraint contenidos_tipo_check check (tipo in ('articulo','edicion','guia','moodboard','idol_closet','beauty_library','exposicion','coleccion','novedad','nota_breve','fashion_archive','beauty_finder','designer_spotlight','shopping_guide'));
alter table public.contenidos drop column if exists estado, drop column if exists nivel_anticipo, drop column if exists revision, drop column if exists portada_incorporada_at, drop column if exists portada_condiciones;
alter table public.contenidos_cuerpo drop column if exists datos;
alter table public.perfil_miembro drop column if exists biografia, drop column if exists reglas_aceptadas_at;
alter table public.admins drop column if exists rol;
grant execute on function public.validar_contenido(), public.validar_galeria() to public, anon, authenticated;
commit;
