// Sube los datos del día al almacén privado «datos» de Supabase. Uso: node web/sube.js
// Solo funciona dentro del flujo de GitHub, que se identifica sin claves (almacen.js).
const fs = require("fs"), path = require("path"), D = path.join(__dirname, "salida");
const FICHEROS = ["licitaciones.json", "competencia.json", "vencimientos.json", "meta.json"]; // meta al final: lleva la fecha que enseña la página

function prepara(dir = D) {
  return FICHEROS.map(f => {
    const b = fs.readFileSync(path.join(dir, f)), x = JSON.parse(b);
    if (!Array.isArray(x) || !x.length) throw new Error(f + " está vacío: no se sube nada");
    return [f, require("node:zlib").gzipSync(b)]; // nube.js los descomprime
  });
}
async function sube(almacen, F) {
  for (const [f, b] of F) {
    let e; for (let k = 0; k < 3; k++) { ({ error: e } = await almacen.upload(f, b, { contentType: "application/json" })); if (!e) break; await new Promise(r => setTimeout(r, 500 * 2 ** k)); }
    if (e) throw new Error("No se ha podido subir " + f + ": " + e.message);
  }
  return F.length;
}
// Cifras de la portada. Si fallan, la portada enseña las últimas que tenga y la carga del día sigue siendo válida.
async function subePortada(almacen, dir = D) {
  try {
    const J = f => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")), r = require("./portada.js").resume(J("licitaciones.json"), J("meta.json")[0].fecha);
    if (!(r.n > 100)) throw new Error("solo hay " + r.n + " abiertas");
    const { error } = await almacen.upload("portada.json", Buffer.from(JSON.stringify(r)), { contentType: "application/json" }); if (error) throw error;
    return "Portada al día: " + r.n + " abiertas";
  } catch (e) { return "La portada no se ha actualizado: " + e.message; }
}
module.exports = { prepara, sube, subePortada, FICHEROS };

if (require.main === module) (async () => {
  const almacen = require("./almacen.js");
  console.log("Subidos", await sube(almacen("datos"), prepara()), "ficheros");
  console.log(await subePortada(almacen("publico")));
})().catch(e => { console.error(e.message); process.exitCode = 1; });
