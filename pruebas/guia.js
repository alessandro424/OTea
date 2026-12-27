// Preparar ofertas: en qué paso está cada una, a quién le toca y que un pliego subido no salga de la empresa.
const { test } = require("node:test"), A = require("node:assert"), fs = require("fs"), path = require("path"), G = require("../web/guia.js"), web = path.join(__dirname, "../web"), lee = f => fs.readFileSync(path.join(web, f), "utf8");
const D = (n, tipo, x = {}) => ({ k: n, n, tipo, sobre: "1", e: "", ...x }), S = (...e) => ({ solvencia: e.map((estado, i) => ({ t: "req" + i, estado })) });

test("el paso sale de lo guardado, así que se puede cerrar y seguir otro día", () => {
  const docs = [D("Memoria", "redactar"), D("Declaración", "modelo"), D("DEUC", "adjuntar"), D("UTE", "modelo", { si: "Si vais con otra empresa" })], paso = (o, x) => { const m = G.mira(o, x); return [m.ahora, m.ia]; };
  A.deepEqual(paso(null), ["lee", true]); A.deepEqual(paso(null, { leido: true }), ["lista", true]); A.deepEqual(paso({ docs }), ["compara", true]);
  A.deepEqual(paso({ docs, plan: S("si") }), ["decide", false]); A.deepEqual(paso({ docs, plan: S("si"), sigue: { f: "x" } }), ["escribe", true]);
  const b = docs.map(d => d.tipo === "adjuntar" || d.si ? d : { ...d, e: "b" }); A.deepEqual(paso({ docs: [b[0], docs[1], docs[2]], plan: S(), sigue: {} }), ["escribe", true]);
  A.deepEqual(paso({ docs: b, plan: S(), sigue: {} }), ["repasa", true]); A.deepEqual(paso({ docs: b, plan: S(), sigue: {}, repaso: { motivos: [] } }), ["presenta", false]); A.deepEqual(paso({ docs: b, plan: S(), sigue: {}, repaso: { motivos: [] } }, { presentada: true }), ["", false]);
  // Una oferta hecha antes de que existieran estos pasos no vuelve a preguntar si seguís.
  A.deepEqual(paso({ docs: b, plan: S(), repaso: { motivos: [] } }), ["presenta", false]);
  // Lo que solo hace falta en algún caso no cuenta como pendiente.
  const m = G.mira({ docs: b, plan: S(), sigue: {} }); A.deepEqual([m.docs, m.borradores, m.escritos, m.porEscribir, m.juntar], [3, 2, 2, 0, 1]);
});
test("nunca escribe sin que la persona haya decidido", () => {
  for (const plan of [S(), S("si"), S("no"), S("falta", "no")]) { const m = G.mira({ docs: [D("Memoria", "redactar")], plan }); A.equal(m.ahora, "decide"); A.equal(m.ia, false); A.equal(m.hecho.escribe, false); }
});
test("dice con palabras lo que espera a la persona", () => {
  const t = (o, x) => G.toca(G.mira(o, x)), docs = [D("Memoria", "redactar", { e: "b" }), D("DEUC", "adjuntar")];
  A.deepEqual(t({ docs, plan: S("no") , sigue: null }), ["Falta repasarla", "Seguir"]); const v = [D("Memoria", "redactar")];
  A.equal(t({ docs: v, plan: S("no") })[0], "Decidir si seguís: hay 1 exigencia que no cumplís"); A.equal(t({ docs: v, plan: S("falta", "falta") })[0], "Confirmar 2 datos y decidir si seguís");
  A.equal(t({ docs: v, plan: S("falta", "falta"), resp: { req0: "Sí", req1: "  " } })[0], "Confirmar 1 dato y decidir si seguís");
  A.equal(t({ docs, plan: S(), sigue: {}, repaso: { motivos: [] } })[0], "Revisar 1 borrador y reunir 1 documento"); A.equal(t({ docs: docs.map(d => ({ ...d, e: "ok" })), plan: S(), sigue: {}, repaso: {} })[0], "Descargarla, firmarla y presentarla");
});
test("encuentra un contrato por palabras, expediente o enlace", () => {
  const L = [{ id: "1", t: "Limpieza de colegios", o: "Ayuntamiento de Écija", exp: "SER/2026/12", url: "https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=AbC%2F1" }, { id: "2", t: "Obras del colegio", o: "Diputación", exp: "O-3" }], q = x => G.encuentra(x, L).map(l => l.id).join();
  A.equal(q("limpieza ecija"), "1"); A.equal(q("coleg"), "1,2"); A.equal(q("ser/2026/12"), "1"); A.equal(q("https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&amp;idEvl=AbC%2F1"), "1"); A.equal(q("li"), ""); A.equal(q("https://otra.es/x"), "");
});
test("el texto de un pliego se guarda en trozos que caben y sin perder nada", () => { const t = "año € ".repeat(30000), T = G.trocea(t); A.equal(T.join(""), t); A.ok(T.every(x => Buffer.byteLength(JSON.stringify({ t: x })) < 200000)); A.equal(G.trocea("x".repeat(900000)).join("").length, G.MAXP); });
test("el repaso no se da por viejo cuando la base de datos devuelve los campos en otro orden", () => {
  const O = require("../web/oferta.js"), o = { docs: [{ k: "a", n: "Memoria", sobre: "2" }], t_a: { secciones: [{ t: "Uno", texto: "Dos", tabla: [["x"]] }] } }, p = { t_a: { secciones: [{ tabla: [["x"]], texto: "Dos", t: "Uno" }] }, docs: [{ sobre: "2", n: "Memoria", k: "a" }] };
  A.equal(O.huella(o), O.huella(p)); p.t_a.secciones[0].texto = "Tres"; A.notEqual(O.huella(o), O.huella(p));
});
test("se dice quién hace la IA, dónde trata los datos y qué no recibe, y nada se quita del sitio de antes", () => {
  const g = lee("guia.js"), o = lee("oferta.js"), c = lee("construye.js"), l = lee("paginas/legal.html");
  A.match(g, /DeepSeek, que trata los datos en China/); A.match(g, /Nunca vuestro precio, vuestras notas ni los datos de quien firma/); A.match(o, /No se envía nada al organismo/); A.match(l, /Pliegos que subes tú/); A.match(l, /lo que contestes o indiques para una oferta/);
  A.match(o, /dicho = j => [\s\S]{0,400}tapa\(x\.r, datos\(j\), P\.s\(j\)\.precio\)/, "las respuestas van con el precio y la firma tapados");
  A.match(c, /sub === "oferta"\) return location\.replace\("#ofertas\//, "los enlaces de antes siguen valiendo"); A.match(lee("puente.js"), /"pliego:%"/);
});
