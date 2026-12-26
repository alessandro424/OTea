// Los correos de acceso guardados son los que salen del generador y llevan lo que Supabase necesita.
const { test } = require("node:test"), A = require("node:assert"), fs = require("fs"), path = require("path"), { CORREOS, html } = require("../supabase/correos.js"), D = path.join(__dirname, "../supabase/correos");
test("los correos de acceso están al día y completos", () => {
  A.deepEqual(fs.readdirSync(D).sort(), Object.keys(CORREOS).map(k => k + ".html").sort());
  for (const [k, c] of Object.entries(CORREOS)) {
    const s = fs.readFileSync(path.join(D, k + ".html"), "utf8").replace(/\r\n/g, "\n"); A.equal(s, html(c), k + ": ejecuta node supabase/correos.js");
    A.equal(s.split("{{ .ConfirmationURL }}").length - 1, c.codigo ? 0 : 3, k); A.equal(s.includes("{{ .Token }}"), !!c.codigo, k); A.ok(!/undefined|<img|<script|liciradar|onrender/i.test(s), k); A.ok(c.asunto.length <= 50, k);
    for (const [, u] of s.matchAll(/href="([^"]+)"/g)) A.ok(["{{ .ConfirmationURL }}", "https://adjudio.es/"].includes(u), u);
  }
});
