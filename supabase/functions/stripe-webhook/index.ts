// Stripe avisa aquí de cada cambio en una suscripción. Se comprueba la firma y se vuelve a leer el estado real.
import Stripe from "npm:stripe@23.4.0";
import { createClient } from "npm:@supabase/supabase-js@2.121.0";
const env = (k: string) => Deno.env.get(k) ?? "";
// Supabase pone estas claves solo; las antiguas se retiran en 2027.
const LLAVE = JSON.parse(env("SUPABASE_SECRET_KEYS") || "{}").default ?? env("SUPABASE_SERVICE_ROLE_KEY");
Deno.serve(async (req) => {
  const stripe = new Stripe(env("STRIPE_SECRET_KEY")); let ev: Stripe.Event;
  try { ev = await stripe.webhooks.constructEventAsync(await req.text(), req.headers.get("stripe-signature") ?? "", env("STRIPE_WEBHOOK_SECRET")); } catch { return new Response("firma no válida", { status: 400 }); }
  if (!ev.type.startsWith("customer.subscription.")) return new Response("ok");
  try {
    const s = await stripe.subscriptions.retrieve((ev.data.object as Stripe.Subscription).id), id = s.metadata.empresa_id;
    if (!id) return new Response("ok");
    const sb = createClient(env("SUPABASE_URL"), LLAVE, { auth: { persistSession: false } });
    const { data: e, error: x } = await sb.from("empresas").select("stripe_sub").eq("id", id).maybeSingle(); if (x) throw x;
    if (!e) return new Response("ok");
    // El final de una suscripción antigua no puede cerrar la nueva.
    if (e.stripe_sub && e.stripe_sub !== s.id && !["active", "trialing"].includes(s.status)) return new Response("ok");
    const fin = s.items.data[0]?.current_period_end;
    const { error } = await sb.from("empresas").update({ stripe_sub: s.id, stripe_cliente: typeof s.customer === "string" ? s.customer : s.customer.id, estado: s.status, cancela: s.cancel_at_period_end || !!s.cancel_at, periodo_fin: fin ? new Date(fin * 1000).toISOString() : null }).eq("id", id);
    if (error) throw error;
    return new Response("ok");
  } catch (x) { console.error(x); return new Response("error", { status: 500 }); }
});
