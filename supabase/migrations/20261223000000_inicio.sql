-- Empresas, miembros, datos de trabajo y permisos.
create table public.empresas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 2 and 120),
  web text check (char_length(web) <= 200),
  creada timestamptz not null default now(),
  prueba_hasta timestamptz not null default now() + interval '5 days',
  estado text not null default 'prueba',
  periodo_fin timestamptz,
  cancela boolean not null default false,
  stripe_cliente text unique,
  stripe_sub text unique,
  invitacion uuid not null default gen_random_uuid()
);
create table public.miembros (
  user_id uuid primary key references auth.users (id) on delete cascade,
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  rol text not null default 'miembro' check (rol in ('propietario', 'miembro')),
  alta timestamptz not null default now()
);
create index miembros_empresa on public.miembros (empresa_id);
create table public.docs (
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  col text not null check (col in ('seguimiento', 'fichas', 'manuales', 'config', 'solicitudes')),
  id text not null check (char_length(id) between 1 and 200),
  data jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 200000),
  act timestamptz not null default now(),
  primary key (empresa_id, col, id)
);
alter table public.empresas enable row level security;
alter table public.miembros enable row level security;
alter table public.docs enable row level security;
revoke all on public.empresas, public.miembros, public.docs from anon, authenticated;

create function public.mi_empresa() returns uuid language sql stable security definer set search_path = '' as
$$ select empresa_id from public.miembros where user_id = (select auth.uid()) $$;
create function public.con_acceso() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.empresas e where e.id = public.mi_empresa() and (e.prueba_hasta > now() or e.estado in ('active', 'trialing', 'past_due'))) $$;

-- La prueba y la suscripción solo las cambia el servidor: aquí no hay permiso de escritura.
grant select (id, nombre, web, creada, prueba_hasta, estado, periodo_fin, cancela) on public.empresas to authenticated;
grant select on public.miembros to authenticated;
grant select, insert, update, delete on public.docs to authenticated;
grant select, insert, update, delete on public.empresas, public.miembros, public.docs to service_role;
create policy "ver mi empresa" on public.empresas for select to authenticated using (id = (select public.mi_empresa()));
create policy "ver mi equipo" on public.miembros for select to authenticated using (empresa_id = (select public.mi_empresa()));
create policy "trabajar con mis datos" on public.docs for all to authenticated
  using (empresa_id = (select public.mi_empresa()) and (select public.con_acceso()))
  with check (empresa_id = (select public.mi_empresa()) and (select public.con_acceso()));

create function public.crear_empresa(p_nombre text, p_web text, p_criterios jsonb) returns uuid language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); e uuid;
begin
  if u is null then raise exception 'sin sesión' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtext(u::text));
  select empresa_id into e from public.miembros where user_id = u;
  if e is not null then return e; end if;
  insert into public.empresas (nombre, web) values (trim(p_nombre), nullif(trim(p_web), '')) returning id into e;
  insert into public.miembros (user_id, empresa_id, rol) values (u, e, 'propietario');
  insert into public.docs (empresa_id, col, id, data) values (e, 'config', 'criterios', coalesce(p_criterios, '{}'::jsonb));
  return e;
end $$;
create function public.codigo_invitacion() returns uuid language sql stable security definer set search_path = '' as
$$ select e.invitacion from public.empresas e join public.miembros m on m.empresa_id = e.id where m.user_id = (select auth.uid()) and m.rol = 'propietario' $$;
create function public.unirse(p_codigo uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); e uuid;
begin
  if u is null then raise exception 'sin sesión' using errcode = '42501'; end if;
  if exists (select 1 from public.miembros where user_id = u) then raise exception 'Ya perteneces a una empresa'; end if;
  select id into e from public.empresas where invitacion = p_codigo for update;
  if e is null then raise exception 'La invitación no es válida'; end if;
  if (select count(*) from public.miembros where empresa_id = e) >= 10 then raise exception 'El equipo está completo'; end if;
  insert into public.miembros (user_id, empresa_id) values (u, e);
  return e;
end $$;
create function public.doc_mezcla(p_col text, p_id text, p_parche jsonb) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare d jsonb;
begin
  update public.docs set data = data || p_parche, act = now() where empresa_id = public.mi_empresa() and col = p_col and id = p_id returning data into d;
  if d is null then raise exception 'sin permiso o sin datos' using errcode = '42501'; end if;
  return d;
end $$;
revoke execute on all functions in schema public from public, anon;
grant execute on function public.mi_empresa(), public.con_acceso(), public.crear_empresa(text, text, jsonb), public.codigo_invitacion(), public.unirse(uuid), public.doc_mezcla(text, text, jsonb) to authenticated;

-- Las licitaciones se guardan en un almacén privado.
insert into storage.buckets (id, name, public) values ('datos', 'datos', false) on conflict (id) do nothing;
create policy "leer datos con acceso" on storage.objects for select to authenticated using (bucket_id = 'datos' and (select public.con_acceso()));
