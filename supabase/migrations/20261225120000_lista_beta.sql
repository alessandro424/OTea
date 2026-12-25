-- Lista de espera de la beta, que se abre en 2027. La web solo puede añadir correos: nadie puede leer la lista desde fuera.
create table public.lista_beta (
  correo text primary key check (char_length(correo) <= 254 and correo ~ '^[^@\s]+@[^@\s]+\.[^@\s.]+$'),
  actividad text check (char_length(actividad) <= 80),
  zona text check (char_length(zona) <= 40),
  alta timestamptz not null default now(),
  avisada timestamptz
);
create index lista_beta_alta on public.lista_beta (alta);
alter table public.lista_beta enable row level security;
revoke all on public.lista_beta from anon, authenticated;
grant select, insert, update, delete on public.lista_beta to service_role;

-- Si el correo ya estaba, responde igual: así nadie puede averiguar quién se ha apuntado.
create function public.apuntarse_beta(p_correo text, p_actividad text default null, p_zona text default null) returns void language plpgsql security definer set search_path = '' as $$
begin
  -- Freno a los envíos automáticos.
  if (select count(*) from public.lista_beta where alta > now() - interval '1 hour') >= 300 then raise exception 'demasiadas altas' using errcode = 'P0429'; end if;
  insert into public.lista_beta (correo, actividad, zona) values (lower(trim(p_correo)), nullif(left(trim(p_actividad), 80), ''), nullif(left(trim(p_zona), 40), '')) on conflict (correo) do nothing;
end $$;
revoke execute on function public.apuntarse_beta(text, text, text) from public;
grant execute on function public.apuntarse_beta(text, text, text) to anon, authenticated;
