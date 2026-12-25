// Radar de competidores: las cuentas de la ficha, sin pantalla.
const { test } = require("node:test"), A = require("node:assert"), R = require("../web/rival.js");
const HOY = "2026-12-25", U = "https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=";
// Columnas de carga/historico.py: f fp fl t org cpv nuts tipo proc imp pre baja nof mi ma lotes fin marca url
const h = x => { const d = { f: "2026-06-01", t: "servicio de limpieza de colegios", o: "Ayuntamiento A", cpv: "90911200", n: "ES611", imp: 90000, pre: 100000, baja: 10, nof: 3, mi: null, ma: null, lotes: 1, fin: "2027-06-01", marca: 0, u: "~a%2B1", ...x }; return [d.f, null, null, d.t, d.o, d.cpv, d.n, "Servicios", "Abierto", d.imp, d.pre, d.baja, d.nof, d.mi, d.ma, d.lotes, d.fin, d.marca, d.u]; };
// Columnas de carga/amplio.js: f act t org cpv nuts imp pre nof mi ma fin url nombre lotes actas
const d = x => { const v = { f: "2026-12-20", t: "servicio de limpieza de oficinas", imp: 80000, pre: 100000, u: "~nuevo", ...x }; return [v.f, "2026-12-21", v.t, "Ayuntamiento A", "90911200", "ES611", v.imp, v.pre, 4, null, null, "2027-12-20", v.u, "Empresa", 1, v.actas || []]; };

test("un contrato que está en el histórico y en la carga diaria se cuenta una vez y conserva sus actas", () => {
  const V = R.junta([h()], [d({ u: "~a+1", actas: [["Acta", "~x"]] }), d()]);
  A.equal(V.length, 2); A.equal(V[0].f, "2026-12-20", "lo último va primero"); A.equal(V[1].actas.length, 1); A.equal(V[1].imp, 90000);
});
test("los acuerdos marco y los importes imposibles no suman dinero", () => {
  A.equal(R.deDia(d({ t: "Acuerdo marco de limpieza" })).marca, 1); A.equal(R.deDia(d({ t: "Contrato basado en el acuerdo marco de limpieza" })).marca, 0);
  A.equal(R.deDia(d({ imp: 9e6 })).marca, 2); A.equal(R.deDia(d()).baja, 20);
  const r = R.resumen(R.junta([h(), h({ u: "~b", marca: 1, imp: 5e6 }), h({ u: "~c", marca: 2, imp: 9e9 })], []), {}, HOY);
  A.equal(r.k, 3); A.equal(r.total, 90000); A.equal(r.marco, 1); A.equal(r.raros, 1);
});
test("la rebaja habitual solo mira contratos en los que hubo rivales", () => {
  const V = R.junta([...[10, 12, 14].map((b, i) => h({ u: "~r" + i, baja: b })), ...[0, 0, 0, 0].map((b, i) => h({ u: "~s" + i, baja: b, nof: 1 }))], []), r = R.resumen(V, { "9091": ["Limpieza", 100, 9, 4, 20] }, HOY);
  A.equal(r.baja, 12); A.equal(r.bajaSec, 9); A.equal(Math.round(r.sola), 57);
});
test("los últimos 12 meses, los años y lo que vence se calculan con la fecha de hoy", () => {
  const r = R.resumen(R.junta([h(), h({ u: "~v", f: "2025-06-01", fin: "2026-06-01", imp: 40000 }), h({ u: "~w", f: "2023-01-10", fin: "2024-01-10", imp: 1000 })], []), {}, HOY);
  A.equal(r.ult, 90000); A.equal(r.pre, 40000); A.deepEqual(r.anos.map(a => [a.y, a.n]), [[2023, 1], [2024, 0], [2025, 1], [2026, 1]]); A.equal(r.vencen.length, 1); A.equal(r.zonas[0].k, "Andalucía");
});
test("pasar un contrato a una unión en la que participa la empresa no es perderlo", () => {
  const p = (nif, otro) => ["2026-05-01", "limpieza", "Ayuntamiento", "90911200", "ES300", 1000, "2023-05-01", nif, otro, 2000, 3, "~z"];
  A.deepEqual(R.cambios([p("U1", "UTE CLECE-INTEGRA"), p("A2", "Otra Limpia SA")], "Clece Seguridad S.A.U.").map(x => x.nif), ["A2"]); A.deepEqual(R.cambios(undefined, "X"), []);
});
test("los concursos donde puede ir son los abiertos de su organismo o de su sector y zona", () => {
  const V = R.junta([h(), h({ u: "~2", o: "Otro" }), h({ u: "~3", o: "Otro más" })], []), l = x => ({ id: "1", t: "x", o: "Ayuntamiento A", cpv: ["90911200"], ccaa: "Madrid", lim: "2027-01-10", est: "Abierta", ...x });
  const L = [l(), l({ id: "2", lim: "2026-12-01" }), l({ id: "3", o: "Nuevo", ccaa: "Andalucía" }), l({ id: "4", o: "Nuevo" }), l({ id: "5", est: "Anuncio previo" })];
  A.deepEqual(R.abiertos(V, L, HOY).map(x => x.l.id), ["1", "3"]);
});
test("los enlaces acortados vuelven a su dirección oficial", () => { A.equal(R.larga("~abc"), U + "abc"); A.equal(R.larga("https://ted.europa.eu/1"), "https://ted.europa.eu/1"); A.equal(R.larga(""), ""); });
test("cada organismo sale una vez, con su dinero, sus fechas y lo próximo que termina", () => {
  const largo = "Junta de Gobierno del Consorcio de Servicios Medioambientales y Abastecimiento de Agua de la Provincia de Toledo y Cuenca", V = R.junta([h({ o: largo, imp: 5000 }), h({ u: "~2", o: largo.slice(0, 110), f: "2024-01-01", fin: "2027-01-10", imp: 3000 }), h({ u: "~3", o: "Otro", marca: 1, imp: 9e6 })], []), C = R.clientes(V, HOY);
  A.equal(C.length, 2); A.deepEqual([C[0].k, C[0].n, C[0].imp, C[0].de, C[0].u, C[0].fin, C[0].s], [largo, 2, 8000, "2024-01-01", "2026-06-01", "2027-01-10", "9091"]); A.equal(C[1].imp, 0, "un acuerdo marco no suma");
});
test("el cara a cara junta coincidencias, contratos quitados y perdidos, sin autónomos", () => {
  const D = R.duelos([["B1", "Uno", 4], ["12345678Z", "Una persona", 9]], [{ nif: "B2", otro: "Dos" }], [{ nif: "B2", otro: "Dos" }, { nif: "B1", otro: "Uno" }]);
  A.deepEqual(D.map(x => [x.k, x.c, x.g, x.p]), [["B1", 4, 1, 0], ["B2", 0, 1, 1]]);
});
test("el directorio filtra por sector, zona, tamaño y actividad y ordena", () => {
  const E = [["A", "a", 5, 900, "2026-01-01", 50, 2, "90", "ES61"], ["B", "b", 9, 20, "2020-01-01", 0, 0, "90", "ES61"], ["C", "c", 2, 5000, "2026-05-01", 4000, 1, "72", "ES30"]], f = x => R.explora(E, { s: "", z: "", t: "", a: "0", o: "a12", ...x }).map(e => e[0]).join("");
  A.equal(f(), "CAB"); A.equal(f({ a: "1" }), "CA"); A.equal(f({ s: "90", o: "k" }), "BA"); A.equal(f({ t: "c" }), "C"); A.equal(f({ t: "a" }), "A", "sin contratos en el año no hay tamaño"); A.equal(f({ z: "ES30" }), "C");
});
test("los nombres del Registro Mercantil se leen bien", () => { A.equal(R.propio("DE ANDRES CONDE MARIA DEL CARMEN"), "De Andres Conde Maria del Carmen"); A.equal(R.propio("ÁLVAREZ-ÑÍGUEZ JOSÉ"), "Álvarez-Ñíguez José"); });
test("el peso del precio sale de los contratos que lo publican", () => { const V = R.junta([40, 50, 60, 70, 80].map((p, i) => [...h({ u: "~p" + i }), p, 100 - p]), []); A.equal(V[0].pp > 0, true); A.equal(R.resumen(V, {}, HOY).peso, 60); });
