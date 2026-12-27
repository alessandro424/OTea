// Documentos de la oferta, archivos de Word y búsqueda con texto libre.
const { test } = require("node:test"), A = require("node:assert"), { inflateRawSync } = require("node:zlib");
require("../web/excel.js"); require("../web/word.js"); const O = require("../web/oferta.js"), B = require("../web/buscador.js"), M = require("../app/motor.js");
// Abre un ZIP sin comprimir por su índice final, como haría Word.
const abre = z => { const b = Buffer.from(z), F = {}; let p = b.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6])), n = b.readUInt16LE(p + 10); p = b.readUInt32LE(p + 16); while (n--) { const m = b.readUInt16LE(p + 10), t = b.readUInt32LE(p + 20), l = b.readUInt16LE(p + 28), x = b.readUInt16LE(p + 30), c = b.readUInt16LE(p + 32), o = b.readUInt32LE(p + 42), k = b.toString("utf8", p + 46, p + 46 + l), i = o + 30 + b.readUInt16LE(o + 26) + b.readUInt16LE(o + 28), d = b.subarray(i, i + t); F[k] = m ? inflateRawSync(d) : d; p += 46 + l + x + c; } return F; };
const equilibrado = x => { const P = []; for (const m of x.matchAll(/<(\/?)([\w:]+)[^>]*?(\/?)>/g)) { if (m[3]) continue; if (m[1]) A.equal(P.pop(), m[2]); else P.push(m[2]); } A.deepEqual(P, []); };
const S = (t, texto, tabla = []) => ({ t, texto, tabla, aportar: [] }), D = { empresa: "Limpiezas Sol, S.L.", nif: "B00000000" };

test("oferta: rellena los datos propios y dice qué falta", () => {
  A.equal(O.rellena("{{empresa}}, con NIF {{ NIF }} y {{dni}}", D), "Limpiezas Sol, S.L., con NIF B00000000 y [completar: DNI de quien firma]");
  A.deepEqual(O.faltan([S("Equipo {{nif}}", "Con [completar: nombre del encargado] y {{dni}}", [["a", "[completar: turno]"]])], D), ["nombre del encargado", "DNI de quien firma", "turno"]); A.deepEqual(O.faltan([S("a", "b")], D), []);
});
test("oferta: avisa si el precio se cuela fuera de su sobre, si sobran páginas o si no es el modelo oficial", () => {
  for (const t of ["Por 48.500 € al año", "Precio 48500,00", "48 500 euros"]) A.ok(O.cuela([S("", t)], 48500), t); for (const t of ["148.500 €", "485.000", "sin cifras"]) A.ok(!O.cuela([S("", t)], 48500), t); A.ok(!O.cuela([S("", "tres 48500")], 0));
  const largo = { secciones: [S("x", "palabra ".repeat(1500))], literal: false, pliego: true }; A.match(O.avisos({ tipo: "redactar", paginas: 2 }, largo, {}, D, 0)[0][1], /máximo es 2/); A.deepEqual(O.avisos({ tipo: "redactar", paginas: 9 }, largo, {}, D, 0), []);
  A.match(O.avisos({ tipo: "modelo" }, { secciones: [S("", "Declaro")], literal: false }, {}, D, 0)[0][1], /modelo oficial/); A.ok(O.paginas(largo.secciones, { tamano: 14 }) > O.paginas(largo.secciones, { tamano: 10 }));
  A.deepEqual(O.avisos({ tipo: "economica" }, { secciones: [S("", "48.500 €")], literal: true }, {}, D, 48500), []);
});
test("oferta: el Word lleva la letra que pide el organismo, tablas y texto a salvo", () => {
  const F = abre(globalThis.WORD.docx({ titulo: "Memoria <1>", pie: "Memoria", letra: 'Arial"', tamano: 12, interlineado: 1.5, secciones: [S("Equipo & medios", "Uno\n- Punto\n[completar: dato]", [["Mes", "Tarea"], ["1"]])] }));
  for (const k of Object.keys(F)) equilibrado(F[k].toString()); const d = F["word/document.xml"].toString(), e = F["word/styles.xml"].toString();
  A.ok(d.includes("Memoria &lt;1&gt;") && d.includes("Equipo &amp; medios") && d.includes('w:val="Lista"') && d.includes("yellow")); A.equal((d.match(/<w:tc>/g) || []).length, 4); A.match(e, /w:ascii="Arial"/); A.match(e, /w:sz w:val="24"/); A.match(e, /w:line="360"/);
});
test("oferta: el paquete lleva una carpeta por sobre y una lista de comprobación", () => {
  const o = { reglas: { donde: "Plataforma", avisos: ["No pongas el precio en el sobre 1"] }, docs: [{ k: "a", sobre: "1", ts: "Administrativa", n: "Declaración: 1/2", tipo: "modelo" }, { k: "b", sobre: "2", n: "Oferta económica", tipo: "economica" }, { k: "c", sobre: "1", n: "DEUC", tipo: "adjuntar" }], t_a: { secciones: [S("", "{{empresa}} declara")], literal: true }, t_b: { secciones: [S("Oferta", "{{precio}}")], literal: true } };
  const F = abre(O.paquete(o, { ...D, precio: O.euros(48500) }, 48500, "Limpieza", () => false)); A.deepEqual(Object.keys(F), ["Lista de comprobación.docx", "Sobre 1 - Administrativa/01 Declaración 1 2.docx", "Sobre 2/01 Oferta económica.docx"]);
  const lee = k => abre(F[k])["word/document.xml"].toString(); A.match(lee("Sobre 1 - Administrativa/01 Declaración 1 2.docx"), /Limpiezas Sol, S\.L\. declara/); A.match(lee("Sobre 2/01 Oferta económica.docx"), /48\.500,00 €/); const c = lee("Lista de comprobación.docx"); A.ok(/DEUC/.test(c) && /Plataforma/.test(c) && !/48\.500/.test(c));
});
test("búsqueda libre: aplica palabras, importe, zona, plazo y lo que no se quiere", () => {
  const l = (id, t, imp, x = {}) => [{ id, t, o: "Ayto", imp, ccaa: "Madrid", est: "Publicada", lim: "2027-01-2" + id, ...x }, { pt: 50, dias: 20, ver: "verde", ...x.r }], P = [l(1, "Limpieza de colegios públicos", 90000), l(2, "Limpieza del colegio Sol", 200000), l(3, "Limpieza de colegios y hospitales", 100000), l(4, "Limpieza de colegios", 900000), l(5, "Limpieza de colegio", 90000, { ccaa: "Galicia" }), l(6, "Limpieza de colegios", null), l(7, "Limpieza de colegios", 90000, { r: { dias: -1 } }), l(8, "Suministro de papel", 90000), l(9, "Limpieza de colegios", 90000, { r: { dias: 3 } })];
  const f = { palabras: ["limpieza de colegios"], lineas: [], excluye: ["hospital"], zonas: ["Madrid"], min: 50000, max: 300000, dias: 7, orden: "valor" }, r = B.filtra(f, P, M); A.deepEqual(r.X.map(x => x.l.id), [2, 1]); A.equal(r.sinImp, 1);
  A.deepEqual(B.ordena(r.X, "plazo").map(x => x.l.id), [1, 2]); A.deepEqual(B.ordena(r.X, "encaje", { 1: { v: "no" }, 2: { v: "si" } }).map(x => x.l.id), [2, 1]); A.deepEqual(B.filtra({ ...f, palabras: ["vigilancia"] }, P, M).X, []);
});
