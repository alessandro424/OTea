-- Conexiones: cada empresa envía sus oportunidades a HubSpot, a Odoo o a otra plataforma (webhook), y las consulta con una clave propia.
-- La base de datos detecta los cambios de etapa y pone el envío en cola; la función «conexiones» lo entrega.
-- Quién puede qué: todo el equipo ve las conexiones y los envíos; solo quien creó la cuenta (propietario) las cambia.

create table public.conexiones (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  tipo text not null default 'webhook' check (tipo in ('webhook', 'hubspot', 'odoo')),
  nombre text not null check (char_length(nombre) between 1 and 60),
  destino text not null,
  etapas text[] not null check (cardinality(etapas) <= 7 and etapas <@ array['Nuevo', 'En estudio', 'Preparando oferta', 'Presentada', 'Ganada', 'Perdida', 'Descartada']),
  activa boolean not null default true,
  -- Solo CRM directos. «opciones» es lo que hay en el CRM ({"embudos": [{"id", "nombre", "etapas": [{"id", "nombre", "fin"}]}]}); «destinos», a qué etapa del CRM va cada una de las nuestras.
  opciones jsonb,
  embudo text,
  destinos jsonb not null default '{}',
  -- El CRM ya no nos deja entrar: los envíos esperan hasta que la persona lo arregle.
  fallo text,
  creada timestamptz not null default now(),
  check (not activa or cardinality(etapas) > 0)
);
create index conexiones_empresa on public.conexiones (empresa_id);
create unique index conexiones_directas on public.conexiones (empresa_id, tipo) where tipo <> 'webhook';
-- Direcciones, secretos, permisos y claves van aparte: nadie con sesión tiene permiso para leer esta tabla.
create table public.conexiones_privado (
  conexion_id uuid primary key references public.conexiones (id) on delete cascade,
  url text,
  secreto text,
  cuenta text,
  credenciales jsonb,
  renueva timestamptz
);
-- Qué ficha del CRM corresponde a cada oportunidad, y lo último que se le mandó: así se actualiza siempre la misma.
create table public.enlaces_crm (
  conexion_id uuid not null references public.conexiones (id) on delete cascade,
  op_id text not null,
  crm_id text not null,
  enviado jsonb not null,
  act timestamptz not null default now(),
  primary key (conexion_id, op_id)
);
-- Idas a HubSpot a medias. Solo se guarda la huella del código, vale 15 minutos y una vez, y solo para la persona que empezó.
create table public.idas_crm (
  huella text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  creada timestamptz not null default now()
);
create table public.envios (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  conexion_id uuid not null references public.conexiones (id) on delete cascade,
  op_id text not null,
  motivo text not null check (motivo in ('etapa', 'manual', 'prueba')),
  datos jsonb not null,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'enviando', 'enviado', 'fallido', 'cancelado')),
  intentos int not null default 0,
  codigo int,
  detalle text,
  creado timestamptz not null default now(),
  proximo timestamptz not null default now(),
  tomado timestamptz,
  acabado timestamptz
);
-- Como mucho un envío esperando por oportunidad y conexión: el más reciente sustituye al anterior.
create unique index envios_espera on public.envios (conexion_id, op_id) where estado = 'pendiente';
create index envios_cola on public.envios (proximo) where estado in ('pendiente', 'enviando');
create index envios_registro on public.envios (empresa_id, creado desc);
create table public.llaves_api (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 60),
  huella text not null unique,
  pista text not null,
  creada timestamptz not null default now(),
  usada timestamptz
);
create index llaves_api_empresa on public.llaves_api (empresa_id);
-- Con qué se identifica la base de datos al avisar a la función. La clave se inventa aquí y no sale nunca.
create table public.aviso_conexiones (unica boolean primary key default true check (unica), url text not null, clave text not null);
insert into public.aviso_conexiones (url, clave) values ('https://inqhkjplqgwwbrfipcqv.supabase.co/functions/v1/conexiones', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''));

alter table public.conexiones enable row level security;
alter table public.conexiones_privado enable row level security;
alter table public.enlaces_crm enable row level security;
alter table public.idas_crm enable row level security;
alter table public.envios enable row level security;
alter table public.llaves_api enable row level security;
alter table public.aviso_conexiones enable row level security;
revoke all on public.conexiones, public.conexiones_privado, public.enlaces_crm, public.idas_crm, public.envios, public.llaves_api, public.aviso_conexiones from anon, authenticated;
grant select on public.conexiones to authenticated;
grant select (id, empresa_id, conexion_id, op_id, motivo, datos, estado, intentos, codigo, detalle, creado, proximo, acabado) on public.envios to authenticated;
grant select (id, empresa_id, nombre, pista, creada, usada) on public.llaves_api to authenticated;
create policy "ver mis conexiones" on public.conexiones for select to authenticated using (empresa_id = (select public.mi_empresa()));
create policy "ver mis envíos" on public.envios for select to authenticated using (empresa_id = (select public.mi_empresa()));
create policy "ver mis claves" on public.llaves_api for select to authenticated using (empresa_id = (select public.mi_empresa()));

-- ---------- qué se envía ----------
-- Lista cerrada: lo que no está aquí (notas, comentarios, tareas, precio propio) no sale nunca.
create function public.etapa_actual(p text) returns text language sql immutable set search_path = '' as
$$ select case p when 'Vigilar' then 'Nuevo' when 'Go' then 'Preparando oferta' when 'Oferta presentada' then 'Presentada' when 'No-go' then 'Descartada' else coalesce(p, '') end $$;
create function public.datos_oportunidad(p_id text, d jsonb) returns jsonb language sql stable set search_path = '' as $$
  -- «crm» guarda lo que decía el anuncio al cambiar de etapa; el resto es la copia que se hizo al solicitarla.
  select jsonb_build_object(
    'id', p_id,
    'titulo', left(coalesce(nullif(d ->> 't', ''), 'Contrato sin título'), 500),
    'organismo', left(coalesce(d ->> 'o', ''), 300),
    'importe_sin_iva', case when jsonb_typeof(c -> 'imp') = 'number' then c -> 'imp' when jsonb_typeof(d -> 'imp') = 'number' then d -> 'imp' end,
    'fecha_limite', left(case when c ? 'lim' then c ->> 'lim' else d ->> 'lim' end, 10),
    'comunidad', left(coalesce(c ->> 'ccaa', d ->> 'ccaa'), 60),
    'etapa', public.etapa_actual(d ->> 'estado'),
    'puntuacion', case when jsonb_typeof(c -> 'pt') = 'number' then c -> 'pt' end,
    'responsable', left(coalesce(d ->> 'responsable', ''), 120),
    'enlace', case when d ->> 'url' ~* '^https?://' then left(d ->> 'url', 1000) end,
    'tipo', case when d ->> 'tipo' = 'venc' then 'renovacion' else 'licitacion' end)
  from (select case when jsonb_typeof(d -> 'crm') = 'object' then d -> 'crm' else '{}'::jsonb end) x (c)
$$;

-- ---------- cola ----------
create function public.encola_envio(p_empresa uuid, p_op text, p_motivo text, p_datos jsonb, p_conexion uuid default null) returns setof uuid language plpgsql security definer set search_path = '' as $$
declare k uuid; i uuid; cabe boolean;
begin
  for k in select c.id from public.conexiones c where c.empresa_id = p_empresa and (p_conexion is null or c.id = p_conexion)
      and (c.activa or p_motivo = 'prueba') and (p_motivo <> 'etapa' or p_datos ->> 'etapa' = any (c.etapas)) order by c.creada loop
    -- Tope por empresa, para que nadie use las conexiones para inundar otra web.
    cabe := public.gasta_ia('crm:' || p_empresa, 1000, 10000);
    insert into public.envios (empresa_id, conexion_id, op_id, motivo, datos, estado, detalle, acabado)
      values (p_empresa, k, p_op, p_motivo, p_datos, case when cabe then 'pendiente' else 'fallido' end, case when not cabe then 'Se ha llegado al límite de envíos de hoy.' end, case when not cabe then now() end)
      on conflict (conexion_id, op_id) where estado = 'pendiente'
      do update set motivo = excluded.motivo, datos = excluded.datos, intentos = 0, proximo = now(), creado = now(), codigo = null, detalle = null
      returning id into i;
    if cabe then return next i; end if;
  end loop;
end $$;
-- Avisa a la función para que entregue lo que haya en cola. pg_net espera a que se confirme el cambio.
create function public.avisa_conexiones() returns void language plpgsql security definer set search_path = '' as $$
declare a public.aviso_conexiones;
begin
  select * into a from public.aviso_conexiones;
  perform net.http_post(url => a.url, body => '{}'::jsonb, headers => jsonb_build_object('Content-Type', 'application/json', 'x-adjudio-aviso', a.clave), timeout_milliseconds => 5000);
end $$;
create function public.aviso_valido(p_clave text) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.aviso_conexiones where clave = p_clave) $$;

create function public.al_cambiar_etapa() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and public.etapa_actual(old.data ->> 'estado') = public.etapa_actual(new.data ->> 'estado') then return null; end if;
  if public.etapa_actual(new.data ->> 'estado') = '' then return null; end if;
  -- Un fallo aquí no puede impedir que se guarde el pipeline.
  begin
    if exists (select 1 from public.encola_envio(new.empresa_id, new.id, 'etapa', public.datos_oportunidad(new.id, new.data))) then perform public.avisa_conexiones(); end if;
  exception when others then raise warning 'conexiones: %', sqlerrm; end;
  return null;
end $$;
create trigger envia_etapa after insert or update of data on public.docs for each row when (new.col = 'seguimiento') execute function public.al_cambiar_etapa();

-- Reparte lo que toca enviar. Nunca hay dos envíos a la vez de la misma oportunidad a la misma conexión: así llegan en orden.
create function public.toma_envios(p_ids uuid[] default null, p_max int default 20) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  perform pg_advisory_xact_lock(hashtext('conexiones:toma'));
  -- Si la función se cortó a medias, el envío vuelve a la cola, salvo que ya haya otro más reciente esperando.
  update public.envios e set estado = 'cancelado', detalle = 'Sustituido por un cambio posterior.', acabado = now()
    where e.estado = 'enviando' and e.tomado < now() - interval '3 minutes' and exists (select 1 from public.envios x where x.conexion_id = e.conexion_id and x.op_id = e.op_id and x.estado = 'pendiente');
  update public.envios set estado = 'pendiente', proximo = now() where estado = 'enviando' and tomado < now() - interval '3 minutes';
  with t as (
    select e.id from public.envios e join public.conexiones c on c.id = e.conexion_id join public.empresas m on m.id = e.empresa_id
    where e.estado = 'pendiente' and e.proximo <= now() and (p_ids is null or e.id = any (p_ids)) and (c.activa or e.motivo = 'prueba') and c.fallo is null
      and (m.prueba_hasta > now() or m.estado in ('active', 'trialing', 'past_due'))
      and not exists (select 1 from public.envios x where x.conexion_id = e.conexion_id and x.op_id = e.op_id and x.estado = 'enviando')
    order by e.proximo limit least(greatest(p_max, 1), 50)
  ), u as (
    update public.envios e set estado = 'enviando', tomado = now(), intentos = e.intentos + 1 from t where e.id = t.id returning e.*
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', u.id, 'motivo', u.motivo, 'datos', u.datos, 'intento', u.intentos, 'nombre', c.nombre, 'url', p.url, 'secreto', p.secreto,
      'conexion', c.id, 'tipo', c.tipo, 'embudo', c.embudo, 'destino', c.destinos ->> (u.datos ->> 'etapa'), 'credenciales', p.credenciales, 'crm_id', l.crm_id, 'enviado', l.enviado)), '[]'::jsonb)
    into r from u join public.conexiones c on c.id = u.conexion_id join public.conexiones_privado p on p.conexion_id = u.conexion_id left join public.enlaces_crm l on l.conexion_id = u.conexion_id and l.op_id = u.op_id;
  return r;
end $$;
-- Apunta el resultado. Si ha fallado, lo vuelve a intentar al cabo de 1 minuto, 5, 30, 2 horas y 12 horas.
create function public.cierra_envio(p_id uuid, p_ok boolean, p_codigo int, p_detalle text, p_definitivo boolean default false) returns text language plpgsql security definer set search_path = '' as $$
declare e public.envios; q text;
begin
  select * into e from public.envios where id = p_id and estado = 'enviando' for update;
  if not found then return null; end if;
  q := case when p_ok then 'enviado'
    when exists (select 1 from public.envios x where x.conexion_id = e.conexion_id and x.op_id = e.op_id and x.estado = 'pendiente') then 'cancelado'
    when p_definitivo or e.motivo = 'prueba' or e.intentos >= 6 then 'fallido' else 'pendiente' end;
  update public.envios set estado = q, codigo = p_codigo, detalle = left(p_detalle, 300), acabado = case when q <> 'pendiente' then now() end,
    proximo = now() + (array[interval '1 minute', interval '5 minutes', interval '30 minutes', interval '2 hours', interval '12 hours'])[least(e.intentos, 5)] where id = p_id;
  return q;
end $$;

-- ---------- lo que pide la función en nombre de una persona ----------
-- «Enviar al CRM» (cualquiera del equipo) y «Enviar prueba» (solo el propietario). Devuelve los envíos creados.
create function public.pide_envio(p_user uuid, p_op text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare e uuid; d jsonb;
begin
  select m.empresa_id into e from public.miembros m join public.empresas x on x.id = m.empresa_id where m.user_id = p_user and (x.prueba_hasta > now() or x.estado in ('active', 'trialing', 'past_due'));
  if e is null then return '{"error": "Tu prueba o tu suscripción ha terminado."}'::jsonb; end if;
  select data into d from public.docs where empresa_id = e and col = 'seguimiento' and id = p_op;
  if d is null or public.etapa_actual(d ->> 'estado') = '' then return '{"error": "Esta oportunidad no está en tu pipeline."}'::jsonb; end if;
  if not exists (select 1 from public.conexiones where empresa_id = e and activa) then return '{"error": "No hay ninguna conexión en marcha."}'::jsonb; end if;
  if not exists (select 1 from public.conexiones where empresa_id = e and activa and fallo is null) then return jsonb_build_object('error', (select fallo from public.conexiones where empresa_id = e and activa order by creada limit 1)); end if;
  return jsonb_build_object('ids', (select coalesce(jsonb_agg(x), '[]'::jsonb) from public.encola_envio(e, p_op, 'manual', public.datos_oportunidad(p_op, d)) x));
end $$;
create function public.pide_prueba(p_user uuid, p_conexion uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare e uuid;
begin
  select m.empresa_id into e from public.miembros m join public.empresas x on x.id = m.empresa_id join public.conexiones c on c.empresa_id = m.empresa_id and c.id = p_conexion and c.tipo = 'webhook'
    where m.user_id = p_user and m.rol = 'propietario' and (x.prueba_hasta > now() or x.estado in ('active', 'trialing', 'past_due'));
  if e is null then return '{"error": "Solo quien creó la cuenta puede probar esta conexión."}'::jsonb; end if;
  return jsonb_build_object('ids', (select coalesce(jsonb_agg(x), '[]'::jsonb) from public.encola_envio(e, 'PRUEBA-ADJUDIO', 'prueba', jsonb_build_object(
    'id', 'PRUEBA-ADJUDIO', 'titulo', 'Prueba de Adjudio: limpieza de colegios públicos', 'organismo', 'Ayuntamiento de ejemplo', 'importe_sin_iva', 90000, 'fecha_limite', to_char(now() + interval '20 days', 'YYYY-MM-DD'),
    'comunidad', 'Andalucía', 'etapa', 'Nuevo', 'puntuacion', 82, 'responsable', 'Persona de ejemplo', 'enlace', 'https://contrataciondelestado.es/', 'tipo', 'licitacion'), p_conexion) x));
end $$;

-- ---------- configuración: solo el propietario ----------
create function public.empresa_que_administro() returns uuid language sql stable security definer set search_path = '' as
$$ select empresa_id from public.miembros where user_id = (select auth.uid()) and rol = 'propietario' $$;
create function public.crear_conexion(p_nombre text, p_url text, p_etapas text[]) returns jsonb language plpgsql security definer set search_path = '' as $$
declare e uuid := public.empresa_que_administro(); h text; i uuid; s text := 'adjs_' || replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if e is null or not public.con_acceso() then raise exception 'Solo quien creó la cuenta puede añadir conexiones.' using errcode = '42501'; end if;
  -- Primer filtro. La función vuelve a comprobar la dirección, y a qué servidor lleva, antes de cada envío.
  h := lower(substring(p_url from '^https://([A-Za-z0-9.-]+)(?::443)?(?:[/?]|$)'));
  if h is null or char_length(p_url) > 2000 or p_url ~ '[[:space:][:cntrl:]\\]' or h !~ '^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$' or h ~ '(^|\.)(localhost|local|internal|lan|home|corp|arpa|test|invalid|supabase\.co|supabase\.red)$' then
    raise exception 'La dirección no es válida. Tiene que empezar por https:// y ser pública.' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtext('conexiones:' || e));
  if (select count(*) from public.conexiones where empresa_id = e and tipo = 'webhook') >= 5 then raise exception 'Puedes tener hasta 5 conexiones. Borra una para añadir otra.' using errcode = '22023'; end if;
  insert into public.conexiones (empresa_id, nombre, destino, etapas) values (e, trim(p_nombre), h, (select array_agg(distinct x) from unnest(p_etapas) x)) returning id into i;
  insert into public.conexiones_privado (conexion_id, url, secreto) values (i, p_url, s);
  return jsonb_build_object('id', i, 'secreto', s);
end $$;
create function public.cambiar_conexion(p_id uuid, p_etapas text[] default null, p_activa boolean default null) returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_activa and exists (select 1 from public.conexiones where id = p_id and empresa_id = public.empresa_que_administro() and cardinality(coalesce(p_etapas, etapas)) = 0) then raise exception 'Elige antes a qué etapa va cada oportunidad.' using errcode = '22023'; end if;
  -- En un CRM directo las etapas salen de «destinos».
  update public.conexiones set etapas = case when tipo = 'webhook' then coalesce(p_etapas, etapas) else etapas end, activa = coalesce(p_activa, activa) where id = p_id and empresa_id = public.empresa_que_administro();
  if not found then raise exception 'Solo quien creó la cuenta puede cambiar las conexiones.' using errcode = '42501'; end if;
  -- Al pausar, lo que estaba en espera ya no se envía.
  if p_activa = false then update public.envios set estado = 'cancelado', detalle = 'La conexión se pausó antes de enviarlo.', acabado = now() where conexion_id = p_id and estado = 'pendiente'; end if;
end $$;
create function public.cambiar_secreto(p_id uuid) returns text language plpgsql security definer set search_path = '' as $$
declare s text := 'adjs_' || replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  update public.conexiones_privado p set secreto = s from public.conexiones c where c.id = p.conexion_id and c.id = p_id and c.empresa_id = public.empresa_que_administro();
  if not found then raise exception 'Solo quien creó la cuenta puede cambiar las conexiones.' using errcode = '42501'; end if;
  return s;
end $$;
create function public.borrar_conexion(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.conexiones where id = p_id and empresa_id = public.empresa_que_administro();
  if not found then raise exception 'Solo quien creó la cuenta puede borrar las conexiones.' using errcode = '42501'; end if;
end $$;

-- ---------- CRM directos ----------
-- A qué embudo y etapa del CRM va cada etapa nuestra. Guardarlo pone la conexión en marcha.
create function public.guardar_destinos(p_id uuid, p_embudo text, p_destinos jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare c public.conexiones; d jsonb;
begin
  select * into c from public.conexiones where id = p_id and tipo <> 'webhook' and empresa_id = public.empresa_que_administro() for update;
  if not found then raise exception 'Solo quien creó la cuenta puede cambiar las conexiones.' using errcode = '42501'; end if;
  select coalesce(jsonb_object_agg(key, value), '{}'::jsonb) into d from jsonb_each_text(p_destinos) where value <> '';
  if d = '{}'::jsonb then raise exception 'Elige una etapa para al menos una de las tuyas.' using errcode = '22023'; end if;
  if exists (select 1 from jsonb_each_text(d) x where not exists (select 1 from jsonb_array_elements(c.opciones -> 'embudos') b, jsonb_array_elements(b -> 'etapas') t where b ->> 'id' = p_embudo and t ->> 'id' = x.value)) then
    raise exception 'Esa etapa ya no existe en tu CRM. Pulsa «Comprobar» para traer las actuales.' using errcode = '22023'; end if;
  update public.conexiones set embudo = p_embudo, destinos = d, etapas = (select array_agg(k) from jsonb_object_keys(d) k), activa = true where id = p_id;
end $$;
-- Todo lo que sigue lo llama la función con la persona ya identificada. Solo el propietario, con acceso en vigor y con un tope al día: conectar hace que el servidor visite otra dirección.
create function public.administra_crm(p_user uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare e uuid;
begin
  select m.empresa_id into e from public.miembros m join public.empresas x on x.id = m.empresa_id where m.user_id = p_user and m.rol = 'propietario' and (x.prueba_hasta > now() or x.estado in ('active', 'trialing', 'past_due'));
  if e is null or not public.gasta_ia('conecta:' || e, 60, 600) then return null; end if;
  return e;
end $$;
create function public.abre_ida(p_user uuid, p_huella text) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if public.administra_crm(p_user) is null then return false; end if;
  delete from public.idas_crm where creada < now() - interval '15 minutes';
  insert into public.idas_crm (huella, user_id) values (p_huella, p_user); return true;
end $$;
create function public.cierra_ida(p_user uuid, p_huella text) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  delete from public.idas_crm where huella = p_huella and user_id = p_user and creada > now() - interval '15 minutes';
  return found and public.administra_crm(p_user) is not null;
end $$;
-- Crea la conexión o renueva la que hay. Si es otra cuenta del CRM, lo elegido y los enlaces de la anterior ya no valen.
create function public.guarda_crm(p_user uuid, p_tipo text, p_cuenta text, p_destino text, p_credenciales jsonb, p_opciones jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare e uuid; c public.conexiones; antes public.conexiones_privado;
begin
  select empresa_id into e from public.miembros where user_id = p_user and rol = 'propietario';
  if e is null then return null; end if;
  perform pg_advisory_xact_lock(hashtext('conexiones:' || e));
  select * into c from public.conexiones where empresa_id = e and tipo = p_tipo for update;
  if not found then
    insert into public.conexiones (empresa_id, tipo, nombre, destino, etapas, activa, opciones) values (e, p_tipo, case p_tipo when 'hubspot' then 'HubSpot' else 'Odoo' end, left(p_destino, 200), '{}', false, p_opciones) returning * into c;
    insert into public.conexiones_privado (conexion_id, cuenta, credenciales) values (c.id, p_cuenta, p_credenciales);
  else
    select * into antes from public.conexiones_privado where conexion_id = c.id for update;
    if antes.cuenta is distinct from p_cuenta then
      delete from public.enlaces_crm where conexion_id = c.id; delete from public.envios where conexion_id = c.id;
      update public.conexiones set etapas = '{}', destinos = '{}', embudo = null, activa = false where id = c.id;
    end if;
    update public.conexiones_privado set cuenta = p_cuenta, credenciales = p_credenciales, renueva = null where conexion_id = c.id;
    update public.conexiones set destino = left(p_destino, 200) where id = c.id;
    perform public.guarda_opciones(c.id, p_opciones);
  end if;
  return jsonb_build_object('id', c.id, 'antes', case when antes.cuenta <> p_cuenta then antes.credenciales end);
end $$;
-- El CRM ha vuelto a responder: se apunta lo que hay en él y sale lo que estaba esperando.
create function public.guarda_opciones(p_conexion uuid, p_opciones jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare f text;
begin
  select fallo into f from public.conexiones where id = p_conexion for update;
  update public.conexiones set opciones = p_opciones, fallo = null where id = p_conexion;
  if f is not null then update public.envios set intentos = 0, proximo = now() where conexion_id = p_conexion and estado = 'pendiente'; if found then perform public.avisa_conexiones(); end if; end if;
end $$;
create function public.lee_crm(p_user uuid, p_conexion uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('conexion', c.id, 'tipo', c.tipo, 'credenciales', p.credenciales) from public.miembros m join public.conexiones c on c.empresa_id = m.empresa_id and c.id = p_conexion and c.tipo <> 'webhook' join public.conexiones_privado p on p.conexion_id = c.id
    where m.user_id = p_user and m.rol = 'propietario'
$$;
create function public.borra_crm(p_user uuid, p_conexion uuid) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  delete from public.conexiones c using public.miembros m where c.id = p_conexion and c.tipo <> 'webhook' and m.empresa_id = c.empresa_id and m.user_id = p_user and m.rol = 'propietario'; return found;
end $$;
-- El permiso de HubSpot dura media hora. Solo uno lo renueva a la vez; los demás esperan y leen el nuevo.
create function public.credenciales_crm(p_conexion uuid) returns jsonb language sql stable security definer set search_path = '' as
$$ select credenciales from public.conexiones_privado where conexion_id = p_conexion $$;
create function public.reserva_renovacion(p_conexion uuid, p_acceso text) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update public.conexiones_privado set renueva = now() where conexion_id = p_conexion and credenciales ->> 'acceso' = p_acceso and (renueva is null or renueva < now() - interval '40 seconds'); return found;
end $$;
create function public.guarda_credenciales(p_conexion uuid, p_antes text, p_credenciales jsonb) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  -- Si entre tanto la persona ha vuelto a conectar, vale lo suyo.
  update public.conexiones_privado set credenciales = coalesce(p_credenciales, credenciales), renueva = null where conexion_id = p_conexion and credenciales ->> 'acceso' = p_antes; return found;
end $$;
-- Solo si sigue siendo la misma llave: un envío viejo no puede estropear una conexión recién arreglada.
create function public.marca_fallo(p_conexion uuid, p_llave text, p_fallo text) returns void language sql security definer set search_path = '' as
$$ update public.conexiones c set fallo = left(p_fallo, 300) from public.conexiones_privado p where c.id = p_conexion and p.conexion_id = c.id and coalesce(p.credenciales ->> 'renovar', p.credenciales ->> 'clave') = p_llave $$;
create function public.anota_enlace(p_conexion uuid, p_op text, p_crm text, p_enviado jsonb) returns void language sql security definer set search_path = '' as $$
  insert into public.enlaces_crm (conexion_id, op_id, crm_id, enviado) select id, p_op, p_crm, p_enviado from public.conexiones where id = p_conexion
    on conflict (conexion_id, op_id) do update set crm_id = excluded.crm_id, enviado = excluded.enviado, act = now()
$$;

-- ---------- API de consulta ----------
create function public.crear_llave_api(p_nombre text) returns text language plpgsql security definer set search_path = '' as $$
declare e uuid := public.empresa_que_administro(); t text := 'adj_' || replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if e is null or not public.con_acceso() then raise exception 'Solo quien creó la cuenta puede crear claves.' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtext('conexiones:' || e));
  if (select count(*) from public.llaves_api where empresa_id = e) >= 5 then raise exception 'Puedes tener hasta 5 claves. Anula una para crear otra.' using errcode = '22023'; end if;
  insert into public.llaves_api (empresa_id, nombre, huella, pista) values (e, coalesce(nullif(trim(p_nombre), ''), 'Clave'), encode(sha256(convert_to(t, 'UTF8')), 'hex'), right(t, 4));
  return t;
end $$;
create function public.anular_llave_api(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.llaves_api where id = p_id and empresa_id = public.empresa_que_administro();
  if not found then raise exception 'Solo quien creó la cuenta puede anular claves.' using errcode = '42501'; end if;
end $$;
-- Todo lo que hace la API en una llamada: reconoce la clave, cuenta el uso y devuelve solo lo de su empresa.
create function public.consulta_api(p_huella text, p_id text default null, p_etapa text default null, p_desde timestamptz default null, p_limite int default 50, p_salto int default 0) returns jsonb language plpgsql security definer set search_path = '' as $$
declare k public.llaves_api; n int := least(greatest(p_limite, 1), 100); r jsonb;
begin
  select * into k from public.llaves_api where huella = p_huella;
  if not found then return '{"estado": 401}'::jsonb; end if;
  if not exists (select 1 from public.empresas where id = k.empresa_id and (prueba_hasta > now() or estado in ('active', 'trialing', 'past_due'))) then return '{"estado": 403}'::jsonb; end if;
  if not public.gasta_ia('api:' || k.empresa_id, 2000, 40000) then return '{"estado": 429}'::jsonb; end if;
  if k.usada is null or k.usada < now() - interval '1 hour' then update public.llaves_api set usada = now() where id = k.id; end if;
  select coalesce(jsonb_agg(x.j order by x.act desc, x.id), '[]'::jsonb) into r from (
    select d.id, d.act, public.datos_oportunidad(d.id, d.data) || jsonb_build_object('actualizada', d.act) j from public.docs d
    where d.empresa_id = k.empresa_id and d.col = 'seguimiento' and public.etapa_actual(d.data ->> 'estado') <> '' and (p_id is null or d.id = p_id)
      and (p_etapa is null or public.etapa_actual(d.data ->> 'estado') = p_etapa) and (p_desde is null or d.act >= p_desde)
    order by d.act desc, d.id limit n + 1 offset greatest(p_salto, 0)) x;
  return jsonb_build_object('estado', 200, 'hay_mas', jsonb_array_length(r) > n, 'oportunidades', case when jsonb_array_length(r) > n then r - n else r end);
end $$;

-- ---------- permisos ----------
revoke execute on function public.etapa_actual(text), public.datos_oportunidad(text, jsonb), public.encola_envio(uuid, text, text, jsonb, uuid), public.avisa_conexiones(), public.aviso_valido(text), public.al_cambiar_etapa(),
  public.toma_envios(uuid[], int), public.cierra_envio(uuid, boolean, int, text, boolean), public.pide_envio(uuid, text), public.pide_prueba(uuid, uuid), public.consulta_api(text, text, text, timestamptz, int, int),
  public.empresa_que_administro(), public.crear_conexion(text, text, text[]), public.cambiar_conexion(uuid, text[], boolean), public.cambiar_secreto(uuid), public.borrar_conexion(uuid), public.crear_llave_api(text), public.anular_llave_api(uuid),
  public.guardar_destinos(uuid, text, jsonb), public.administra_crm(uuid), public.abre_ida(uuid, text), public.cierra_ida(uuid, text), public.guarda_crm(uuid, text, text, text, jsonb, jsonb), public.guarda_opciones(uuid, jsonb), public.lee_crm(uuid, uuid), public.borra_crm(uuid, uuid),
  public.credenciales_crm(uuid), public.reserva_renovacion(uuid, text), public.guarda_credenciales(uuid, text, jsonb), public.marca_fallo(uuid, text, text), public.anota_enlace(uuid, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.aviso_valido(text), public.toma_envios(uuid[], int), public.cierra_envio(uuid, boolean, int, text, boolean), public.pide_envio(uuid, text), public.pide_prueba(uuid, uuid), public.consulta_api(text, text, text, timestamptz, int, int),
  public.administra_crm(uuid), public.abre_ida(uuid, text), public.cierra_ida(uuid, text), public.guarda_crm(uuid, text, text, text, jsonb, jsonb), public.guarda_opciones(uuid, jsonb), public.lee_crm(uuid, uuid), public.borra_crm(uuid, uuid),
  public.credenciales_crm(uuid), public.reserva_renovacion(uuid, text), public.guarda_credenciales(uuid, text, jsonb), public.marca_fallo(uuid, text, text), public.anota_enlace(uuid, text, text, jsonb) to service_role;
grant execute on function public.empresa_que_administro(), public.crear_conexion(text, text, text[]), public.cambiar_conexion(uuid, text[], boolean), public.cambiar_secreto(uuid), public.borrar_conexion(uuid), public.crear_llave_api(text), public.anular_llave_api(uuid), public.guardar_destinos(uuid, text, jsonb) to authenticated;

-- ---------- reintentos y limpieza ----------
create extension if not exists pg_net;
create extension if not exists pg_cron;
-- Cada minuto, solo si hay algo que enviar. El registro se guarda 30 días.
create function public.repasa_conexiones() returns void language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.envios e join public.conexiones c on c.id = e.conexion_id join public.empresas m on m.id = e.empresa_id where c.activa and c.fallo is null and (m.prueba_hasta > now() or m.estado in ('active', 'trialing', 'past_due'))
    and ((e.estado = 'pendiente' and e.proximo <= now()) or (e.estado = 'enviando' and e.tomado < now() - interval '3 minutes'))) then perform public.avisa_conexiones(); end if;
end $$;
revoke execute on function public.repasa_conexiones() from public, anon, authenticated;
select cron.schedule('conexiones-repaso', '* * * * *', 'select public.repasa_conexiones()');
select cron.schedule('conexiones-limpieza', '23 3 * * *', $$delete from public.envios where creado < now() - interval '30 days'$$);
