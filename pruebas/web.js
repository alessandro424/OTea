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
});
