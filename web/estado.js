// Guarda entre días lo que la carga necesita recordar, en el almacén privado «estado» de Supabase.
// Uso: node web/estado.js baja | guarda      Necesita LICIRADAR_CLAVE, igual que sube.js.
const fs = require("fs"), path = require("path"), { execFileSync } = require("node:child_process"), R = path.join(__dirname, ".."), T = "estado.tar.gz";
const DATOS = ["estado", "vistas", "sel", "cand", "venc", "intel", "mercado", "ted_all", "eus_all", "lic_vivas", "placsp_643", "placsp_1044", "fondo_643", "fondo_1044"].flatMap(x => [`datos/${x}.json`, `datos/${x}.json.hecho`]);
const APP = ["licitaciones", "competencia", "vencimientos", "meta"].map(x => `app/${x}.json`);
const tar = (raiz, ...a) => execFileSync("tar", a, { cwd: raiz, stdio: ["ignore", "ignore", "inherit"] });

function empaqueta(raiz = R) {
  const F = [...DATOS, ...APP].filter(f => fs.existsSync(path.join(raiz, f)));
  if (!F.includes("datos/estado.json")) throw new Error("No hay estado que guardar");
  tar(raiz, "czf", T, ...F); return F;
}
function desempaqueta(raiz = R) { for (const d of ["datos", "app"]) fs.mkdirSync(path.join(raiz, d), { recursive: true }); tar(raiz, "xzf", T); }
module.exports = { empaqueta, desempaqueta };

if (require.main === module) (async () => {
  const que = process.argv[2], clave = process.env.LICIRADAR_CLAVE; if (!clave) throw new Error("Falta la clave LICIRADAR_CLAVE");
  const { createClient } = require("@supabase/supabase-js"), C = JSON.parse(fs.readFileSync(path.join(__dirname, "config.json"), "utf8"));
  const A = createClient(C.supabase, clave, { auth: { persistSession: false, autoRefreshToken: false } }).storage.from("estado"), P = path.join(R, T);
  if (que === "baja") {
    // Si no se puede leer, se para: empezar de cero borraría el histórico.
    const { data: L, error: e } = await A.list(); if (e) throw e;
    if (!L.some(x => x.name === T)) throw new Error("No está " + T + " en el almacén «estado»");
    const { data, error } = await A.download(T); if (error) throw error;
    fs.writeFileSync(P, Buffer.from(await data.arrayBuffer())); desempaqueta(); console.log("Estado recuperado");
  } else if (que === "guarda") {
    const n = empaqueta().length, b = fs.readFileSync(P);
    const { data: ant } = await A.download(T); if (ant) await A.upload("anterior.tar.gz", Buffer.from(await ant.arrayBuffer()), { upsert: true, contentType: "application/gzip" });
    const { error } = await A.upload(T, b, { upsert: true, contentType: "application/gzip", cacheControl: "0" }); if (error) throw error;
    console.log(`Estado guardado: ${n} ficheros, ${(b.length / 1e6).toFixed(1)} MB`);
  } else throw new Error("Uso: estado.js baja | guarda");
  fs.rmSync(P, { force: true });
})().catch(e => { console.error(e.message); process.exitCode = 1; });
