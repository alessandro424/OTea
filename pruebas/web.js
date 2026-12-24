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
  A.ok(urls.length > 10);
  for (const u of urls) {
    const s = fs.readFileSync(path.join(web, "dist", u, "index.html"), "utf8");
    A.ok(!/noindex/.test(s) && /rel="canonical"/.test(s) && (s.match(/<h1/g) || []).length === 1, u);
    // Ningún enlace interno puede llevar a una página que no existe.
    for (const [, h] of s.matchAll(/href="(\/[^"#?]*)/g)) A.ok(fs.existsSync(path.join(web, "dist", h.endsWith("/") ? h + "index.html" : h)), u + " → " + h);
  }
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
    const almacen = { upload: async (f, b, o) => { if (fallos-- > 0) return { error: { message: "corte" } }; vistos.push(f); A.ok(o.upsert); return { error: null }; } };
    A.equal(await sube(almacen, prepara(dir)), 4); A.deepEqual(vistos, FICHEROS);
    await A.rejects(sube({ upload: async () => ({ error: { message: "sin permiso" } }) }, prepara(dir)), /sin permiso/);
    fs.writeFileSync(path.join(dir, "licitaciones.json"), "[]"); A.throws(() => prepara(dir), /vacío/);
  } finally { fs.rmSync(dir, { recursive: true }); }
});
