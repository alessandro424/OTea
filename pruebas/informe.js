// Intervalo de fechas, comparación, estudio, PDF y Excel de varias hojas del radar de competidores.
const { test } = require("node:test"), A = require("node:assert"), R = require("../web/rival.js"), G = require("../web/graficos.js"); require("../web/excel.js"); require("../web/pdf.js");
const HOY = "2026-12-25", h = x => { const d = { f: "2026-06-01", t: "limpieza", o: "Ayuntamiento A", cpv: "90911200", n: "ES611", imp: 1000, baja: 10, nof: 3, fin: "2027-06-01", marca: 0, u: "~1", ...x }; return [d.f, null, null, d.t, d.o, d.cpv, d.n, "Servicios", "Abierto", d.imp, 2000, d.baja, d.nof, null, null, 1, d.fin, d.marca, d.u]; };
const ficha = (k, V, x = {}) => { const L = R.junta(V, []); return { k, n: k, V: L, P: [], G: [], C: [], R: [0, 0], d: {}, r: R.resumen(L, {}, HOY), O: R.clientes(L, HOY), ...x }; };
const cambio = (f, nif, u = "~c") => ({ f, t: "x", o: "Ayuntamiento A", cpv: "90911200", z: "Andalucía", nif, u, otro: nif });

test("los periodos cuentan años enteros hasta hoy y las fechas al revés se ordenan", () => {
  A.deepEqual(R.rango({ k: "" }, HOY), { de: "", a: "" }); A.deepEqual(R.rango({ k: "1" }, HOY), { de: "2025-12-26", a: "" }); A.deepEqual(R.rango({ k: "y" }, HOY), { de: "2026-01-01", a: "" });
  A.deepEqual(R.rango({ k: "m", de: "2025-05-01", a: "2024-01-01" }, HOY), { de: "2024-01-01", a: "2025-05-01" }); A.equal(R.rango({ k: "1" }, "2028-02-29").de, "2027-03-02");
});
test("un periodo recorta lo ganado, compara con el anterior y no esconde lo que termina pronto", () => {
  const f = ficha("A", [h(), h({ u: "~2", f: "2025-06-01", imp: 400, fin: "2027-01-10" }), h({ u: "~3", f: "2020-01-01", imp: 50, fin: "2021-01-01" })], { P: [cambio("2020-05-05", "B")] }), r = R.recorta(f, R.rango({ k: "1" }, HOY), {}, HOY);
  A.equal(r.r.total, 1000); A.deepEqual(r.r.antes, { n: 1, imp: 400 }); A.equal(r.r.vencen.length, 2, "un contrato antiguo que sigue vivo también termina"); A.equal(r.P.length, 0); A.equal(r.T.length, 3); A.equal(f.r.total, 1450, "la ficha completa no cambia");
  A.equal(r.r.anos.length, 12, "un año se ve por meses, sin los seis días sueltos del primero"); A.equal(r.r.sueltos, "diciembre de 2025"); A.equal(r.r.anos.reduce((a, x) => a + x.imp, 0), 1000); A.ok(r.r.anos.at(-1).par); A.equal(R.recorta(f, { de: "", a: "" }, {}, HOY), f);
  const v = R.recorta(f, { de: "2019-01-01", a: "2022-12-31" }, {}, HOY); A.equal(v.r.total, 50); A.deepEqual([v.r.anos[0].y, v.r.anos.at(-1).y, v.r.anos.at(-1).par], [2019, 2022, false]); const m = R.recorta(f, { de: "2019-06-01", a: "2022-06-30" }, {}, HOY).r.anos; A.deepEqual([m[0].de, m.at(-1).a, m[1].par], ["2019-06-01", "2022-06-30", false], "un año a medias lo dice");
});
test("un estudio de un sector y una comunidad cuenta solo sus contratos", () => {
  const f = ficha("A", [h(), h({ u: "~2", cpv: "72000000", imp: 7 }), h({ u: "~3", n: "ES300", imp: 9 })]); A.equal(R.recorta(f, { s: "90", z: "Andalucía" }, {}, HOY).r.total, 1000); A.equal(R.recorta(f, { s: "72" }, {}, HOY).r.total, 7);
  const E = [["A", "a", 5, 900, "", 50, 2, "90", "ES61"], ["B", "b", 9, 20, "", 80, 0, "90", "ES30"], ["C", "c", 2, 5000, "", 4000, 1, "72", "ES61"]]; A.deepEqual(R.candidatas(E, { s: "90", z: "ES61" }, 1).sort(), ["A", "B"], "la primera de toda España y la de la comunidad"); A.equal(R.candidatas(E, {}, 9).length, 3);
});
test("los clientes en común y los contratos que se han quitado se cuentan una vez", () => {
  const a = ficha("A", [h(), h({ u: "~9", o: "Solo de A" })], { P: [cambio("2026-05-01", "B")] }), b = ficha("B", [h({ u: "~2", imp: 300 })], { G: [cambio("2026-05-01", "A"), cambio("2026-04-01", "Z", "~z")] });
  const C = R.comunes([a, b]); A.equal(C.length, 1); A.deepEqual([C[0].k, C[0].imp, C[0].v[1].imp], ["Ayuntamiento A", 1300, 300]);
  const X = R.cruces([a, b]); A.equal(X.length, 1); A.deepEqual([X[0].de, X[0].a], [0, 1]);
  const M = R.matriz([a, b], f => f.r.zonas); A.deepEqual(M[0].v.map(v => v.n), [2, 1]);
});
test("los nombres que llegan escritos para HTML se arreglan", () => { A.equal(R.sinHtml("IA &amp; INNOPULSE"), "IA & INNOPULSE"); A.equal(R.sinHtml("R&D &amp;amp; X"), "R&D & X"); A.equal(R.sinHtml(null), null); });
test("los gráficos reparten bien y no dejan pasar HTML", () => {
  A.deepEqual(G.rebajas([0, 4.9, 5, 29, 30, 80]), [2, 1, 0, 0, 0, 1, 2]); const P = G.proximos([{ fin: "2027-01-10", imp: 5, marca: 0 }, { fin: "2026-12-30", imp: 9, marca: 1 }], HOY); A.equal(P.length, 13); A.deepEqual(P.slice(0, 2).map(x => [x.t, x.n, x.imp]), [["dic", 1, 0], ["ene", 1, 5]]);
  const malo = '<img src=x onerror="1">', D = [{ n: malo, t: malo }]; for (const s of [G.grupos([{ k: malo, v: D }], [malo]), G.medidas([{ t: malo, m: malo, v: D }], [malo]), G.duelo([{ n: malo, h: malo, p: 1, g: 2 }]), G.calor([malo], [{ k: malo, h: malo, v: [1], t: [malo] }], malo), G.leyenda([malo]), G.columnas([{ t: malo, v: 1, tip: malo }], {}), G.lineas([malo], [{ n: malo, v: [1] }], { val: String, tip: () => malo, titulo: malo }), G.mapa({ X: { x: 1, y: 1, d: "M0 0Z" } }, { X: { n: 1, tip: malo } }, malo)]) A.ok(!s.includes("<img"), s.slice(0, 120));
  A.ok(!/NaN|undefined|Infinity/.test(G.columnas([{ t: "a", v: 0, tip: "" }], {}) + G.lineas(["a"], [{ n: "a", v: [0] }], { val: String, tip: () => "", titulo: "" })));
});
test("pdf: el índice interno apunta a cada pieza, los acentos y enlaces están y nada rompe el texto", () => {
  const d = PDF.nuevo({ titulo: "Ñandú (S.L.)", pie: "Fuente", marca: "Adjudio" }); d.portada("Ñandú \\ (S.L.) 日本", ["x"]); d.tabla([["Contrato", 3], ["Precio", 1, "n"]], Array.from({ length: 90 }, (_, i) => [{ t: "Limpieza (" + i, m: "Órgano", u: "https://a.es/x?b=1%2B2&c=(ñ)" }, "9.000 €"])); d.p("x".repeat(400)); d.barras([]); d.columnas([["a", 0, "0"]]); d.lineas(["a"], [{ c: d.AZUL, v: [0] }]);
  const s = Buffer.from(d.fin()).toString("latin1"), x = +/startxref\n(\d+)/.exec(s)[1]; A.ok(s.startsWith("%PDF-1.4")); A.ok(s.slice(x).startsWith("xref")); const P = [...s.slice(x).matchAll(/^(\d{10}) 00000 n /gm)]; P.forEach((m, i) => A.ok(s.slice(+m[1]).startsWith(`${i + 1} 0 obj`))); A.ok(P.length > 8);
  for (const m of s.matchAll(/\/Length (\d+) >>\nstream\n/g)) A.equal(s.slice(m.index + m[0].length + +m[1]).startsWith("\nendstream"), true); A.ok(s.includes("(\\321and\\372 \\\\ \\(S.L.\\) )") || s.includes("(\\321and\\372 \\\\ \\(S.L.\\))")); A.ok(s.includes("/URI (https://a.es/x?b=1%2B2&c=%28%C3%B1%29)")); A.ok(s.includes("9.000 \\200")); A.ok(!/NaN|undefined|Infinity/.test(s)); A.match(s, /\/Count [3-9] /);
});
test("pdf: el texto se parte sin pasarse del ancho", () => { for (const l of PDF.parte("Servicio de mantenimiento contratacioncentralizada@hacienda.gob.es para todo", 90, 9)) A.ok(PDF.ancho(l, 9) <= 90, l); A.equal(PDF.parte("uno dos", 500, 9).length, 1); });
test("excel: varias hojas con nombres distintos, cada una con sus enlaces", () => {
  const s = Buffer.from(EXCEL.libros([["Contratos", [["A", 9, "texto"]], [["x"]]], ["Contratos", [["Enlace", 9, "enlace"]], [["https://a.es/1"]]], ["Año/2026", [["€", 9, "euros"]], [[1.5]]]])).toString("utf8");
  A.ok(s.includes('name="Contratos" sheetId="1"') && s.includes('name="Contratos 2" sheetId="2"') && s.includes('name="Año 2026"')); A.ok(s.includes("xl/worksheets/_rels/sheet2.xml.rels") && !s.includes("_rels/sheet1.xml.rels")); A.ok(s.includes("<v>1.5</v>"));
});
