// Registro guiado, primeros pasos y estados vacíos: lo que se cuenta sale de datos de verdad y el perfil no se estropea al editarlo.
const { test } = require("node:test"), A = require("node:assert"), { spawnSync } = require("node:child_process"), fs = require("fs"), os = require("os"), path = require("path"), vm = require("node:vm");
const web = path.join(__dirname, "../web"), H = require("../web/hallazgos.js"), M = require("../app/motor.js"), lee = f => fs.readFileSync(path.join(web, f), "utf8");
const DATOS = path.join(__dirname, "../app/licitaciones.json"), hoy = new Date("2026-12-23T12:00:00");
const D = { fecha: "2026-12-23", n: 1500, act: { limp: { n: 220, med: 183000, z: { "Andalucía": 42, "La Rioja": 1, Estatal: 15 } }, jard: { n: 30, med: 90000, z: { "Andalucía": 8 } } } };

test("cada pregunta cuenta los contratos con las cifras del resumen público", () => {
  const c = (r, p, d = "2026-12-23") => H.cuenta(D, r, p, d);
  A.equal(c({ lineas: [] }, "actividad"), "Hay 1.500 contratos abiertos ahora mismo en toda España. Marca lo tuyo y verás cuántos te tocan.");
  A.equal(c({ lineas: ["limp"] }, "actividad"), "220 contratos abiertos de tu actividad ahora mismo en toda España.");
  A.equal(c({ lineas: ["limp"], zonas: ["Andalucía"] }, "zona"), "42 contratos abiertos de tu actividad ahora mismo en Andalucía, y 15 de ámbito estatal.");
  A.equal(c({ lineas: ["limp"], zonas: ["La Rioja"] }, "zona"), "1 contrato abierto de tu actividad ahora mismo en La Rioja, y 15 de ámbito estatal.");
  A.match(c({ lineas: ["limp", "jard"], zonas: ["Ceuta"] }, "zona"), /^Ahora mismo no hay contratos abiertos de tus actividades en Ceuta\. En toda España hay 250/);
  A.equal(c({ lineas: ["limp"] }, "tamano"), "La mitad de los contratos abiertos de tu actividad supera los 183.000 €.");
  // Con datos de hace días no se dice «ahora mismo», y sin datos no se dice nada.
  A.match(c({ lineas: ["limp"] }, "actividad", "2026-12-27"), /el 23 de diciembre en toda España/); A.equal(H.cuenta(null, { lineas: ["limp"] }, "actividad"), "");
  // Una actividad fuera de la lista no tiene cifra propia.
  A.equal(H.abiertos(D, { lineas: ["propia"] }), null); A.equal(c({ lineas: ["propia"] }, "zona"), "Buscaremos tus palabras en 1.500 contratos abiertos.");
});

test("los títulos se leen bien sin tocar los que ya están escritos como toca", () => {
  A.equal(H.titulo("SERVICIO DE LIMPIEZA DE COLEGIOS"), "Servicio de limpieza de colegios"); A.equal(H.titulo("limpieza cian málaga"), "Limpieza cian málaga"); A.equal(H.titulo("Obras en el CEIP Azorín"), "Obras en el CEIP Azorín");
  const t = H.titulo("Servicio " + "muy largo ".repeat(40)); A.ok(t.length <= 151 && t.endsWith("…"));
});

test("la web solo se propone con un correo del trabajo", () => {
  A.equal(H.webDe("ana@limpiezasaljarafe.es"), "limpiezasaljarafe.es"); for (const c of ["ana@gmail.com", "ana@hotmail.es", "ana@telefonica.net", "", undefined]) A.equal(H.webDe(c), "", String(c));
});

test("los primeros pasos se marcan con lo que ha pasado, según cómo entró cada persona", () => {
  const k = (t, h) => H.pasos(t, h).map(x => (x.hecho ? "+" : "-") + x.k).join(" ");
  A.equal(k("crea", { gente: 1 }), "+perfil -abre -solicita -afina -invita"); A.equal(k("crea", { solicitados: 1, gente: 3, afinado: true }), "+perfil +abre +solicita +afina +invita");
  A.equal(k("une", {}), "+perfil -nombre -abre -tablero"); A.equal(k("une", { nombre: "Lucía", tablero: 1 }), "+perfil +nombre -abre +tablero"); A.deepEqual(H.pasos("otra", {}), []);
  A.equal(k("crea", { ia: true, gente: 1, solicitados: 1 }), "+perfil +abre +solicita -prepara -afina -invita"); A.equal(k("crea", { ia: true, preparado: 1 }).includes("+prepara"), true);
});

test("quien entra invitado ve en una frase lo que busca su empresa", () => {
  A.equal(H.busca(M, { lineas: { soft: 1, ciber: 0 }, zonas: ["Navarra", "Illes Balears"] }), `${M.LINEAS.soft.n}, en Navarra e Illes Balears`);
  A.equal(H.busca(M, { lineas: { propia: 1 }, propias: ["carpas"] }), "«carpas», en toda España"); A.equal(H.busca(M, {}), "");
});

test("las sugerencias salen en anuncios de su zona, sin repetir la actividad y con las frases primero", () => {
  const X = [{ t: "Control de plagas", ccaa: "Andalucía" }, { t: "Limpieza y desinfección", ccaa: "Andalucía" }, { t: "Desinfección de aulas", ccaa: "Andalucía" }, { t: "Neteja d'escoles", ccaa: "Cataluña" }], P = ["limpieza", "neteja", "desinfección", "control de plagas", "lavandería"];
  A.deepEqual(H.palabras(X, P, ["Andalucía"], [], 12, ["Limpieza"]), [["control de plagas", 1], ["desinfección", 2]]); A.deepEqual(H.palabras(X, P, ["Andalucía"], ["Desinfeccion"], 12, ["Limpieza"]), [["control de plagas", 1]]); A.ok(H.palabras(X, P, []).some(x => x[0] === "neteja"));
});

test("el resultado del registro da los mismos contratos que la aplicación, con motivos y mejoras ciertas", { skip: !fs.existsSync(DATOS) }, () => {
  // Una muestra basta: lo que se comprueba es que las dos cuentas coincidan.
  const X = JSON.parse(fs.readFileSync(DATOS, "utf8")).filter((_, i) => i % 4 === 0), k = Object.keys(M.LINEAS)[0], c = { ...M.DEF, lineas: { [k]: 1 }, zonas: ["Navarra"], ute: 60000, min: 15000, max: 3000000 };
  const b = H.puntua(M, X, [], c, hoy), app = X.filter(l => { const q = M.puntuar(l, c, { hoy, intel: () => undefined }); return q.ver === "verde" && (l.est === "Anuncio previo" || q.dias == null || q.dias >= 0); });
  A.equal(b.total, X.length); A.deepEqual(b.si.map(x => x[0].id).sort(), app.map(l => l.id).sort()); for (let i = 1; i < b.quiza.length; i++) A.ok(b.quiza[i - 1][1].pt >= b.quiza[i][1].pt);
  const I = H.ideas(M, b, [], c, [{ min: 15000, ute: 60000, t: "Hasta 60.000 €" }, { min: 15000, ute: 200000, t: "Hasta 200.000 €" }], hoy);
  // Lo que promete cada botón es lo que sale al pulsarlo.
  for (const i of I) { A.ok(i.n > b.si.length); A.equal(H.puntua(M, X, [], i.c, hoy).si.length, i.n, i.t); }
  const abierto = H.puntua(M, X, [], { ...c, zonas: [] }, hoy); for (const [l, q] of abierto.si.slice(0, 20)) { const m = H.motivos(M, l, q); A.ok(m.length && m.length <= 4, l.id); A.ok(!m.some(x => /CPV|undefined/.test(x)), m.join()); }
});

// Navegador de mentira con lo justo para cargar los módulos.
const carga = (fs_, extra = {}) => { const g = { console, URLSearchParams, ...extra }; g.window = g; g.addEventListener = () => { }; g.location = { hash: "", search: "" }; g.localStorage = { getItem: () => null, setItem() { }, removeItem() { } }; g.document = { getElementById: i => (g.CAMPOS || {})[i] || null, addEventListener() { }, createElement: () => ({ setAttribute() { } }) }; vm.createContext(g); for (const f of fs_) vm.runInContext(lee(f), g); return g; };

test("un perfil guardado vuelve igual después de editarlo sin cambiar nada", () => {
  const g = carga(["perfil.js"], { MOTOR: M }), P = g.PERFIL, igual = (a, b) => A.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)));
  const k = Object.keys(M.LINEAS).slice(0, 2);
  for (const r of [{ lineas: k, propias: ["carpas"], zonas: ["Galicia"], certs: ["ENS"], min: 30000, ute: 600000, factura: 1000000, nueva: true, sola: true, desc: "Hacemos cosas" }, { lineas: [k[0]], min: 15000, ute: 200000 }]) { const c = P.criterios(r); igual(P.criterios(P.respuestas(c, "Empresa")), c); }
  // Con las cuatro primeras respuestas basta: lo que no se ha preguntado no resta puntos.
  const c = P.criterios({ lineas: k, zonas: [], min: 15000, ute: 200000 }); A.equal(c.factura, 0); A.equal(c.nueva, false); A.equal(c.sola, false); A.equal(c.certs.length, 0);
});

test("el importe máximo es el triple del que marca la empresa, o ese mismo si va siempre sola", () => {
  const P = carga(["perfil.js"], { MOTOR: M }).PERFIL, k = Object.keys(M.LINEAS)[0], c = (ute, sola) => P.criterios({ lineas: [k], min: 15000, ute, sola });
  for (const u of [60000, 200000, 600000, 3000000, 20000000]) { A.equal(c(u).max, u * 3); A.equal(c(u, true).max, u); }
  // Un contrato sin lotes por encima del triple ya no encaja, aunque sea justo de su actividad.
  const [cpv] = Object.keys(M.PALABRAS[k].c), l = imp => ({ id: "x", t: [M.PALABRAS[k].f[0]].flat()[0], cpv: [cpv.padEnd(8, "0")], ccaa: "Madrid", imp, est: "Abierta", lim: "2027-01-20" }), v = (imp, lotes) => M.puntuar({ ...l(imp), lotes }, c(60000), { hoy, intel: () => undefined });
  A.equal(v(50000).tope, ""); A.match(v(181000).tope, /demasiado grande/); A.notEqual(v(181000).ver, "verde"); A.doesNotMatch(v(179000).tope, /demasiado grande/);
  // Si está repartido en lotes puede ir a uno: el límite sube a tres veces más.
  A.doesNotMatch(v(500000, ["Lote 1", "Lote 2"]).tope, /demasiado grande/); A.match(v(541000, ["Lote 1", "Lote 2"]).tope, /demasiado grande/);
});

test("el buscador de actividades entiende frases normales y oficios, sin cambiar lo que ya encontraba", () => {
  const L = { limp: { n: "Limpieza", d: "Edificios y colegios" }, obra: { n: "Obras", d: "Reformas y cerrajería" }, trad: { n: "Traducción", d: "Para empresas" } }, PA = Object.fromEntries(Object.keys(L).map(k => [k, { f: [], m: [], c: {} }])), P = carga(["perfil.js"], { MOTOR: { LINEAS: L, PALABRAS: PA } }).PERFIL, b = q => { const x = P.busca(q); return x && [...x].join(); };
  A.equal(b("limpieza"), "limp"); A.equal(b("empresa de limpieza"), "limp"); A.equal(b("Somos una empresa de reformas"), "obra"); A.equal(b("cerrajero"), "obra"); A.equal(b("empresa"), "trad");
  A.equal(b("limpieza de oficinas"), "limp"); A.equal(b("cerrajería para colegios"), "obra", "manda la primera palabra");
  A.equal(b(""), null); A.equal(b("drones submarinos"), ""); A.equal(b("hacemos servicios para la"), "");
});

test("los estados vacíos dicen por qué no hay nada y qué hacer", () => {
  const monta = (R, campos = {}) => { const V = i => ({ value: campos[i] || "" }), g = carga(["hallazgos.js", "primeros.js"], { NUBE: {}, PIPE: { VIVAS: ["Nuevo"] }, CAMPOS: { ...Object.fromEntries(["f-lin", "f-ccaa", "f-imp", "f-mom", "q"].map(i => [i, V(i)])), "h-prm": { append() { } } } }); g.PRIMEROS.monta({ esc: String, R: () => new Map(R), segui: () => ({}), clave: l => l.id }); return g.PRIMEROS; };
  const am = [{ id: "a" }, { ver: "ambar", dias: 5 }], pasado = [{ id: "b" }, { ver: "ambar", dias: -1 }], ve = [{ id: "c" }, { ver: "verde", dias: 5 }];
  let s = monta([am, pasado]).hoy(); A.match(s, /ningún contrato encaja del todo/); A.match(s, /Revisar el que se acerca/); A.match(s, /href="\/alta\/\?editar=1"/);
  s = monta([ve]).hoy(); A.match(s, /Ya has decidido sobre todos/); A.ok(!/data-prm="revisa"/.test(s));
  s = monta([]).lista({ verde: 0, ambar: 1200, gris: 5 }, "verde"); A.match(s, /Hay 1\.200 que convienen? revisar/); A.ok(!/Quitar los filtros/.test(s));
  s = monta([], { q: "zapatos" }).lista({ verde: 0, ambar: 0, gris: 0 }, ""); A.match(s, /No hay contratos con estos filtros\. Prueba con otra palabra\./); A.match(s, /Quitar los filtros/);
});

test("el registro y su página usan los mismos elementos y no prometen lo que no hay", () => {
  const h = lee("paginas/alta.html"), j = lee("alta.js"), ids = new Set([...(h + j).matchAll(/\bid="([a-z0-9]+)"/g)].map(x => x[1]));
  for (const [, i] of j.matchAll(/\$\("([a-z0-9]+)"\)/g)) A.ok(ids.has(i), "falta #" + i);
  A.ok(h.indexOf("/hallazgos.js") > 0 && h.indexOf("/hallazgos.js") < h.indexOf("/alta.js"));
  for (const s of [h, j, lee("hallazgos.js"), lee("primeros.js")]) A.ok(!/te avisa(re)?mos|recibirás|garantiz|todas las licitaciones/i.test(s));
});

test("la aplicación construida lleva los primeros pasos, sus estilos y los estados vacíos", { skip: !fs.existsSync(path.join(web, "node_modules")) }, () => {
  // En una copia aparte, para no pisar la construcción que comprueban a la vez otras pruebas.
  const t = fs.mkdtempSync(path.join(os.tmpdir(), "alta-")); try {
    fs.cpSync(web, path.join(t, "web"), { recursive: true, filter: f => !/[\\/](node_modules|dist)$/.test(f) }); fs.cpSync(path.join(__dirname, "../marca"), path.join(t, "marca"), { recursive: true }); fs.mkdirSync(path.join(t, "app")); for (const f of ["index.html", "motor.js", "mapa.js"]) fs.copyFileSync(path.join(__dirname, "../app", f), path.join(t, "app", f)); fs.symlinkSync(path.join(web, "node_modules"), path.join(t, "web/node_modules"), "junction");
    const r = spawnSync(process.execPath, [path.join(t, "web/construye.js")], { encoding: "utf8" }); A.equal(r.status, 0, r.stdout + r.stderr); const d = f => fs.readFileSync(path.join(t, "web/dist", f), "utf8"), s = d("app/index.html");
    for (const x of ['href="/alta.css"', "window.PRIMEROS.monta(", "window.PRIMEROS.conecta(db)", "window.PRIMEROS.pinta()", "window.PRIMEROS.hoy()", "window.PRIMEROS.lista(n, tab)"]) A.equal(s.split(x).length, 2, x); A.ok(s.indexOf("/hallazgos.js") < s.indexOf("/app/primeros.js"));
    for (const f of ["alta.css", "hallazgos.js", "app/primeros.js"]) A.ok(d(f).length > 500, f); for (const [, c] of s.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(c);
  } finally { try { fs.unlinkSync(path.join(t, "web/node_modules")); } catch { } fs.rmSync(t, { recursive: true, force: true }); }
});
