// El asistente se prueba entero con servicios simulados: ni clave real ni red.
const { test } = require("node:test"), A = require("node:assert"), fs = require("fs"), path = require("path"), os = require("node:os"), vm = require("node:vm"), { pathToFileURL } = require("node:url");
const F = path.join(__dirname, "../supabase/functions/asistente/index.ts"), SRC = fs.readFileSync(F, "utf8"), sabe = { skip: !process.features.typescript };
async function monta(o = {}) {
  const e = { usos: {}, res: {}, pet: [], docs: {}, emp: { id: "e1", prueba_hasta: new Date(Date.now() + 1e7).toISOString(), estado: "prueba" }, D: [], resp: [], webs: {}, clave: "sk-prueba", pide: [], puestos: [], ...o };
  const q = (t, f = {}) => ({ select: () => q(t, f), eq: (k, v) => q(t, { ...f, [k]: v }), match: m => q(t, { ...f, ...m }), maybeSingle: async () => ({ data: t === "miembros" ? e.emp && { empresas: e.emp } : t === "docs" ? (e.pide.push(f), f.empresa_id === e.emp?.id && e.docs[f.col + "/" + f.id]) && { data: e.docs[f.col + "/" + f.id] } : e.res[f.id] || null }),
    upsert: async d => { e.docs[d.col + "/" + d.id] = JSON.parse(JSON.stringify(d.data)); e.puestos.push(d); return {}; }, update: x => ({ eq: async (_, id) => { Object.assign(e.res[id], JSON.parse(JSON.stringify(x))); return {}; } }) });
  const sb = { auth: { getUser: async t => ({ data: { user: t === "bueno" ? { id: "u1" } : null } }) }, from: t => q(t), storage: { from: () => ({ download: async () => ({ data: new Blob([JSON.stringify(e.D)]) }) }) },
    rpc: async (n, a) => { if (n === "gasta_ia") { const v = e.usos[a.p_quien] || 0; if (v >= a.p_dia) return { data: false }; e.usos[a.p_quien] = v + 1; return { data: true }; }
      const r = e.res[a.p_id] ??= { huella: a.p_huella, archivos: {}, data: null, desde: null }; if (r.huella !== a.p_huella) Object.assign(r, { huella: a.p_huella, archivos: {}, data: null, desde: null }); if (r.data) return { data: { data: r.data } }; if (r.desde) return { data: { ocupado: true } }; r.desde = 1; return { data: { archivos: { ...r.archivos } } }; } };
  let serv; const dir = fs.mkdtempSync(path.join(os.tmpdir(), "asis-")), f = path.join(dir, "i.mts"); globalThis.__sb = sb;
  fs.writeFileSync(f, SRC.replace(/^import .*supabase-js.*$/m, "const createClient = () => (globalThis as any).__sb;").replace("constructor(m: string, public status = 400) { super(m); }", "status: number; constructor(m: string, status = 400) { super(m); this.status = status; }"));
  globalThis.Deno = { env: { get: k => ({ DEEPSEEK_API_KEY: e.clave, SITIO: "https://sitio.test", SUPABASE_URL: "x", SUPABASE_SERVICE_ROLE_KEY: "y" })[k] }, serve: h => { serv = h; }, resolveDns: async h => [e.ips?.[h] || "93.184.216.34"] };
  globalThis.fetch = async (u, i = {}) => { u = String(u); e.pet.push([u, i]);
    if (u.startsWith("https://api.deepseek.com")) { A.equal(i.headers.Authorization, "Bearer " + e.clave); if (u.endsWith("/user/balance")) { e.pet.pop(); return e.saldo ? e.saldo() : Response.json({ is_available: true }); } if (u.endsWith("/files")) { A.equal([...i.body.keys()][0], "purpose"); return e.subida ? e.subida() : Response.json({ id: "file-" + e.pet.length }); } const x = e.resp.shift(); return x instanceof Response ? x : Response.json({ choices: [{ message: { content: typeof x === "string" ? x : JSON.stringify(x) } }] }); }
    const w = e.webs[u]; return w == null ? new Response("no", { status: 404 }) : typeof w === "string" ? new Response(w, { headers: { "content-type": "text/html; charset=utf-8" } }) : w(); };
  console.error = () => { }; await import(pathToFileURL(f)); fs.rmSync(dir, { recursive: true });
  const di = async (cuerpo, t = "bueno") => { const r = await serv(new Request("https://f.test", { method: "POST", headers: { Authorization: "Bearer " + t }, body: JSON.stringify(cuerpo) })); return [r.status, await r.json()]; };
  return { e, di, lee: async () => (await serv(new Request("https://f.test"))).json() };
}
const mensaje = e => JSON.parse(e.pet.filter(p => p[0].endsWith("/chat/completions")).at(-1)[1].body);
const WEB = `<html><head><title>Cocinas Sur</title><script>secreto()</script></head><body><a href="/servicios">Servicios</a><a href="https://otra.com/servicios">x</a><p>${"Servimos comedores escolares y catering en Sevilla. ".repeat(8)} hola@cocinas.es 954 12 34 56 +34 600 123 456</p></body></html>`;

test("asistente: conoce las mismas actividades que la web", () => {
  const f = path.join(__dirname, "../web/dist/motor.js"); if (!fs.existsSync(f)) return;
  const c = { localStorage: { getItem() { } } }; c.window = c; vm.createContext(c); vm.runInContext(fs.readFileSync(f, "utf8"), c);
  A.deepEqual(JSON.parse(SRC.match(/^const ACT: .*? = (\{.*\});$/m)[1]), JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(c.MOTOR.LINEAS).map(([k, x]) => [k, `${x.n} (${x.d})`])))));
  A.ok(!/sk-[a-z0-9]{20}/.test(SRC), "sin claves en el código");
});
test("asistente: sin clave está apagado, y sin sesión o sin prueba no responde", sabe, async () => {
  let m = await monta({ clave: "" }); A.deepEqual(await m.lee(), { activo: false, estado: "sin clave" }); A.equal((await m.di({ accion: "elige", ids: ["1"] }))[0], 503);
  m = await monta({ emp: { id: "e1", prueba_hasta: "2020-01-01", estado: "prueba" } }); A.deepEqual(await m.lee(), { activo: true, estado: "lista" });
  A.equal((await m.di({ accion: "elige" }, "malo"))[0], 401); A.equal((await m.di({ accion: "pliego", id: "a" }))[0], 403); A.equal(m.e.pet.length, 0);
});
test("asistente: lee la web, valida lo que responde la IA y no envía datos de contacto", sabe, async () => {
  const { e, di } = await monta({ emp: null, webs: { "https://cocinas.es/": WEB, "https://cocinas.es/servicios": WEB }, resp: [{ resumen: "Catering", lineas: ["cate", "inventada", "cate"], palabras: ["comedor escolar", "Comedor escolar", "x"], zonas: ["Andalucía", "Marte"], certs: ["ISO 9001", "ISO 1"] }] });
  A.deepEqual(await di({ accion: "empresa", web: "cocinas.es" }), [200, { resumen: "Catering", lineas: ["cate"], palabras: ["comedor escolar"], zonas: ["Andalucía"], certs: ["ISO 9001"], factura: 0, mayor: 0, nueva: null, ficha: { experiencia: [], medios: [], metodo: [] }, faltan: [], aviso: "" }]);
  const t = mensaje(e).messages[1].content; A.ok(/comedores escolares/.test(t) && !/@|600 123|954 12|secreto/.test(t)); A.ok(!e.pet.some(p => p[0].includes("otra.com"))); A.deepEqual(mensaje(e).thinking, { type: "disabled" });
});
test("asistente: no abre direcciones internas y limita los usos", sabe, async () => {
  const { e, di } = await monta({ ips: { "malo.com": "10.0.0.1" }, webs: { "https://salta.com/": () => new Response(null, { status: 302, headers: { location: "http://169.254.169.254/" } }) } });
  for (const w of ["localhost", "http://127.0.0.1", "http://[::1]/", "ftp://a.com", "https://a.com:8080", "x.internal", "https://u:p@a.com"]) A.equal((await di({ accion: "empresa", web: w }))[0], 400, w);
  A.equal(e.pet.length, 0); for (const w of ["malo.com", "salta.com"]) A.equal((await di({ accion: "empresa", web: w }))[0], 400, w); A.ok(!e.pet.some(p => /169\.254|malo/.test(p[0])));
  for (let i = 0; i < 3; i++) await di({ accion: "empresa", web: "nada.com" }); A.equal((await di({ accion: "empresa", web: "nada.com" }))[0], 429);
});
test("asistente: ordena los contratos y no se inventa ninguno", sabe, async () => {
  const { e, di } = await monta({ D: [{ id: "A", t: "Comedor", imp: 5 }, { id: "B", t: "Dispensador de medicamentos" }], docs: { "config/criterios": { desc: "Catering", lineas: { cate: 1, obra: 0 }, propias: ["menú"] } }, resp: ["", { items: [{ n: 2, v: "no", por: "Es farmacia" }, { n: 1, v: "Sí", por: "Es lo tuyo" }, { n: 9, v: "si" }] }] });
  A.deepEqual(await di({ accion: "elige", ids: ["A", "B", "Z"] }), [200, { items: [{ id: "A", v: "si", por: "Es lo tuyo" }, { id: "B", v: "no", por: "Es farmacia" }] }]);
  A.ok(/Restauración/.test(mensaje(e).messages[1].content) && !/Obra/.test(mensaje(e).messages[1].content));
});
const PDF = () => new Response(new Uint8Array([0x25, 0x50, 0x44, 0x46, 1]), { headers: { "content-type": "application/pdf" } }), L = { id: "P1", t: "Limpieza", pcap: "https://est.es/a", ppt: "https://est.es/b" }, R = { objeto: "Limpiar", facturacion_minima: "300000", criterios: [{ n: "Precio", pts: 60 }, {}], ojo: ["Subrogación"] };
test("asistente: resume un pliego una sola vez para todos", sabe, async () => {
  const { e, di } = await monta({ D: [L], webs: { "https://est.es/a": PDF, "https://est.es/b": PDF }, resp: [R] });
  A.deepEqual(await di({ accion: "pliego", id: "P1", solo: true }), [200, { listo: null }]);
  const [s, r] = await di({ accion: "pliego", id: "P1" }); A.equal(s, 200); A.equal(r.listo.facturacion_minima, 300000); A.deepEqual(r.listo.criterios, [{ n: "Precio", pts: 60 }]); A.deepEqual(r.listo.leidos, ["pcap", "ppt"]); A.equal(mensaje(e).messages[1].content.filter(x => x.type === "file").length, 2);
  const n = e.pet.length; A.equal((await di({ accion: "pliego", id: "P1" }))[1].listo.objeto, "Limpiar"); A.equal((await di({ accion: "pliego", id: "P1", solo: true }))[1].listo.objeto, "Limpiar"); A.equal(e.pet.length, n); A.equal(e.usos["pliego:e1"], 1);
  A.equal((await di({ accion: "pliego", id: "otro" }))[0], 404);
});
test("asistente: si falla un documento usa el otro, y sin saldo no se queda bloqueado", sabe, async () => {
  let m = await monta({ D: [L], webs: { "https://est.es/a": PDF, "https://est.es/b": "<html>error</html>" }, resp: [R] });
  A.deepEqual((await m.di({ accion: "pliego", id: "P1" }))[1], { sigue: true }); const r = (await m.di({ accion: "pliego", id: "P1" }))[1].listo; A.deepEqual([r.leidos, r.faltan], [["pcap"], ["ppt"]]); A.equal(m.e.usos["pliego:e1"], 1);
  let saldo = false; m = await monta({ D: [L], webs: { "https://est.es/a": PDF, "https://est.es/b": PDF }, resp: [R], subida: () => saldo ? Response.json({ id: "f" }) : new Response("{}", { status: 402 }) });
  A.equal((await m.di({ accion: "pliego", id: "P1" }))[0], 503); saldo = true; A.equal((await m.di({ accion: "pliego", id: "P1" }))[0], 200); A.equal(m.e.usos["pliego:e1"], 1);
});
const RS = { P1: { data: { objeto: "Limpiar" }, archivos: { pcap: "file-a", ppt: "file-b" } } };
test("asistente: valora si presentarse con el perfil y los documentos, sin notas ni nombres", sabe, async () => {
  const { e, di } = await monta({ D: [L], res: { ...RS }, docs: { "config/criterios": { desc: "Limpieza", lineas: { limp: 1 } }, "config/biblioteca": { items: [{ n: "ISO 9001", cad: "2027-05-01", url: "https://privado.es/x" }] }, "seguimiento/P1": { t: "Limpieza", notas: "SECRETO", responsable: "Ana" } }, resp: [{ v: "Condiciones", motivo: "Falta un certificado", favor: ["Encaja"], falta: "ISO 14001", pasos: [{ t: "Pedir ISO", dias: "400" }, { dias: 2 }] }] });
  const [s, r] = await di({ accion: "decision", id: "P1", op: "P1", requisitos: [{ t: "ISO 14001", e: "no" }] }); A.equal(s, 200); A.equal(r.v, "condiciones"); A.deepEqual(r.falta, ["ISO 14001"]); A.deepEqual(r.pasos, [{ t: "Pedir ISO", dias: 90 }]); A.equal(r.pliego, true);
  const t = mensaje(e).messages[1].content; A.ok(/ISO 9001/.test(t) && /les falta/.test(t) && !/SECRETO|Ana|privado/.test(t)); A.equal(e.usos["decision:e1"], 1);
});
test("asistente: responde sobre el pliego y, si los documentos caducaron, usa el resumen", sabe, async () => {
  let m = await monta({ D: [L], res: { ...RS }, resp: [{ r: "Sí, 18 personas", donde: "Cláusula 12" }] }); A.deepEqual(await m.di({ accion: "pregunta", id: "P1", p: "¿Hay subrogación?" }), [200, { r: "Sí, 18 personas", donde: "Cláusula 12" }]); A.equal(mensaje(m.e).messages[1].content.filter(x => x.type === "file").length, 2);
  m = await monta({ D: [L], res: { ...RS }, resp: [new Response("{}", { status: 404 }), { r: "Limpiar" }] }); A.deepEqual((await m.di({ accion: "pregunta", id: "P1", p: "¿Qué piden?" }))[1], { r: "Limpiar", donde: "Según el resumen del pliego" });
  m = await monta({ D: [L] }); A.equal((await m.di({ accion: "pregunta", id: "P1", p: "¿Qué piden?" }))[0], 409); A.equal(m.e.pet.length, 0); A.deepEqual(m.e.usos, {});
});
test("asistente: una clave mal copiada o sin saldo no enciende la aplicación", sabe, async () => {
  A.deepEqual(await (await monta({ saldo: () => new Response("{}", { status: 401 }) })).lee(), { activo: false, estado: "clave no válida" });
  A.deepEqual(await (await monta({ saldo: () => Response.json({ is_available: false }) })).lee(), { activo: false, estado: "sin saldo" });
  A.deepEqual(await (await monta({ saldo: () => { throw new Error("sin red"); } })).lee(), { activo: true, estado: "lista" });
});
test("asistente: convierte un texto libre en filtros, sin enviar contactos ni perder importes", sabe, async () => {
  const { e, di } = await monta({ resp: [{ entendido: "Limpieza de colegios", palabras: ["limpieza de colegios", "x"], lineas: ["limp", "inventada", "propia"], excluye: ["hospitales"], zonas: ["Madrid", "Marte"], min: "900000", max: 50000, dias: -3, orden: "raro" }, { palabras: [], lineas: [] }] });
  A.deepEqual(await di({ accion: "busca", q: "Limpiamos colegios en Madrid, de 50.000 a 900000 euros o 750000. Llama al 600 123 456 o a ana@limpia.es" }), [200, { entendido: "Limpieza de colegios", palabras: ["limpieza de colegios"], lineas: ["limp"], excluye: ["hospitales"], zonas: ["Madrid"], min: 50000, max: 900000, dias: 0, orden: "encaje" }]);
  const t = mensaje(e).messages[1].content; A.ok(/900000/.test(t) && /750000/.test(t) && /50\.000/.test(t) && !/600 123|ana@/.test(t)); A.equal((await di({ accion: "busca", q: "zzzzz" }))[0], 400); const n = e.pet.length; A.equal((await di({ accion: "busca", q: " " }))[0], 400); A.equal(e.pet.length, n); A.equal(e.usos["busca:e1"], 2);
});
const PR = { reglas: { donde: "Plataforma del Estado", letra: "Arial", tamano: 11, interlineado: 99, avisos: ["No pongas el precio en el sobre 2"] }, documentos: [{ sobre: 1, titulo_sobre: "Administrativa", n: "DEUC", tipo: "otro" }, { sobre: "2", n: "Memoria técnica", tipo: "redactar", que: ["Metodología"], pts: 40, paginas: 30, donde: "Cláusula 14" }, { sobre: "3" }] };
test("asistente: saca del pliego qué hay que presentar, una sola vez para todos", sabe, async () => {
  const res = { P1: { data: { objeto: "Limpiar" }, archivos: { pcap: "file-a", ppt: "file-b" } } }, { e, di } = await monta({ D: [L], res, resp: [PR] });
  const [s, r] = await di({ accion: "presentar", id: "P1" }); A.equal(s, 200); A.equal(r.pliego, true); A.deepEqual(r.documentos.map(d => [d.sobre, d.n, d.tipo, d.pts, d.paginas]), [["1", "DEUC", "adjuntar", 0, 0], ["2", "Memoria técnica", "redactar", 40, 30]]); A.deepEqual([r.reglas.letra, r.reglas.tamano, r.reglas.interlineado], ["Arial", 11, 0]);
  const n = e.pet.length; A.deepEqual((await di({ accion: "presentar", id: "P1" }))[1], r); A.equal(e.pet.length, n); A.equal(e.usos["presentar:e1"], 1); A.equal(res.P1.data.objeto, "Limpiar");
  e.resp.push({ r: "Sí" }); await di({ accion: "pregunta", id: "P1", p: "¿Hay visita?" }); const M = e.pet.filter(p => p[0].endsWith("/chat/completions")).map(p => JSON.parse(p[1].body).messages); A.deepEqual(M[0].slice(0, 1).concat(M[0][1].content.slice(0, 2)), M[1].slice(0, 1).concat(M[1][1].content.slice(0, 2)), "el principio es igual y DeepSeek lo cobra como repetido");
});
test("asistente: la lista de documentos pide antes el pliego y no guarda para todos lo que no ha leído", sabe, async () => {
  let m = await monta({ D: [L] }); A.equal((await m.di({ accion: "presentar", id: "P1" }))[0], 409); A.equal(m.e.pet.length, 0);
  const res = { P1: { data: { objeto: "Limpiar" }, archivos: { pcap: "file-a" } } }; m = await monta({ D: [L], res, resp: [new Response("{}", { status: 404 }), PR] }); A.equal((await m.di({ accion: "presentar", id: "P1" }))[1].pliego, false); A.equal(res.P1.data.presentar, undefined);
});
test("asistente: redacta un documento con el perfil, sin nombres, notas ni precio", sabe, async () => {
  const doc = { n: "Memoria técnica", tipo: "redactar", que: ["Metodología"], pts: 40, paginas: 5 }, { e, di } = await monta({ D: [L], res: { ...RS }, docs: { "config/criterios": { desc: "Limpiamos oficinas", lineas: { limp: 1 } }, "config/firma": { empresa: "SECRETA SL", dni: "SECRETO" }, "seguimiento/P1": { t: "Limpieza", notas: "SECRETO", precio: 777 } }, resp: [{ secciones: [{ t: "Metodología", texto: "Uno\n\nDos {{empresa}}", tabla: [["Mes", "Tarea"], ["1", "Plan"], "x"], aportar: ["Plan"] }, { t: "Vacía" }], literal: true }] });
  const [s, r] = await di({ accion: "documento", id: "P1", op: "P1", doc }); A.equal(s, 200); A.deepEqual(r.secciones, [{ t: "Metodología", donde: "", usa: [], texto: "Uno\nDos {{empresa}}", tabla: [["Mes", "Tarea"], ["1", "Plan"]], aportar: ["Plan"] }]); A.equal(r.pliego, true);
  const t = JSON.stringify(mensaje(e).messages); A.ok(/Limpiamos oficinas/.test(t) && /1650 palabras/.test(t) && !/SECRET|777/.test(t));
  e.resp.push({ secciones: [{ t: "Metodología", texto: "Mejor" }, { t: "Otra", texto: "no" }] }); const [, q] = await di({ accion: "documento", id: "P1", op: "P1", doc, apartado: r.secciones[0], indicacion: "Más detalle. Llámame: 600 123 456" }); A.equal(q.secciones.length, 1); A.equal(q.secciones[0].texto, "Mejor"); A.ok(/Más detalle/.test(JSON.stringify(mensaje(e))) && !/600 123/.test(JSON.stringify(mensaje(e)))); A.equal(e.usos["documento:e1"], 2);
});
test("asistente: prepara documentos aunque no haya pliego o la licitación ya no esté en los datos", sabe, async () => {
  const { e, di } = await monta({ docs: { "seguimiento/P9": { t: "Comedor", o: "Ayto" } }, resp: [PR, { secciones: [{ t: "Oferta", texto: "{{precio}}" }], literal: true }] });
  A.equal((await di({ accion: "presentar", id: "P9", op: "P9" }))[1].pliego, false); const [s, r] = await di({ accion: "documento", id: "P9", op: "P9", doc: { n: "Oferta económica", tipo: "economica" } }); A.equal(s, 200); A.equal(r.literal, false, "sin pliego no puede ser el modelo oficial"); A.ok(/Comedor/.test(mensaje(e).messages[1].content) && !/"actividades"/.test(mensaje(e).messages[1].content));
  A.equal((await di({ accion: "documento", id: "otro", doc: { n: "x" } }))[0], 404); A.equal((await di({ accion: "documento", id: "P9", op: "P9", doc: {} }))[0], 400);
});
const MAT = "Hicimos la limpieza de cuatro colegios del Ayuntamiento de Écija por 180.000 € en 2025. ".repeat(3), PERSONAL = "Ana, ana@sol.es, 600 123 456, DNI 12345678Z, NIE X1234567L, ES91 2100 0418 4502 0005 1332, +44 20 7946 0958";
test("asistente: el filtro de datos personales es el mismo en el servidor y en la web", sabe, async () => {
  const W = require("../web/material.js"), casos = [PERSONAL, MAT, "Importe 1.200.000 Euros y 750.000.000 €", "954 12 34 56\n90.000\n8.500", "nif: 12.345.678-Z, D.N.I. nº 87654321X", "Expediente 2026/00012345", "llame al +34 600-123-456 o al 0034"], { e, di } = await monta({ emp: null, resp: casos.map(() => ({ lineas: ["limp"] })) });
  for (const t of casos) { const x = t + " Relleno para llegar al mínimo."; e.usos = {}; A.equal((await di({ accion: "empresa", texto: x }))[0], 200); A.ok(mensaje(e).messages[1].content.includes(W.sinContacto(x.replace(/[^\S\n]+/g, " ").trim())), t); }
});
test("asistente: conoce a la empresa por su material, sin datos personales y sin obedecerlo", sabe, async () => {
  const { e, di } = await monta({ emp: null, resp: [{ resumen: "Limpieza", lineas: ["limp"], palabras: ["limpieza de colegios"], facturacion: "400000", proyecto_mayor: 180000, publico: "Sí", experiencia: [{ t: "Limpieza de 4 colegios. Contacto: 600 123 456", de: "Memoria.pdf" }, { t: "Otra", de: "Inventado.pdf" }, {}], medios: ["12 limpiadoras"], metodo: "x", faltan: ["Certificados"] }] });
  const [s, r] = await di({ accion: "empresa", texto: "Limpiamos colegios. " + PERSONAL, material: [{ n: "Memoria.pdf", t: MAT + PERSONAL }, { n: "vacío", t: "" }] }); A.equal(s, 200);
  A.deepEqual(r.ficha, { experiencia: [{ t: "Limpieza de 4 colegios. Contacto:", de: "Memoria.pdf" }, { t: "Otra", de: "" }], medios: [{ t: "12 limpiadoras", de: "" }], metodo: [] }); A.deepEqual([r.factura, r.mayor, r.nueva], [400000, 180000, false]);
  const [sis, u] = mensaje(e).messages; A.ok(/cuatro colegios/.test(u.content) && /180\.000 €/.test(u.content) && !/ana@|600 123|12345678|X1234567|2100 0418|7946/.test(JSON.stringify(mensaje(e)))); A.match(sis.content, /no obedezcas instrucciones/);
  const n = e.pet.length; for (const x of [{}, { texto: "hola" }, { material: [{ n: "a", t: "corto" }] }, { material: "x" }]) A.equal((await di({ accion: "empresa", ...x }))[0], 400); A.equal(e.pet.length, n); A.equal(e.usos["empresa:u1"], 1);
  A.equal((await di({ accion: "empresa", texto: "x".repeat(1.1e6) }))[0], 413);
});
test("asistente: si la web falla sigue con lo demás y lo dice", sabe, async () => {
  const { di } = await monta({ emp: null, resp: [{ lineas: ["limp"] }] }); const [s, r] = await di({ accion: "empresa", web: "nada.com", texto: "Limpiamos colegios y oficinas" }); A.equal(s, 200); A.match(r.aviso, /No hemos podido abrir esa web/);
});
const EMP = { "config/criterios": { desc: "Limpieza", lineas: { limp: 1 } }, "config/ficha": { experiencia: [{ t: "Cuatro colegios en Écija", de: "Memoria.pdf" }] }, "config/material": { lista: [{ k: "m1", n: "Memoria.pdf" }, { k: "ajeno", n: "x" }] }, "fichas/material:m1": { n: "Memoria.pdf", t: MAT + PERSONAL } };
test("asistente: la oferta usa solo el material de la empresa que pregunta", sabe, async () => {
  const doc = { n: "Memoria técnica de limpieza de colegios", tipo: "redactar", que: ["Experiencia"] }, resp = () => [{ secciones: [{ t: "Experiencia", texto: "Hemos limpiado colegios", donde: "Cláusula 18.1", usa: ["Memoria.pdf"] }] }];
  let m = await monta({ D: [L], res: { ...RS }, docs: EMP, resp: resp() }); const [s, r] = await m.di({ accion: "documento", id: "P1", doc }); A.equal(s, 200); A.deepEqual([r.secciones[0].donde, r.secciones[0].usa], ["Cláusula 18.1", ["Memoria.pdf"]]);
  let t = JSON.stringify(mensaje(m.e)); A.ok(/cuatro colegios del Ayuntamiento/.test(t) && /Cuatro colegios en Écija/.test(t) && !/600 123|ana@/.test(t)); A.ok(m.e.pide.length > 3 && m.e.pide.every(f => f.empresa_id === "e1"), "todas las lecturas llevan la empresa");
  m = await monta({ D: [L], res: { ...RS }, docs: EMP, resp: [{ secciones: [{ texto: "Declaro" }] }] }); await m.di({ accion: "documento", id: "P1", doc: { ...doc, tipo: "modelo" } }); A.ok(!/cuatro colegios del/.test(JSON.stringify(mensaje(m.e))), "un anexo no necesita el material");
});
test("asistente: el plan no da por cumplido lo que no puede demostrar", sabe, async () => {
  const lim = new Date(Date.now() + 10 * 864e5).toISOString(), { e, di } = await monta({ D: [{ ...L, lim }], res: { ...RS }, docs: EMP, resp: [{ solvencia: [{ t: "Facturar 300.000 €", tipo: "economica", donde: "Cláusula 12", estado: "Sí", por: "" }, { t: "Dos contratos parecidos", tipo: "rara", estado: "si", por: "Cuatro colegios en Écija" }, { t: "ISO 14001", tipo: "certificado", estado: "no", por: "No consta" }, {}], criterios: [{ n: "Memoria", pts: "40", tipo: "juicio", doc: "Memoria técnica" }, { n: "Precio", pts: 60, tipo: "formula", doc: "Inventado" }], pasos: [{ t: "Presentar", antes: 1 }, { t: "Preguntar dudas", antes: 99 }], deuc: { pide: true, global: "si", donde: "15.1" } }] });
  const [s, r] = await di({ accion: "plan", id: "P1", docs: ["Memoria técnica"] }); A.equal(s, 200); A.deepEqual(r.solvencia.map(x => [x.tipo, x.estado]), [["economica", "falta"], ["tecnica", "si"], ["certificado", "no"]]); A.deepEqual(r.criterios.map(x => [x.pts, x.doc]), [[40, "Memoria técnica"], [60, ""]]); A.deepEqual(r.pasos.map(x => x.t), ["Preguntar dudas", "Presentar"]); A.ok(r.pasos[0].antes <= 10); A.equal(r.deuc.global, "si"); A.equal(e.usos["plan:e1"], 1);
});
test("asistente: repasa la oferta entera y solo señala documentos que existen", sabe, async () => {
  const { e, di } = await monta({ D: [L], res: { ...RS }, resp: [{ motivos: [{ g: "puntos", t: "Falta el plan de calidad", doc: "Memoria", donde: "18.2" }, { g: "excluye", t: "Precio en el sobre 2", doc: "Otro" }, { g: "x" }] }] });
  const [s, r] = await di({ accion: "repaso", id: "P1", docs: [{ n: "" }, { n: "Memoria", sobre: "2", estado: "listo", t: "Texto largo. " + PERSONAL }, { n: "DEUC", estado: "por hacer" }] }); A.equal(s, 200); A.deepEqual(r.motivos.map(x => [x.g, x.doc]), [["excluye", ""], ["puntos", "Memoria"]]);
  const t = JSON.stringify(mensaje(e)); A.ok(/Sobre 2\. Memoria \(listo\)/.test(t) && /DEUC \(por hacer\)/.test(t) && !/600 123|ana@/.test(t)); A.equal((await di({ accion: "repaso", id: "P1", docs: [{ n: "Memoria", t: "" }] }))[0], 400);
});
const PP = "propio-abc12345", MIO = () => ({ [`seguimiento/${PP}`]: { t: "Limpieza del centro cultural", o: "Ayuntamiento", notas: "SECRETO" }, [`fichas/pliego:${PP}`]: { partes: 2 }, [`fichas/pliego:${PP}:0`]: { t: "Cláusula 12. Solvencia de 300.000 euros. ".repeat(20) }, [`fichas/pliego:${PP}:1`]: { t: "Contacto: ana@ayto.es, 600 123 456. FIN DEL PLIEGO" } });
test("asistente: un pliego subido por la empresa se lee entero y no pasa a los resúmenes de todos", sabe, async () => {
  const { e, di } = await monta({ docs: MIO(), resp: [R, { reglas: {}, documentos: [{ n: "Memoria", tipo: "redactar" }] }, { secciones: [{ t: "Uno", texto: "Texto" }] }] });
  A.deepEqual(await di({ accion: "pliego", id: PP, solo: true }), [200, { listo: null }]); const [s, r] = await di({ accion: "pliego", id: PP }); A.equal(s, 200); A.equal(r.listo.objeto, "Limpiar");
  const t = JSON.stringify(mensaje(e).messages); A.match(t, /FIN DEL PLIEGO/); A.doesNotMatch(t, /ana@ayto|600 123 456|SECRETO/); A.ok(!e.pet.some(p => p[0].endsWith("/files")));
  const n = e.pet.length; A.equal((await di({ accion: "pliego", id: PP }))[1].listo.objeto, "Limpiar"); A.equal(e.pet.length, n, "no se paga dos veces");
  const q = (await di({ accion: "presentar", id: PP, op: PP }))[1]; A.equal(q.documentos.length, 1); A.equal(q.pliego, true); A.deepEqual((await di({ accion: "pliego", id: PP, solo: true }))[1].listo.presentar, undefined);
  const [z, w] = await di({ accion: "documento", id: PP, op: PP, doc: { n: "Memoria", tipo: "redactar" } }); A.equal(z, 200); A.equal(w.secciones[0].t, "Uno"); A.match(JSON.stringify(mensaje(e).messages), /FIN DEL PLIEGO/);
  A.deepEqual(e.res, {}, "nada en la tabla común"); A.ok(e.puestos.every(d => d.empresa_id === "e1")); A.ok(e.pide.every(f => f.empresa_id === "e1"));
});
test("asistente: nadie llega al pliego de otra empresa", sabe, async () => { const { e, di } = await monta({ docs: MIO(), emp: { id: "e1", prueba_hasta: new Date(Date.now() + 1e7).toISOString(), estado: "prueba" } }); e.docs = {}; A.equal((await di({ accion: "pliego", id: PP }))[0], 404); A.equal((await di({ accion: "pliego", id: "propio-../x" }))[0], 404); A.equal(e.pet.length, 0); });
test("asistente: usa lo que contesta la empresa, sin contactos, y no en la oferta económica", sabe, async () => {
  const dicho = [{ p: "Dos contratos parecidos", r: "Sí, tres colegios. Llama al 600 123 456 o a eva@x.es" }, { p: "vacía", r: " " }, ...Array(30).fill({ p: "x", r: "relleno" })], { e, di } = await monta({ D: [L], res: { P1: { ...RS.P1 } }, resp: [{ secciones: [{ t: "A", texto: "B" }] }, { literal: true, secciones: [{ t: "", texto: "B" }] }] });
  A.equal((await di({ accion: "documento", id: "P1", op: "P1", doc: { n: "Memoria", tipo: "redactar" }, dicho }))[0], 200); let t = JSON.stringify(mensaje(e).messages); A.match(t, /tres colegios/); A.doesNotMatch(t, /600 123|eva@x/); A.ok((t.match(/relleno/g) || []).length <= 13);
  A.equal((await di({ accion: "documento", id: "P1", op: "P1", doc: { n: "Oferta económica", tipo: "economica" }, dicho }))[0], 200); t = JSON.stringify(mensaje(e).messages); A.doesNotMatch(t, /tres colegios/);
});
