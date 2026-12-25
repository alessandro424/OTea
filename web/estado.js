// Guarda entre días lo que la carga necesita recordar, en el almacén privado «estado» de Supabase.
// Uso: node web/estado.js baja | guarda      Solo desde GitHub Actions, igual que sube.js.
const fs = require("fs"), path = require("path"), { execFileSync } = require("node:child_process"), R = path.join(__dirname, ".."), T = "estado.tar.gz";
const DATOS = ["estado", "vistas", "sel", "cand", "venc", "intel", "mercado", "ted_all", "eus_all", "lic_vivas", "placsp_643", "placsp_1044", "fondo_643", "fondo_1044", "amplio_643", "amplio_1044", "cand_amplio", "vistas_amplio", "historico"].flatMap(x => [`datos/${x}.json`, `datos/${x}.json.hecho`]);
const APP = ["licitaciones", "competencia", "vencimientos", "meta"].map(x => `app/${x}.json`);
const WEB = ["licitaciones", "competencia", "vencimientos", "meta"].map(x => `web/salida/${x}.json`);
const tar = (raiz, ...a) => execFileSync("tar", a, { cwd: raiz, stdio: ["ignore", "ignore", "inherit"] });

function empaqueta(raiz = R) {
  const F = [...DATOS, ...APP, ...WEB].filter(f => fs.existsSync(path.join(raiz, f)));
  if (!F.includes("datos/estado.json")) throw new Error("No hay estado que guardar");
  tar(raiz, "czf", T, ...F); return F;
}
function desempaqueta(raiz = R) { for (const d of ["datos", "app", "web/salida"]) fs.mkdirSync(path.join(raiz, d), { recursive: true }); tar(raiz, "xzf", T); }
module.exports = { empaqueta, desempaqueta };

if (require.main === module) (async () => {
  const que = process.argv[2], A = require("./almacen.js")("estado"), P = path.join(R, T), sube = async (f, b) => { const { error } = await A.upload(f, b, { contentType: "application/gzip" }); if (error) throw error; };
  if (que === "baja") {
    // Si no se puede leer, se para: empezar de cero borraría el histórico.
    fs.writeFileSync(P, await A.download(T)); desempaqueta(); console.log("Estado recuperado");
  } else if (que === "guarda") {
    const n = empaqueta().length, b = fs.readFileSync(P);
    await sube("anterior.tar.gz", await A.download(T)); await sube(T, b);
    console.log(`Estado guardado: ${n} ficheros, ${(b.length / 1e6).toFixed(1)} MB`);
  } else throw new Error("Uso: estado.js baja | guarda");
  fs.rmSync(P, { force: true });
})().catch(e => { console.error(e.message); process.exitCode = 1; });
