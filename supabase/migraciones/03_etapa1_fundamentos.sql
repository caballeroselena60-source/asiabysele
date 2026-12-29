-- 03 · etapa 1 · fundamentos del panel, agenda, votaciones y seguridad
-- APLICADA el 29/12/2026 con autorización de Selena (migración etapa1_fundamentos).
-- No borra tablas, columnas, filas ni archivos. No toca precios, membresías, pagos ni Mercado Pago.
-- Para deshacerla: 03_etapa1_fundamentos_deshacer.sql
begin;

-- ============ 1) contenidos: estados, programación, historial y derechos de imagen ============
alter table public.contenidos
  add column if not exists estado text not null default 'borrador' check (estado in ('borrador','revision','publicado','archivado')),
  add column if not exists nivel_anticipo int not null default 2 check (nivel_anticipo in (2, 3)), -- quién entra antes: insider e icon (2) o solo icon (3)
  add column if not exists revision int not null default 0,
  add column if not exists portada_incorporada_at date,
  add column if not exists portada_condiciones text check (portada_condiciones is null or char_length(portada_condiciones) <= 500);
update public.contenidos set estado = 'publicado' where publicado and estado <> 'publicado'; -- hoy hay 0 contenidos
alter table public.contenidos drop constraint if exists contenidos_tipo_check;
alter table public.contenidos add constraint contenidos_tipo_check check (tipo in ('articulo','edicion','guia','moodboard','idol_closet','beauty_library','exposicion','coleccion','novedad','nota_breve','fashion_archive','beauty_finder','designer_spotlight','shopping_guide','informe','experiencia','edicion_icon'));

-- datos propios de cada tipo de contenido (hotspots, estaciones, telas…), sin crear una tabla por formato
alter table public.contenidos_cuerpo add column if not exists datos jsonb not null default '{}'::jsonb;

-- "estado" manda sobre "publicado". corre antes que contenidos_validar (los triggers van por orden alfabético)
create or replace function public.contenido_estado() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if new.publicado and new.estado = 'borrador' then new.estado := 'publicado'; end if;
    new.revision := 1;
  else
    -- compatibilidad: si algo cambia solo "publicado", el estado lo acompaña
    if new.estado = old.estado and new.publicado is distinct from old.publicado then
      new.estado := case when new.publicado then 'publicado' else 'borrador' end;
    end if;
    new.revision := old.revision + 1;
  end if;
  new.publicado := new.estado = 'publicado';
  new.actualizado_at := now();
  if nullif(btrim(coalesce(new.portada_url, '')), '') is not null and new.portada_incorporada_at is null then
    new.portada_incorporada_at := (now() at time zone 'America/Argentina/Buenos_Aires')::date;
  end if;
  return new;
end; $$;
drop trigger if exists contenidos_estado on public.contenidos;
create trigger contenidos_estado before insert or update on public.contenidos for each row execute function public.contenido_estado();

-- programado = publicado con fecha futura. se abre solo cuando llega la hora, sin tareas automáticas
create or replace function public.contenido_visible(c public.contenidos) returns boolean
language sql stable set search_path = public as $$ select c.publicado and coalesce(c.publicado_at, now()) <= now(); $$;

create or replace function public.nivel_requerido(c public.contenidos) returns int
language sql stable set search_path = public as $$
  select greatest(public.nivel_de(c.nivel_acceso), case when c.anticipado_hasta is not null and c.anticipado_hasta > now() then c.nivel_anticipo else 0 end);
$$;

alter policy "contenidos: fichas publicadas" on public.contenidos using (public.contenido_visible(contenidos) or public.es_admin());
alter policy "cuerpo: según membresía" on public.contenidos_cuerpo using (
  public.es_admin() or exists (
    select 1 from public.contenidos c
    where c.id = contenido_id and public.contenido_visible(c) and public.nivel_usuario() >= public.nivel_requerido(c)));

-- historial: una copia por cada guardado. no depende de la ficha: un contenido borrado se puede recuperar
create table if not exists public.contenidos_versiones (
  id bigint generated always as identity primary key,
  contenido_id uuid not null,
  revision int not null,
  ficha jsonb not null,
  cuerpo jsonb,
  guardado_por text,
  guardado_at timestamptz not null default now()
);
create index if not exists contenidos_versiones_idx on public.contenidos_versiones (contenido_id, id desc);
alter table public.contenidos_versiones enable row level security;
revoke all on public.contenidos_versiones from anon, authenticated;
grant select on public.contenidos_versiones to authenticated;
drop policy if exists "versiones: solo admin lee" on public.contenidos_versiones;
create policy "versiones: solo admin lee" on public.contenidos_versiones for select to authenticated using (public.es_admin());

create or replace function public.contenido_historial() returns trigger
language plpgsql security definer set search_path = public, auth as $$
declare
  f jsonb := to_jsonb(new);
  b jsonb := (select to_jsonb(cc) - 'actualizado_at' from public.contenidos_cuerpo cc where cc.contenido_id = new.id);
  ult public.contenidos_versiones;
begin
  select * into ult from public.contenidos_versiones v where v.contenido_id = new.id order by v.id desc limit 1;
  if found and (ult.ficha - 'revision' - 'actualizado_at') = (f - 'revision' - 'actualizado_at') and ult.cuerpo is not distinct from b then return null; end if;
  insert into public.contenidos_versiones (contenido_id, revision, ficha, cuerpo, guardado_por)
  values (new.id, new.revision, f, b, coalesce((select email from auth.users where id = auth.uid()), 'sistema'));
  -- se guardan las últimas 50 de cada contenido
  delete from public.contenidos_versiones v where v.contenido_id = new.id
    and v.id not in (select x.id from public.contenidos_versiones x where x.contenido_id = new.id order by x.id desc limit 50);
  return null;
end; $$;
drop trigger if exists contenidos_historial on public.contenidos;
create trigger contenidos_historial after insert or update on public.contenidos for each row execute function public.contenido_historial();

-- galería: la imagen puede ser pública (url https) o privada (ruta en la carpeta exclusiva del contenido)
create or replace function public.validar_galeria() returns trigger
language plpgsql set search_path = public as $$
declare g jsonb; s text;
begin
  if new.galeria is not null and jsonb_typeof(new.galeria) = 'array' then
    select slug into s from public.contenidos where id = new.contenido_id;
    for g in select * from jsonb_array_elements(new.galeria) loop
      if not (coalesce(g->>'url', '') ~ '^https://' or (coalesce(g->>'ruta', '') <> '' and starts_with(g->>'ruta', s || '/')))
         or coalesce(g->>'original', '') !~ '^https://'
         or btrim(coalesce(g->>'autor', '')) = '' or btrim(coalesce(g->>'fuente', '')) = '' or btrim(coalesce(g->>'licencia', '')) = ''
         or char_length(btrim(coalesce(g->>'alt', ''))) < 15 then
        raise exception 'cada imagen de la galería necesita archivo, autor, fuente, licencia, enlace original y texto alternativo';
      end if;
    end loop;
  end if;
  return new;
end; $$;

-- ============ 2) agenda: eventos que se cargan desde el panel ============
create table if not exists public.eventos (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (char_length(titulo) between 1 and 160),
  categoria text not null default 'evento' check (categoria in ('evento','k-pop','j-pop','c-pop','k-drama','anime','moda','beauty','muestra','feria')),
  descripcion text check (descripcion is null or char_length(descripcion) <= 600),
  desde date, hasta date,
  fecha_texto text check (fecha_texto is null or char_length(fecha_texto) <= 60), -- "enero 2027 (a confirmar)"
  lugar text check (lugar is null or char_length(lugar) <= 160),
  enlace text check (enlace is null or enlace ~ '^https://'),
  fuente text, fuente_url text check (fuente_url is null or fuente_url ~ '^https://'),
  publicado boolean not null default false,
  creado_at timestamptz not null default now(),
  actualizado_at timestamptz not null default now(),
  check (hasta is null or desde is null or hasta >= desde),
  check (not publicado or ((desde is not null or btrim(coalesce(fecha_texto, '')) <> '') and btrim(coalesce(fuente, '')) <> '' and fuente_url is not null))
);
alter table public.eventos enable row level security;
revoke all on public.eventos from anon, authenticated;
grant select on public.eventos to anon;
grant select, insert, update, delete on public.eventos to authenticated;
drop policy if exists "eventos: publicados" on public.eventos;
create policy "eventos: publicados" on public.eventos for select to anon, authenticated using (publicado or public.es_admin());
drop policy if exists "eventos: admin crea" on public.eventos;
create policy "eventos: admin crea" on public.eventos for insert to authenticated with check (public.es_admin());
drop policy if exists "eventos: admin edita" on public.eventos;
create policy "eventos: admin edita" on public.eventos for update to authenticated using (public.es_admin()) with check (public.es_admin());
drop policy if exists "eventos: admin borra" on public.eventos;
create policy "eventos: admin borra" on public.eventos for delete to authenticated using (public.es_admin());

-- guardar eventos pasa a ser parte de la cuenta gratis
alter policy "favoritos: guardo" on public.favoritos with check (user_id = (select auth.uid()));

-- ============ 3) votaciones: un voto por cuenta, garantizado por la base ============
create table if not exists public.votaciones (
  id uuid primary key default gen_random_uuid(),
  pregunta text not null check (char_length(pregunta) between 5 and 200),
  opciones jsonb not null check (jsonb_typeof(opciones) = 'array' and jsonb_array_length(opciones) between 2 and 6),
  abre_at timestamptz not null default now(),
  cierra_at timestamptz not null,
  publicada boolean not null default false,
  creado_at timestamptz not null default now(),
  check (cierra_at > abre_at)
);
create table if not exists public.votos (
  votacion_id uuid not null references public.votaciones(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  opcion int not null check (opcion between 0 and 5),
  creado_at timestamptz not null default now(),
  primary key (votacion_id, user_id)
);
create index if not exists votos_user_idx on public.votos (user_id);
alter table public.votaciones enable row level security;
alter table public.votos enable row level security;
revoke all on public.votaciones, public.votos from anon, authenticated;
grant select on public.votaciones to anon;
grant select, insert, update, delete on public.votaciones to authenticated;
grant select, insert (votacion_id, opcion) on public.votos to authenticated; -- no se edita ni se borra un voto
drop policy if exists "votaciones: abiertas" on public.votaciones;
create policy "votaciones: abiertas" on public.votaciones for select to anon, authenticated using ((publicada and abre_at <= now()) or public.es_admin());
drop policy if exists "votaciones: admin crea" on public.votaciones;
create policy "votaciones: admin crea" on public.votaciones for insert to authenticated with check (public.es_admin());
drop policy if exists "votaciones: admin edita" on public.votaciones;
create policy "votaciones: admin edita" on public.votaciones for update to authenticated using (public.es_admin()) with check (public.es_admin());
drop policy if exists "votaciones: admin borra" on public.votaciones;
create policy "votaciones: admin borra" on public.votaciones for delete to authenticated using (public.es_admin());
drop policy if exists "votos: veo el mío" on public.votos;
create policy "votos: veo el mío" on public.votos for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "votos: voto una vez" on public.votos;
create policy "votos: voto una vez" on public.votos for insert to authenticated with check (
  user_id = (select auth.uid()) and exists (
    select 1 from public.votaciones v where v.id = votacion_id and v.publicada
      and now() between v.abre_at and v.cierra_at and opcion < jsonb_array_length(v.opciones)));
-- con votos, la pregunta y las opciones quedan fijas
create or replace function public.votacion_fija() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.opciones is distinct from old.opciones or new.pregunta is distinct from old.pregunta) and exists (select 1 from public.votos where votacion_id = old.id) then
    raise exception 'esta votación ya tiene votos: no se pueden cambiar la pregunta ni las opciones';
  end if;
  return new;
end; $$;
drop trigger if exists votaciones_fija on public.votaciones;
create trigger votaciones_fija before update on public.votaciones for each row execute function public.votacion_fija();
-- resultados: solo totales, nunca quién votó
create or replace function public.votacion_resultados(p_votacion uuid) returns table (opcion int, votos int)
language sql stable security definer set search_path = public as $$
  select v.opcion, count(*)::int from public.votos v join public.votaciones t on t.id = v.votacion_id
  where v.votacion_id = p_votacion and t.publicada and t.abre_at <= now() group by v.opcion order by v.opcion;
$$;

-- ============ 4) perfil: biografía y aceptación de reglas de comunidad ============
alter table public.perfil_miembro
  add column if not exists biografia text check (biografia is null or char_length(biografia) <= 300),
  add column if not exists reglas_aceptadas_at timestamptz;

-- ============ 5) administración: roles preparados y registro de cambios ============
alter table public.admins add column if not exists rol text not null default 'administradora' check (rol in ('colaboradora','editora','moderadora','administradora'));
-- solo el rol administradora tiene permisos hoy. los demás quedan preparados y sin acceso
create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = public, auth as $$
  select exists (
    select 1 from auth.users u join public.admins a on a.email = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null and a.rol = 'administradora'
  );
$$;

create table if not exists public.registro_admin (
  id bigint generated always as identity primary key,
  quien text not null, accion text not null, tabla text not null, registro text,
  cuando timestamptz not null default now()
);
alter table public.registro_admin enable row level security;
revoke all on public.registro_admin from anon, authenticated;
grant select on public.registro_admin to authenticated;
drop policy if exists "registro: solo admin lee" on public.registro_admin;
create policy "registro: solo admin lee" on public.registro_admin for select to authenticated using (public.es_admin());
create or replace function public.anotar_admin() returns trigger
language plpgsql security definer set search_path = public, auth as $$
declare f jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
begin
  insert into public.registro_admin (quien, accion, tabla, registro)
  values (coalesce((select email from auth.users where id = auth.uid()), 'servidor'), lower(tg_op), tg_table_name, coalesce(f->>'slug', f->>'clave', f->>'id', f->>'user_id', f->>'email'));
  return null;
end; $$;
do $$ declare t text; begin
  foreach t in array array['contenidos','eventos','votaciones','planes','config','membresias','admins'] loop
    execute format('drop trigger if exists zz_anotar on public.%I', t);
    execute format('create trigger zz_anotar after insert or update or delete on public.%I for each row execute function public.anotar_admin()', t);
  end loop;
end $$;

-- ============ 6) seguridad: una sola regla de lectura para los archivos privados ============
-- la regla vieja abría las carpetas insider/ e icon/ enteras. queda solo para la administradora;
-- para el resto manda "exclusivo: según el contenido". hoy no hay archivos subidos
alter policy "exclusivo: según nivel" on storage.objects using (bucket_id = 'exclusivo' and public.es_admin());
alter policy "exclusivo: según el contenido" on storage.objects using (bucket_id = 'exclusivo' and exists (
  select 1 from public.contenidos c
  where c.slug = (storage.foldername(name))[1] and public.contenido_visible(c)
    and public.nivel_usuario() >= greatest(1, public.nivel_requerido(c))));

-- las funciones internas no se pueden llamar desde afuera
revoke all on function public.validar_contenido(), public.validar_galeria(), public.contenido_estado(), public.contenido_historial(), public.votacion_fija(), public.anotar_admin() from public, anon, authenticated;
revoke all on function public.votacion_resultados(uuid) from public;
grant execute on function public.votacion_resultados(uuid) to anon, authenticated;
grant execute on function public.contenido_visible(public.contenidos) to anon, authenticated;

commit;
