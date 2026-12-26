// Lista de la beta y su aviso por correo: la migración en un PostgreSQL de verdad y la función con un servidor de correo simulado.
const { test, before, after, beforeEach } = require("node:test"), A = require("node:assert"), { hay, monta, carga } = require("./local/base.js"), { SECTORES } = require("../web/portada.js");
const base = { skip: !hay || !process.features.typescript }, ENV = { CORREO_CLAVE: "de-mentira" };
let B, fun, sin, M, falla; const sb = { rpc: async (f, a) => { try { return { data: B.llama(f, a), error: null }; } catch (error) { return { data: null, error }; } } };
const alta = (correo, x = {}, quien = "anon") => B.llama("apuntarse_beta", { p_correo: correo, ...x }, quien), lista = () => B.json("select * from public.lista_beta order by correo"), cola = () => B.json("select *, round(extract(epoch from proximo - now()) / 60) falta from public.avisos_beta order by correo");
const pide = async (f = fun, clave) => { const r = await f(new Request("https://f.test", { method: "POST", headers: { "x-adjudio-aviso": clave ?? B.json("select clave from public.avisador_beta")[0].clave }, body: '{"to":"otra@ejemplo.com","destino":"otra@ejemplo.com"}' })); return [r.status, await r.json()]; };
const vence = () => B.sql("update public.avisos_beta set proximo = now()"), codigo = c => x => x.code === c;
before(async () => { if (base.skip) return; B = monta(); globalThis.__correo = { createTransport: o => ({ sendMail: async m => { M.push({ o, m }); if (falla) throw falla; }, close() { } }) }; sin = await carga("aviso-beta", sb); fun = await carga("aviso-beta", sb, ENV); }, { timeout: 120000 });
beforeEach(() => { if (base.skip) return; M = []; falla = null; B.sql("delete from public.lista_beta; delete from net.pedidos"); });
after(() => { delete globalThis.__correo; B?.para(); });

test("beta: la web de antes sigue apuntando con tres datos y la nueva añade teléfono y sectores", base, () => {
  alta("Ana@Ejemplo.com ", { p_actividad: "Limpieza", p_zona: "Galicia" }); alta("bea@ejemplo.com", { p_actividad: null, p_zona: null, p_telefono: "0034 600-00.00 (00)", p_sectores: ["tecnologia", "salud", "salud"] }); alta("eva@ejemplo.com", { p_telefono: "  ", p_sectores: [] });
  A.deepEqual(lista().map(x => [x.correo, x.actividad, x.zona, x.telefono, x.sectores]), [["ana@ejemplo.com", "Limpieza", "Galicia", null, []], ["bea@ejemplo.com", null, null, "+34600000000", ["salud", "tecnologia"]], ["eva@ejemplo.com", null, null, null, []]]);
  A.equal(B.json("select 1 from pg_proc where proname = 'apuntarse_beta'").length, 1, "con dos versiones, la llamada de tres datos sería ambigua");
});
test("beta: los sectores de la base de datos y los del correo son los de la web", base, async () => {
  alta("todos@ejemplo.com", { p_sectores: Object.keys(SECTORES) }); A.equal(lista()[0].sectores.length, 12); await pide(); A.ok(M[0].m.text.includes("Sectores: " + Object.keys(SECTORES).sort().map(s => SECTORES[s]).join("; ")), M[0].m.text);
  A.throws(() => alta("a@ejemplo.com", { p_sectores: ["inventado"] }), codigo("23514")); A.throws(() => alta("a@ejemplo.com", { p_sectores: Array(13).fill("salud") }), codigo("22023")); A.equal(lista().length, 1);
});
test("beta: el servidor rechaza teléfonos y correos que no lo son, esté o no apuntado", base, () => {
  alta("ana@ejemplo.com"); for (const c of ["ana@ejemplo.com", "nueva@ejemplo.com"]) for (const t of ["12345678", "1234567890123456", "600 000 abc", "+34+600000000", "<b>600000000</b>", "600000000\nBcc: x@ejemplo.com", "6".repeat(500)]) A.throws(() => alta(c, { p_telefono: t }), codigo("P0422"), t);
  for (const c of ["nada", "a@b", "a b@ejemplo.com", "a@ejemplo.com\nBcc: x@ejemplo.com"]) A.throws(() => alta(c), codigo("23514"), c); A.equal(lista().length, 1); A.equal(cola().length, 1);
});
test("beta: un correo repetido responde igual, no cambia nada y no avisa otra vez", base, () => {
  const a = alta("ana@ejemplo.com", { p_telefono: "600000000" }), n = B.json("select 1 from net.pedidos").length, b = alta("ANA@ejemplo.com", { p_telefono: "611111111", p_sectores: ["salud"] });
  A.deepEqual(a, b); A.equal(lista()[0].telefono, "600000000"); A.deepEqual(lista()[0].sectores, []); A.equal(cola().length, 1); A.equal(n, 1); A.equal(B.json("select 1 from net.pedidos").length, 1);
});
test("beta: nadie lee la lista, la cola ni la clave desde fuera, y sigue el freno de altas", base, () => {
  alta("ana@ejemplo.com");
  for (const q of ["anon", "aaaaaaaa-0000-4000-8000-000000000001"]) { for (const t of ["lista_beta", "avisos_beta", "avisador_beta"]) for (const s of [`select * from public.${t}`, `delete from public.${t}`]) A.throws(() => B.sql(s, q), codigo("42501"), s); for (const f of ["toma_avisos_beta()", "cierra_avisos_beta(array['ana@ejemplo.com'])", "aviso_beta_valido('x')", "avisa_beta()", "repasa_avisos_beta()"]) A.throws(() => B.sql("select public." + f, q), codigo("42501"), f); }
  B.sql("insert into public.lista_beta (correo) select 'n' || i || '@ejemplo.com' from generate_series(1, 299) i"); A.throws(() => alta("otra@ejemplo.com"), codigo("P0429"));
});
test("beta: el aviso va siempre a info@adjudio.es, con los datos solo en el texto", base, async () => {
  alta("ana@ejemplo.com", { p_telefono: "600 000 000", p_sectores: ["salud"] }); B.sql("update public.lista_beta set alta = '2026-12-26T09:05:00Z'"); A.deepEqual(await pide(), [200, { enviados: 1 }]);
  const { o, m } = M[0]; A.equal(m.to, "info@adjudio.es"); A.deepEqual([o.host, o.port, o.secure, o.auth.user], ["smtp.dondominio.com", 465, true, "info@adjudio.es"]); A.ok(!o.tls, "el certificado se comprueba siempre"); A.ok(!("cc" in m || "bcc" in m || "html" in m || "replyTo" in m));
  A.match(m.text, /Correo: ana@ejemplo\.com\nTeléfono: 600000000\nSectores: Salud\nFecha: 26 de diciembre de 2026(,| a las) 10:05 \(hora de Madrid\)\n/); const { text, ...resto } = m; A.ok(!/ana@|600000|Salud/.test(JSON.stringify(resto)));
  A.ok(cola()[0].enviado); A.equal(cola()[0].fallo, null); vence(); await pide(); A.equal(M.length, 1, "no se repite");
});
test("beta: lo que escribe la persona no puede añadir líneas ni caracteres invisibles", base, async () => {
  B.sql("insert into public.lista_beta (correo) values (E'a\\u0007\\u202Eb<script>@ejemplo.com'); insert into public.avisos_beta (correo) select correo from public.lista_beta"); await pide(); A.match(M[0].m.text, /^Correo: a b<script>@ejemplo\.com$/m); A.equal(M[0].m.text.split("\n").length, 9);
});
test("beta: si el correo falla, el alta queda guardada, se apunta el motivo y se reintenta", base, async () => {
  alta("ana@ejemplo.com"); falla = Object.assign(new Error("535 secreto de-mentira"), { code: "EAUTH" }); const e = console.error, v = []; console.error = (...x) => v.push(x.join(" "));
  try { const [s, r] = await pide(); A.equal(s, 502); A.ok(!/de-mentira|535/.test(JSON.stringify(r) + v)); } finally { console.error = e; }
  A.equal(lista().length, 1); let c = cola()[0]; A.match(c.fallo, /contraseña/); A.deepEqual([c.enviado, c.intentos, +c.falta], [null, 1, 5]); await pide(); A.equal(M.length, 1, "espera a que toque"); falla = null;
  B.sql("delete from net.pedidos; select public.repasa_avisos_beta()"); A.equal(B.json("select 1 from net.pedidos").length, 0); vence(); B.sql("select public.repasa_avisos_beta()"); A.equal(B.json("select 1 from net.pedidos").length, 1); await pide(); c = cola()[0]; A.ok(c.enviado); A.equal(c.fallo, null); A.equal(c.intentos, 2);
  // Si la función se corta a medias, el aviso tampoco se pierde.
  alta("bea@ejemplo.com"); B.llama("toma_avisos_beta"); c = cola()[1]; A.match(c.fallo, /no llegó a terminar/); A.equal(+c.falta, 5);
});
test("beta: si no se puede llamar a la función, el alta y su aviso se guardan igual", base, () => {
  B.sql("alter function net.http_post(text, jsonb, jsonb, jsonb, int) rename to roto"); try { alta("ana@ejemplo.com"); } finally { B.sql("alter function net.roto(text, jsonb, jsonb, jsonb, int) rename to http_post"); } A.equal(lista().length, 1); A.equal(cola().length, 1);
});
test("beta: sin contraseña de correo los avisos esperan, y sin la clave de la base no se envía nada", base, async () => {
  alta("ana@ejemplo.com"); A.equal((await pide(sin))[0], 503); A.equal(cola()[0].intentos, 0); for (const k of ["", "mala"]) A.equal((await pide(fun, k))[0], 401); A.equal(M.length, 0);
  for (const [f, correo] of [[sin, false], [fun, true]]) A.deepEqual(await (await f(new Request("https://f.test"))).json(), { activo: true, correo });
});
test("beta: muchas altas seguidas se juntan y el buzón recibe como mucho 10 correos por hora", base, async () => {
  for (let i = 0; i < 14; i++) { alta(`n${i}@ejemplo.com`); await pide(); } A.equal(M.length, 10); A.equal(cola().filter(x => !x.enviado).length, 4);
  B.sql("update public.avisos_beta set tomado = tomado - interval '61 minutes'"); await pide(); A.equal(M.length, 11); A.match(M[10].m.subject, /^4 altas nuevas/); for (let i = 10; i < 14; i++) A.ok(M[10].m.text.includes(`n${i}@ejemplo.com`));
  B.sql("insert into public.lista_beta (correo) select 'v' || i || '@ejemplo.com' from generate_series(1, 40) i; insert into public.avisos_beta (correo, tomado, enviado) select 'v' || i || '@ejemplo.com', now() - interval '2 hours' - i * interval '1 minute', now() from generate_series(1, 40) i"); alta("fin@ejemplo.com"); await pide(); A.equal(M.length, 11, "y 40 al día");
});
test("beta: al borrar a alguien de la lista se borra también su aviso", base, () => { alta("ana@ejemplo.com"); B.sql("delete from public.lista_beta"); A.equal(cola().length, 0); });
