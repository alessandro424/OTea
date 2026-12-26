-- La lista de la beta guarda también teléfono y sectores, y cada alta nueva se avisa por correo.
-- La base de datos pone el aviso en cola con el alta; la función «aviso-beta» lo envía. Si falla, el alta ya está guardada y se reintenta.

alter table public.lista_beta
  add column telefono text check (telefono ~ '^\+?[0-9]{9,15}$'),
  -- Los mismos sectores que /licitaciones/ (SECTORES, en web/portada.js). pruebas/beta.js comprueba que coinciden.
  add column sectores text[] not null default '{}' check (cardinality(sectores) <= 12 and sectores <@ array['obras-y-mantenimiento', 'limpieza-y-medio-ambiente', 'salud', 'educacion-y-servicios-sociales',
    'alimentacion-y-hosteleria', 'transporte-y-vehiculos', 'ingenieria-y-consultoria', 'tecnologia', 'comunicacion-cultura-y-deporte', 'seguridad-y-emergencias', 'suministros', 'seguros-finanzas-e-inmuebles']);

-- ---------- cola de avisos ----------
-- «proximo» se adelanta al tomar el aviso: si el envío se corta a medias, se reintenta solo.
create table public.avisos_beta (
  correo text primary key references public.lista_beta (correo) on delete cascade on update cascade,
  creado timestamptz not null default now(),
  intentos int not null default 0,
  proximo timestamptz not null default now(),
  tomado timestamptz,
  enviado timestamptz,
  fallo text
);
create index avisos_beta_pendientes on public.avisos_beta (proximo) where enviado is null;
create index avisos_beta_tomados on public.avisos_beta (tomado);
-- Dirección de la función y clave con la que reconoce a la base de datos.
create table public.avisador_beta (unica boolean primary key default true check (unica), url text not null, clave text not null);
insert into public.avisador_beta (url, clave) values ('https://inqhkjplqgwwbrfipcqv.supabase.co/functions/v1/aviso-beta', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''));

alter table public.avisos_beta enable row level security;
alter table public.avisador_beta enable row level security;
revoke all on public.avisos_beta, public.avisador_beta from anon, authenticated;

-- pg_net espera a que se confirme el alta y no la retrasa. Se le da tiempo a que el servidor de correo conteste.
create function public.avisa_beta() returns void language plpgsql security definer set search_path = '' as $$
declare a public.avisador_beta;
begin
  select * into a from public.avisador_beta;
  perform net.http_post(url => a.url, body => '{}'::jsonb, headers => jsonb_build_object('Content-Type', 'application/json', 'x-adjudio-aviso', a.clave), timeout_milliseconds => 25000);
end $$;
create function public.aviso_beta_valido(p_clave text) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.avisador_beta where clave = p_clave) $$;

-- Entrega lo pendiente para mandarlo en un solo correo. Como mucho 10 correos por hora y 40 al día: si hay más altas, van juntas en el siguiente.
create function public.toma_avisos_beta() returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  perform pg_advisory_xact_lock(hashtext('avisos_beta'));
  if (select count(distinct tomado) from public.avisos_beta where tomado > now() - interval '1 hour') >= 10
    or (select count(distinct tomado) from public.avisos_beta where tomado > now() - interval '1 day') >= 40 then return '[]'::jsonb; end if;
  with t as (
    update public.avisos_beta a set tomado = now(), intentos = a.intentos + 1, fallo = 'El envío no llegó a terminar.',
      proximo = now() + case a.intentos when 0 then interval '5 minutes' when 1 then interval '30 minutes' when 2 then interval '2 hours' else interval '12 hours' end
    where a.correo in (select correo from public.avisos_beta where enviado is null and proximo <= now() order by creado, correo limit 100)
    returning a.correo)
  select coalesce(jsonb_agg(jsonb_build_object('correo', l.correo, 'telefono', l.telefono, 'sectores', l.sectores, 'alta', l.alta) order by l.alta, l.correo), '[]'::jsonb) into r
    from t join public.lista_beta l on l.correo = t.correo;
  return r;
end $$;
-- Sin «p_fallo», enviado. Con él, queda apuntado el motivo y se reintenta cuando toque.
create function public.cierra_avisos_beta(p_correos text[], p_fallo text default null) returns void language sql security definer set search_path = '' as
$$ update public.avisos_beta set enviado = case when p_fallo is null then now() end, fallo = left(p_fallo, 300) where correo = any (p_correos) and enviado is null $$;

-- ---------- alta ----------
-- Sustituye a la de tres datos. Los nuevos son opcionales: la web publicada antes sigue funcionando igual.
drop function public.apuntarse_beta(text, text, text);
create function public.apuntarse_beta(p_correo text, p_actividad text default null, p_zona text default null, p_telefono text default null, p_sectores text[] default null) returns void language plpgsql security definer set search_path = '' as $$
declare t text := nullif(regexp_replace(left(p_telefono, 40), '[\s().-]', '', 'g'), '');
begin
  -- Freno a los envíos automáticos.
  if (select count(*) from public.lista_beta where alta > now() - interval '1 hour') >= 300 then raise exception 'demasiadas altas' using errcode = 'P0429'; end if;
  -- Se comprueba todo antes de mirar si el correo ya estaba: la respuesta es la misma en los dos casos.
  t := regexp_replace(t, '^00', '+');
  if t !~ '^\+?[0-9]{9,15}$' then raise exception 'teléfono no válido' using errcode = 'P0422'; end if;
  if cardinality(p_sectores) > 12 then raise exception 'demasiados sectores' using errcode = '22023'; end if;
  insert into public.lista_beta (correo, actividad, zona, telefono, sectores)
    values (lower(trim(p_correo)), nullif(left(trim(p_actividad), 80), ''), nullif(left(trim(p_zona), 40), ''), t, array(select distinct s from unnest(p_sectores) s order by s)) on conflict (correo) do nothing;
  if not found then return; end if;
  insert into public.avisos_beta (correo) values (lower(trim(p_correo)));
  -- Un fallo al avisar no puede impedir el alta: el aviso se queda en la cola.
  begin perform public.avisa_beta(); exception when others then raise warning 'aviso-beta: %', sqlerrm; end;
end $$;

-- Cada 5 minutos, solo si hay algo que enviar.
create function public.repasa_avisos_beta() returns void language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.avisos_beta where enviado is null and proximo <= now()) then perform public.avisa_beta(); end if;
end $$;

revoke execute on function public.apuntarse_beta(text, text, text, text, text[]), public.avisa_beta(), public.aviso_beta_valido(text), public.toma_avisos_beta(), public.cierra_avisos_beta(text[], text), public.repasa_avisos_beta() from public, anon, authenticated;
grant execute on function public.apuntarse_beta(text, text, text, text, text[]) to anon, authenticated;
grant execute on function public.aviso_beta_valido(text), public.toma_avisos_beta(), public.cierra_avisos_beta(text[], text) to service_role;

create extension if not exists pg_net;
create extension if not exists pg_cron;
select cron.schedule('beta-avisos', '*/5 * * * *', 'select public.repasa_avisos_beta()');
notify pgrst, 'reload schema';
