-- Resumen público para la portada y las páginas por sector: solo recuentos y ejemplos de anuncios públicos.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('publico', 'publico', true, 2000000, array['application/json']) on conflict (id) do nothing;
