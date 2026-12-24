// Sube los datos del día al almacén privado «datos» de Supabase. Uso: node web/sube.js
// Necesita la clave secreta de Supabase en la variable LICIRADAR_CLAVE. Nunca se escribe ni se muestra.
const fs = require("fs"), path = require("path"), D = path.join(__dirname, "datos");
const FICHEROS = ["licitaciones.json", "competencia.json", "vencimientos.json", "meta.json"]; // meta al final: lleva la fecha que enseña la página

function prepara(dir = D) {
  return FICHEROS.map(f => {
    const b = fs.readFileSync(path.join(dir, f)), x = JSON.parse(b);
    if (!Array.isArray(x) || !x.length) throw new Error(f + " está vacío: no se sube nada");
    return [f, b];
  });
}
async function sube(almacen, F) {
  for (const [f, b] of F) {
    let e; for (let k = 0; k < 3; k++) { ({ error: e } = await almacen.upload(f, b, { upsert: true, contentType: "application/json", cacheControl: "0" })); if (!e) break; await new Promise(r => setTimeout(r, 500 * 2 ** k)); }
    if (e) throw new Error("No se ha podido subir " + f + ": " + e.message);
  }
  return F.length;
}
module.exports = { prepara, sube, FICHEROS };

if (require.main === module) (async () => {
  const clave = process.env.LICIRADAR_CLAVE; if (!clave) { console.error("Falta la variable LICIRADAR_CLAVE"); process.exit(3); }
  require("./datos.js");
  const { createClient } = require("@supabase/supabase-js"), C = JSON.parse(fs.readFileSync(path.join(__dirname, "config.json"), "utf8"));
  const sb = createClient(C.supabase, clave, { auth: { persistSession: false, autoRefreshToken: false } });
  console.log("Subidos", await sube(sb.storage.from("datos"), prepara()), "ficheros");
})().catch(e => { console.error(e.message); process.exitCode = 1; });
