-- Resúmenes de pliegos: son documentos públicos, así que cada uno se hace una vez y sirve para todas las empresas.
create table public.resumenes (
  id text primary key check (char_length(id) between 1 and 200),
  huella text not null,
  archivos jsonb not null default '{}'::jsonb,
  data jsonb,
  desde timestamptz,
  act timestamptz not null default now()
);
-- Cuántas veces se usa la IA cada día, para no pasar de un gasto razonable.
create table public.uso_ia (quien text not null, dia date not null default current_date, n int not null default 0, primary key (quien, dia));
alter table public.resumenes enable row level security;
alter table public.uso_ia enable row level security;
revoke all on public.resumenes, public.uso_ia from anon, authenticated;
grant select, insert, update, delete on public.resumenes, public.uso_ia to service_role;

create function public.gasta_ia(p_quien text, p_dia int, p_mes int) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('ia:' || p_quien));
  if coalesce((select n from public.uso_ia where quien = p_quien and dia = current_date), 0) >= p_dia then return false; end if;
  if (select coalesce(sum(n), 0) from public.uso_ia where quien = p_quien and dia > current_date - 30) >= p_mes then return false; end if;
  insert into public.uso_ia (quien, dia, n) values (p_quien, current_date, 1) on conflict (quien, dia) do update set n = public.uso_ia.n + 1;
  return true;
end $$;
-- Devuelve el resumen si existe; si no, lo reserva para que dos personas no paguen el mismo a la vez.
create function public.reserva_resumen(p_id text, p_huella text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.resumenes;
begin
  insert into public.resumenes (id, huella) values (p_id, p_huella) on conflict (id) do nothing;
  select * into r from public.resumenes where id = p_id for update;
  if r.huella <> p_huella then update public.resumenes set huella = p_huella, archivos = '{}'::jsonb, data = null, desde = null where id = p_id returning * into r; end if;
  if r.data is not null then return jsonb_build_object('data', r.data); end if;
  if r.desde > now() - interval '170 seconds' then return '{"ocupado": true}'::jsonb; end if;
  update public.resumenes set desde = now() where id = p_id;
  return jsonb_build_object('archivos', r.archivos);
end $$;
revoke execute on function public.gasta_ia(text, int, int), public.reserva_resumen(text, text) from public, anon, authenticated;
grant execute on function public.gasta_ia(text, int, int), public.reserva_resumen(text, text) to service_role;
