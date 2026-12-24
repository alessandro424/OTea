// Acceso a los almacenes de Supabase desde GitHub Actions, sin claves: ver supabase/functions/carga.
const fs = require("fs"), path = require("path"), C = JSON.parse(fs.readFileSync(path.join(__dirname, "config.json"), "utf8"));
const { ACTIONS_ID_TOKEN_REQUEST_URL: PIDE, ACTIONS_ID_TOKEN_REQUEST_TOKEN: CON } = process.env, plazo = s => ({ signal: AbortSignal.timeout(s * 1000) });
const bien = async (r, que) => { if (!r.ok) throw new Error(`${que}: ${r.status} ${(await r.text()).slice(0, 200)}`); return r; };
async function enlace(fichero, modo) {
  if (!PIDE) throw new Error("Solo funciona desde GitHub Actions");
  const { value } = await (await bien(await fetch(PIDE + "&audience=liciradar", { headers: { Authorization: "Bearer " + CON }, ...plazo(30) }), "GitHub no da el token")).json();
  return (await (await bien(await fetch(C.supabase + "/functions/v1/carga", { method: "POST", headers: { apikey: C.clave, "x-github-token": value, "Content-Type": "application/json" }, body: JSON.stringify({ fichero, modo }), ...plazo(60) }), "Supabase no da acceso")).json()).url;
}
module.exports = cubo => ({
  upload: async (f, b, { contentType }) => { try { await bien(await fetch(await enlace(`${cubo}/${f}`, "subir"), { method: "PUT", headers: { "Content-Type": contentType, "cache-control": "max-age=0", "x-upsert": "true" }, body: b, ...plazo(180) }), f); return { error: null }; } catch (error) { return { error }; } },
  download: async f => Buffer.from(await (await bien(await fetch(await enlace(`${cubo}/${f}`, "bajar"), plazo(180)), f)).arrayBuffer()),
});
