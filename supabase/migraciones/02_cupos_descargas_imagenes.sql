-- 02 · cupos fundadores con reserva, descargas por contenido, reglas de imágenes y ajuste de acceso
-- APLICADO el 29/12/2026 con autorización de Selena (migración cupos_descargas_imagenes).
-- Solo agrega cosas o reemplaza nivel_usuario(). No borra tablas, filas, columnas ni políticas.
begin;

-- ============ 1) cupos fundadores ============
create table if not exists public.reservas_fundador (
  user_id uuid not null references auth.users(id) on delete cascade,
  plan text not null check (plan in ('insider', 'icon')),
  estado text not null default 'reservada' check (estado in ('reservada', 'confirmada', 'liberada')),
  mp_preapproval_id text,
  creada_at timestamptz not null default now(),
  expira_at timestamptz not null default now() + interval '48 hours',
  primary key (user_id, plan)
);
alter table public.reservas_fundador enable row level security; -- sin políticas: solo la usa el servidor
revoke all on public.reservas_fundador from anon, authenticated;
grant select, insert, update on public.reservas_fundador to service_role;

-- lugares tomados = personas distintas con cupo vendido, reserva sin vencer o membresía fundadora.
-- un cupo vendido no vuelve a la venta: son los primeros 100 / 50 miembros.
create or replace function public.cupos_tomados(p_plan text, p_excluir uuid default null) returns integer
language sql volatile security definer set search_path = public as $$
  select count(*)::int from (
    select r.user_id from public.reservas_fundador r
     where r.plan = p_plan and (r.estado = 'confirmada' or (r.estado = 'reservada' and r.expira_at > now()))
    union
    select m.user_id from public.membresias m
     where m.plan = p_plan and m.fundador and m.estado in ('activa', 'cancelada', 'pago_rechazado')
  ) t where p_excluir is null or t.user_id <> p_excluir;
$$;

-- reserva: el candado por plan atiende los pedidos simultáneos de a uno
create or replace function public.reservar_cupo_fundador(p_user uuid, p_plan text) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare total int;
begin
  if p_plan is null or p_plan not in ('insider', 'icon') then return false; end if;
  perform pg_advisory_xact_lock(hashtext('cupo_fundador:' || p_plan));
  if exists (select 1 from public.reservas_fundador where user_id = p_user and plan = p_plan and estado = 'confirmada') then return true; end if;
  select cupos_fundador into total from public.planes where id = p_plan;
  if public.cupos_tomados(p_plan, p_user) >= coalesce(total, 0) then return false; end if;
  insert into public.reservas_fundador (user_id, plan) values (p_user, p_plan)
  on conflict (user_id, plan) do update set estado = 'reservada', mp_preapproval_id = null, creada_at = now(), expira_at = now() + interval '48 hours';
  return true;
end; $$;

-- pago confirmado: vuelve a contar con el mismo candado. si no hay lugar, no es fundador
create or replace function public.confirmar_cupo_fundador(p_user uuid, p_plan text) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare total int;
begin
  if p_plan is null or p_plan not in ('insider', 'icon') then return false; end if;
  perform pg_advisory_xact_lock(hashtext('cupo_fundador:' || p_plan));
  if exists (select 1 from public.reservas_fundador where user_id = p_user and plan = p_plan and estado = 'confirmada') then return true; end if;
  select cupos_fundador into total from public.planes where id = p_plan;
  if public.cupos_tomados(p_plan, p_user) >= coalesce(total, 0) then
    update public.reservas_fundador set estado = 'liberada' where user_id = p_user and plan = p_plan;
    return false;
  end if;
  insert into public.reservas_fundador (user_id, plan, estado) values (p_user, p_plan, 'confirmada')
  on conflict (user_id, plan) do update set estado = 'confirmada';
  return true;
end; $$;

create or replace function public.liberar_cupo_fundador(p_user uuid, p_plan text) returns void
language sql volatile security definer set search_path = public as $$
  update public.reservas_fundador set estado = 'liberada' where user_id = p_user and plan = p_plan and estado = 'reservada';
$$;

-- contador público (cupos_fundadores() queda como está)
create or replace function public.cupos_fundadores_detalle() returns table(plan text, cupos integer, tomados integer)
language sql volatile security definer set search_path = public as $$
  select p.id, p.cupos_fundador, public.cupos_tomados(p.id) from public.planes p where p.id in ('insider', 'icon');
$$;

revoke all on function public.cupos_tomados(text, uuid) from public, anon, authenticated;
revoke all on function public.reservar_cupo_fundador(uuid, text) from public, anon, authenticated;
revoke all on function public.confirmar_cupo_fundador(uuid, text) from public, anon, authenticated;
revoke all on function public.liberar_cupo_fundador(uuid, text) from public, anon, authenticated;
grant execute on function public.cupos_tomados(text, uuid) to service_role;
grant execute on function public.reservar_cupo_fundador(uuid, text) to service_role;
grant execute on function public.confirmar_cupo_fundador(uuid, text) to service_role;
grant execute on function public.liberar_cupo_fundador(uuid, text) to service_role;
grant execute on function public.cupos_fundadores_detalle() to anon, authenticated;

-- traba final: ninguna vía (pago, panel admin) puede dejar una membresía fundadora sin cupo
create or replace function public.controlar_fundador() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.fundador and new.plan in ('insider', 'icon') and new.estado in ('activa', 'cancelada', 'pago_rechazado')
     and not public.confirmar_cupo_fundador(new.user_id, new.plan) then
    raise exception 'no quedan cupos fundadores para %', new.plan;
  end if;
  return new;
end; $$;
revoke all on function public.controlar_fundador() from public, anon, authenticated;
do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'membresias_controlar_fundador') then
    create trigger membresias_controlar_fundador before insert or update on public.membresias for each row execute function public.controlar_fundador();
  end if;
end $$;

-- ============ 2) acceso: una cancelada sin fecha de fin ya no da acceso ilimitado ============
create or replace function public.nivel_usuario() returns integer
language sql stable security definer set search_path = public as $$
  select case
    when auth.uid() is null then 0
    else greatest(1, coalesce((
      select p.nivel from public.membresias m join public.planes p on p.id = m.plan
      where m.user_id = auth.uid()
        and ((m.estado = 'activa' and (m.renovacion_at is null or m.renovacion_at > now()))
          or (m.estado = 'cancelada' and m.renovacion_at is not null and m.renovacion_at > now()))
    ), 1))
  end;
$$;

-- ============ 3) descargas: cada archivo va en exclusivo/<slug del contenido>/ y se baja solo con el nivel de ese contenido ============
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'exclusivo: según el contenido') then
    create policy "exclusivo: según el contenido" on storage.objects for select
      using (bucket_id = 'exclusivo' and exists (
        select 1 from public.contenidos c
        where c.slug = (storage.foldername(name))[1] and c.publicado
          and public.nivel_usuario() >= greatest(1, public.nivel_requerido(c))));
  end if;
end $$;

-- ============ 4) imágenes, créditos y revisión editorial según el tipo de contenido ============
create or replace function public.validar_contenido() returns trigger
language plpgsql security definer set search_path = public, auth as $$
declare
  breve boolean := new.tipo = 'nota_breve';
  quien text := coalesce((select email from auth.users where id = auth.uid()), 'sistema');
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
  new.estado_visual := case when hay_img then 'con_imagen' when breve then 'sin_imagen_nota_breve' else 'pendiente' end;

  if breve and new.nivel_acceso in ('insider', 'icon') then
    raise exception 'el contenido exclusivo del members club no puede ser una nota breve: necesita imagen y atribución completa';
  end if;
  if not new.publicado then return new; end if;

  -- notas breves («brief update»): fuentes verificables obligatorias, imagen opcional
  if breve then
    if jsonb_typeof(new.fuentes) is distinct from 'array' or jsonb_array_length(new.fuentes) = 0 then
      raise exception 'una nota breve necesita al menos una fuente con enlace a la información original';
    end if;
    for f in select * from jsonb_array_elements(new.fuentes) loop
      if coalesce(f->>'url', '') !~ '^https?://' or btrim(coalesce(f->>'nombre', f->>'name', '')) = '' then
        raise exception 'cada fuente necesita nombre y enlace (http o https)';
      end if;
    end loop;
    if not new.fuentes_verificadas then raise exception 'falta marcar que las fuentes fueron verificadas'; end if;
  end if;

  -- artículos editoriales, fashion archive, beauty finder, designer spotlight, shopping guide y club (o una nota breve que sume imagen)
  if not breve or hay_img then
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
end; $$;

create or replace function public.validar_galeria() returns trigger
language plpgsql set search_path = public as $$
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

do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'contenidos_validar') then
    create trigger contenidos_validar before insert or update on public.contenidos for each row execute function public.validar_contenido();
  end if;
  if not exists (select 1 from pg_trigger where tgname = 'cuerpo_validar_galeria') then
    create trigger cuerpo_validar_galeria before insert or update on public.contenidos_cuerpo for each row execute function public.validar_galeria();
  end if;
end $$;

commit;
