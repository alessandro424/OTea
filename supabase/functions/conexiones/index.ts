// Entrega las oportunidades en HubSpot, en Odoo o en la plataforma de cada empresa. Sale siempre de aquí, nunca del navegador.
// La llama la base de datos (cada cambio de etapa y cada reintento) y la web (conectar, probar y «Enviar al CRM»).
import { createClient } from "npm:@supabase/supabase-js@2.121.0";
import { type Fin, Fuera, Mal, publica, resuelve, Vetada, type X } from "./red.ts";
import * as hubspot from "./hubspot.ts";
import * as odoo from "./odoo.ts";
const env = (k: string) => Deno.env.get(k) ?? "";
const LLAVE = JSON.parse(env("SUPABASE_SECRET_KEYS") || "{}").default ?? env("SUPABASE_SERVICE_ROLE_KEY");
const SITIO = env("SITIO").replace(/\/$/, ""), sb = createClient(env("SUPABASE_URL"), LLAVE, { auth: { persistSession: false } });
const cab = { "Access-Control-Allow-Origin": SITIO, "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Content-Type": "application/json", "Cache-Control": "no-store" };
const di = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: cab });
const rpc = async (f: string, a: X = {}): Promise<X> => { const { data, error } = await sb.rpc(f, a); if (error) throw error; return data; };

// ---------- envío ----------
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
async function firma(secreto: string, texto: string) { const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secreto), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return hex(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(texto))); }
const explica = (n: number) => n === 404 || n === 410 ? "La dirección ya no existe o la automatización está apagada. Actívala en tu plataforma." : n === 401 || n === 403 ? "La plataforma no acepta el envío: pide permiso." : n === 429 ? "La plataforma está recibiendo demasiados envíos." : n >= 500 ? "La plataforma tiene un problema ahora mismo." : `La plataforma ha rechazado el envío (código ${n}).`;
async function webhook(e: X): Promise<Fin> {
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
// CRM directos: 25 segundos como mucho para todo el envío, aunque haga varias preguntas.
async function directo(e: X): Promise<Fin> {
  const crm = e.tipo === "hubspot" ? hubspot : odoo;
  if (!e.destino) return { ok: false, codigo: null, detalle: `No has elegido a qué etapa de ${e.nombre} va «${e.datos.etapa}». Elígela en Conexiones.`, definitivo: true };
  try { return await crm.entrega(e, rpc, AbortSignal.timeout(25000)); } catch (x) {
    // Mientras no lo arregle la persona, los demás envíos esperan en la cola.
    if (x instanceof Fuera) { await rpc("marca_fallo", { p_conexion: e.conexion, p_llave: llave(e.credenciales), p_fallo: x.message }); return { ok: false, codigo: 401, detalle: x.message, fuera: true }; }
    if (x instanceof Mal) return { ok: false, codigo: x.codigo || null, detalle: x.message, definitivo: x.definitivo };
    if (x instanceof Vetada) return { ok: false, codigo: null, detalle: "La dirección de Odoo ya no es pública o no es válida.", definitivo: true };
    return { ok: false, codigo: null, detalle: motivo(x as Error, e.nombre) };
  }
}
const llave = (c: X) => c.renovar ?? c.clave;
const motivo = (x: Error, n: string) => { if (x.message === "dns") return `No encontramos la dirección de ${n}.`; if (x.name === "TimeoutError" || x.name === "AbortError") return `${n} ha tardado demasiado en responder.`; console.error(x); return `No se ha podido conectar con ${n}.`; };
async function uno(e: X) { const f = await (e.tipo === "webhook" ? webhook : directo)(e), estado = await rpc("cierra_envio", { p_id: e.id, p_ok: f.ok, p_codigo: f.codigo, p_detalle: f.detalle, p_definitivo: !!f.definitivo }); return { nombre: e.nombre, ok: f.ok, detalle: f.detalle, reintenta: estado === "pendiente" && !f.fuera }; }
// Cuatro a la vez: no satura al CRM y ninguna tanda dura más que el plazo para darla por perdida (3 minutos).
async function reparte(L: X[]) { const R: X[] = [], C = L.map((e, i) => [e, i] as const); await Promise.all([1, 2, 3, 4].map(async () => { for (let x; (x = C.shift());) R[x[1]] = await uno(x[0]); })); return R; }
async function vacia() { for (let i = 0; i < 5; i++) { const L = await rpc("toma_envios", { p_ids: null, p_max: 12 }); if (!L.length) return; await reparte(L); } }

// ---------- conectar un CRM directo ----------
const azar = () => hex(crypto.getRandomValues(new Uint8Array(32)).buffer), huella = async (s: string) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const NOADM = "Solo quien creó la cuenta puede conectar un CRM. Si eres tú, vuelve a intentarlo mañana.", PRONTO = "La conexión con HubSpot estará disponible próximamente.";
async function guarda(u: string, tipo: string, f: X, plazo: AbortSignal) {
  const r = await rpc("guarda_crm", { p_user: u, p_tipo: tipo, p_cuenta: f.cuenta, p_destino: f.destino, p_credenciales: f.credenciales, p_opciones: f.opciones });
  if (tipo === "hubspot" && (!r || r.antes)) await hubspot.anula(r ? r.antes : f.credenciales, plazo);
  return r ? { id: r.id } : { error: NOADM };
}
// Las respuestas nunca llevan permisos ni claves: solo el número de la conexión o el motivo del fallo.
const CONECTA: Record<string, (c: X, u: string, plazo: AbortSignal) => Promise<X>> = {
  async hubspot(_, u) { if (!hubspot.listo) return { error: PRONTO }; const s = azar(); return await rpc("abre_ida", { p_user: u, p_huella: await huella(s) }) ? { ir: hubspot.direccion(s) } : { error: NOADM }; },
  // El código solo vale para quien pulsó «Conectar», una vez y durante 15 minutos.
  async vuelta(c, u, plazo) { if (!hubspot.listo) return { error: PRONTO }; if (!/^[0-9a-f]{64}$/.test(c.estado) || typeof c.codigo !== "string" || !c.codigo || c.codigo.length > 1000 || !await rpc("cierra_ida", { p_user: u, p_huella: await huella(c.estado) })) return { error: "Esta conexión ha caducado o no la empezaste tú. Vuelve a pulsar «Conectar»." }; return guarda(u, "hubspot", await hubspot.entra(c.codigo, plazo), plazo); },
  // Con «id» solo se cambia la clave: la dirección, la base de datos y el usuario son los que ya había.
  async odoo(c, u, plazo) { if (c.id) { const x = await suya(c, u); if (x?.tipo !== "odoo") return { error: NOADM }; c = { ...x.credenciales, clave: c.clave }; } return await rpc("administra_crm", { p_user: u }) ? guarda(u, "odoo", await odoo.entra(c, plazo), plazo) : { error: NOADM }; },
  async comprueba(c, u, plazo) { const x = await suya(c, u); if (!x || !await rpc("administra_crm", { p_user: u })) return { error: NOADM };
    try { await rpc("guarda_opciones", { p_conexion: x.conexion, p_opciones: x.tipo === "hubspot" ? await hubspot.opciones(x.conexion, x.credenciales, rpc, plazo) : await odoo.opciones(x.credenciales, plazo) }); return { ok: true }; } catch (y) { if (y instanceof Fuera) await rpc("marca_fallo", { p_conexion: x.conexion, p_llave: llave(x.credenciales), p_fallo: y.message }); throw y; } },
  async desconecta(c, u, plazo) { const x = await suya(c, u); if (!x) return { error: "Solo quien creó la cuenta puede borrar las conexiones." }; const anulado = x.tipo !== "hubspot" || await hubspot.anula(x.credenciales, plazo); await rpc("borra_crm", { p_user: u, p_conexion: x.conexion }); return { ok: true, anulado }; },
};
const suya = async (c: X, u: string) => /^[0-9a-f-]{36}$/i.test(String(c.id)) ? await rpc("lee_crm", { p_user: u, p_conexion: c.id }) : null;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cab });
  if (req.method === "GET") return di({ activo: true, hubspot: hubspot.listo });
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
    if (typeof c?.accion === "string" && Object.hasOwn(CONECTA, c.accion)) {
      try { const r = await CONECTA[c.accion](c, u.id, AbortSignal.timeout(40000)); return di(r, r.error ? 400 : 200); } catch (x) {
        if (x instanceof Mal || x instanceof Fuera) return di({ error: x.message }, 400); if (x instanceof Vetada) return di({ error: "La dirección no es válida o no es pública. Tiene que empezar por https://" }, 400);
        const e = x as Error; if (e.message === "dns" || e.name === "TimeoutError" || e.name === "AbortError" || e instanceof TypeError) return di({ error: motivo(e, c.accion === "odoo" ? "Odoo" : "tu CRM") }, 400); throw x; }
    }
    const p = c?.accion === "prueba" && /^[0-9a-f-]{36}$/i.test(String(c.id)) ? await rpc("pide_prueba", { p_user: u.id, p_conexion: c.id }) : c?.accion === "enviar" && typeof c.op === "string" && c.op.length <= 200 ? await rpc("pide_envio", { p_user: u.id, p_op: c.op }) : { error: "petición no válida" };
    if (p.error) return di({ error: p.error }, 400);
    if (!p.ids.length) return di({ error: "Se ha llegado al límite de envíos de hoy. Vuelve a probar mañana." }, 429);
    return di({ envios: await reparte(await rpc("toma_envios", { p_ids: p.ids, p_max: 10 })) });
  } catch (x) { console.error(x); return di({ error: "No se ha podido enviar ahora. Vuelve a intentarlo en un minuto." }, 500); }
});
