// Lo que necesita un buscador: mapa del sitio con fechas ciertas y guías enlazadas entre sí.
const { test } = require("node:test"), A = require("node:assert"), fs = require("fs"), path = require("path");
const D = path.join(__dirname, "../web/dist"), G = path.join(__dirname, "../web/contenido"), lee = f => fs.readFileSync(f, "utf8"), hay = fs.existsSync(path.join(D, "sitemap.xml"));

test("el mapa del sitio solo da fecha a las páginas que la tienen", { skip: !hay }, () => {
  const U = [...lee(path.join(D, "sitemap.xml")).matchAll(/<url><loc>https:\/\/[^/]+(.*?)<\/loc>(?:<lastmod>(.*?)<\/lastmod>)?<\/url>/g)].map(m => [m[1], m[2]]);
  A.equal(new Set(U.map(u => u[0])).size, U.length);
  for (const [u, f] of U) {
    A.equal(!f, /^\/(productos|precio|integraciones)\//.test(u), u); if (f) A.match(f, /^\d{4}-\d\d-\d\d$/, u);
    const m = u.match(/^\/(guias|noticias)\/(.+)\/$/); if (m) A.equal(f, lee(path.join(G, m[1], m[2] + ".html")).split(" | ")[2], u);
  }
  A.match(lee(path.join(D, "robots.txt")), /^Sitemap: https:\/\/\S+\/sitemap\.xml$/m);
});

test("a cada guía se llega desde el texto de otra página, y cada una cita su fuente", { skip: !hay }, () => {
  const T = ["guias", "noticias"].flatMap(k => fs.readdirSync(path.join(G, k)).map(n => ({ u: `/${k}/${n.replace(".html", "")}/`, k, s: lee(path.join(G, k, n)) })));
  for (const a of T) { A.match(a.s.split("\n")[0], /=https:\/\//, a.u); if (a.k === "guias") A.ok(T.some(b => b !== a && b.s.includes(`href="${a.u}"`)), "nadie enlaza " + a.u); }
});
