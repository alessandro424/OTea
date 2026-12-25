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
async function sube(almacen, F, contentType = "application/json") {
  for (const [f, b] of F) {
    let e; for (let k = 0; k < 3; k++) { ({ error: e } = await almacen.upload(f, b, { contentType })); if (!e) break; await new Promise(r => setTimeout(r, 500 * 2 ** k)); }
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
// Radar de competidores: lo del día y, cuando se renueva, el histórico. Si falla, la página sigue con lo que tenía.
async function subeRivales(almacen, dir = path.join(D, "rivales"), nombres = ["dia.bin", "dia.json"]) {
  try {
    const F = nombres.map(f => { const b = fs.readFileSync(path.join(dir, f)); if (b.length < 100) throw new Error(f + " está vacío"); return ["rivales/" + f.replace(".json.gz", ".json"), f.endsWith(".json") ? require("node:zlib").gzipSync(b) : b]; });
    await sube(almacen, F, "application/octet-stream"); return "Competidores al día: " + F.length + " ficheros";
  } catch (e) { return "Los competidores no se han actualizado: " + e.message; }
}
module.exports = { prepara, sube, subePortada, subeRivales, FICHEROS };

if (require.main === module) (async () => {
  const almacen = require("./almacen.js");
  // «historico <carpeta>» sube lo que deja carga/historico.py: primero las fichas y al final el índice que las señala.
  if (process.argv[2] === "historico") { const d = process.argv[3], t = await subeRivales(almacen("datos"), d, [...fs.readdirSync(d).filter(f => /^[ab]\d\.bin$/.test(f)).sort(), "indice.json.gz"]); console.log(t); if (!t.startsWith("Competidores")) process.exitCode = 1; return; }
  console.log("Subidos", await sube(almacen("datos"), prepara()), "ficheros");
  console.log(await subePortada(almacen("publico")));
  console.log(await subeRivales(almacen("datos")));
})().catch(e => { console.error(e.message); process.exitCode = 1; });
