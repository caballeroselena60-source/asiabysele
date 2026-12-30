-- 04 · progreso de lectura (insider guides y the asian edit). APLICADA el 29/12/2026 con autorización de selena.
-- agrega una tabla nueva. no toca ninguna tabla, dato ni permiso existente.
-- guarda, por persona y por contenido, los pasos marcados y dónde quedó. cada persona ve y escribe solo lo suyo,
-- y solo puede escribir sobre un contenido cuyo texto puede leer con su plan. se borra junto con la cuenta o el contenido.
create table public.progreso (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  contenido_id uuid not null references public.contenidos(id) on delete cascade,
  datos jsonb not null default '{}' check (jsonb_typeof(datos) = 'object' and octet_length(datos::text) <= 20000),
  actualizado_at timestamptz not null default now(),
  primary key (user_id, contenido_id)
);
create index progreso_contenido on public.progreso (contenido_id);
alter table public.progreso enable row level security;
revoke all on public.progreso from anon, authenticated;
grant select, insert, update, delete on public.progreso to authenticated;
create policy "progreso: leo el mío" on public.progreso for select to authenticated using (user_id = (select auth.uid()));
create policy "progreso: borro el mío" on public.progreso for delete to authenticated using (user_id = (select auth.uid()));
create policy "progreso: empiezo lo que puedo leer" on public.progreso for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (select 1 from public.contenidos_cuerpo b where b.contenido_id = progreso.contenido_id));
create policy "progreso: sigo lo que puedo leer" on public.progreso for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and exists (select 1 from public.contenidos_cuerpo b where b.contenido_id = progreso.contenido_id));
