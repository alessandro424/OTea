// HubSpot: la persona acepta en HubSpot, aquí se guarda el permiso y cada oportunidad es un negocio.
// Documentación: developers.hubspot.com, versión 2026-09 de las API de OAuth, negocios, búsqueda y embudos.
import { cambios, corta, type Fin, Fuera, lineas, Mal, marca, pide, type Rpc, type X } from "./red.ts";
const env = (k: string) => Deno.env.get(k) ?? "", API = "https://api.hubapi.com", ID = env("HUBSPOT_CLIENT_ID"), CLAVE = env("HUBSPOT_CLIENT_SECRET");
// Lo justo: leer y escribir negocios. «oauth» lo llevan todas las aplicaciones de HubSpot.
const PERMISOS = "oauth crm.objects.deals.read crm.objects.deals.write", VUELTA = env("SITIO").replace(/\/$/, "") + "/app/hubspot/";
export const listo = !!(ID && CLAVE);
const OTRA = "HubSpot ya no nos da permiso. Vuelve a conectarlo en Conexiones.";
export const direccion = (estado: string) => "https://app.hubspot.com/oauth/authorize?" + new URLSearchParams({ client_id: ID, redirect_uri: VUELTA, scope: PERMISOS, state: estado }).toString().replace(/\+/g, "%20");

const oauth = (que: string, c: Record<string, string>, plazo: AbortSignal) => pide(`${API}/oauth/2026-09/token${que}`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: ID, client_secret: CLAVE, ...c }).toString() }, plazo);
async function permiso(c: Record<string, string>, plazo: AbortSignal) {
  const { estado, json: j } = await oauth("", c, plazo);
  if (estado === 200 && j?.access_token && (j.refresh_token || c.refresh_token)) return { acceso: String(j.access_token), renovar: String(j.refresh_token || c.refresh_token), caduca: Date.now() + (Number(j.expires_in) || 1800) * 1000, hub: j.hub_id };
  if (j?.error === "invalid_grant" || j?.status === "BAD_REFRESH_TOKEN" || j?.status === "BAD_AUTH_CODE") throw new Fuera(OTRA);
  console.error("hubspot permiso", estado, corta(j?.error || j?.status)); throw new Mal("HubSpot no responde bien ahora mismo.", false, estado);
}
// Renueva el permiso. Si otro envío ya lo está haciendo, espera a que termine y usa el suyo.
async function renueva(id: string, c: X, rpc: Rpc, plazo: AbortSignal): Promise<X> {
  for (let i = 0; i < 12; i++) {
    if (await rpc("reserva_renovacion", { p_conexion: id, p_acceso: c.acceso })) {
      let n: X = null; try { const { hub: _, ...p } = await permiso({ grant_type: "refresh_token", refresh_token: c.renovar }, plazo); n = { ...c, ...p }; } finally { await rpc("guarda_credenciales", { p_conexion: id, p_antes: c.acceso, p_credenciales: n }); }
      return await rpc("credenciales_crm", { p_conexion: id }) ?? n;
    }
    const n = await rpc("credenciales_crm", { p_conexion: id }); if (!n) throw new Mal("La conexión se ha borrado.", true); if (n.acceso !== c.acceso) return n;
    await new Promise((r) => setTimeout(r, 800));
  }
  throw new Mal("HubSpot no responde bien ahora mismo.");
}
// Quien habla con HubSpot en nombre de una conexión. «id» falta mientras se está conectando.
function cliente(c: X, plazo: AbortSignal, id?: string, rpc?: Rpc) {
  return async (metodo: string, ruta: string, cuerpo?: X) => {
    if (id && rpc && c.caduca < Date.now() + 60000) c = await renueva(id, c, rpc, plazo);
    const va = () => pide(API + ruta, { method: metodo, headers: { Authorization: "Bearer " + c.acceso, "Content-Type": "application/json" }, body: cuerpo && JSON.stringify(cuerpo) }, plazo);
    let r = await va(); if (r.estado === 401 && id && rpc) { c = await renueva(id, c, rpc, plazo); r = await va(); }
    if (r.estado === 401) throw new Fuera(OTRA);
    if (r.estado === 403) throw new Mal("HubSpot no nos deja tocar los negocios. Quien lo conecta necesita permiso para verlos y editarlos.", true, 403);
    if (r.estado === 429) throw new Mal("HubSpot está recibiendo demasiadas peticiones.", false, 429);
    if (r.estado >= 500 || r.estado === 300) throw new Mal("HubSpot tiene un problema ahora mismo.", false, r.estado);
    if (r.estado >= 400 && r.estado !== 404) { console.error("hubspot", metodo, r.estado, corta(r.json?.category)); throw new Mal(/stage|pipeline/i.test(JSON.stringify(r.json ?? "")) ? "HubSpot no acepta la etapa elegida. Revisa las etapas en Conexiones." : "HubSpot ha rechazado los datos.", true, r.estado); }
    return r;
  };
}
async function embudos(H: ReturnType<typeof cliente>) {
  const { json: j } = await H("GET", "/crm/pipelines/2026-09/deals"), orden = (a: X, b: X) => a.displayOrder - b.displayOrder, vivo = (x: X) => x && !x.archived && x.id;
  const E = (Array.isArray(j?.results) ? j.results : []).filter(vivo).sort(orden).slice(0, 50).map((p: X) => ({ id: String(p.id), nombre: corta(p.label), etapas: (p.stages ?? []).filter(vivo).sort(orden).slice(0, 100).map((s: X) => { const n = parseFloat(s.metadata?.probability); return { id: String(s.id), nombre: corta(s.label), ...(n === 1 ? { fin: "ganada" } : n === 0 ? { fin: "perdida" } : {}) }; }) }));
  if (!E.length) throw new Mal("No encontramos ningún pipeline de negocios en tu HubSpot.", true); return { embudos: E };
}

export async function entra(codigo: string, plazo: AbortSignal) {
  let p; try { p = await permiso({ grant_type: "authorization_code", code: codigo, redirect_uri: VUELTA }, plazo); } catch (x) { throw x instanceof Fuera ? new Mal("HubSpot no ha aceptado la conexión. Vuelve a pulsar «Conectar».", true) : x; }
  const { hub, ...credenciales } = p;
  try {
    const { json: j } = await oauth("/introspect", { token_type_hint: "access_token", token: p.acceso }, plazo), cuenta = String(hub ?? j?.hub_id ?? ""); if (!cuenta) throw new Mal("HubSpot no nos ha dicho qué cuenta es. Vuelve a intentarlo.");
    return { cuenta, destino: corta(j?.hub_domain) || "Cuenta " + cuenta, credenciales, opciones: await embudos(cliente(credenciales, plazo)) };
  } catch (x) { await anula(credenciales, plazo); throw x; }
}
export const opciones = (id: string, c: X, rpc: Rpc, plazo: AbortSignal) => embudos(cliente(c, plazo, id, rpc));
// Al desconectar se anula el permiso en HubSpot. Si no responde, se borra igual de nuestro lado.
export async function anula(c: X, plazo: AbortSignal) { try { return (await oauth("/revoke", { token_type_hint: "refresh_token", token: c.renovar }, plazo)).estado < 300; } catch { return false; } }

export async function entrega(e: X, rpc: Rpc, plazo: AbortSignal): Promise<Fin> {
  const d = e.datos, H = cliente(e.credenciales, plazo, e.conexion, rpc), R = "/crm/objects/2026-09/deals", etapa = { pipeline: e.embudo, dealstage: e.destino };
  // A mediodía, para que ningún huso horario cambie el día.
  const p = { dealname: d.titulo, amount: d.importe_sin_iva == null ? "" : String(d.importe_sin_iva), closedate: d.fecha_limite ? d.fecha_limite + "T12:00:00.000Z" : "" }, apunta = (id: string) => rpc("anota_enlace", { p_conexion: e.conexion, p_op: d.id, p_crm: id, p_enviado: p });
  const actualiza = async (id: string, q: X) => { const r = await H("PATCH", `${R}/${encodeURIComponent(id)}`, { properties: { ...etapa, ...q } }); if (r.estado === 404) return null; await apunta(String(r.json?.id ?? id)); return { ok: true, codigo: r.estado, detalle: "Actualizada en HubSpot" }; };
  const ya = e.crm_id && await actualiza(e.crm_id, cambios(p, e.enviado)); if (ya) return ya;
  // Puede que ya exista: un envío que se cortó a medias o una conexión anterior.
  const b = await H("POST", R + "/search", { filterGroups: [{ filters: [{ propertyName: "dealname", operator: "EQ", value: p.dealname }] }], properties: ["description"], sorts: [{ propertyName: "createdate", direction: "ASCENDING" }], limit: 100 });
  const x = (b.json?.results ?? []).find((n: X) => String(n?.properties?.description ?? "").split(/\r?\n|<br\s*\/?>|<\/?p>/).some((l: string) => l.trim() === marca(d.id))), vale = x && await actualiza(String(x.id), {}); if (vale) return vale;
  const n = await H("POST", R, { properties: { ...etapa, ...Object.fromEntries(Object.entries(p).filter(([, v]) => v)), description: lineas(d).join("\n") } });
  if (n.estado === 404 || !n.json?.id) throw new Mal("HubSpot no ha confirmado el negocio.", false, n.estado);
  await apunta(String(n.json.id)); return { ok: true, codigo: n.estado, detalle: "Creada en HubSpot" };
}
