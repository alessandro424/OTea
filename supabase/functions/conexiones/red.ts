// A dónde se puede enviar y cómo se piden las cosas a un CRM. Lo usan index.ts, hubspot.ts y odoo.ts.
// deno-lint-ignore no-explicit-any
export type X = any;
export type Rpc = (f: string, a?: X) => Promise<X>;
export type Fin = { ok: boolean; codigo: number | null; detalle: string; definitivo?: boolean; fuera?: boolean };
// El CRM ha dicho que no. «definitivo»: repetirlo no serviría de nada.
export class Mal extends Error { definitivo: boolean; codigo: number | null; constructor(m: string, definitivo = false, codigo: number | null = null) { super(m); this.definitivo = definitivo; this.codigo = codigo; } }
// Ya no nos deja entrar: hace falta que la persona vuelva a conectar.
export class Fuera extends Error {}

export class Vetada extends Error {}
export const MAL = "La dirección no es válida o no es pública. Borra la conexión y créala con la dirección que te da tu plataforma.";
export function publica(s: string): URL {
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
export async function resuelve(h: string) {
  const I = (await Promise.all((["A", "AAAA"] as const).map((t) => Deno.resolveDns(h, t).catch(() => [] as string[])))).flat();
  if (!I.length) throw new Error("dns"); if (I.some(privada)) throw new Vetada(MAL);
}

// Pide algo a un CRM: sin seguir redirecciones, con límite de tiempo y leyendo como mucho 2 MB de respuesta.
export async function pide(u: string, i: RequestInit, plazo: AbortSignal): Promise<{ estado: number; json: X }> {
  const r = await fetch(u, { ...i, redirect: "manual", signal: AbortSignal.any([plazo, AbortSignal.timeout(12000)]) });
  if (r.type === "opaqueredirect" || (r.status >= 300 && r.status < 400)) { await r.body?.cancel().catch(() => {}); return { estado: 300, json: null }; }
  const L = r.body?.getReader(), T: Uint8Array[] = []; let n = 0;
  if (L) for (;;) { const { done, value } = await L.read(); if (done) break; n += value.length; if (n > 2e6) { await L.cancel().catch(() => {}); throw new Mal("El CRM ha contestado con demasiados datos.", true); } T.push(value); }
  let json: X = null; try { json = JSON.parse(new TextDecoder().decode(await new Blob(T as BlobPart[]).arrayBuffer())); } catch { /* no era JSON */ }
  return { estado: r.status, json };
}
export const corta = (s: unknown, n = 80) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);

// ---------- lo que se escribe en la ficha del CRM ----------
// La última línea es la que permite reconocer la oportunidad si hay que buscarla: así no se crea dos veces.
export const marca = (id: string) => "Identificador de Adjudio: " + id;
export const lineas = (d: X): string[] => [d.tipo === "renovacion" ? "Contrato que se renueva" : "", d.organismo && "Organismo: " + d.organismo, d.comunidad && "Comunidad: " + d.comunidad, d.puntuacion != null && "Puntuación en Adjudio: " + d.puntuacion, d.responsable && "Responsable: " + d.responsable, d.enlace && "Anuncio oficial: " + d.enlace, marca(d.id)].filter(Boolean);
// Solo lo que ha cambiado desde el último envío: lo que hayan corregido a mano en el CRM se respeta.
export const cambios = (hoy: Record<string, X>, antes: X) => Object.fromEntries(Object.entries(hoy).filter(([k, v]) => antes && k in antes && JSON.stringify(antes[k]) !== JSON.stringify(v)));
