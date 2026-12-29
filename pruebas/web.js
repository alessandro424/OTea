// La versión pública se construye sin nombres propios ni claves privadas.
const { test } = require("node:test"), A = require("node:assert"), { spawnSync } = require("node:child_process"), fs = require("fs"), path = require("path");
const web = path.join(__dirname, "../web");
test("la web pública se construye limpia", { skip: !fs.existsSync(path.join(web, "node_modules")) }, () => {
  const r = spawnSync(process.execPath, [path.join(web, "construye.js")], { encoding: "utf8" });
  A.equal(r.status, 0, r.stdout + r.stderr);
  for (const p of ["index.html", "acceso/index.html", "alta/index.html", "cuenta/index.html", "legal/index.html", "app/index.html", "404.html"]) {
    const s = fs.readFileSync(path.join(web, "dist", p), "utf8");
    A.ok(!/irontec|ironsys|ivgrowth|\{\{(nombre|logo|precio)/i.test(s), p);
  }
  const mapa = fs.readFileSync(path.join(web, "dist/sitemap.xml"), "utf8"), urls = [...mapa.matchAll(/<loc>https?:\/\/[^/]+\/(.*?)<\/loc>/g)].map(m => m[1]);
  A.ok(urls.length > 10); const trazos = fs.readFileSync(path.join(web, "dist/iconos.svg"), "utf8"); for (const s of Object.keys(require("../web/portada.js").SECTORES)) A.ok(trazos.includes(`id="${s}"`), "falta el icono de " + s); const prods = Object.keys(require("../web/productos.js").P); A.equal(urls.filter(u => /^productos\/.+/.test(u)).length, prods.length); for (const s of prods) A.ok(trazos.includes(`id="${s}"`), "falta el icono de " + s); const { T } = require("../web/territorios.js"), coms = Object.values(T).map(t => `licitaciones/${t.s}/`); A.equal(coms.length, 19); A.equal(urls.filter(u => /^licitaciones\/.+/.test(u)).length, 12 + 19 + 1); A.ok(urls.includes("precio/") && urls.includes("licitaciones/"));
  const ini = fs.readFileSync(path.join(web, "dist/index.html"), "utf8"); for (const u of urls.filter(u => /^licitaciones\/.+/.test(u) && u !== "licitaciones/comunidades/")) A.ok(ini.split(`href="/${u}"`).length >= (coms.includes(u) ? 2 : 4), "la portada y sus menús enlazan " + u);
  const tits = new Set(), descs = new Set();
  for (const u of urls) {
    const s = fs.readFileSync(path.join(web, "dist", u, "index.html"), "utf8");
    A.ok(!/noindex/.test(s) && /rel="canonical"/.test(s) && (s.match(/<h1/g) || []).length === 1, u);
    const tit = s.match(/<title>(.*?)<\/title>/)[1], des = s.match(/name="description" content="(.*?)"/)[1];
    A.ok(tit.length >= 25 && tit.length <= 65, `${u}: título de ${tit.length}`); A.ok(des.length >= 80 && des.length <= 165, `${u}: descripción de ${des.length}`); A.ok(!tits.has(tit) && !descs.has(des), u + ": repetido"); tits.add(tit); descs.add(des);
    A.ok(/property="og:image"/.test(s), u); for (const [, j] of s.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)) JSON.parse(j);
    // Ningún enlace interno puede llevar a una página que no existe.
    for (const [, h] of s.matchAll(/href="(\/[^"#?]*)/g)) A.ok(fs.existsSync(path.join(web, "dist", h.endsWith("/") ? h + "index.html" : h)), u + " → " + h);
  }
});

test("la dirección antigua solo aparece para llevar a la misma página de la nueva", { skip: !fs.existsSync(path.join(web, "dist/index.html")) }, () => {
  const C = JSON.parse(fs.readFileSync(path.join(web, "config.json"), "utf8")), T = fs.readdirSync(path.join(web, "dist"), { recursive: true }).filter(f => /\.(html|js|xml|txt)$/.test(f));
  for (const f of T) { const s = fs.readFileSync(path.join(web, "dist", f), "utf8"); A.equal(s.split(C.antes).length - 1, f.endsWith(".html") ? 1 : 0, f); }
  const js = /<script>(if\(location\.hostname.*?)<\/script>/.exec(fs.readFileSync(path.join(web, "dist/acceso/index.html"), "utf8"))[1], va = h => { let a = ""; new Function("location", js)({ hostname: h, pathname: "/acceso/", search: "?invitacion=1", hash: "#type=recovery", replace: u => { a = u; } }); return a; };
  A.equal(va(C.antes), C.sitio + "/acceso/?invitacion=1#type=recovery"); A.equal(va(new URL(C.sitio).hostname), ""); A.equal(va("localhost"), "");
});

test("Conexiones sigue oculta en la aplicación hasta que el servidor responde y solo se anuncia en Integraciones", { skip: !fs.existsSync(path.join(web, "dist/app/conexiones.js")) }, () => {
  const s = fs.readFileSync(path.join(web, "dist/app/index.html"), "utf8"); A.match(s, /<a id="cx-n" hidden href="#conexiones" data-v="conexiones"><strong>Conexiones</); A.match(s, /<section id="v-conexiones" hidden>/); A.ok(s.indexOf("/app/pipeline.js") < s.indexOf("/app/conexiones.js"));
  for (const f of ["precio/index.html", "productos/index.html"]) A.ok(!/zapier|webhook|hubspot|odoo/i.test(fs.readFileSync(path.join(web, "dist", f), "utf8")), f);
  // La vuelta de HubSpot no se indexa ni carga nada: solo pasa el recado a la aplicación. El Excel no depende del servidor.
  const v = fs.readFileSync(path.join(web, "dist/app/hubspot/index.html"), "utf8"); A.match(v, /noindex/); A.ok(!/src=|supabase/.test(v)); A.ok(!fs.readFileSync(path.join(web, "dist/sitemap.xml"), "utf8").includes("/app/")); A.match(s, /<button class="lnk" data-xls>Descargar en Excel</); A.ok(s.indexOf("/app/excel.js") < s.indexOf("/app/pipeline.js"));
  // Los logotipos van dentro de la web y llegan antes que la pantalla que los usa. Cada hueco tiene el suyo.
  const lg = fs.readFileSync(path.join(web, "dist/app/logos.js"), "utf8"); A.ok(!/https?:/.test(lg)); A.ok(s.includes("/app/logos.js") && s.indexOf("/app/logos.js") < s.indexOf("/app/conexiones.js"));
  const g = {}; new Function("globalThis", lg)(g); const hu = [...s.matchAll(/data-lgo="([^"]+)"/g)].flatMap(x => x[1].split(" ")); A.ok(hu.length >= 7); for (const n of [...hu, "HubSpot", "Odoo"]) A.match(g.LOGO(n), /<svg/, n); A.equal(g.LOGO("otra.com"), "");
});

test("las respuestas del registro cambian la puntuación", { skip: !fs.existsSync(path.join(__dirname, "../app/licitaciones.json")) }, () => {
  const M = require("../app/motor.js"), hoy = new Date("2026-12-23T12:00:00"), D = JSON.parse(fs.readFileSync(path.join(__dirname, "../app/licitaciones.json"), "utf8"));
  const total = c => D.reduce((n, l) => n + M.puntuar(l, c, { hoy }).pt, 0), base = total({});
  A.equal(total({ propias: [], zonas: [], certs: undefined, factura: 0, nueva: false, sola: false }), base, "sin respuestas nada cambia");
  for (const c of [{ propias: ["mantenimiento"] }, { zonas: ["Galicia"] }, { factura: 300000 }, { nueva: true }]) A.notEqual(total(c), base, JSON.stringify(c));
});

test("la subida diaria envía los cuatro ficheros, reintenta y no sube datos vacíos", async () => {
  const { prepara, sube, FICHEROS } = require("../web/sube.js"), os = require("node:os"), dir = fs.mkdtempSync(path.join(os.tmpdir(), "sube-"));
  try {
    for (const f of FICHEROS) fs.writeFileSync(path.join(dir, f), '[{"a":1}]');
    const vistos = []; let fallos = 1;
    const almacen = { upload: async (f, b, o) => { if (fallos-- > 0) return { error: { message: "corte" } }; vistos.push(f); A.equal(o.contentType, "application/json"); return { error: null }; } };
    A.equal(await sube(almacen, prepara(dir)), 4); A.deepEqual(vistos, FICHEROS);
    await A.rejects(sube({ upload: async () => ({ error: { message: "sin permiso" } }) }, prepara(dir)), /sin permiso/);
    fs.writeFileSync(path.join(dir, "licitaciones.json"), "[]"); A.throws(() => prepara(dir), /vacío/);
  } finally { fs.rmSync(dir, { recursive: true }); }
});

test("el estado de la carga se guarda y se recupera entero", () => {
  const { empaqueta, desempaqueta } = require("../web/estado.js"), os = require("node:os"), a = fs.mkdtempSync(path.join(os.tmpdir(), "estado-")), b = fs.mkdtempSync(path.join(os.tmpdir(), "estado-"));
  try {
    A.throws(() => empaqueta(a), /No hay estado/);
    for (const [f, x] of [["datos/estado.json", "{}"], ["datos/fondo_1044.json.hecho", "ñ"], ["datos/envio.json", "privado"], ["app/meta.json", "[1]"]]) { fs.mkdirSync(path.dirname(path.join(a, f)), { recursive: true }); fs.writeFileSync(path.join(a, f), x); }
    A.equal(empaqueta(a).length, 3); fs.copyFileSync(path.join(a, "estado.tar.gz"), path.join(b, "estado.tar.gz")); desempaqueta(b);
    A.equal(fs.readFileSync(path.join(b, "datos/fondo_1044.json.hecho"), "utf8"), "ñ"); A.ok(!fs.existsSync(path.join(b, "datos/envio.json")));
  } finally { for (const d of [a, b]) fs.rmSync(d, { recursive: true }); }
});

test("las cifras de la portada cuentan solo contratos abiertos y nunca tumban la carga", async () => {
  const { resume, SECTORES } = require("../web/portada.js"), { subePortada } = require("../web/sube.js"), os = require("node:os");
  const l = (i, x) => ({ id: "a" + i, t: "servicio de limpieza de colegios públicos", o: "AYUNTAMIENTO DE PRUEBA", ccaa: "Galicia", imp: 100000 + i, cpv: ["90911200"], lim: "2027-01-20", est: "Abierta", ...x });
  const D = [l(1), l(2), l(3, { lim: "2026-12-01" }), l(4, { lim: null }), l(5, { ccaa: "Madrid", t: "Obras de asfaltado de la calle Mayor", cpv: ["45233222"] })], r = resume(D, "2026-12-24");
  A.equal(r.n, 3); A.deepEqual(r.z, { Galicia: 2, Madrid: 1 }); A.equal(r.act.limp.n, 2); A.equal(r.sec["limpieza-y-medio-ambiente"].n, 2); A.equal(r.act.civil.n, 1); A.equal(Object.keys(SECTORES).length, 12);
  A.equal(r.act.limp.ej[0].t, "Servicio de limpieza de colegios públicos"); A.equal(r.act.limp.ej[0].o, "Ayuntamiento de prueba");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "port-"));
  try {
    A.match(await subePortada({}, dir), /no se ha actualizado/);
    fs.writeFileSync(path.join(dir, "licitaciones.json"), JSON.stringify(Array.from({ length: 150 }, (_, i) => l(i)))); fs.writeFileSync(path.join(dir, "meta.json"), '[{"fecha":"2026-12-24"}]');
    let sube; A.match(await subePortada({ upload: async (f, b) => { sube = [f, JSON.parse(b).n]; return { error: null }; } }, dir), /150 abiertas/); A.deepEqual(sube, ["portada.json", 150]);
    A.match(await subePortada({ upload: async () => ({ error: new Error("corte") }) }, dir), /corte/);
  } finally { fs.rmSync(dir, { recursive: true }); }
});

test("cada comunidad tiene sus cifras y sus ejemplos enlazan al anuncio oficial", () => {
  const { zonas } = require("../web/portada.js"), l = (i, x) => ({ id: "a" + i, t: "servicio de limpieza de colegios públicos", o: "AYUNTAMIENTO DE PRUEBA " + i, ccaa: "Galicia", imp: 100000 + i, cpv: ["90911200"], lim: "2027-01-20", pub: "2026-12-20", url: "https://ejemplo.es/" + i, ...x });
  const r = zonas([l(1), l(2, { lim: "2026-12-28" }), l(3, { lim: "2026-12-01" }), l(4, { url: "javascript:alert(1)" }), l(5, { ccaa: "Madrid" })], "2026-12-24", ["Galicia", "La Rioja"]);
  A.equal(r.n, 4); A.equal(r.z.Galicia.n, 3); A.equal(r.z.Galicia.semana, 1); A.equal(r.z.Galicia.orgs, 3); A.deepEqual(r.z.Galicia.sec, { "limpieza-y-medio-ambiente": [3, 100002] });
  A.deepEqual(r.z.Galicia.ej.map(x => x.u), ["https://ejemplo.es/2", "https://ejemplo.es/1"]); A.equal(r.z["La Rioja"].n, 0); A.equal(r.z["La Rioja"].med, null);
  // Con 40 contratos o más hay tres listas: no repiten contrato, ni organismo dentro de cada una, y dejan fuera las ventas de bienes.
  const c = ["90911200", "45000000", "79700000", "50700000"], L = Array.from({ length: 60 }, (_, i) => l(i, { t: `servicio número ${i} para el edificio municipal`, cpv: [c[i % 4]], imp: i % 3 ? 90000 + i : 9000 + i, lim: i % 2 ? "2026-12-30" : "2027-01-20", prov: i % 5 ? "A Coruña" : "Lugo" }));
  const g = zonas([...L, l(99, { t: "enajenación de una parcela municipal en el polígono", pub: "2026-12-24" })], "2026-12-24", ["Galicia"]).z.Galicia, u = [...g.ej, ...g.pronto, ...g.peq].map(x => x.u);
  A.ok(g.ej.length && g.pronto.length && g.peq.length); A.equal(new Set(u).size, u.length); A.ok(!u.includes("https://ejemplo.es/99")); A.ok(g.peq.every(x => x.i < 60000)); A.deepEqual(g.prov, [["A Coruña", 48], ["Lugo", 12]]);
});

test("las listas de sectores se unen bien, también delante de «ingeniería»", () => {
  const { y } = require("../web/territorios.js");
  A.equal(y(["obras y mantenimiento", "suministros", "ingeniería y consultoría"]), "obras y mantenimiento, suministros, e ingeniería y consultoría");
  A.equal(y(["obras y mantenimiento", "suministros"]), "obras y mantenimiento, y suministros"); A.equal(y(["salud", "suministros", "tecnología"]), "salud, suministros y tecnología");
  A.equal(y(["salud", "higiene"]), "salud e higiene"); A.equal(y(["agua", "hielo"]), "agua y hielo"); A.equal(y(["salud"]), "salud"); A.equal(y([]), "");
});

test("cada comunidad tiene su parte propia, con enlace a la fuente oficial", () => {
  const { T } = require("../web/territorios.js"), { P, REVISADO } = require("../web/propio.js"); A.deepEqual(Object.keys(P).sort(), Object.keys(T).sort()); A.match(REVISADO, /^\d{4}-\d\d-\d\d$/);
  for (const z in P) { A.ok(P[z].length >= 3, z); A.match(P[z][0][0], /^Dónde se publica/, z); for (const x of P[z]) { A.equal(x.length, 4, z); A.ok(x.every(Boolean), z); A.match(x[3], /^https:\/\/[^\s"<>]+$/, z); } }
});

test("la beta dice lo mismo en toda la web y no promete acceso antes de abrirse", { skip: !fs.existsSync(path.join(web, "node_modules")) }, () => {
  A.equal(spawnSync(process.execPath, [path.join(web, "construye.js")]).status, 0);
  const D = path.join(web, "dist"), P = []; (function mira(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== "app") mira(p); } else if (e.name.endsWith(".html")) P.push(p); } })(D);
  for (const p of P) { const s = fs.readFileSync(p, "utf8"), n = path.relative(D, p); A.ok(!/\{\{/.test(s), n + ": queda una marca sin sustituir"); A.ok(!/Regístrate|5 días (gratis|de prueba)|31 de diciembre de 2027|ya se pueden? usar/i.test(s), n + ": mensaje anterior a la beta"); if (/<nav aria-label="Principal">/.test(s)) A.ok(/Suscríbete a la beta/.test(s), n); }
  for (const p of ["index.html", "precio/index.html", "productos/index.html"]) { const s = fs.readFileSync(path.join(D, p), "utf8"); A.match(s, /beta[^<]* totalmente gratuita/i, p); A.match(s, /Se abre en 2027/, p); }
  A.match(fs.readFileSync(path.join(D, "acceso/index.html"), "utf8"), /apuntarse_beta/);
});

test("el formulario de la beta pide correo, teléfono opcional y los sectores de la web", { skip: !fs.existsSync(path.join(web, "node_modules")) }, () => {
  A.equal(spawnSync(process.execPath, [path.join(web, "construye.js")]).status, 0);
  const s = fs.readFileSync(path.join(web, "dist/acceso/index.html"), "utf8"), { SECTORES } = require("../web/portada.js"), { LINEAS } = require("../app/motor.js"), l = fs.readFileSync(path.join(web, "dist/legal/index.html"), "utf8");
  A.deepEqual([...s.matchAll(/name="se" value="([^"]+)" data-n="([^"]+)"/g)].map(x => [x[1], x[2]]), Object.entries(SECTORES)); A.match(s, /<fieldset><legend>Sectores que te interesan \(opcional\)</);
  A.match(s, /<label>Teléfono \(opcional\)<input id="te" type="tel" autocomplete="tel" maxlength="30" aria-describedby="tn"><\/label>/); A.match(s, /p_telefono:.*p_sectores:/); A.ok(!s.includes("info@adjudio.es"), "el destinatario del aviso no sale en la web");
  // El buscador guarda el grupo de la actividad: tiene que llamarse igual que el sector para dejarlo marcado.
  for (const [k, x] of Object.entries(LINEAS)) A.ok(x.g === "Otros" || Object.values(SECTORES).includes(x.g), k); A.match(fs.readFileSync(path.join(web, "dist/radar.js"), "utf8"), /s: window\.MOTOR\.LINEAS\[L\[0\]\]\.g/);
  for (const d of ["teléfono", "sectores", "DonDominio"]) A.ok(l.includes(d), "la privacidad no cita: " + d);
});

test("las integraciones separan lo que ya funciona de lo que está por llegar", { skip: !fs.existsSync(path.join(web, "node_modules")) }, () => {
  A.equal(spawnSync(process.execPath, [path.join(web, "construye.js")]).status, 0);
  const { I } = require("../web/integraciones.js"), D = path.join(web, "dist"), lee = p => fs.readFileSync(path.join(D, p), "utf8"), t = lee("iconos.svg"), pg = lee("integraciones/index.html"), ini = lee("index.html");
  for (const x of I) { A.ok(t.includes(`id="${x.id}"`), "falta el icono " + x.id); A.ok(pg.includes(x.b) && (!x.p || ini.includes(x.b)), x.n); }
  // Los tres asistentes y su página de producto dicen lo mismo. De Gemini y ChatGPT se cuenta en qué versión funcionan.
  const { P } = require("../web/productos.js"), pas = "pregunta-a-tu-asistente", pp = lee(`productos/${pas}/index.html`), ap = lee("app/index.html"), mc = /<section id="v-mcp" hidden>[\s\S]*?<\/section>/.exec(ap)[0];
  for (const n of ["Claude", "ChatGPT", "Gemini"]) { const x = I.find(x => x.n === n); A.equal(!!x.pronto, !!P[pas].pronto, n); A.equal(x.u, `/productos/${pas}/`); A.ok(pp.includes(n) && mc.includes(`data-as="${n.toLowerCase()}"`) && mc.includes(`id="mc-${n.toLowerCase()}"`), n); }
  for (const s of [pg, pp, mc]) { A.match(s, /Antigravity/); A.match(s, /Google solo deja añadir conectores en Estados Unidos/); A.match(s, /Business, Enterprise o Edu/); }
  A.doesNotMatch(pp.replace(/<header>[\s\S]*?<\/header>/, ""), /Próximamente/); A.ok(I.find(x => x.n === "HubSpot").pronto);
  const vieja = lee("productos/pregunta-a-claude/index.html"); A.match(vieja, /noindex/); A.match(vieja, new RegExp(`url=/productos/${pas}/`)); A.ok(!lee("sitemap.xml").includes("pregunta-a-claude"));
  for (const e of ["Anthropic", "OpenAI", "Google"]) A.ok(lee("legal/index.html").includes(e), e);
  const corte = pg.indexOf("<h2>Próximamente</h2>"); for (const x of I) A.equal(pg.indexOf(x.c) > corte, !!x.pronto, x.n);
  A.match(lee("sitemap.xml"), /\/integraciones\/</);
});

test("la privacidad y el alta dicen quién es el titular o avisan de que falta", { skip: !fs.existsSync(path.join(web, "node_modules")) }, () => {
  const { legal } = JSON.parse(fs.readFileSync(path.join(web, "config.json"), "utf8")), falta = Object.values(legal).some(v => !v.trim());
  A.deepEqual(Object.keys(legal), ["titular", "nif", "domicilio", "correo"]);
  A.equal(spawnSync(process.execPath, [path.join(web, "construye.js")]).status, 0);
  const lee = p => fs.readFileSync(path.join(web, "dist", p, "index.html"), "utf8");
  for (const p of ["legal", "acceso"]) A.doesNotMatch(lee(p), /\{\{|\[Falta/, p);
  if (falta) { A.match(lee("legal"), /datos del titular de esta web y un correo de contacto se publicarán/); return A.match(lee("acceso"), /Usaremos tu correo y tu teléfono solo para avisarte/); }
  for (const v of Object.values(legal)) A.ok(lee("legal").includes(v.trim()), v);
  for (const v of [legal.titular, legal.correo]) A.ok(lee("acceso").includes(v.trim()), v);
});

test("el pie es útil en todas las páginas y no inventa datos de contacto", { skip: !fs.existsSync(path.join(web, "node_modules")) }, () => {
  A.equal(spawnSync(process.execPath, [path.join(web, "construye.js")]).status, 0);
  const { legal } = JSON.parse(fs.readFileSync(path.join(web, "config.json"), "utf8")), lee = p => fs.readFileSync(path.join(web, "dist", p), "utf8");
  const urls = [...lee("sitemap.xml").matchAll(/<loc>https?:\/\/[^/]+\/(.*?)<\/loc>/g)].map(m => m[1]), prop = new Set();
  for (const u of [...urls, "404.html"]) {
    const s = lee(u.endsWith(".html") ? u : u + "index.html"), pies = s.match(/<footer>[\s\S]*?<\/footer>/g) || []; A.equal(pies.length, 1, u + ": un pie"); const p = pies[0];
    A.deepEqual([...p.matchAll(/<h3>(.*?)<\/h3>/g)].map(m => m[1]), ["Producto", "Licitaciones por sector", "Aprende a licitar", "Adjudio", "Licitaciones por comunidad"], u);
    A.equal(p.split('href="/acceso/#registro"').length - 1, 1, u + ": una sola llamada a la beta en el pie"); A.equal((p.match(/<h2/g) || []).length, 1, u);
    A.equal((p.match(/href="\/licitaciones\/[^"]+"/g) || []).length, 12 + 19, u); for (const h of ["/legal/", "/precio/", "/acceso/"]) A.ok(p.includes(`href="${h}"`), u + " → " + h);
    // Contacto y titular solo salen cuando están en config.json. Sin redes ni teléfono inventados.
    A.equal(/mailto:/.test(p), !!legal.correo.trim(), u); A.ok(!/tel:|https?:\/\//.test(p), u);
    if (/^licitaciones\/.+/.test(u)) prop.add(/<h2[^>]*>(.*?)<\/h2>/.exec(p)[1]);
  }
  A.equal(prop.size, 12 + 19 + 1, "cada sector y cada comunidad tiene su propia llamada en el pie");
});

test("cada página de aterrizaje tiene su caso, su botón y los encabezados en orden", { skip: !fs.existsSync(path.join(web, "node_modules")) }, () => {
  A.equal(spawnSync(process.execPath, [path.join(web, "construye.js")]).status, 0);
  const D = path.join(web, "dist"), urls = [...fs.readFileSync(path.join(D, "sitemap.xml"), "utf8").matchAll(/<loc>https?:\/\/[^/]+\/(.*?)<\/loc>/g)].map(m => m[1]);
  for (const u of urls) {
    const s = fs.readFileSync(path.join(D, u, "index.html"), "utf8"), h = [...s.matchAll(/<h([1-6])[ >]/g)].map(m => +m[1]), ids = [...s.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
    A.equal(h[0], 1, u); h.forEach((n, i) => A.ok(!i || n <= h[i - 1] + 1, `${u}: salta de h${h[i - 1]} a h${n}`)); A.equal(new Set(ids).size, ids.length, u + ": id repetido");
    const cuerpo = s.replace(/<header>[\s\S]*?<\/header>/, "").replace(/<footer>[\s\S]*$/, "").replace(/<form id="ini"/, '<a href="/acceso/#registro"'); // el buscador también lleva a la beta
    if (!/^(guias|noticias|licitaciones|productos)\/$/.test(u)) A.ok(cuerpo.includes('href="/acceso/#registro"'), u + ": falta el botón de la beta antes del pie");
  }
  const { V } = require("../web/verticales.js"), S = Object.values(V); A.equal(S.length, 12);
  for (const c of ["n", "t", "d", "e"]) A.equal(new Set(S.map(v => v[c])).size, 12, "repetido entre sectores: " + c); A.equal(new Set(S.map(v => v.a[1])).size, 12);
  for (const [k, v] of Object.entries(V)) { A.equal(v.r.length, 3, k); for (const r of v.r) A.ok(V[r] && r !== k, k + " → " + r); }
});

test("el botón del buscador lleva a la beta también sin elegir actividad", () => {
  const s = fs.readFileSync(path.join(web, "radar.js"), "utf8"), l = s.split("\n").find(x => x.includes("q.length < 2") && x.includes("!k && !base.length"));
  A.ok(l && l.includes('location.href = "/acceso/#registro"') && !l.includes('$("er")'));
  // Cabecera, barra del móvil y pie también recuerdan la actividad y la zona elegidas.
  A.match(s, /querySelectorAll\('a\[href="\/acceso\/#registro"\]'\)[^\n]*apunta\(""\)/);
});

test("el enlace del correo de alta acaba en la página que pide la contraseña", { skip: !fs.existsSync(path.join(web, "dist/index.html")) }, () => {
  const lee = f => fs.readFileSync(path.join(web, "dist", f), "utf8"), js = /<script>(if\(\/\[#&\]type=.*?)<\/script>/.exec(lee("index.html"))[1], va = hash => { let a = ""; new Function("location", js)({ hash, replace: u => { a = u; } }); return a; };
  for (const h of ["#access_token=x&type=invite", "#access_token=x&type=recovery&a=1"]) A.equal(va(h), "/acceso/" + h);
  for (const h of ["", "#registro", "#type=invitex", "#type=signup"]) A.equal(va(h), "");
  A.ok(!lee("acceso/index.html").includes('location.replace("/acceso/"'), "sin bucle"); A.match(lee("acceso/index.html"), /Crea tu contraseña/);
});
// «con» marca en Oportunidades que hay una ficha abierta. Un estilo suelto con ese nombre en otra hoja deja la ficha debajo de toda la lista.
// Las hojas de la aplicación se cargan juntas: una clase suelta en una cambia lo que pinta la otra. Así, el botón de quitar una tarea llegó a medir 640 px.
test("los estilos de Competidores no cambian los botones del pipeline", () => {
  const sueltas = f => new Set([...fs.readFileSync(path.join(web, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{/g)].flatMap(([, s]) => s.split(",")).map(x => /^\s*\.([\w-]+)(:[\w-]+)?\s*$/.exec(x)?.[1]).filter(Boolean));
  const P = sueltas("pipeline.css"); A.ok(P.has("qui")); A.deepEqual([...sueltas("rival.css")].filter(x => P.has(x)), []);
});

test("ninguna hoja de la aplicación pisa los estilos con los que se abre una ficha", () => {
  const app = fs.readFileSync(path.join(web, "../app/index.html"), "utf8"), marcas = new Set([...app.matchAll(/classList\.\w+\("([\w-]+)"/g)].map(m => m[1]).concat("duo", "izq", "det", "cab", "fila"));
  A.ok(marcas.has("con"));
  for (const f of ["rival.css", "pipeline.css", "alta.css", "panel.css"]) for (const [, s] of fs.readFileSync(path.join(web, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{/g)) for (const x of s.split(",")) {
    const c = /^\s*\.([\w-]+)/.exec(x); A.ok(!c || !marcas.has(c[1]), `${f}: «${x.trim()}» afecta también a Oportunidades`); }
});

test("la web separa el módulo sin IA del módulo con IA, y el de IA dice qué hace y qué no", { skip: !fs.existsSync(path.join(web, "node_modules")) }, () => {
  A.equal(spawnSync(process.execPath, [path.join(web, "construye.js")]).status, 0);
  const lee = p => fs.readFileSync(path.join(web, "dist", p, "index.html"), "utf8"), ini = lee(""), doc = lee("productos/documentacion-con-ia"), res = lee("productos/resumen-de-pliegos");
  // Adjudio se presenta como producto general: la IA no está en el titular, y su módulo va después de la búsqueda.
  const pos = ["sectores", "modulos", "como", "ia"].map(x => ini.indexOf(`<section id="${x}"`)); A.ok(pos.every((x, k) => x > 0 && (!k || x > pos[k - 1])), "orden de la portada"); const cab = /<div class="hero">[\s\S]*?<\/form>/.exec(ini)[0]; A.doesNotMatch(cab, /\bIA\b/); A.doesNotMatch(/<section id="como"[\s\S]*?<\/section>/.exec(ini)[0], /\bIA\b/);
  const { P, MODULOS } = require("../web/productos.js"), con = Object.keys(P).filter(k => P[k].ia); A.deepEqual(con, ["documentacion-con-ia", "resumen-de-pliegos", "pregunta-a-tu-asistente"]);
  for (const [k, v] of Object.entries(P)) { const s = lee("productos/" + k); A.ok(s.includes("</a> · " + MODULOS[v.ia ? 1 : 0][0]), k); if (!v.ia) A.doesNotMatch(JSON.stringify(v), /\bIA\b/, k + " es del módulo sin IA"); }
  for (const p of ["", "productos", "precio"]) for (const [n] of MODULOS) A.ok(lee(p).replace(/<header>[\s\S]*?<\/header>/, "").includes(n), p + ": " + n);
  // Donde se habla de la IA se dice que puede fallar, quién la hace y que la oferta la presenta la empresa.
  for (const [n, s] of [["portada", ini], ["documentación", doc], ["resumen", res]]) { A.match(s, /DeepSeek, que trata los datos en China/, n); A.match(s, /equivocarse|puede tener errores/, n); }
  for (const s of [ini, doc]) { A.match(s, /la presenta tu empresa en el portal oficial/); A.match(s, /Ejemplo con datos inventados/); A.match(s, /no recibe|No recibe|pero no tu precio/); }
  A.ok(lee("legal").includes("DeepSeek")); A.doesNotMatch(lee("precio"), /No\. Te ayudamos a encontrar, elegir y organizar/);
  // Cada botón del ejemplo enseña su documento, y solo uno está a la vista.
  const b = [...ini.matchAll(/data-d="(\d)"/g)].map(m => m[1]), h = [...ini.matchAll(/<article data-h="(\d)"( hidden)?/g)]; A.deepEqual(h.map(m => m[1]), b); A.equal(h.filter(m => !m[2]).length, 1);
});
