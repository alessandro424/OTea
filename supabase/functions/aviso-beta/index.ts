// Avisa por correo de cada alta nueva en la lista de la beta. Solo la llama la base de datos (al apuntarse alguien y en cada reintento).
// Las altas pendientes van juntas en un correo de texto. El destinatario está fijo aquí: no puede llegar en la petición.
import { createClient } from "npm:@supabase/supabase-js@2.121.0";
import nodemailer from "npm:nodemailer@10.6.8";
const env = (k: string) => Deno.env.get(k) ?? "";
const LLAVE = JSON.parse(env("SUPABASE_SECRET_KEYS") || "{}").default ?? env("SUPABASE_SERVICE_ROLE_KEY");
const sb = createClient(env("SUPABASE_URL"), LLAVE, { auth: { persistSession: false } });
const di = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const rpc = async (f: string, a: Record<string, unknown> = {}) => { const { data, error } = await sb.rpc(f, a); if (error) throw error; return data; };

const DESTINO = "info@adjudio.es";
// Buzón que envía. Es el mismo que recibe, salvo que se ponga otro en CORREO_USUARIO. Supabase no deja salir por los puertos 25 y 587: se usa el 465, cifrado desde el principio.
const USUARIO = env("CORREO_USUARIO") || DESTINO, CLAVE = env("CORREO_CLAVE");
type Alta = { correo: string; telefono: string | null; sectores: string[]; alta: string };
const NOMBRES: Record<string, string> = {
  "obras-y-mantenimiento": "Obras y mantenimiento", "limpieza-y-medio-ambiente": "Limpieza y medio ambiente", "salud": "Salud", "educacion-y-servicios-sociales": "Educación y servicios sociales",
  "alimentacion-y-hosteleria": "Alimentación y hostelería", "transporte-y-vehiculos": "Transporte y vehículos", "ingenieria-y-consultoria": "Ingeniería y consultoría", "tecnologia": "Tecnología",
  "comunicacion-cultura-y-deporte": "Comunicación, cultura y deporte", "seguridad-y-emergencias": "Seguridad y emergencias", "suministros": "Suministros", "seguros-finanzas-e-inmuebles": "Seguros, finanzas e inmuebles"
};
// Lo que escribe la persona va solo en el texto, en una línea y sin caracteres invisibles. Nunca en el asunto ni en otra cabecera.
const limpio = (s: string) => s.replace(/[\p{C}\p{Z}\s]+/gu, " ").trim();
const cuando = (s: string) => new Date(s).toLocaleString("es-ES", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Madrid" }) + " (hora de Madrid)";
const ficha = (a: Alta) => `Correo: ${limpio(a.correo)}\nTeléfono: ${a.telefono ? limpio(a.telefono) : "no lo ha dejado"}\nSectores: ${a.sectores.map((s) => NOMBRES[s] ?? limpio(s)).join("; ") || "no ha marcado ninguno"}\nFecha: ${cuando(a.alta)}`;
const FALLOS: Record<string, string> = { EAUTH: "El servidor de correo no acepta el usuario o la contraseña.", ESOCKET: "No se ha podido conectar con el servidor de correo.", ETIMEDOUT: "El servidor de correo no ha respondido a tiempo.", EENVELOPE: "El servidor de correo no acepta el remitente o el destinatario.", EMESSAGE: "El servidor de correo ha rechazado el mensaje." };

async function envia(L: Alta[]) {
  const uno = L.length === 1, t = nodemailer.createTransport({ host: "smtp.dondominio.com", port: 465, secure: true, auth: { user: USUARIO, pass: CLAVE }, connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000 });
  try {
    await t.sendMail({
      from: { name: "Adjudio", address: USUARIO }, to: DESTINO, headers: { "Auto-Submitted": "auto-generated" },
      subject: uno ? "Alta nueva en la beta de Adjudio" : `${L.length} altas nuevas en la beta de Adjudio`,
      text: `${uno ? "Hay un alta nueva" : `Hay ${L.length} altas nuevas`} en la lista de la beta.\n\n${L.map(ficha).join("\n\n")}\n\nLa lista completa está en Supabase, en la tabla lista_beta.\n`,
    });
  } finally { t.close(); }
}

Deno.serve(async (req) => {
  if (req.method === "GET") return di({ activo: true, correo: !!CLAVE });
  if (req.method !== "POST") return di({ error: "método" }, 405);
  try {
    if (!await rpc("aviso_beta_valido", { p_clave: req.headers.get("x-adjudio-aviso") ?? "" })) return di({ error: "no autorizado" }, 401);
    // Sin la contraseña no se toma nada: los avisos esperan en la cola sin gastar intentos.
    if (!CLAVE) return di({ error: "falta CORREO_CLAVE" }, 503);
    const L: Alta[] = await rpc("toma_avisos_beta"); if (!L.length) return di({ enviados: 0 });
    let fallo: string | null = null;
    try { await envia(L); } catch (x) { const c = String((x as { code?: string }).code ?? ""); fallo = FALLOS[c] ?? `No se ha podido enviar el correo${/^[A-Z_]{1,30}$/.test(c) ? ` (${c})` : ""}.`; console.error("aviso-beta:", fallo); }
    await rpc("cierra_avisos_beta", { p_correos: L.map((a) => a.correo), p_fallo: fallo });
    return fallo ? di({ error: fallo }, 502) : di({ enviados: L.length });
  } catch (x) { console.error("aviso-beta:", (x as Error).message); return di({ error: "no ha funcionado" }, 500); }
});
