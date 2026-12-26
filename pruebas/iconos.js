// El icono de la pestaña y de Google: existe, es cuadrado y está enlazado en un formato que Google admite (SVG no lo es).
const { test } = require("node:test"), A = require("node:assert"), fs = require("fs"), path = require("path");
const D = path.join(__dirname, "../web/dist"), lee = n => fs.readFileSync(path.join(D, n)), hay = fs.existsSync(path.join(D, "index.html"));
const png = b => { A.equal(b.toString("latin1", 1, 4), "PNG"); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const ico = b => { A.equal(b.readUInt32LE(0), 0x10000); return Array.from({ length: b.readUInt16LE(4) }, (_, i) => [b[6 + 16 * i], b[7 + 16 * i]]); };

test("los iconos existen y son cuadrados, con uno de 48 y otro múltiplo de 48", { skip: !hay }, () => {
  const t = ico(lee("favicon.ico")); for (const n of [16, 32, 48]) A.ok(t.some(([x, y]) => x === n && y === n), "falta " + n);
  A.deepEqual(png(lee("icono-180.png")), [180, 180]); A.deepEqual(png(lee("icono-192.png")), [192, 192]); A.equal(192 % 48, 0);
});

test("la portada, las páginas interiores y la aplicación enlazan los iconos, y ninguno es SVG", { skip: !hay }, () => {
  for (const p of ["index.html", "precio/index.html", "404.html", "licitaciones/index.html", "alta/index.html", "app/index.html"]) {
    const L = [...lee(p).toString().matchAll(/<link rel="(icon|apple-touch-icon)" href="([^"]+)"/g)];
    A.deepEqual(L.map(l => l[2]), ["/favicon.ico", "/icono-192.png", "/icono-180.png"], p);
    for (const l of L) A.ok(fs.existsSync(path.join(D, l[2])), p + " " + l[2]);
  }
});

test("el logo que se da a Google es una imagen que existe, y robots.txt no la bloquea", { skip: !hay }, () => {
  const m = lee("index.html").toString().match(/"logo":"https:\/\/[^/"]+(\/[^"]+\.png)"/); A.ok(m); A.ok(fs.existsSync(path.join(D, m[1]))); A.doesNotMatch(lee("robots.txt").toString(), /^Disallow:\s*\//m);
});
