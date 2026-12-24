-- Enlace personal para consultar LiciRadar desde Claude u otra aplicación compatible con MCP.
-- Solo se guarda la huella: el enlace se enseña una vez y no se puede recuperar, solo cambiar por otro.
create table public.llaves_mcp (
  user_id uuid primary key references public.miembros (user_id) on delete cascade,
  huella text not null unique,
  creada timestamptz not null default now(),
  usada timestamptz
);
alter table public.llaves_mcp enable row level security;
revoke all on public.llaves_mcp from anon, authenticated;
grant select, update on public.llaves_mcp to service_role;

create function public.crear_llave_mcp() returns text language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); t text;
begin
  if u is null or not public.con_acceso() then raise exception 'sin acceso' using errcode = '42501'; end if;
  t := 'lr_' || replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.llaves_mcp (user_id, huella) values (u, encode(sha256(convert_to(t, 'UTF8')), 'hex'))
    on conflict (user_id) do update set huella = excluded.huella, creada = now(), usada = null;
  return t;
end $$;
create function public.llave_mcp() returns jsonb language sql stable security definer set search_path = '' as
$$ select jsonb_build_object('creada', creada, 'usada', usada) from public.llaves_mcp where user_id = (select auth.uid()) $$;
create function public.quitar_llave_mcp() returns void language sql security definer set search_path = '' as
$$ delete from public.llaves_mcp where user_id = (select auth.uid()) $$;
revoke execute on function public.crear_llave_mcp(), public.llave_mcp(), public.quitar_llave_mcp() from public, anon;
grant execute on function public.crear_llave_mcp(), public.llave_mcp(), public.quitar_llave_mcp() to authenticated;
