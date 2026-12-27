// Material de la empresa: qué archivos se leen, qué se quita antes de guardarlo y que cada empresa solo ve lo suyo.
const { test, before, after } = require("node:test"), A = require("node:assert"), fs = require("fs"), path = require("path"), { pathToFileURL } = require("node:url"), { deflateRawSync } = require("node:zlib"), { hay, monta } = require("./local/base.js");
require("../web/excel.js"); require("../web/word.js"); const M = require("../web/material.js"), F = (n, x) => new File([x], n), lib = path.join(__dirname, "../web/node_modules/pdfjs-dist/legacy/build/pdf.min.mjs");
const TEXTO = "Limpiamos cuatro colegios del Ayuntamiento de Écija durante dos años, con doce personas y una encargada.";
const falla = (f, re) => A.rejects(M.lee(f), x => { A.ok(x.claro, "se explica con palabras: " + x.message); A.match(x.message, re); return true; });

test("material: quita correos, teléfonos, DNI, NIE y cuentas, y deja importes y fechas", () => {
  for (const [t, n] of [["ana.sol@limpia.es", 1], ["600 123 456", 1], ["+34 954-12-34-56", 1], ["+44 20 7946 0958", 1], ["12345678Z", 1], ["12.345.678-Z", 1], ["DNI nº 12345678", 1], ["X1234567L", 1], ["ES91 2100 0418 4502 0005 1332", 1]]) { const [x, q] = M.quita(`Con ${t} hoy`); A.equal(q, n, t); A.ok(!/\d{3}|@/.test(x), t + " → " + x); }
  for (const t of ["180.000 €", "1.200.000 euros", "750.000.000 €", "en 2025 y 2026", "ISO 9001 e ISO 14001", "expediente 2026/00012345", "90.000\n8.500", "4.500.000 a 6.000.000 m2"]) A.deepEqual(M.quita(t), [t, 0]);
});
test("material: lee Word, PowerPoint y texto, y quita lo personal", async () => {
  const w = await M.lee(F("Memoria <2025>.docx", globalThis.WORD.docx({ titulo: "Memoria", secciones: [{ t: "Experiencia", texto: TEXTO + "\nLlama al 600 123 456 & pregunta", tabla: [["Mes", "Tarea"]] }] }))); A.match(w.t, /cuatro colegios/); A.match(w.t, /& pregunta/); A.ok(!/600 123|<w:/.test(w.t)); A.equal(w.q, 1); A.equal(w.n, "Memoria 2025 .docx");
  const p = await M.lee(F("Dossier.pptx", globalThis.EXCEL.zip([["ppt/slides/slide10.xml", `<p><a:p><a:r><a:t>Último punto del dossier</a:t></a:r></a:p></p>`], ["ppt/slides/slide2.xml", `<p><a:p><a:r><a:t>${TEXTO}</a:t></a:r></a:p></p>`]]))); A.ok(p.t.indexOf("cuatro colegios") < p.t.indexOf("Último punto"));
  A.match((await M.lee(F("a.txt", Buffer.from(TEXTO, "latin1")))).t, /dos años/); const largo = await M.lee(F("a.txt", (TEXTO + "\n").replace("dos", "x").repeat(1) + Array.from({ length: 2000 }, (_, i) => `Línea ${i} con texto distinto en cada una`).join("\n"))); A.equal(largo.t.length, M.TOPE.letras); A.equal(largo.c, true);
  const cab = await M.lee(F("a.txt", Array.from({ length: 9 }, (_, i) => `Limpiezas Sol, página común\nContenido número ${i}`).join("\n"))); A.equal(cab.t.split("página común").length, 2, "las cabeceras repetidas salen una vez");
});
test("material: lee un PDF con el lector que se publica", { skip: !fs.existsSync(lib) }, async () => {
  const s = `BT /F1 12 Tf 50 700 Td (${TEXTO.replace("É", "E").replace("ñ", "n")}) Tj 0 -20 Td (Contacto: ana@limpia.es) Tj ET`, O = ["<</Type/Catalog/Pages 2 0 R>>", "<</Type/Pages/Kids[3 0 R]/Count 1>>", "<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>", `<</Length ${s.length}>>\nstream\n${s}\nendstream`, "<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>"];
  let b = "%PDF-1.4\n"; const P = O.map((x, i) => { const p = b.length; b += `${i + 1} 0 obj\n${x}\nendobj\n`; return p; }), x = b.length; b += `xref\n0 6\n0000000000 65535 f \n${P.map(p => String(p).padStart(10, "0") + " 00000 n \n").join("")}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`;
  const pdf = () => import(pathToFileURL(lib)); const r = await M.lee(F("Catálogo.pdf", b), pdf); A.match(r.t, /cuatro colegios/); A.ok(!/@/.test(r.t)); A.equal(r.q, 1);
  await A.rejects(M.lee(F("roto.pdf", "%PDF-1.4 nada"), pdf), x => x.claro === 1);
});
test("material: rechaza lo que no debe entrar y explica por qué", async () => {
  await falla(F("a.pdf", new Uint8Array(M.TOPE.mb * 1e6 + 1)), /15 MB/); await falla(F("a.txt", ""), /vacío/); await falla(F("foto.png", new Uint8Array([137, 80, 78, 71, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8])), /no lo leemos/); await falla(F("a.doc", new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 1])), /formato antiguo/); await falla(F("a.xlsx", globalThis.EXCEL.zip([["xl/a.xml", "<a/>"]])), /no lo leemos/); await falla(F("a.txt", "corto"), /escaneado/); await falla(F("a.docx", new Uint8Array([0x50, 0x4b, 3, 4, 9, 9])), /abrir/);
  for (const n of ["CV Ana.txt", "Currículum.txt", "nomina_enero.txt", "DNI Ana.txt"]) await falla(F(n, TEXTO), /documento personal/); await falla(F("ana.txt", "Curriculum vitae\n" + TEXTO), /documento personal/); await M.lee(F("Servicios CVC.txt", TEXTO));
  // Un archivo pequeño que al abrirse ocupa muchísimo se corta.
  const d = deflateRawSync(Buffer.alloc(M.TOPE.abierto + 1e6)), n = Buffer.from("word/document.xml"), L = Buffer.alloc(30), C = Buffer.alloc(46), E = Buffer.alloc(22); L.writeUInt32LE(0x04034b50, 0); L.writeUInt16LE(8, 8); L.writeUInt16LE(n.length, 26); C.writeUInt32LE(0x02014b50, 0); C.writeUInt16LE(8, 10); C.writeUInt32LE(d.length, 20); C.writeUInt16LE(n.length, 28); E.writeUInt32LE(0x06054b50, 0); E.writeUInt16LE(1, 10); E.writeUInt32LE(30 + n.length + d.length, 16); await falla(F("bomba.docx", Buffer.concat([L, n, d, C, n, E])), /demasiado grande/);
});

const U = { ana: "aaaaaaaa-0000-4000-8000-0000000000a1", otra: "bbbbbbbb-0000-4000-8000-0000000000b1" }, base = { skip: !hay }; let B, e1, e2;
before(() => { if (!hay) return; B = monta(); B.sql(`insert into auth.users values ${Object.values(U).map(u => `('${u}')`).join(",")}`); e1 = B.llama("crear_empresa", { p_nombre: "Uno", p_web: "", p_criterios: {} }, U.ana); e2 = B.llama("crear_empresa", { p_nombre: "Dos", p_web: "", p_criterios: {} }, U.otra); }, { timeout: 60000 });
after(() => B?.para());
const mete = (emp, u, id = "material:m1", col = "fichas") => B.sql(`insert into public.docs (empresa_id, col, id, data) values ('${emp}', '${col}', '${id}', ${B.lit({ n: "Memoria.pdf", t: TEXTO })})`, u), ve = u => B.json("select id from public.docs where id like 'material%' or id = 'ficha'", u).map(x => x.id).sort();
test("material: cada empresa solo ve, cambia y borra lo suyo", base, () => {
  mete(e1, U.ana); mete(e1, U.ana, "ficha", "config"); A.deepEqual(ve(U.ana), ["ficha", "material:m1"]); A.deepEqual(ve(U.otra), []); A.throws(() => mete(e1, U.otra, "material:m2"), /row-level security/);
  B.sql("update public.docs set data = '{}' where id = 'material:m1'", U.otra); B.sql("delete from public.docs where id = 'material:m1'", U.otra); A.equal(B.json("select data->>'t' t from public.docs where id = 'material:m1'", U.ana)[0].t, TEXTO);
  B.sql("delete from public.docs where id = 'material:m1'", U.ana); A.deepEqual(ve(U.ana), ["ficha"]); A.throws(() => B.json("select id from public.docs", null, "anon"), /./);
});
