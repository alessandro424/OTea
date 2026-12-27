// «Quién decide y a quién preguntar»: el apartado de la ficha, con el código real de app/index.html.
const { test } = require("node:test"), A = require("node:assert"), fs = require("fs"), path = require("path"), M = require("../app/motor.js");
const h = fs.readFileSync(path.join(__dirname, "../app/index.html"), "utf8"), trozo = (a, b) => { const i = h.indexOf(a); A.ok(i >= 0, a); return h.slice(i, h.indexOf(b, i)); };
const quien = new Function("M", trozo("const esc = s =>", "const sinT") + trozo("const DOCU =", "function pintaDet()") + "return quienH;")(M), llano = s => s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const L = { o: "Alcaldía del Ayuntamiento de Villaprueba", url: "https://contrataciondelestado.es/x" };
test("quién decide: lo que falta no se enseña", () => {
  const s = llano(quien(L)); A.match(s, /Quién decide Alcaldía del Ayuntamiento de Villaprueba/); for (const x of ["Depende de", "Unidad", "Teléfono", "Correo", "Preguntas", "recurre", "Documentos", "undefined", "null"]) A.ok(!s.includes(x), x);
});
test("quién decide: con todos los datos", () => {
  const H = quien({ ...L, cl: 1, dep: "Diputación de Prueba", uni: "Servicio de Contratación", tel: "912345678", mail: "contratacion@villaprueba.es", rec: "Tribunal de Prueba", preg: "2099-01-20 14:00", docs: { m: "~aa-1", c: "https://x.es/mesa", a: ["~b", "~c"] } }), s = llano(H);
  for (const x of ["Es un cargo", "Depende de Diputación de Prueba", "912 345 678", "Preguntas hasta 20 ene 2099, 14:00", "Dónde se recurre Tribunal de Prueba", "Memoria justificativa", "Composición de la mesa", "Acta 1", "Acta 2"]) A.ok(s.includes(x), x);
  A.match(H, /href="tel:\+34912345678"/); A.match(H, /href="mailto:contratacion@villaprueba\.es">contratacion@<wbr>villaprueba\.es</); A.match(H, /DocumentIdParam=aa-1"/); A.ok(!s.includes("A quién preguntar Míralo")); A.match(llano(quien({ ...L, cl: 2 })), /órgano colegiado/);
  A.match(llano(quien({ ...L, preg: "2020-01-20 14:00" })), /Preguntas hasta El plazo terminó el 20 ene 2020/);
});
test("quién decide: sin contacto lleva al anuncio original", () => {
  const H = quien({ ...L, url: "https://www.contractaciopublica.cat/ca/1" }); A.match(llano(H), /A quién preguntar Míralo en el anuncio original contractaciopublica\.cat/); A.match(H, /href="https:\/\/www\.contractaciopublica\.cat\/ca\/1"/); A.ok(!/Míralo/.test(quien({ ...L, url: "" })));
});
test("quién decide: escapa lo que viene de fuera y no habla de influencia", () => { const H = quien({ ...L, o: "<img src=x>", uni: "<b>", docs: { m: "javascript:1", a: ['"><i>'] } }); A.ok(!/<img|<b>|javascript:|<i>/.test(H)); A.ok(!/influen/i.test(trozo("function quienH", "function pintaDet()"))); });
