// Envíos al CRM y API de consulta: permisos en un PostgreSQL de verdad y envíos contra un receptor que escucha en este ordenador.
const { test, before, after } = require("node:test"), A = require("node:assert"), http = require("node:http"), crypto = require("node:crypto"), { hay, monta, carga } = require("./local/base.js");
const ts = { skip: !process.features.typescript }, base = { skip: !hay || !process.features.typescript }, red = globalThis.fetch;
const DATOS = { id: "L1", titulo: "Limpieza", etapa: "Nuevo" }, ENV = { id: "e-1", tipo: "webhook", motivo: "etapa", datos: DATOS, intento: 1, nombre: "Zapier", url: "https://hooks.ejemplo.com/a/SECRETA", secreto: "adjs_prueba" };
// Función con una base simulada: «cola» es lo que hay por enviar.
async function simula({ cola = [ENV], fetch, dns } = {}) {
  const e = { pet: [], cierres: [] }, llama = async (f, a) => { if (f === "aviso_valido") return a.p_clave === "buena"; if (f === "toma_envios") return cola.splice(0); if (f === "cierra_envio") { e.cierres.push(a); return a.p_ok ? "enviado" : a.p_definitivo ? "fallido" : "pendiente"; } if (f === "pide_envio" || f === "pide_prueba") { e.pide = [f, a]; return { ids: ["e-1"] }; } };
  const serv = await carga("conexiones", { rpc: async (f, a) => ({ data: await llama(f, a), error: null }), auth: { getUser: async t => ({ data: { user: t === "bueno" ? { id: "u1" } : null } }) } }, { SITIO: "https://sitio.test" });
  globalThis.__dns = dns; globalThis.fetch = async (u, i) => { e.pet.push([String(u), i]); return fetch ? fetch(u, i) : new Response("ok"); };
  const di = async (cuerpo, h) => { const r = await serv(new Request("https://f.test/conexiones", { method: "POST", headers: h, body: JSON.stringify(cuerpo) })); return [r.status, await r.json()]; };
  return { e, avisa: (c = "buena") => di({}, { "x-adjudio-aviso": c }), pide: (c, t = "bueno") => di(c, { Authorization: "Bearer " + t }), serv };
}
after(() => { globalThis.fetch = red; delete globalThis.__dns; });

test("conexiones: cada envío va firmado, con el mismo identificador y sin guardar la respuesta", ts, async () => {
  const { e, avisa } = await simula(); A.equal((await avisa())[0], 202); const [u, i] = e.pet[0], c = JSON.parse(i.body);
  A.equal(u, ENV.url); A.equal(i.method, "POST"); A.equal(i.redirect, "manual"); A.ok(i.signal); A.equal(c.id, "L1"); A.equal(c.evento, "etapa"); A.equal(i.headers["X-Adjudio-Envio"], "e-1");
  const [, t, v] = i.headers["X-Adjudio-Firma"].match(/^t=(\d+),v1=([0-9a-f]{64})$/); A.equal(v, crypto.createHmac("sha256", ENV.secreto).update(t + "." + i.body).digest("hex")); A.ok(Math.abs(Date.now() / 1000 - t) < 5);
  A.deepEqual(e.cierres, [{ p_id: "e-1", p_ok: true, p_codigo: 200, p_detalle: "Recibido", p_definitivo: false }]);
});
test("conexiones: no envía a direcciones internas, ni por nombre, ni por número, ni por su servidor", ts, async () => {
  for (const url of ["http://hooks.ejemplo.com/", "https://localhost/", "https://127.0.0.1/", "https://2130706433/", "https://0x7f.1/", "https://[::1]/", "https://[::ffff:10.0.0.1]/", "https://169.254.169.254/latest", "https://metadata.google.internal/", "https://a.local/", "https://u:p@ejemplo.com/", "https://ejemplo.com:8443/", "https://x.supabase.co/functions/v1/conexiones", "ftp://ejemplo.com/", "nada"]) {
    const { e, avisa } = await simula({ cola: [{ ...ENV, url }] }); await avisa(); A.equal(e.pet.length, 0, url); A.equal(e.cierres[0].p_definitivo, true, url); }
  for (const ip of ["10.1.2.3", "127.0.0.1", "169.254.169.254", "172.16.0.1", "172.31.255.1", "192.168.1.1", "100.64.0.1", "0.0.0.0", "198.18.0.1", "224.0.0.1", "255.255.255.255", "::1", "::", "::ffff:127.0.0.1", "::ffff:7f00:1", "fd00::1", "fe80::1", "fec0::1", "ff02::1", "64:ff9b::a00:1", "2002:a00:1::", "2001:db8::1"]) {
    const { e, avisa } = await simula({ dns: (_, t) => (t === "A") === !ip.includes(":") ? [ip] : t === "A" ? ["93.184.216.34"] : [] }); await avisa(); A.equal(e.pet.length, 0, ip); A.equal(e.cierres[0].p_definitivo, true, ip); }
  for (const ip of ["8.8.8.8", "172.32.0.1", "100.128.0.1", "2a00:1450:4003::1"]) { const { e, avisa } = await simula({ dns: (_, t) => (t === "A") === !ip.includes(":") ? [ip] : [] }); await avisa(); A.equal(e.pet.length, 1, ip); }
  const { e, avisa } = await simula({ dns: () => [] }); await avisa(); A.equal(e.pet.length, 0); A.equal(e.cierres[0].p_definitivo, false, "si el nombre no responde, se reintenta");
});
test("conexiones: no sigue redirecciones y explica cada fallo sin jerga ni datos privados", ts, async () => {
  let m = await simula({ fetch: () => new Response(null, { status: 302, headers: { location: "http://169.254.169.254/" } }) }); await m.avisa(); A.equal(m.e.pet.length, 1); A.equal(m.e.cierres[0].p_definitivo, true);
  for (const [f, re] of [[() => new Response("clave interna", { status: 500 }), /problema/], [() => new Response("", { status: 404 }), /apagada/], [() => { throw new DOMException("x", "TimeoutError"); }, /tardado/], [() => { throw new TypeError("SECRETA"); }, /conectar/]]) { m = await simula({ fetch: f }); const [s, r] = await m.pide({ accion: "enviar", op: "L1" }); A.equal(s, 200); A.match(r.envios[0].detalle, re); A.equal(r.envios[0].reintenta, true); A.ok(!/SECRETA|adjs_|clave interna/.test(JSON.stringify([r, m.e.cierres]))); }
});
test("conexiones: solo atiende a la base de datos o a una persona con sesión", ts, async () => {
  const { e, avisa, pide, serv } = await simula(); A.equal((await avisa("mala"))[0], 401); A.equal((await pide({ accion: "enviar", op: "L1" }, "malo"))[0], 401); A.equal((await pide({ accion: "otra" }))[0], 400); A.equal((await pide({ accion: "prueba", id: "x' or 1=1" }))[0], 400); A.equal(e.pet.length, 0);
  const id = crypto.randomUUID(); await pide({ accion: "prueba", id }); A.deepEqual(e.pide, ["pide_prueba", { p_user: "u1", p_conexion: id }], "la persona sale de la sesión, no de lo que pide");
  const g = await serv(new Request("https://f.test/conexiones")); A.deepEqual(await g.json(), { activo: true, hubspot: false }); A.equal(g.headers.get("access-control-allow-origin"), "https://sitio.test");
});
test("api: solo consulta, y la clave va en la cabecera", ts, async () => {
  const T = "adj_" + "a".repeat(64); let v; const serv = await carga("api", { rpc: async (f, a) => { v = [f, a]; return { data: { estado: 200, hay_mas: false, oportunidades: a.p_id === "no" ? [] : [DATOS] }, error: null }; } }), va = async (r, h = { Authorization: "Bearer " + T }, method = "GET") => { const x = await serv(new Request("https://f.test/functions/v1/api" + r, { method, headers: h })); return [x.status, await x.json()]; };
  A.equal((await va("/oportunidades?clave=" + T, {}))[0], 401); for (const m of ["POST", "PUT", "DELETE", "PATCH"]) A.equal((await va("/oportunidades", undefined, m))[0], 405); A.equal(v, undefined);
  A.deepEqual((await va("/oportunidades?etapa=Nuevo&desde=2027-01-01&limite=10&pagina=3"))[1], { oportunidades: [DATOS], pagina: 3, hay_mas: false }); A.deepEqual(v[1], { p_huella: crypto.createHash("sha256").update(T).digest("hex"), p_id: null, p_etapa: "Nuevo", p_desde: "2027-01-01T00:00:00.000Z", p_limite: 10, p_salto: 20 });
  for (const q of ["etapa=Otra", "desde=ayer", "limite=0", "limite=500", "pagina=-1", "limite=a"]) A.equal((await va("/oportunidades?" + q))[0], 400, q); A.equal((await va("/otra"))[0], 404); A.deepEqual(await va("/oportunidades/ES%2F1"), [200, DATOS]); A.equal(v[1].p_id, "ES/1"); A.equal((await va("/oportunidades/no"))[0], 404);
});

// ---------- con base de datos ----------
const U = { ana: "aaaaaaaa-0000-4000-8000-000000000001", luis: "aaaaaaaa-0000-4000-8000-000000000002", otra: "bbbbbbbb-0000-4000-8000-000000000001" }; let B, e1, e2;
const DOC = { t: "Limpieza de colegios", o: "Ayuntamiento", imp: 90000, lim: "2027-01-28", ccaa: "Andalucía", url: "https://est.es/1", tipo: "lic", estado: "Nuevo", responsable: "Eva", notas: "SECRETO nota", precio: 80000, coment: [{ t: "SECRETO comentario" }], tareas: [{ t: "SECRETO tarea" }], crm: { pt: 82, imp: 95000, lim: "2027-02-01" } };
const guarda = (id, d, quien = U.ana, e = e1) => B.sql(`insert into public.docs (empresa_id, col, id, data) values ('${e}', 'seguimiento', '${id}', ${B.lit(d)}) on conflict (empresa_id, col, id) do update set data = excluded.data`, quien);
const etapa = (id, estado, quien = U.ana) => B.llama("doc_mezcla", { p_col: "seguimiento", p_id: id, p_parche: { estado } }, quien);
const nueva = (url = "https://hooks.ejemplo.com/a/b", etapas = ["Nuevo", "Presentada"], quien = U.ana) => B.llama("crear_conexion", { p_nombre: "Zapier", p_url: url, p_etapas: etapas }, quien);
const envios = (w = "true") => B.json(`select op_id, motivo, datos, estado, intentos, detalle, id, conexion_id, round(extract(epoch from proximo - now())) falta from public.envios where ${w} order by creado`), limpia = () => B.sql("delete from public.conexiones; delete from public.llaves_api; delete from public.docs where col = 'seguimiento'; delete from net.pedidos; delete from public.uso_ia; update public.empresas set prueba_hasta = now() + interval '5 days'");
before(() => { if (base.skip) return; B = monta(); B.sql(`insert into auth.users values ${Object.values(U).map(u => `('${u}')`).join(",")}`); e1 = B.llama("crear_empresa", { p_nombre: "Uno", p_web: "", p_criterios: {} }, U.ana); e2 = B.llama("crear_empresa", { p_nombre: "Dos", p_web: "", p_criterios: {} }, U.otra); B.llama("unirse", { p_codigo: B.llama("codigo_invitacion", {}, U.ana) }, U.luis); }, { timeout: 120000 });
after(() => B && B.para());

test("permisos: solo el propietario cambia las conexiones y cada empresa ve lo suyo", base, () => {
  limpia(); const c = nueva(); A.match(c.secreto, /^adjs_[0-9a-f]{64}$/); const k = B.llama("crear_llave_api", { p_nombre: "Informe" }, U.ana); guarda("L1", DOC);
  const no = f => A.throws(f, x => x.code === "42501");
  no(() => nueva(undefined, undefined, U.luis)); for (const u of [U.luis, U.otra]) { no(() => B.llama("cambiar_conexion", { p_id: c.id, p_activa: false }, u)); no(() => B.llama("cambiar_secreto", { p_id: c.id }, u)); no(() => B.llama("borrar_conexion", { p_id: c.id }, u)); } no(() => B.llama("crear_llave_api", { p_nombre: "x" }, U.luis));
  for (const t of ["conexiones", "envios"]) { A.equal(B.json(`select id from public.${t}`, U.ana).length, 1, t); A.equal(B.json(`select id from public.${t}`, U.luis).length, 1, t); A.equal(B.json(`select id from public.${t}`, U.otra).length, 0, t); no(() => B.sql(`select * from public.${t}`, "anon")); no(() => B.sql(`delete from public.${t}`, U.ana)); no(() => B.sql(`insert into public.${t} default values`, U.ana)); }
  const l = B.json("select id, nombre, pista from public.llaves_api", U.ana)[0]; A.equal(l.pista, k.slice(-4)); A.equal(B.json("select id from public.llaves_api", U.otra).length, 0); no(() => B.llama("anular_llave_api", { p_id: l.id }, U.otra)); no(() => B.llama("anular_llave_api", { p_id: l.id }, U.luis));
});
test("permisos: ni el secreto, ni la dirección, ni la huella vuelven al navegador", base, () => {
  limpia(); const c = nueva(), k = B.llama("crear_llave_api", { p_nombre: "x" }, U.ana), no = (q, u = U.ana) => A.throws(() => B.sql(q, u), x => x.code === "42501", q);
  for (const u of [U.ana, U.luis, "anon"]) { no("select * from public.conexiones_privado", u); no("select huella from public.llaves_api", u); no("select * from public.aviso_conexiones", u); no("update public.conexiones_privado set url = 'https://x.es'", u);
    for (const f of ["toma_envios()", "consulta_api('x')", "avisa_conexiones()", "repasa_conexiones()", "aviso_valido('x')", `pide_envio('${U.ana}', 'L1')`, `pide_prueba('${U.ana}', '${c.id}')`, `encola_envio('${e1}', 'L1', 'manual', '{}')`, `cierra_envio('${c.id}', true, 200, '')`]) no(`select public.${f}`, u); }
  A.ok(!JSON.stringify(B.json("select * from public.conexiones", U.ana)).includes("/a/b")); const g = B.json("select * from public.llaves_api"); A.equal(g[0].huella, crypto.createHash("sha256").update(k).digest("hex")); A.ok(!JSON.stringify(g).includes(k));
  const s = B.llama("cambiar_secreto", { p_id: c.id }, U.ana); A.notEqual(s, c.secreto); A.equal(B.json("select secreto from public.conexiones_privado")[0].secreto, s);
});
test("crear: rechaza direcciones que no son públicas y pone un tope", base, () => {
  limpia(); for (const u of ["http://a.com/", "https://localhost/", "https://127.0.0.1/", "https://[::1]/", "https://a.internal/x", "https://a.com:8080/", "https://u@a.com/", "https://a.com\\@b.com/", "https://a.com/ x", "", "https://" + "a".repeat(2000) + ".com/"]) A.throws(() => nueva(u), x => x.code === "22023", u);
  A.throws(() => nueva(undefined, ["Inventada"])); for (let i = 0; i < 5; i++) nueva(); A.throws(() => nueva(), /hasta 5/); B.sql("update public.empresas set prueba_hasta = now() - interval '1 day'"); A.throws(() => B.llama("crear_llave_api", { p_nombre: "x" }, U.ana), x => x.code === "42501");
});
test("envíos: sale al solicitar y al cambiar a una etapa elegida, con los datos justos", base, () => {
  limpia(); nueva(); guarda("L1", DOC); const [x] = envios();
  A.deepEqual(x.datos, { id: "L1", titulo: "Limpieza de colegios", organismo: "Ayuntamiento", importe_sin_iva: 95000, fecha_limite: "2027-02-01", comunidad: "Andalucía", etapa: "Nuevo", puntuacion: 82, responsable: "Eva", enlace: "https://est.es/1", tipo: "licitacion" });
  A.equal(B.json("select url from net.pedidos").length, 1); etapa("L1", "Nuevo"); B.llama("doc_mezcla", { p_col: "seguimiento", p_id: "L1", p_parche: { notas: "otra" } }, U.luis); etapa("L1", "En estudio"); A.equal(envios().length, 1, "ni los demás cambios ni las etapas no elegidas"); 
  etapa("L1", "Presentada", U.luis); A.deepEqual(envios().map(e => [e.estado, e.datos.etapa]), [["pendiente", "Presentada"]], "el último cambio sustituye al que esperaba"); etapa("L1", ""); A.equal(envios().length, 1);
  guarda("RARA", { estado: "Vigilar", t: { a: 1 }, imp: "mucho", url: "javascript:alert(1)", crm: "x", lim: null }); const r = envios("op_id = 'RARA'")[0].datos; A.equal(r.etapa, "Nuevo"); A.equal(r.importe_sin_iva, null); A.equal(r.enlace, null); A.equal(r.puntuacion, null);
  guarda("M1", DOC, U.otra, e2); A.equal(envios("op_id = 'M1'").length, 0, "la otra empresa no tiene conexión"); A.throws(() => guarda("L9", DOC, U.otra, e1), x => x.code === "42501");
});
test("envíos: guardar el pipeline funciona aunque falle el aviso", base, () => {
  limpia(); nueva(); B.sql("alter function net.http_post(text, jsonb, jsonb, jsonb, int) rename to roto"); try { guarda("L1", DOC); A.equal(B.json("select id from public.docs where id = 'L1'").length, 1); } finally { B.sql("alter function net.roto(text, jsonb, jsonb, jsonb, int) rename to http_post"); }
});
test("envíos: reintenta cada vez más tarde, en orden, y se rinde a la sexta", base, () => {
  limpia(); nueva(); guarda("L1", DOC); const esperas = [];
  for (let i = 1; i <= 6; i++) { const [x] = B.llama("toma_envios"); A.equal(x.intento, i); A.deepEqual(B.llama("toma_envios"), [], "nadie más lo coge"); B.llama("cierra_envio", { p_id: x.id, p_ok: false, p_codigo: 500, p_detalle: "mal" }); const [e] = envios(); esperas.push(e.falta); if (i < 6) { A.equal(e.estado, "pendiente"); A.deepEqual(B.llama("toma_envios"), []); B.sql("update public.envios set proximo = now()"); } else A.equal(e.estado, "fallido"); }
  esperas.slice(0, 5).forEach((s, i) => A.ok(Math.abs(s - [60, 300, 1800, 7200, 43200][i]) < 10, i + ": " + s));
  // Un cambio que llega mientras se envía el anterior espera su turno; si el anterior falla, ya no se repite.
  limpia(); nueva(); guarda("L1", DOC); const [a] = B.llama("toma_envios"); etapa("L1", "Presentada"); A.deepEqual(B.llama("toma_envios"), []); A.equal(B.llama("cierra_envio", { p_id: a.id, p_ok: false, p_codigo: null, p_detalle: "" }), "cancelado"); A.equal(B.llama("toma_envios")[0].datos.etapa, "Presentada");
  B.sql("update public.envios set tomado = now() - interval '5 minutes' where estado = 'enviando'"); A.equal(B.llama("toma_envios").length, 1, "si el servidor se corta, se recupera");
});
test("envíos: pausar, borrar, quedarse sin suscripción o pasarse del límite los detiene", base, () => {
  limpia(); const c = nueva(); guarda("L1", DOC); B.llama("cambiar_conexion", { p_id: c.id, p_activa: false }, U.ana); A.equal(envios()[0].estado, "cancelado"); etapa("L1", "Presentada"); A.equal(envios().length, 1); A.match(B.llama("pide_envio", { p_user: U.ana, p_op: "L1" }).error, /ninguna/);
  B.llama("cambiar_conexion", { p_id: c.id, p_activa: true }, U.ana); etapa("L1", "Nuevo"); B.sql("update public.empresas set prueba_hasta = now() - interval '1 day'"); A.deepEqual(B.llama("toma_envios"), []); B.sql("delete from net.pedidos; select public.repasa_conexiones()"); A.equal(B.json("select url from net.pedidos").length, 0); A.match(B.llama("pide_envio", { p_user: U.ana, p_op: "L1" }).error, /terminado/);
  B.sql("update public.empresas set prueba_hasta = now() + interval '1 day'; select public.repasa_conexiones()"); A.equal(B.json("select url from net.pedidos").length, 1); B.llama("borrar_conexion", { p_id: c.id }, U.ana); A.equal(envios().length, 0);
  nueva(); B.sql(`insert into public.uso_ia values ('crm:${e1}', current_date, 1000) on conflict (quien, dia) do update set n = 1000`); guarda("L2", DOC); A.equal(envios()[0].estado, "fallido"); A.match(envios()[0].detalle, /límite/);
});
test("envíos: cualquiera del equipo envía a mano, pero solo el propietario hace pruebas", base, () => {
  limpia(); const c = nueva(undefined, ["Ganada"]); guarda("L1", DOC); A.equal(envios().length, 0); A.equal(B.llama("pide_envio", { p_user: U.luis, p_op: "L1" }).ids.length, 1); A.match(B.llama("pide_envio", { p_user: U.otra, p_op: "L1" }).error, /no está/);
  A.match(B.llama("pide_prueba", { p_user: U.luis, p_conexion: c.id }).error, /Solo/); A.match(B.llama("pide_prueba", { p_user: U.otra, p_conexion: c.id }).error, /Solo/); A.equal(B.llama("pide_prueba", { p_user: U.ana, p_conexion: c.id }).ids.length, 1);
});
test("de punta a punta: la oportunidad llega a un receptor, que comprueba la firma y no la duplica", base, async () => {
  limpia(); const c = nueva("https://hooks.ejemplo.com/gancho", ["Nuevo", "Presentada"]), crm = new Map(), vistos = []; let cae = 1;
  const S = http.createServer((q, r) => { let s = ""; q.on("data", d => { s += d; }).on("end", () => { const [, t, v] = q.headers["x-adjudio-firma"].match(/^t=(\d+),v1=(\w+)$/); A.equal(v, crypto.createHmac("sha256", c.secreto).update(t + "." + s).digest("hex")); vistos.push(q.headers["x-adjudio-envio"]); if (cae-- > 0) { r.statusCode = 503; return r.end(); } const o = JSON.parse(s); crm.set(o.id, o); r.end("ok"); }); }).listen(0, "127.0.0.1"); await new Promise(r => S.once("listening", r));
  try {
    globalThis.__dns = undefined; globalThis.fetch = (u, i) => red(`http://127.0.0.1:${S.address().port}${new URL(u).pathname}`, i);
    const serv = await carga("conexiones", { rpc: async (f, a) => { try { return { data: B.llama(f, a), error: null }; } catch (error) { return { data: null, error }; } }, auth: { getUser: async t => ({ data: { user: { id: t } } }) } });
    // La base avisa como lo haría pg_net: con la dirección y la clave que guardó.
    const avisos = async () => { for (const p of B.json("select headers from net.pedidos")) A.equal((await serv(new Request("https://f.test", { method: "POST", headers: p.headers, body: "{}" }))).status, 202); B.sql("delete from net.pedidos"); };
    guarda("L1", DOC); await avisos(); A.equal(crm.size, 0); A.equal(envios()[0].estado, "pendiente"); B.sql("update public.envios set proximo = now(); select public.repasa_conexiones()"); await avisos(); A.equal(crm.get("L1").etapa, "Nuevo"); A.equal(vistos[0], vistos[1], "el reintento lleva el mismo número de envío");
    etapa("L1", "Presentada"); await avisos(); A.equal(crm.size, 1); A.equal(crm.get("L1").etapa, "Presentada"); A.ok(!/SECRETO|80000/.test(JSON.stringify([...crm])));
    const pide = async (x, u = U.ana) => (await serv(new Request("https://f.test", { method: "POST", headers: { Authorization: "Bearer " + u }, body: JSON.stringify(x) }))).json();
    A.deepEqual(await pide({ accion: "enviar", op: "L1" }, U.luis), { envios: [{ nombre: "Zapier", ok: true, detalle: "Recibido", reintenta: false }] }); A.equal((await pide({ accion: "prueba", id: c.id })).envios[0].ok, true); A.ok(crm.has("PRUEBA-ADJUDIO")); A.deepEqual(envios().map(e => e.estado), ["enviado", "enviado", "enviado", "enviado"]);
  } finally { S.close(); S.closeAllConnections(); globalThis.fetch = red; }
});
test("api: cada clave lee solo lo de su empresa y deja de valer al anularla", base, () => {
  limpia(); for (let i = 0; i < 3; i++) guarda("L" + i, { ...DOC, estado: i ? "Go" : "Nuevo" }); guarda("FUERA", { ...DOC, estado: "" }); guarda("M1", DOC, U.otra, e2);
  const h = t => crypto.createHash("sha256").update(t).digest("hex"), k = h(B.llama("crear_llave_api", { p_nombre: "x" }, U.ana)), k2 = h(B.llama("crear_llave_api", { p_nombre: "y" }, U.otra)), v = (a = {}, q = k) => B.llama("consulta_api", { p_huella: q, ...a });
  const r = v(); A.equal(r.estado, 200); A.equal(r.oportunidades.length, 3); A.ok(!/SECRETO|M1|FUERA|80000/.test(JSON.stringify(r))); A.deepEqual(v({}, k2).oportunidades.map(x => x.id), ["M1"]); A.deepEqual(v({ p_id: "M1" }).oportunidades, []); A.equal(v({ p_etapa: "Preparando oferta" }).oportunidades.length, 2);
  const p = [v({ p_limite: 2 }), v({ p_limite: 2, p_salto: 2 })]; A.deepEqual(p.map(x => [x.oportunidades.length, x.hay_mas]), [[2, true], [1, false]]); A.equal(new Set(p.flatMap(x => x.oportunidades.map(y => y.id))).size, 3); A.equal(v({ p_desde: "2999-01-01" }).oportunidades.length, 0); A.ok(B.json("select usada from public.llaves_api where usada is not null").length === 2);
  A.equal(v({}, h("otra")).estado, 401); B.sql("update public.empresas set prueba_hasta = now() - interval '1 day'"); A.equal(v().estado, 403); B.llama("anular_llave_api", { p_id: B.json("select id from public.llaves_api", U.ana)[0].id }, U.ana); A.equal(v().estado, 401);
});
