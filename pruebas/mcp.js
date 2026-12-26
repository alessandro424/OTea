// El conector MCP se prueba entero con una base de datos simulada.
const { test } = require("node:test"), A = require("node:assert"), fs = require("fs"), path = require("path"), os = require("node:os"), crypto = require("node:crypto"), { pathToFileURL } = require("node:url");
const F = path.join(__dirname, "../supabase/functions/mcp/index.ts"), SRC = fs.readFileSync(F, "utf8").replace(/\r\n/g, "\n"), sabe = { skip: !process.features.typescript };
const T = "lr_" + "a".repeat(64), dia = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const DATOS = { "meta.json": [{ fecha: dia(0), hora: "06:30" }], "competencia.json": [{ id: "c1", ids: ["L1"], n: 20, lic: 5, baja: 12, top: [["ACME", 4]], prev: [] }],
  "licitaciones.json": [["L1", "Servicio de limpieza de colegios públicos", "Andalucía", 90000, "90911200", 12], ["L2", "Obras de asfaltado de caminos", "Galicia", 300000, "45233000", 20], ["L3", "Limpieza de oficinas municipales", "Madrid", 50000, "90911200", -2]].map(([id, t, ccaa, imp, cpv, d]) => ({ id, src: "PLACSP", t, o: "Ayuntamiento", ccaa, imp, cpv: [cpv], lim: dia(d), est: "Abierta", url: "https://x.es/" + id })),
  "vencimientos.json": [{ id: "G1", t: "Limpieza de centros deportivos", o: "Diputación", ccaa: "Aragón", adj: "ACME", imp: 1e5, ini: dia(-300), fin: dia(60), lic: 4, url: "https://x.es/g" }, { id: "G2", t: "Suministro de víveres", o: "Diputación", adj: "B", ini: dia(-300), fin: dia(60), url: "https://x.es/h" }] };
async function monta(o = {}) {
  const e = { emp: { prueba_hasta: new Date(Date.now() + 1e7).toISOString(), estado: "prueba" }, docs: { "config/criterios": { lineas: { limp: 1 } }, "seguimiento/L1": { t: "Limpieza de colegios", estado: "En estudio", responsable: "Eva", tareas: [{ t: "Leer el pliego", f: dia(2) }, { t: "Hecha", h: "x" }], coment: [{ t: "secreto" }] }, "seguimiento/L9": { t: "Vieja", estado: "Go" } }, usos: 0, max: 500, llave: T, ...o };
  const q = (t, f = {}) => ({ select: () => q(t, f), eq: (k, v) => q(t, { ...f, [k]: v }), match: m => q(t, { ...f, ...m }), update: () => ({ eq: async () => { e.usada = 1; return {}; } }),
    limit: async () => ({ data: Object.entries(e.docs).filter(([k]) => k.startsWith(f.col + "/")).map(([k, data]) => ({ id: k.split("/")[1], data })), error: null }),
    maybeSingle: async () => ({ error: null, data: t === "llaves_mcp" ? f.huella === crypto.createHash("sha256").update(e.llave || "").digest("hex") ? { user_id: "u", usada: null, miembros: { empresa_id: "e1", empresas: e.emp } } : null : e.docs[f.col + "/" + f.id] ? { data: e.docs[f.col + "/" + f.id] } : null }) });
  globalThis.__mcp = { from: t => q(t), rpc: async (n, a) => { A.equal(n, "gasta_ia"); A.equal(a.p_quien, "mcp:e1"); return { data: ++e.usos <= e.max, error: null }; }, storage: { from: () => ({ download: async f => ({ data: new Blob([JSON.stringify(DATOS[f])]) }) }) } };
  let serv; globalThis.Deno = { env: { get: () => "" }, serve: h => { serv = h; } }; const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mcp-")), f = path.join(dir, "i.mts");
  fs.writeFileSync(f, SRC.replace(/^import .*supabase-js.*$/m, "const createClient = () => (globalThis as any).__mcp;")); await import(pathToFileURL(f)); fs.rmSync(dir, { recursive: true });
  const pide = async (m, t = T, i = {}) => { const r = await serv(new Request("https://f.test/mcp/" + t, { method: "POST", body: JSON.stringify(m), ...i })), s = await r.text(); return [r.status, s && JSON.parse(s)]; };
  const usa = async (name, args = {}) => { const [, r] = await pide({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }); return r.error ? r : r.result.isError ? { fallo: r.result.content[0].text } : JSON.parse(r.result.content[0].text); };
  return { e, pide, usa, serv: r => serv(r) };
}
test("mcp: el fichero publicado sale de la fuente y del motor actual", { skip: !fs.existsSync(path.join(__dirname, "../web/dist/motor.js")) }, () => { A.equal(require("../web/mcp.js").arma(), SRC); A.ok(!/irontec|ironsys|ivgrowth/i.test(SRC)); });
test("mcp: sin un enlace válido no responde", sabe, async () => {
  const { pide, serv } = await monta(), m = { jsonrpc: "2.0", id: 1, method: "tools/list" };
  A.equal((await pide(m, "lr_" + "b".repeat(64)))[0], 401); A.equal((await pide(m, "mcp"))[0], 401); A.equal((await pide(m))[0], 200); A.equal((await pide(m, "", { headers: { Authorization: "Bearer " + T } }))[0], 200);
  const v = await serv(new Request("https://f.test/mcp")); A.equal(v.status, 405); A.equal(v.headers.get("access-control-allow-origin"), "*"); A.equal((await pide({ jsonrpc: "2.0", method: "notifications/initialized" }))[0], 202);
});
test("mcp: un enlace cambiado o anulado deja de valer al momento", sabe, async () => {
  const { pide, e } = await monta(), m = { jsonrpc: "2.0", id: 1, method: "tools/list" }; A.equal((await pide(m))[0], 200);
  const nuevo = "lr_" + "c".repeat(64); e.llave = nuevo; A.equal((await pide(m))[0], 401); A.equal((await pide(m, nuevo))[0], 200); e.llave = null; for (const t of [T, nuevo]) A.equal((await pide(m, t))[0], 401);
});
test("mcp: vale para Claude, ChatGPT y Gemini", sabe, async () => {
  const { pide, serv } = await monta(), ini = v => pide({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: v } }).then(([, r]) => r.result.protocolVersion);
  for (const v of ["2025-03-26", "2025-06-18", "2025-11-25"]) A.equal(await ini(v), v); A.equal(await ini("2026-07-28"), "2025-11-25"); A.equal(await ini(undefined), "2025-11-25");
  // Un cliente más nuevo tiene que recibir un 400 que no sea del protocolo: así empieza de nuevo con «initialize».
  const con = v => ({ headers: { "MCP-Protocol-Version": v } }), [s, r] = await pide({ jsonrpc: "2.0", id: 1, method: "server/discover", params: {} }, T, con("2026-07-28")); A.equal(s, 400); A.equal(r.jsonrpc, undefined);
  A.equal((await pide({ jsonrpc: "2.0", id: 1, method: "tools/list" }, T, con("2025-11-25")))[0], 200);
  // Sin estas etiquetas, ChatGPT y Gemini tratan cada consulta como un cambio y piden permiso.
  const [, l] = await pide({ jsonrpc: "2.0", id: 2, method: "tools/list" }); for (const t of l.result.tools) { A.ok(t.title && t.description, t.name); A.deepEqual({ ...t.annotations, title: 0 }, { title: 0, readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }, t.name); }
  const v = await serv(new Request("https://f.test/mcp")); A.equal(v.headers.get("allow"), "POST"); A.match(await v.text(), /Claude, ChatGPT o Gemini/);
});
test("mcp: responde con la puntuación y el pipeline de la empresa", sabe, async () => {
  const { pide, usa, e } = await monta(), [, i] = await pide({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } }); A.equal(i.result.serverInfo.name, "adjudio");
  const [, l] = await pide({ jsonrpc: "2.0", id: 2, method: "tools/list" }); A.ok(l.result.tools.length === 5 && l.result.tools.every(t => t.annotations.readOnlyHint));
  const r = await usa("resumen"); A.equal(r.total, 2); A.equal(r.mejores[0].id, "L1"); A.equal(r.mejores[0].actividad, "Limpieza");
  const b = await usa("buscar_licitaciones", { texto: "limpieza", comunidad: "andalucia" }); A.deepEqual(b.licitaciones.map(x => x.id), ["L1"]);
  const v = await usa("ver_licitacion", { id: "L1" }); A.equal(v.competencia.ofertas_media, 5); A.equal(v.precio_orientativo, 79200); A.match((await usa("ver_licitacion", { id: "no" })).fallo, /No hay ninguna/);
  A.deepEqual((await usa("contratos_que_se_renuevan")).contratos.map(x => x.proveedor_actual), ["ACME"]);
  const p = await usa("ver_pipeline"); A.equal(p.oportunidades, 2); A.ok(!JSON.stringify(p).includes("secreto")); A.deepEqual(p.pipeline.find(x => x.id === "L1").tareas_pendientes.map(t => t.tarea), ["Leer el pliego"]); A.equal((await usa("ver_pipeline", { etapa: "Preparando oferta" })).oportunidades, 1);
  A.equal((await usa("toString")).error.code, -32602); A.equal(e.usada, 1);
});
test("mcp: respeta el límite diario y el fin de la prueba", sabe, async () => {
  const a = await monta({ max: 1 }); await a.usa("resumen"); A.match((await a.usa("resumen")).fallo, /límite/);
  const b = await monta({ emp: { prueba_hasta: "2020-01-01", estado: "prueba" } }); A.match((await b.usa("ver_pipeline")).fallo, /ha terminado/); A.equal((await monta({ emp: { prueba_hasta: "2020-01-01", estado: "active" } })).e.usos, 0);
});
