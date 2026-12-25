// Odoo: la persona pega su dirección, su base de datos, su usuario y una clave de API. Cada oportunidad es una oportunidad de su CRM.
// Desde Odoo 19 se usa la API JSON-2; en las versiones 15 a 18, JSON-RPC, que Odoo retirará en la 22.
import { cambios, corta, type Fin, Fuera, lineas, Mal, marca, pide, publica, resuelve, type X } from "./red.ts";
const CLAVE = "Odoo ya no acepta la clave: puede haber caducado. Crea otra y cámbiala en Conexiones.", PERDIDA = "perdida";
const casa = async (u: string) => { const h = publica(u); await resuelve(h.hostname); return "https://" + h.hostname; };
// Los fallos llegan con el nombre del error de Odoo. No se repite su texto: puede llevar datos internos.
function falla(estado: number, nombre: string): never {
  if (estado === 401 || /AccessDenied|Unauthorized/.test(nombre)) throw new Fuera(CLAVE);
  if (estado === 403 || /AccessError|Forbidden/.test(nombre)) throw new Mal("El usuario de Odoo no tiene permiso para esto. Dale acceso a la aplicación CRM.", true, estado);
  if (estado === 429) throw new Mal("Odoo está recibiendo demasiadas peticiones.", false, 429);
  if (estado === 300) throw new Mal("La dirección de Odoo lleva a otra distinta. Copia la que ves en el navegador cuando estás dentro.", true);
  if (/ValidationError|UserError|MissingError|ValueError|TypeError|UnprocessableEntity/.test(nombre) || estado === 422 || estado === 400) throw new Mal("Odoo ha rechazado los datos. Revisa las etapas en Conexiones.", true, estado);
  throw new Mal("Odoo tiene un problema ahora mismo.", false, estado);
}
const cab = (c: X) => ({ "Content-Type": "application/json", "User-Agent": "Adjudio/1.0", Authorization: "bearer " + c.clave, "X-Odoo-Database": c.bd });
async function rpc(c: X, service: string, method: string, args: X[], plazo: AbortSignal) {
  const { estado, json: j } = await pide(c.url + "/jsonrpc", { method: "POST", headers: { "Content-Type": "application/json", "User-Agent": "Adjudio/1.0" }, body: JSON.stringify({ jsonrpc: "2.0", method: "call", id: 1, params: { service, method, args } }) }, plazo);
  if (estado !== 200 || !j || j.error || !("result" in j)) falla(estado === 200 ? 0 : estado, String(j?.error?.data?.name ?? "")); return j.result;
}
// Llama a un método de Odoo. «pos» son los datos que JSON-RPC espera por orden y JSON-2 por nombre.
async function llama(c: X, modelo: string, metodo: string, plazo: AbortSignal, { ids, pos = {}, kw = {} }: { ids?: number[]; pos?: X; kw?: X } = {}): Promise<X> {
  const context = { ...(c.lang ? { lang: c.lang } : {}), ...(kw.context ?? {}) };
  if (c.modo === "rpc") return rpc(c, "object", "execute_kw", [c.bd, c.uid, c.clave, modelo, metodo, [...(ids ? [ids] : []), ...Object.values(pos)], { ...kw, context }], plazo);
  const { estado, json: j } = await pide(`${c.url}/json/2/${modelo}/${metodo}`, { method: "POST", headers: cab(c), body: JSON.stringify({ ...(ids ? { ids } : {}), ...pos, ...kw, context }) }, plazo);
  if (estado !== 200) falla(estado, String(j?.name ?? "")); return j;
}
async function etapas(c: X, plazo: AbortSignal) {
  let E: X; try { E = await llama(c, "crm.stage", "search_read", plazo, { kw: { domain: [], fields: ["name", "is_won"], order: "sequence, id", limit: 100 } }); } catch (x) { if (x instanceof Mal && x.codigo !== 429 && (x.definitivo || x.codigo === 404 || !x.codigo)) throw new Mal("No podemos ver el CRM de tu Odoo. Comprueba que la aplicación CRM está instalada y que tu usuario puede entrar en ella.", true); throw x; }
  if (!Array.isArray(E) || !E.length) throw new Mal("Tu CRM de Odoo no tiene ninguna etapa.", true);
  return { embudos: [{ id: "odoo", nombre: "CRM de Odoo", etapas: [...E.filter((x: X) => Number.isInteger(x?.id)).map((x: X) => ({ id: String(x.id), nombre: corta(x.name), ...(x.is_won ? { fin: "ganada" } : {}) })), { id: PERDIDA, nombre: "Marcar como perdida", fin: "perdida" }] }] };
}

export async function entra(d: X, plazo: AbortSignal) {
  const s = corta(d.url, 300), url = await casa(/^https?:\/\//i.test(s) ? s : "https://" + s), c: X = { url, bd: corta(d.bd, 100), usuario: corta(d.usuario, 200), clave: String(d.clave ?? "").trim() };
  if (!c.bd || !c.usuario || !c.clave || c.clave.length > 300 || /[^\x21-\x7e]/.test(c.clave) || /[^\x20-\x7e]/.test(c.bd)) throw new Mal("Rellena los cuatro datos tal como aparecen en Odoo.", true);
  const NO = "Odoo no acepta estos datos. Revisa la base de datos, el usuario y la clave. Si están bien, comprueba tu plan: en Odoo Online hace falta el plan Personalizado.";
  const j2 = await pide(`${url}/json/2/res.users/context_get`, { method: "POST", headers: cab(c), body: "{}" }, plazo);
  if (j2.estado === 200 && j2.json && typeof j2.json === "object" && "lang" in j2.json) { c.modo = "json2"; c.lang = corta(j2.json.lang, 20); }
  else if (j2.estado === 401 || j2.estado === 403) throw new Mal(NO, true);
  else {
    let v: X, uid: X; c.modo = "rpc"; try { v = await rpc(c, "common", "version", [], plazo); } catch (x) { if (x instanceof Mal && (x.codigo ?? 0) >= 500) throw x; throw new Mal("En esa dirección no responde ningún Odoo. Copia la que ves en el navegador cuando estás dentro.", true); }
    if (!(Number(v?.server_version_info?.[0] ?? 0) >= 15) && !/^saas~/.test(String(v?.server_version_info?.[0]))) throw new Mal("Esta conexión necesita Odoo 15 o una versión más nueva.", true);
    try { uid = await rpc(c, "common", "authenticate", [c.bd, c.usuario, c.clave, {}], plazo); } catch { throw new Mal(NO, true); } if (!Number.isInteger(uid) || uid <= 0) throw new Mal(NO, true);
    c.uid = uid; c.lang = corta((await llama(c, "res.users", "context_get", plazo))?.lang, 20);
  }
  return { cuenta: url + "|" + c.bd, destino: url.slice(8), credenciales: c, opciones: await etapas(c, plazo) };
}
export async function opciones(c: X, plazo: AbortSignal) { await casa(c.url); return etapas(c, plazo); }

const esc = (s: string) => s.replace(/[&<>"']/g, (x) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[x]!), llano = (s: string) => s.replace(/&#39;|&#x27;/g, "'").replace(/&quot;|&#34;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
export async function entrega(e: X, rpcDb: (f: string, a?: X) => Promise<X>, plazo: AbortSignal): Promise<Fin> {
  const c = e.credenciales, d = e.datos, L = (m: string, o = {}) => llama(c, "crm.lead", m, plazo, o), todas = { context: { active_test: false } }, pierde = e.destino === PERDIDA, etapa = pierde ? {} : { stage_id: Number(e.destino) }; await casa(c.url);
  const p = { name: d.titulo, expected_revenue: d.importe_sin_iva ?? 0, date_deadline: d.fecha_limite || false }, apunta = (id: number) => rpcDb("anota_enlace", { p_conexion: e.conexion, p_op: d.id, p_crm: String(id), p_enviado: p });
  const cierra = async (id: number, activa: boolean) => { if (pierde && activa) await L("action_set_lost", { ids: [id] }); };
  // También mira las archivadas: en Odoo, una oportunidad perdida queda archivada.
  let v = e.crm_id ? (await L("search_read", { kw: { domain: [["id", "=", Number(e.crm_id)]], fields: ["active"], limit: 1, ...todas } }))?.[0] : null, q: X = cambios(p, e.enviado);
  if (!v) { q = {}; const t = esc(marca(d.id)); v = ((await L("search_read", { kw: { domain: [["description", "ilike", t.replace(/[\\%_]/g, "\\$&")]], fields: ["active", "description"], order: "id", limit: 50, ...todas } })) ?? []).find((x: X) => String(x.description).split(/<[^>]*>|\n/).some((l) => llano(l).trim() === marca(d.id))); }
  if (v) {
    if (!v.active && !pierde) await L("action_unarchive", { ids: [v.id] });
    if (Object.keys({ ...etapa, ...q }).length) await L("write", { ids: [v.id], pos: { vals: { ...etapa, ...q } } });
    await cierra(v.id, v.active); await apunta(v.id); return { ok: true, codigo: 200, detalle: "Actualizada en Odoo" };
  }
  const r = await L("create", { pos: { vals_list: [{ ...p, ...etapa, type: "opportunity", partner_name: d.organismo || false, user_id: false, description: `<p>${lineas(d).map(esc).join("<br>")}</p>` }] } }), id = Array.isArray(r) ? r[0] : r;
  if (!Number.isInteger(id)) throw new Mal("Odoo no ha confirmado la oportunidad.");
  await apunta(id); await cierra(id, true); return { ok: true, codigo: 200, detalle: "Creada en Odoo" };
}
