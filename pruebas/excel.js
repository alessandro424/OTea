// La descarga en Excel: se abre el archivo como lo haría Excel (ZIP y XML) y se mira qué hay en cada celda.
const { test } = require("node:test"), A = require("node:assert"), { crc32 } = require("node:zlib"); require("../web/excel.js");
// Lector de ZIP mínimo, aparte del que escribe: comprueba posiciones y sumas.
function abre(u) {
  const b = Buffer.from(u), f = b.length - 22, X = {}; A.equal(b.readUInt32LE(f), 0x06054b50); let p = b.readUInt32LE(f + 16);
  for (let i = 0; i < b.readUInt16LE(f + 10); i++) { A.equal(b.readUInt32LE(p), 0x02014b50); const n = b.readUInt16LE(p + 28), o = b.readUInt32LE(p + 42), t = b.readUInt32LE(p + 20), k = b.toString("utf8", p + 46, p + 46 + n); A.equal(b.readUInt32LE(o), 0x04034b50); const d = b.subarray(o + 30 + b.readUInt16LE(o + 26), o + 30 + b.readUInt16LE(o + 26) + t); A.equal(crc32(d), b.readUInt32LE(p + 16), k); X[k] = d.toString("utf8"); p += 46 + n; }
  A.equal(p, f); return X;
}
const celdas = x => Object.fromEntries([...x["xl/worksheets/sheet1.xml"].matchAll(/<c r="([A-Z]+\d+)"([^>]*)>(?:<v>([^<]*)<\/v>|<is><t[^>]*>([^<]*)<\/t><\/is>)<\/c>/g)].map(m => [m[1], { s: +m[2].match(/s="(\d)"/)[1], v: m[3] != null ? +m[3] : m[4].replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&") }]));
const S = { t: "Limpieza & «colegios» <2>", o: "Ayuntamiento", imp: 90000.5, lim: "2027-01-28T14:00", ccaa: "Andalucía", url: "https://est.es/1?a=1&b=2", estado: "Nuevo", responsable: "Eva", notas: "SECRETO", precio: 77777, coment: [{ t: "SECRETO" }], tareas: [{ t: "SECRETO" }] };

test("excel: fechas e importes son fecha y número, y salen solo los datos acordados", () => {
  const x = abre(EXCEL.pipeline([["ES/1", S, { pt: 82, imp: 95000, lim: "2027-02-01", ccaa: "Andalucía" }], ["L2", { ...S, crm: { pt: 7, imp: null, lim: null } }, null], ["L3", S, null]])), c = celdas(x);
  A.deepEqual("ABCDEFGHIJ".split("").map(l => c[l + 1].v), ["Título", "Organismo", "Importe sin IVA", "Fecha límite", "Comunidad", "Etapa", "Puntuación", "Responsable", "Enlace oficial", "Identificador"]);
  A.deepEqual("ABCDEFGHIJ".split("").map(l => c[l + 2].v), [S.t, "Ayuntamiento", 95000, 46419, "Andalucía", "Nuevo", 82, "Eva", S.url, "ES/1"]); A.equal(new Date((46419 - 25569) * 864e5).toISOString().slice(0, 10), "2027-02-01");
  const e = x["xl/styles.xml"]; A.match(e, /164" formatCode="dd\/mm\/yyyy"/); const xf = [...e.split("<cellXfs")[1].matchAll(/<xf numFmtId="(\d+)"/g)].map(m => +m[1]); A.equal(xf[c.D2.s], 164); A.equal(xf[c.C2.s], 165);
  A.equal(c.D3, undefined, "un anuncio sin plazo queda vacío"); A.equal(c.C3.v, 90000.5); A.equal(c.D4.v, 46415); A.ok(!/SECRETO|77777/.test(JSON.stringify(x))); A.match(x["xl/worksheets/_rels/sheet1.xml.rels"], /Target="https:\/\/est\.es\/1\?a=1&amp;b=2" TargetMode="External"/);
});
test("excel: ningún texto se puede ejecutar ni romper el archivo", () => {
  const malos = ["=1+1", "+34 600", "-2", "@SUM(A1)", "\t=cmd|'/c calc'!A1", " =1", "\r=1"]; const x = abre(EXCEL.pipeline(malos.map((m, i) => [m, { ...S, t: m, o: m, responsable: m, url: m, ccaa: m }, null]))), c = celdas(x);
  malos.forEach((m, i) => { for (const l of "ABEHIJ") A.match(c[l + (i + 2)].v, /^'\s*[=+\-@]/, l + m); }); A.ok(!/<f>|<f /.test(x["xl/worksheets/sheet1.xml"]));
  const r = celdas(abre(EXCEL.pipeline([["a\u0000b\ud800", { ...S, t: "😀" + "x".repeat(40000), url: "javascript:alert(1)", lim: "2027-02-31", imp: "mucho" }, null]]))); A.equal(r.J2.v, "ab"); A.equal(r.A2.v.length, 32000); A.equal(r.D2, undefined); A.equal(r.C2, undefined); A.equal(r.I2.s, 2, "solo se enlazan direcciones web");
  A.ok(abre(EXCEL.libro("Hoja/[1]", [["A", 9, "texto"]], []))["xl/workbook.xml"].includes('name="Hoja  1 "'));
});
