// Un PostgreSQL de usar y tirar con las migraciones de verdad, para probar permisos y envíos.
// Hay que instalarlo una vez con «npm ci» dentro de pruebas/local. Sin él, esas pruebas se saltan.
const fs = require("fs"), path = require("path"), os = require("node:os"), { pathToFileURL } = require("node:url"), { Worker, MessageChannel, receiveMessageOnPort } = require("node:worker_threads");
const RAIZ = path.join(__dirname, "../.."), hay = fs.existsSync(path.join(__dirname, "node_modules/@electric-sql/pglite"));
// Lo que Supabase trae puesto: personas, papeles, permisos de serie, almacén y las dos extensiones (de mentira: solo apuntan lo que se les pide).
const SUPABASE = `create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; create table auth.users (id uuid primary key); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
grant usage on schema auth, public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role; alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
create schema storage; create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]); create table storage.objects (id uuid, bucket_id text);
create schema net; create table net.pedidos (url text, headers jsonb, t timestamptz default now()); create function net.http_post(url text, body jsonb default '{}', params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 5000) returns bigint language sql as $$ insert into net.pedidos (url, headers) values (url, headers); select 1::bigint $$;
create schema cron; create table cron.job (jobname text, schedule text, command text); create function cron.schedule(a text, b text, c text) returns bigint language sql as $$ insert into cron.job values (a, b, c); select 1::bigint $$;`;
const lit = v => v == null ? "null" : typeof v === "number" || typeof v === "boolean" ? String(v) : Array.isArray(v) ? `'{${v.map(x => `"${String(x).replace(/(["\\])/g, "\\$1")}"`).join(",").replace(/'/g, "''")}}'` : `'${(typeof v === "object" ? JSON.stringify(v) : String(v)).replace(/'/g, "''")}'`;
function monta() {
  const { port1, port2 } = new MessageChannel(), aviso = new Int32Array(new SharedArrayBuffer(4)), W = new Worker(path.join(__dirname, "hilo.js"), { workerData: { puerto: port2, aviso }, transferList: [port2] }), para = () => W.terminate();
  const crudo = q => { Atomics.store(aviso, 0, 0); port1.postMessage(q); if (Atomics.wait(aviso, 0, 0, 60000) === "timed-out") throw new Error("La base de datos no responde"); const r = receiveMessageOnPort(port1).message; if (r.error) throw Object.assign(new Error(r.error), { code: r.code }); return r.filas; };
  try { crudo(SUPABASE); for (const f of fs.readdirSync(path.join(RAIZ, "supabase/migrations")).sort()) crudo("begin;\n" + fs.readFileSync(path.join(RAIZ, "supabase/migrations", f), "utf8").replace(/^create extension.*$/gm, "") + "\ncommit;"); } catch (x) { para(); throw x; }
  // Una consulta como lo haría cada quien: una persona con sesión, alguien sin sesión («anon»), el servidor o el dueño de la base.
  const sql = (q, quien = "postgres") => { const p = /^[0-9a-f-]{36}$/.test(quien); return crudo(`begin; ${quien === "postgres" ? "" : `set local role ${p ? "authenticated" : quien}; set local request.uid = '${p ? quien : ""}';`}\n${q};\ncommit;`); };
  const json = (q, quien) => sql(`select coalesce(json_agg(x), '[]') j from (${q}) x`, quien)[0].j;
  const llama = (f, a = {}, quien = "service_role") => { return sql(`select to_jsonb(public.${f}(${Object.entries(a).map(([k, v]) => `${k} => ${lit(v)}`).join(", ")})) j`, quien)[0]?.j ?? null; };
  return { sql, json, llama, lit, para };
}
// Carga una función de Supabase en Node, con un cliente simulado. Devuelve cómo pedirle algo.
let n = 0; async function carga(nombre, sb, env = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fun-")), k = "__sb" + ++n, de = path.join(RAIZ, "supabase/functions", nombre); globalThis[k] = sb; let serv;
  for (const f of fs.readdirSync(de).filter(f => f.endsWith(".ts"))) fs.writeFileSync(path.join(dir, f.replace(/ts$/, "mts")), fs.readFileSync(path.join(de, f), "utf8").replace(/^import .*supabase-js.*$/m, `const createClient = (..._: any[]) => (globalThis as any).${k};`).replace(/^import nodemailer.*$/m, "const nodemailer = (globalThis as any).__correo;").replace(/(from "\.\/\w+\.)ts"/g, '$1mts"'));
  globalThis.Deno = { env: { get: x => env[x] }, serve: h => { serv = h; }, resolveDns: async (h, t) => (globalThis.__dns?.(h, t)) ?? (t === "A" ? ["93.184.216.34"] : []) };
  await import(pathToFileURL(path.join(dir, "index.mts"))); fs.rmSync(dir, { recursive: true }); return serv;
}
module.exports = { hay, monta, carga };
