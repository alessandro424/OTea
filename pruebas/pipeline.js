const { test } = require("node:test"), A = require("node:assert"), P = require("../web/pipeline.js");
const HOY = new Date(2026, 11, 28, 10), L = { t: "Limpieza", lim: "2027-01-28", tipo: "lic" };
test("solicitar entra en Nuevo con historial, responsable y primer paso", () => {
  const p = P.parche(undefined, { estado: "Nuevo" }, L, "Ana", HOY);
  A.equal(p.estado, "Nuevo"); A.equal(p.responsable, "Ana"); A.equal(p.accion, "Decidir si la estudiáis"); A.equal(p.fecha, "2026-12-30"); A.deepEqual([p.hist[0].de, p.hist[0].a, p.hist[0].q], ["", "Nuevo", "Ana"]);
  A.equal(P.parche(undefined, { estado: "Nuevo" }, { ...L, lim: "2026-12-29" }, "", HOY).fecha, "2026-12-29", "nunca después del cierre");
});
test("cada etapa añade sus tareas una sola vez, en orden y antes del cierre", () => {
  let s = { ...L, estado: "Nuevo", responsable: "Ana" }; const va = e => s = { ...s, ...P.parche(s, { estado: e }, null, "Luis", HOY) };
  va("En estudio"); A.equal(s.tareas.length, 4); A.equal(s.responsable, "Ana"); A.equal(s.accion, "Leer los pliegos"); A.ok(s.tareas.every(t => t.q === "Ana"));
  va("Preparando oferta"); A.equal(s.tareas.length, 9); const f = s.tareas.map(t => t.f); A.deepEqual(f, f.slice().sort()); A.ok(f.every(x => x >= "2026-12-28" && x < "2027-01-28")); A.ok(f.every(x => new Date(x + "T12:00").getDay() % 6)); A.equal(f.at(-1), "2027-01-27");
  va("En estudio"); A.equal(s.tareas.length, 9, "volver atrás no duplica"); A.equal(s.hist.length, 3);
});
test("con poco plazo, sin plazo o ya cerrado las fechas siguen teniendo sentido", () => {
  for (const n of [0, 1, 2, 3, 5]) { const lim = P.mas("2026-12-28", n); for (const e of ["En estudio", "Preparando oferta"]) for (const t of P.plan(e, { lim }, "2026-12-28")) A.ok(t.f >= "2026-12-28" && t.f <= lim, n + " " + t.t + " " + t.f); }
  A.ok(P.plan("En estudio", {}, "2026-12-28").every(t => t.f > "2026-12-28")); A.ok(P.plan("En estudio", { lim: "2026-12-01" }, "2026-12-28").every(t => t.f === ""));
  A.equal(P.habil("2026-12-26", "2026-12-26"), "2026-12-28"); A.equal(P.habil("2027-01-03", "2026-12-28"), "2026-12-31"); A.equal(P.habil("2026-12-25", "2026-12-24"), "2026-12-24"); A.equal(P.habil("2026-12-25", "2026-12-25"), "2026-12-28");
});
test("la próxima acción sale de las tareas pendientes", () => {
  const s = { ...L, estado: "En estudio", tareas: [] }, p = P.parche(s, { tareas: [{ k: "a", t: "A", f: "2027-01-03", h: "" }, { k: "b", t: "B", f: "2027-01-02", h: "2027-01-01" }, { k: "c", t: "C", f: "" }] });
  A.deepEqual([p.accion, p.fecha], ["A", "2027-01-03"]); A.deepEqual([P.parche(s, { tareas: [] }).accion, P.parche(s, { tareas: [] }).fecha], ["", ""]); A.equal(P.parche(s, { notas: "x" }).hist, undefined);
});
test("las etapas antiguas se traducen", () => { A.deepEqual(["Vigilar", "Go", "Oferta presentada", "No-go", "Ganada"].map(e => P.migra({ estado: e }).estado), ["Nuevo", "Preparando oferta", "Presentada", "Descartada", "Ganada"]); });
test("un requisito solo lo cubre el documento correcto y en vigor", () => {
  const B = [{ n: "ISO 9001" }, { n: "ROLECE", cad: "2027-01-10" }, { n: "Seguro de responsabilidad civil" }, { n: "ENS categoría media" }, { n: "Certificado" }];
  A.equal(P.cruza("Certificado ISO 9001 o equivalente", B).d.n, "ISO 9001"); A.equal(P.cruza("Certificado ISO 14001", B), null); A.equal(P.cruza("Inscripción en el ROLECE", B, "2027-01-28").cad, true); A.equal(P.cruza("Inscripción en el ROLECE", B, "2027-01-05").cad, false);
  A.equal(P.cruza("Seguro de responsabilidad civil de 300.000 €", B).d.n, "Seguro de responsabilidad civil"); A.equal(P.cruza("Defensa jurídica", B), null); A.equal(P.cruza("Presentar tres certificados de buena ejecución", B), null);
});
test("los requisitos salen del pliego y, si no, del anuncio", () => {
  A.deepEqual(P.requisitos({ facturacion_minima: 300000, solvencia_tecnica: ["Dos contratos"], certificados: ["ISO 9001"], entregar: [] }).map(x => x.c), ["Solvencia", "Solvencia", "Certificado"]);
  A.deepEqual(P.requisitos(null, { req: ["Pide ENS"], solv: undefined }).map(x => x.t), ["Pide ENS"]); A.deepEqual(P.requisitos(null, null), []);
});
test("el balance cuenta lo que llegó a cada etapa y lo reparte por persona", () => {
  const b = P.balance([{ estado: "Nuevo", imp: 10, responsable: "Ana" }, { estado: "Descartada", hist: [{ a: "Nuevo" }, { a: "En estudio" }] }, { estado: "Ganada", responsable: "Ana " }, { estado: "Perdida", responsable: "Ana" }]);
  A.deepEqual(b.embudo, [["Nuevo", 4], ["En estudio", 3], ["Preparando oferta", 2], ["Presentada", 2], ["Ganada", 1]]); const a = b.gente.find(x => x[0] === "Ana")[1]; A.deepEqual([a.vivas, a.imp, a.gan, a.per], [1, 10, 1, 1]);
});
