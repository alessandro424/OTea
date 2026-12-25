// API de solo lectura: cada empresa consulta su pipeline con una clave propia, que se crea y se anula en Conexiones.
//   GET /functions/v1/api/oportunidades?etapa=Nuevo&desde=2027-01-01&limite=50&pagina=1
//   GET /functions/v1/api/oportunidades/IDENTIFICADOR
// La clave va en la cabecera «Authorization: Bearer adj_…», nunca en la dirección, que acaba en registros y capturas.
import { createClient } from "npm:@supabase/supabase-js@2.121.0";
const env = (k: string) => Deno.env.get(k) ?? "";
const LLAVE = JSON.parse(env("SUPABASE_SECRET_KEYS") || "{}").default ?? env("SUPABASE_SERVICE_ROLE_KEY");
const sb = createClient(env("SUPABASE_URL"), LLAVE, { auth: { persistSession: false } });
const di = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
const huella = async (t: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
const ETAPAS = ["Nuevo", "En estudio", "Preparando oferta", "Presentada", "Ganada", "Perdida", "Descartada"];
const FALLO: Record<number, string> = { 401: "Clave no válida o anulada. Crea otra en Adjudio, en Conexiones.", 403: "La prueba o la suscripción de Adjudio ha terminado.", 429: "Se ha llegado al límite de consultas de hoy." };

Deno.serve(async (req) => {
  if (req.method !== "GET") return di({ error: "Esta API solo permite consultar: usa GET." }, 405);
  try {
    const t = (req.headers.get("authorization") ?? "").match(/^Bearer (adj_[0-9a-f]{64})$/)?.[1]; if (!t) return di({ error: FALLO[401] }, 401);
    const u = new URL(req.url), m = u.pathname.match(/\/api\/oportunidades(?:\/([^/]+))?\/?$/); if (!m) return di({ error: "No existe. Prueba con /oportunidades" }, 404);
    let id: string | null; try { id = m[1] ? decodeURIComponent(m[1]) : null; } catch { return di({ error: "Identificador no válido." }, 400); }
    const q = u.searchParams, etapa = q.get("etapa"), desde = q.get("desde"), n = (k: string, d: number, max: number) => { const x = Number(q.get(k) ?? d); return Number.isInteger(x) && x >= 1 && x <= max ? x : 0; }, limite = n("limite", 50, 100), pagina = n("pagina", 1, 1000);
    if (etapa && !ETAPAS.includes(etapa)) return di({ error: "«etapa» tiene que ser una de estas: " + ETAPAS.join(", ") }, 400);
    if (desde && !(/^\d{4}-\d\d-\d\d/.test(desde) && Date.parse(desde))) return di({ error: "«desde» tiene que ser una fecha, por ejemplo 2027-01-31" }, 400);
    if (!limite || !pagina) return di({ error: "«limite» va de 1 a 100 y «pagina» empieza en 1." }, 400);
    const { data: r, error } = await sb.rpc("consulta_api", { p_huella: await huella(t), p_id: id, p_etapa: etapa || null, p_desde: desde ? new Date(desde).toISOString() : null, p_limite: limite, p_salto: id ? 0 : (pagina - 1) * limite });
    if (error) throw error; if (r.estado !== 200) return di({ error: FALLO[r.estado] }, r.estado);
    if (id) return r.oportunidades.length ? di(r.oportunidades[0]) : di({ error: "No hay ninguna oportunidad con ese identificador." }, 404);
    return di({ oportunidades: r.oportunidades, pagina, hay_mas: r.hay_mas });
  } catch (x) { console.error(x); return di({ error: "No disponible ahora. Vuelve a intentarlo en un minuto." }, 500); }
});
