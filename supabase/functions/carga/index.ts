// Da a la carga diaria permiso para leer y escribir solo sus ficheros, sin claves guardadas en GitHub.
// GitHub firma un token que dice qué repositorio, rama y flujo lo piden; aquí se comprueba y se devuelve un enlace temporal.
import { createClient } from "npm:@supabase/supabase-js@2.121.0";
import { createRemoteJWKSet, jwtVerify } from "npm:jose@6.3.1";
const env = (k: string) => Deno.env.get(k) ?? "";
const LLAVE = JSON.parse(env("SUPABASE_SECRET_KEYS") || "{}").default ?? env("SUPABASE_SERVICE_ROLE_KEY");
const EMISOR = "https://token.actions.githubusercontent.com", JWKS = createRemoteJWKSet(new URL(EMISOR + "/.well-known/jwks"));
const REPO = "1508864664", RAMA = "refs/heads/main", FLUJO = "/.github/workflows/datos.yml@" + RAMA;
const PERMISOS: Record<string, string[]> = {
  "datos/licitaciones.json": ["subir"], "datos/competencia.json": ["subir"], "datos/vencimientos.json": ["subir"], "datos/meta.json": ["subir"],
  "publico/portada.json": ["subir"],
  "estado/estado.tar.gz": ["subir", "bajar"], "estado/anterior.tar.gz": ["subir"],
};
// Radar de competidores: lo del día y el histórico, que alterna entre dos series para no dejar nunca la página a medias.
const RIVALES = /^datos\/rivales\/(dia\.(json|bin)|indice\.json|[ab]\d\.bin)$/;
const di = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return di({ error: "método" }, 405);
  try {
    const { payload: p } = await jwtVerify(req.headers.get("x-github-token") ?? "", JWKS, { issuer: EMISOR, audience: "liciradar", algorithms: ["RS256"] });
    if (String(p.repository_id) !== REPO || p.ref !== RAMA || !String(p.workflow_ref).endsWith(FLUJO) || !["schedule", "workflow_dispatch"].includes(String(p.event_name))) return di({ error: "origen no autorizado" }, 403);
  } catch { return di({ error: "token no válido" }, 401); }
  try {
    const { fichero, modo } = await req.json();
    if (typeof fichero !== "string" || !(RIVALES.test(fichero) ? modo === "subir" : Object.hasOwn(PERMISOS, fichero) && PERMISOS[fichero].includes(modo))) return di({ error: "fichero no permitido" }, 403);
    const [cubo, ...resto] = fichero.split("/"), nombre = resto.join("/"), A = createClient(env("SUPABASE_URL"), LLAVE, { auth: { persistSession: false } }).storage.from(cubo);
    const { data, error } = modo === "subir" ? await A.createSignedUploadUrl(nombre, { upsert: true }) : await A.createSignedUrl(nombre, 600);
    if (error) throw error;
    return di({ url: data.signedUrl });
  } catch (x) { console.error(x); return di({ error: "No se ha podido dar acceso" }, 500); }
});
