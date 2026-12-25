// Entrega las oportunidades en el CRM o la plataforma de cada empresa. Sale siempre de aquí, nunca del navegador.
// La llama la base de datos (cada cambio de etapa y cada reintento) y la web («Enviar prueba» y «Enviar al CRM»).
import { createClient } from "npm:@supabase/supabase-js@2.121.0";
const env = (k: string) => Deno.env.get(k) ?? "";
const LLAVE = JSON.parse(env("SUPABASE_SECRET_KEYS") || "{}").default ?? env("SUPABASE_SERVICE_ROLE_KEY");
const SITIO = env("SITIO").replace(/\/$/, ""), sb = createClient(env("SUPABASE_URL"), LLAVE, { auth: { persistSession: false } });
const cab = { "Access-Control-Allow-Origin": SITIO, "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Content-Type": "application/json", "Cache-Control": "no-store" };
const di = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: cab });
// deno-lint-ignore no-explicit-any
type X = any;
type Fin = { ok: boolean; codigo: number | null; detalle: string; definitivo?: boolean };
const rpc = async (f: string, a: X = {}): Promise<X> => { const { data, error } = await sb.rpc(f, a); if (error) throw error; return data; };

// ---------- a dónde se puede enviar ----------
class Vetada extends Error {}
const MAL = "La dirección no es válida o no es pública. Borra la conexión y créala con la dirección que te da tu plataforma.";
function publica(s: string): URL {
  let u: URL; try { u = new URL(s); } catch { throw new Vetada(MAL); }
  const h = u.hostname.toLowerCase();
  if (u.protocol !== "https:" || u.port || u.username || u.password || !/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/.test(h) || /(^|\.)(localhost|local|internal|lan|home|corp|arpa|test|invalid|supabase\.co|supabase\.red)$/.test(h)) throw new Vetada(MAL);
  return u;
}
// Redes que no son de internet: internas, de la propia máquina, de metadatos de la nube, reservadas y de difusión.
function privada(ip: string): boolean {
  if (/^\d+(\.\d+){3}$/.test(ip)) { const [a, b, c] = ip.split(".").map(Number); return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b < 128) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32) || (a === 192 && (b === 168 || (b === 0 && (c === 0 || c === 2)) || (b === 88 && c === 99))) || (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) || (a === 203 && b === 0 && c === 113); }
  // En IPv6 solo valen las direcciones públicas (2000::/3), quitando las de ejemplo y las que esconden una IPv4 dentro.
  return !/^[23][0-9a-f]{3}:/i.test(ip) || /^(2001:0?db8:|2001:0{0,4}:|2002:|3fff:)/i.test(ip);
}
// Se mira a qué servidor lleva el nombre justo antes de cada envío. Si cambiara entre medias, el certificado https no coincidiría y el envío fallaría igual.
async function resuelve(h: string) {
  const I = (await Promise.all((["A", "AAAA"] as const).map((t) => Deno.resolveDns(h, t).catch(() => [] as string[])))).flat();
  if (!I.length) throw new Error("dns"); if (I.some(privada)) throw new Vetada(MAL);
}

// ---------- envío ----------
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
async function firma(secreto: string, texto: string) { const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secreto), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return hex(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(texto))); }
const explica = (n: number) => n === 404 || n === 410 ? "La dirección ya no existe o la automatización está apagada. Actívala en tu plataforma." : n === 401 || n === 403 ? "La plataforma no acepta el envío: pide permiso." : n === 429 ? "La plataforma está recibiendo demasiados envíos." : n >= 500 ? "La plataforma tiene un problema ahora mismo." : `La plataforma ha rechazado el envío (código ${n}).`;
async function entrega(e: X): Promise<Fin> {
  try {
    const u = publica(e.url); await resuelve(u.hostname);
    const cuerpo = JSON.stringify({ evento: e.motivo, ...e.datos, enviado: new Date().toISOString() }), t = Math.floor(Date.now() / 1000);
    if (cuerpo.length > 20000) return { ok: false, codigo: null, detalle: "Los datos ocupan demasiado.", definitivo: true };
    const r = await fetch(u, { method: "POST", redirect: "manual", signal: AbortSignal.timeout(10000), body: cuerpo,
      headers: { "Content-Type": "application/json", "User-Agent": "Adjudio/1.0", "X-Adjudio-Envio": e.id, "X-Adjudio-Firma": `t=${t},v1=${await firma(e.secreto, `${t}.${cuerpo}`)}` } });
    // La respuesta no se lee ni se guarda: solo interesa si lo ha aceptado.
    await r.body?.cancel().catch(() => {});
    if (r.type === "opaqueredirect" || (r.status >= 300 && r.status < 400)) return { ok: false, codigo: r.status || null, detalle: "La dirección lleva a otra distinta. Copia la definitiva desde tu plataforma.", definitivo: true };
    return r.ok ? { ok: true, codigo: r.status, detalle: "Recibido" } : { ok: false, codigo: r.status, detalle: explica(r.status) };
  } catch (x) {
    if (x instanceof Vetada) return { ok: false, codigo: null, detalle: x.message, definitivo: true };
    const n = (x as Error).name; return { ok: false, codigo: null, detalle: (x as Error).message === "dns" ? "No encontramos esa dirección. Comprueba que está bien copiada." : n === "TimeoutError" || n === "AbortError" ? "La plataforma ha tardado demasiado en responder." : "No se ha podido conectar con la plataforma." };
  }
}
const reparte = (L: X[]) => Promise.all(L.map(async (e) => { const f = await entrega(e), estado = await rpc("cierra_envio", { p_id: e.id, p_ok: f.ok, p_codigo: f.codigo, p_detalle: f.detalle, p_definitivo: !!f.definitivo }); return { nombre: e.nombre, ok: f.ok, detalle: f.detalle, reintenta: estado === "pendiente" }; }));
async function vacia() { for (let i = 0; i < 5; i++) { const L = await rpc("toma_envios", { p_ids: null, p_max: 20 }); if (!L.length) return; await reparte(L); } }

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cab });
  if (req.method === "GET") return di({ activo: true });
  if (req.method !== "POST") return di({ error: "método" }, 405);
  try {
    const aviso = req.headers.get("x-adjudio-aviso");
    if (aviso) {
      if (!await rpc("aviso_valido", { p_clave: aviso })) return di({ error: "no autorizado" }, 401);
      // La base de datos no espera la respuesta: se contesta ya y se sigue trabajando.
      const w = vacia().catch((x) => console.error(x)), ER = (globalThis as X).EdgeRuntime; if (ER?.waitUntil) ER.waitUntil(w); else await w;
      return di({ ok: true }, 202);
    }
    const t = (req.headers.get("authorization") ?? "").replace(/^Bearer /, ""), u = t && (await sb.auth.getUser(t)).data.user; if (!u) return di({ error: "Vuelve a entrar en tu cuenta." }, 401);
    const s = await req.text(); if (s.length > 5000) return di({ error: "petición demasiado grande" }, 413);
    let c: X; try { c = JSON.parse(s); } catch { return di({ error: "petición no válida" }, 400); }
    const p = c?.accion === "prueba" && /^[0-9a-f-]{36}$/i.test(String(c.id)) ? await rpc("pide_prueba", { p_user: u.id, p_conexion: c.id }) : c?.accion === "enviar" && typeof c.op === "string" && c.op.length <= 200 ? await rpc("pide_envio", { p_user: u.id, p_op: c.op }) : { error: "petición no válida" };
    if (p.error) return di({ error: p.error }, 400);
    if (!p.ids.length) return di({ error: "Se ha llegado al límite de envíos de hoy. Vuelve a probar mañana." }, 429);
    return di({ envios: await reparte(await rpc("toma_envios", { p_ids: p.ids, p_max: 10 })) });
  } catch (x) { console.error(x); return di({ error: "No se ha podido enviar ahora. Vuelve a intentarlo en un minuto." }, 500); }
});
