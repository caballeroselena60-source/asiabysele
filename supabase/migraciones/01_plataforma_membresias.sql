-- =====================================================================
-- Asia by Selena · Etapa 1 · plataforma de membresías (Members Club)
-- Solo agrega tablas, funciones y reglas nuevas: no toca perfiles,
-- suscripciones (newsletter) ni quiz_resultados.
-- La protección del contenido exclusivo vive acá (RLS), no en la web.
-- =====================================================================

-- ---------- administradores ----------
create table if not exists public.admins (
  email text primary key check (email = lower(email)),
  creado_at timestamptz not null default now()
);
alter table public.admins enable row level security;
insert into public.admins (email) values ('asiabysele@gmail.com') on conflict do nothing;

-- es admin solo si el mail de la sesión está en la lista Y está verificado en auth
create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = public, auth as $$
  select exists (
    select 1 from auth.users u join public.admins a on a.email = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null
  );
$$;

create policy "admins: solo admin" on public.admins for select to authenticated using (public.es_admin());

-- ---------- planes y configuración (precios editables desde el panel) ----------
create table if not exists public.planes (
  id text primary key check (id in ('visitor','insider','icon')),
  nombre text not null,
  nivel int not null unique check (nivel between 1 and 3),
  precio_mensual int not null default 0 check (precio_mensual >= 0),
  precio_anual int not null default 0 check (precio_anual >= 0),
  precio_fundador_mensual int check (precio_fundador_mensual is null or precio_fundador_mensual >= 0),
  cupos_fundador int not null default 0 check (cupos_fundador >= 0),
  beneficios jsonb not null default '[]'::jsonb,
  lema text,
  activo boolean not null default true,
  actualizado_at timestamptz not null default now()
);
alter table public.planes enable row level security;
create policy "planes: lectura pública" on public.planes for select to anon, authenticated using (true);
create policy "planes: admin edita" on public.planes for update to authenticated using (public.es_admin()) with check (public.es_admin());

insert into public.planes (id, nombre, nivel, precio_mensual, precio_anual, precio_fundador_mensual, cupos_fundador, lema, beneficios) values
('visitor','Visitor',1,0,0,null,0,'el primer paso al club', '["registro gratuito","perfil personal","artículos y noticias públicas","calendario general de eventos y lanzamientos","quizzes básicos","guardar artículos y contenidos favoritos","newsletter","participación en votaciones públicas"]'),
('insider','Insider',2,4990,49900,3490,100,'para quien quiere ir más profundo', '["todo lo de visitor","the asian edit, revista digital exclusiva","idol closet completo","moodboards descargables","beauty library","guías exclusivas de moda, skincare y tendencias","calendario personalizado","acceso anticipado a publicaciones","contenido editorial exclusivo"]'),
('icon','Icon',3,8990,89900,6490,50,'la experiencia completa', '["todo lo de insider","exposiciones digitales exclusivas","colecciones especiales descargables","experiencias interactivas vip","acceso anticipado a proyectos y eventos","contenido premium especial","experiencias exclusivas de la comunidad"]')
on conflict (id) do nothing;

create table if not exists public.config (
  clave text primary key,
  valor jsonb not null,
  actualizado_at timestamptz not null default now()
);
alter table public.config enable row level security;
create policy "config: lectura pública" on public.config for select to anon, authenticated using (true);
create policy "config: admin escribe" on public.config for all to authenticated using (public.es_admin()) with check (public.es_admin());
insert into public.config (clave, valor) values
  ('promo_fundadores', '{"activa": true}'),
  ('login_google', '{"activo": false}')
on conflict do nothing;

-- ---------- membresías (solo las escribe el servidor o la admin) ----------
create table if not exists public.membresias (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan text not null references public.planes(id),
  periodo text not null default 'mensual' check (periodo in ('mensual','anual')),
  estado text not null default 'pendiente' check (estado in ('pendiente','activa','pago_rechazado','cancelada','vencida')),
  precio_ars int not null default 0,
  fundador boolean not null default false,
  inicio_at timestamptz,
  renovacion_at timestamptz,
  cancelada_at timestamptz,
  mp_preapproval_id text unique,
  origen text not null default 'mercadopago' check (origen in ('mercadopago','admin')),
  creado_at timestamptz not null default now(),
  actualizado_at timestamptz not null default now()
);
alter table public.membresias enable row level security;
create policy "membresias: veo la mía" on public.membresias for select to authenticated using (user_id = (select auth.uid()) or public.es_admin());
-- sin políticas de insert/update para usuarios: nadie puede darse un plan desde el navegador

-- nivel de la persona que consulta: 0 sin sesión, 1 registrada, 2 insider, 3 icon
-- una membresía cancelada mantiene el acceso hasta la fecha de renovación ya pagada
create or replace function public.nivel_usuario() returns int
language sql stable security definer set search_path = public as $$
  select case
    when auth.uid() is null then 0
    else greatest(1, coalesce((
      select p.nivel from public.membresias m join public.planes p on p.id = m.plan
      where m.user_id = auth.uid()
        and m.estado in ('activa','cancelada')
        and (m.renovacion_at is null or m.renovacion_at > now())
    ), 1))
  end;
$$;

create or replace function public.nivel_de(acceso text) returns int
language sql immutable as $$
  select case acceso when 'public' then 0 when 'visitor' then 1 when 'insider' then 2 when 'icon' then 3 else 99 end;
$$;

-- ---------- pagos (historial; los escribe el webhook) ----------
create table if not exists public.pagos (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  mp_id text unique,
  tipo text not null default 'pago',
  plan text references public.planes(id),
  periodo text,
  monto numeric(12,2),
  moneda text default 'ARS',
  estado text not null,
  detalle jsonb,
  creado_at timestamptz not null default now()
);
alter table public.pagos enable row level security;
create policy "pagos: veo los míos" on public.pagos for select to authenticated using (user_id = (select auth.uid()) or public.es_admin());

-- eventos recibidos de mercado pago (auditoría; solo servidor)
create table if not exists public.webhook_eventos (
  id bigint generated always as identity primary key,
  recibido_at timestamptz not null default now(),
  tipo text, recurso_id text, firma_ok boolean, procesado boolean default false, error text, cuerpo jsonb
);
alter table public.webhook_eventos enable row level security;
create policy "webhook: solo admin lee" on public.webhook_eventos for select to authenticated using (public.es_admin());

-- ---------- contenido (CMS) con nivel de acceso ----------
create table if not exists public.contenidos (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 90),
  tipo text not null default 'articulo' check (tipo in ('articulo','edicion','guia','moodboard','idol_closet','beauty_library','exposicion','coleccion','novedad')),
  seccion text not null default 'editorial',
  pais text check (pais is null or pais in ('kr','jp','cn','ar')),
  titulo text not null check (char_length(titulo) between 1 and 160),
  bajada text check (bajada is null or char_length(bajada) <= 400),
  vista_previa text check (vista_previa is null or char_length(vista_previa) <= 1200),
  portada_url text,
  portada_credito text,
  nivel_acceso text not null default 'public' check (nivel_acceso in ('public','visitor','insider','icon')),
  anticipado_hasta timestamptz,          -- antes de esta fecha solo lo ven insider+ (acceso anticipado)
  fuentes jsonb not null default '[]'::jsonb,
  publicado boolean not null default false,
  publicado_at timestamptz,
  creado_at timestamptz not null default now(),
  actualizado_at timestamptz not null default now()
);
alter table public.contenidos enable row level security;
-- la ficha (título, bajada, vista previa) es pública para mostrar el adelanto; el cuerpo no
create policy "contenidos: fichas publicadas" on public.contenidos for select to anon, authenticated using (publicado or public.es_admin());
create policy "contenidos: admin crea" on public.contenidos for insert to authenticated with check (public.es_admin());
create policy "contenidos: admin edita" on public.contenidos for update to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "contenidos: admin borra" on public.contenidos for delete to authenticated using (public.es_admin());

create or replace function public.nivel_requerido(c public.contenidos) returns int
language sql stable as $$
  select greatest(public.nivel_de(c.nivel_acceso), case when c.anticipado_hasta is not null and c.anticipado_hasta > now() then 2 else 0 end);
$$;

create table if not exists public.contenidos_cuerpo (
  contenido_id uuid primary key references public.contenidos(id) on delete cascade,
  cuerpo text not null default '',
  galeria jsonb not null default '[]'::jsonb,
  descargas jsonb not null default '[]'::jsonb,
  actualizado_at timestamptz not null default now()
);
alter table public.contenidos_cuerpo enable row level security;
-- el texto completo solo sale de la base si tu nivel alcanza (o sos admin)
create policy "cuerpo: según membresía" on public.contenidos_cuerpo for select to anon, authenticated using (
  public.es_admin() or exists (
    select 1 from public.contenidos c
    where c.id = contenido_id and c.publicado and public.nivel_usuario() >= public.nivel_requerido(c)
  )
);
create policy "cuerpo: admin crea" on public.contenidos_cuerpo for insert to authenticated with check (public.es_admin());
create policy "cuerpo: admin edita" on public.contenidos_cuerpo for update to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "cuerpo: admin borra" on public.contenidos_cuerpo for delete to authenticated using (public.es_admin());

-- ---------- novedades para suscriptores ----------
create table if not exists public.novedades_miembros (
  id bigint generated always as identity primary key,
  titulo text not null check (char_length(titulo) between 1 and 160),
  cuerpo text not null default '',
  nivel_minimo text not null default 'visitor' check (nivel_minimo in ('visitor','insider','icon')),
  publicado_at timestamptz not null default now()
);
alter table public.novedades_miembros enable row level security;
create policy "novedades: según nivel" on public.novedades_miembros for select to authenticated using (public.es_admin() or public.nivel_usuario() >= public.nivel_de(nivel_minimo));
create policy "novedades: admin escribe" on public.novedades_miembros for all to authenticated using (public.es_admin()) with check (public.es_admin());

-- ---------- perfil extendido, favoritos, colecciones e historial ----------
create table if not exists public.perfil_miembro (
  user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  usuario text unique check (usuario is null or usuario ~ '^[a-z0-9_.]{3,30}$'),
  avatar_url text,
  paises text[] not null default '{}',
  intereses text[] not null default '{}',
  notificaciones jsonb not null default '{"novedades": true, "lanzamientos": true, "comunidad": false}'::jsonb,
  sonido boolean not null default false,
  actualizado_at timestamptz not null default now()
);
alter table public.perfil_miembro enable row level security;
create policy "perfil_miembro: el mío" on public.perfil_miembro for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table if not exists public.colecciones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  nombre text not null check (char_length(nombre) between 1 and 60),
  portada_url text,
  creado_at timestamptz not null default now()
);
alter table public.colecciones enable row level security;
create policy "colecciones: las mías" on public.colecciones for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table if not exists public.favoritos (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  tipo text not null check (tipo in ('articulo','idol','marca','disenador','producto','outfit','moodboard','exposicion','evento','contenido')),
  clave text not null check (char_length(clave) between 1 and 200),
  titulo text not null check (char_length(titulo) between 1 and 200),
  url text check (url is null or char_length(url) <= 500),
  fecha_evento date,
  coleccion_id uuid references public.colecciones(id) on delete set null,
  creado_at timestamptz not null default now(),
  unique (user_id, tipo, clave)
);
alter table public.favoritos enable row level security;
create policy "favoritos: veo los míos" on public.favoritos for select to authenticated using (user_id = (select auth.uid()));
create policy "favoritos: borro los míos" on public.favoritos for delete to authenticated using (user_id = (select auth.uid()));
create policy "favoritos: actualizo los míos" on public.favoritos for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
-- guardar es gratis; armar el calendario personalizado (tipo evento) es beneficio insider
create policy "favoritos: guardo" on public.favoritos for insert to authenticated with check (
  user_id = (select auth.uid()) and (tipo <> 'evento' or public.nivel_usuario() >= 2)
);

create table if not exists public.historial_lectura (
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  clave text not null check (char_length(clave) between 1 and 200),
  titulo text not null check (char_length(titulo) between 1 and 200),
  url text,
  visto_at timestamptz not null default now(),
  primary key (user_id, clave)
);
alter table public.historial_lectura enable row level security;
create policy "historial: el mío" on public.historial_lectura for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------- funciones públicas y de administración ----------
-- cupos de fundadores: solo cuenta membresías fundadoras confirmadas (activas o con período pago vigente)
create or replace function public.cupos_fundadores()
returns table (plan text, cupos int, confirmados int)
language sql stable security definer set search_path = public as $$
  select p.id, p.cupos_fundador,
    (select count(*)::int from public.membresias m where m.plan = p.id and m.fundador and m.estado in ('activa','cancelada') and (m.renovacion_at is null or m.renovacion_at > now()))
  from public.planes p where p.id in ('insider','icon');
$$;

create or replace function public.admin_resumen() returns jsonb
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.es_admin() then raise exception 'no autorizado'; end if;
  return jsonb_build_object(
    'usuarios', (select count(*) from auth.users),
    'usuarios_30d', (select count(*) from auth.users where last_sign_in_at > now() - interval '30 days'),
    'por_plan', (select coalesce(jsonb_object_agg(plan, n), '{}') from (select m.plan, count(*) n from public.membresias m where m.estado in ('activa','cancelada') and (m.renovacion_at is null or m.renovacion_at > now()) group by m.plan) x),
    'por_estado', (select coalesce(jsonb_object_agg(estado, n), '{}') from (select estado, count(*) n from public.membresias group by estado) y),
    'ingresos_confirmados', (select coalesce(sum(monto), 0) from public.pagos where estado in ('approved','authorized','processed')),
    'pagos_confirmados', (select count(*) from public.pagos where estado in ('approved','authorized','processed')),
    'newsletter', (select count(*) from public.suscripciones where activa),
    'contenidos', (select count(*) from public.contenidos),
    'quizzes', (select count(*) from public.quiz_resultados)
  );
end; $$;

create or replace function public.admin_miembros()
returns table (user_id uuid, email text, nombre text, alta_at timestamptz, verificado boolean, plan text, estado text, periodo text, fundador boolean, renovacion_at timestamptz, origen text)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.es_admin() then raise exception 'no autorizado'; end if;
  return query
    select u.id, u.email::text, trim(coalesce(p.nombre,'') || ' ' || coalesce(p.apellido,'')), u.created_at, u.email_confirmed_at is not null,
           coalesce(m.plan, 'visitor'), coalesce(m.estado, 'activa'), m.periodo, coalesce(m.fundador, false), m.renovacion_at, m.origen
    from auth.users u left join public.perfiles p on p.id = u.id left join public.membresias m on m.user_id = u.id
    order by u.created_at desc;
end; $$;

-- la admin puede asignar o corregir una membresía a mano (ej.: miembros fundadores, cortesías).
-- sin borrar filas: "visitor" se guarda como un plan más (así queda el historial).
create or replace function public.admin_set_membresia(p_user uuid, p_plan text, p_estado text, p_fundador boolean, p_renovacion timestamptz)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.es_admin() then raise exception 'no autorizado'; end if;
  if p_plan not in ('visitor','insider','icon') then raise exception 'plan inválido'; end if;
  if p_estado not in ('pendiente','activa','pago_rechazado','cancelada','vencida') then raise exception 'estado inválido'; end if;
  insert into public.membresias (user_id, plan, estado, fundador, renovacion_at, origen, inicio_at)
  values (p_user, p_plan, p_estado, coalesce(p_fundador,false) and p_plan <> 'visitor', p_renovacion, 'admin', now())
  on conflict (user_id) do update set plan = excluded.plan, estado = excluded.estado, fundador = excluded.fundador,
    renovacion_at = excluded.renovacion_at, origen = 'admin', actualizado_at = now();
end; $$;

-- borrar mi cuenta: NO es una función sql. lo hace la edge function supabase/functions/cuenta-borrar
-- (pide escribir BORRAR, no deja si hay una suscripción paga activa, borra newsletter y foto, y después la cuenta;
-- el resto cae en cascada y los pagos quedan sin vínculo a la persona).

revoke all on function public.admin_resumen() from public, anon;
revoke all on function public.admin_miembros() from public, anon;
revoke all on function public.admin_set_membresia(uuid, text, text, boolean, timestamptz) from public, anon;
grant execute on function public.admin_resumen() to authenticated;
grant execute on function public.admin_miembros() to authenticated;
grant execute on function public.admin_set_membresia(uuid, text, text, boolean, timestamptz) to authenticated;
grant execute on function public.cupos_fundadores() to anon, authenticated;
grant execute on function public.nivel_usuario() to anon, authenticated;

-- ---------- archivos: avatares (públicos, cada quien en su carpeta) y exclusivos (privados por nivel) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatares', 'avatares', true, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
insert into storage.buckets (id, name, public, file_size_limit)
values ('exclusivo', 'exclusivo', false, 52428800)
on conflict (id) do nothing;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('editorial', 'editorial', true, 10485760, array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do nothing;

create policy "avatares: subo el mío" on storage.objects for insert to authenticated with check (bucket_id = 'avatares' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatares: cambio el mío" on storage.objects for update to authenticated using (bucket_id = 'avatares' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatares: borro el mío" on storage.objects for delete to authenticated using (bucket_id = 'avatares' and (storage.foldername(name))[1] = (select auth.uid())::text);
-- archivos exclusivos: carpeta insider/ para insider+, icon/ solo icon
create policy "exclusivo: según nivel" on storage.objects for select to authenticated using (
  bucket_id = 'exclusivo' and (public.es_admin()
    or ((storage.foldername(name))[1] = 'insider' and public.nivel_usuario() >= 2)
    or ((storage.foldername(name))[1] = 'icon' and public.nivel_usuario() >= 3))
);
create policy "exclusivo: admin sube" on storage.objects for insert to authenticated with check (bucket_id = 'exclusivo' and public.es_admin());
create policy "exclusivo: admin borra" on storage.objects for delete to authenticated using (bucket_id = 'exclusivo' and public.es_admin());
create policy "editorial: admin sube" on storage.objects for insert to authenticated with check (bucket_id = 'editorial' and public.es_admin());
create policy "editorial: admin borra" on storage.objects for delete to authenticated using (bucket_id = 'editorial' and public.es_admin());

-- índices útiles
create index if not exists favoritos_user_idx on public.favoritos (user_id, creado_at desc);
create index if not exists historial_user_idx on public.historial_lectura (user_id, visto_at desc);
create index if not exists pagos_user_idx on public.pagos (user_id, creado_at desc);
create index if not exists contenidos_pub_idx on public.contenidos (publicado, publicado_at desc);
