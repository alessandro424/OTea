// Abre el pago de la suscripción o el portal de Stripe. Solo para quien creó la empresa.
import Stripe from "npm:stripe@23.4.0";
import { createClient } from "npm:@supabase/supabase-js@2.121.0";
const env = (k: string) => Deno.env.get(k) ?? "";
// Supabase pone estas claves solo; las antiguas se retiran en 2027.
const LLAVE = JSON.parse(env("SUPABASE_SECRET_KEYS") || "{}").default ?? env("SUPABASE_SERVICE_ROLE_KEY");
const SITIO = env("SITIO").replace(/\/$/, "");
const cab = { "Access-Control-Allow-Origin": SITIO, "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Content-Type": "application/json" };
const di = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: cab });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cab });
  if (req.method !== "POST") return di({ error: "método" }, 405);
  try {
    if (!env("STRIPE_SECRET_KEY") || !SITIO) return di({ error: "Los pagos todavía no están activos" }, 503);
    const sb = createClient(env("SUPABASE_URL"), LLAVE, { auth: { persistSession: false } });
    const { data: { user } } = await sb.auth.getUser((req.headers.get("Authorization") ?? "").replace(/^Bearer /, ""));
    if (!user) return di({ error: "sin sesión" }, 401);
    const { data: m } = await sb.from("miembros").select("rol, empresas(*)").eq("user_id", user.id).maybeSingle();
    // deno-lint-ignore no-explicit-any
    const e = m?.empresas as any;
    if (!e || m?.rol !== "propietario") return di({ error: "Solo puede hacerlo quien creó la empresa" }, 403);
    const stripe = new Stripe(env("STRIPE_SECRET_KEY")), { accion } = await req.json();

    const viva = e.stripe_sub && ["active", "trialing", "past_due", "unpaid", "paused"].includes(e.estado);
    if (accion === "portal" || viva) {
      if (!e.stripe_cliente) return di({ error: "Todavía no hay suscripción" }, 400);
      return di({ url: (await stripe.billingPortal.sessions.create({ customer: e.stripe_cliente, return_url: SITIO + "/cuenta/" })).url });
    }
    if (accion !== "suscribir") return di({ error: "acción" }, 400);
    let cliente = e.stripe_cliente;
    if (!cliente) {
      cliente = (await stripe.customers.create({ email: user.email, name: e.nombre, metadata: { empresa_id: e.id } }, { idempotencyKey: "cliente-" + e.id })).id;
      const { error } = await sb.from("empresas").update({ stripe_cliente: cliente }).eq("id", e.id); if (error) throw error;
    }
    const precio = (await stripe.prices.list({ lookup_keys: ["equipo_mensual"], active: true, limit: 1 })).data[0];
    if (!precio) return di({ error: "Falta el precio en Stripe" }, 503);
    // Los 5 días empiezan al registrarse: aquí solo se respetan los que queden.
    const quedan = Math.min(5, Math.ceil((Date.parse(e.prueba_hasta) - Date.now()) / 864e5));
    const s = await stripe.checkout.sessions.create({
      mode: "subscription", customer: cliente, line_items: [{ price: precio.id, quantity: 1 }], locale: "es",
      subscription_data: { metadata: { empresa_id: e.id }, ...(quedan > 0 ? { trial_period_days: quedan } : {}) },
      billing_address_collection: "required", tax_id_collection: { enabled: true }, customer_update: { name: "auto", address: "auto" },
      automatic_tax: { enabled: env("STRIPE_IMPUESTOS") === "1" },
      success_url: SITIO + "/cuenta/?pago=ok", cancel_url: SITIO + "/cuenta/",
    });
    return di({ url: s.url });
  } catch (x) { console.error(x); return di({ error: "No se ha podido abrir el pago" }, 500); }
});
