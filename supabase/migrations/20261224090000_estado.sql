-- Almacén privado para el histórico de la carga diaria. Sin políticas: solo entra la clave secreta.
insert into storage.buckets (id, name, public) values ('estado', 'estado', false) on conflict (id) do nothing;
