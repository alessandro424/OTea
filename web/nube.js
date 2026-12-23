// Sesión, empresa y datos en Supabase. Lo usan las páginas públicas y la aplicación.
(() => {
  const C = window.CONFIG, sb = C.clave && window.supabase ? window.supabase.createClient(C.url, C.clave) : null;
  const va = p => { location.replace(p); return new Promise(() => { }); };
  const sesion = async () => sb ? (await sb.auth.getSession()).data.session : null;
  const empresa = async () => { const { data, error } = await sb.from("empresas").select("id,nombre,prueba_hasta,estado,periodo_fin,cancela").limit(1).maybeSingle(); if (error) throw error; return data; };
  const activa = e => !!e && (["active", "trialing", "past_due"].includes(e.estado) || new Date(e.prueba_hasta) > new Date());
  // Deja pasar a la aplicación solo con sesión, empresa y prueba o suscripción en vigor.
  let paso; const entra = () => paso ??= (async () => { if (!await sesion()) return va("/acceso/"); const e = await empresa(); if (!e) return va("/alta/"); if (!activa(e)) return va("/cuenta/"); return e; })();
  const datos = async f => { await entra(); const { data, error } = await sb.storage.from("datos").download(f); if (error) throw error; return JSON.parse(await data.text()); };
  const google = async () => { try { const r = await fetch(C.url + "/auth/v1/settings", { headers: { apikey: C.clave } }); return !!(await r.json()).external.google; } catch { return false; } };
  const pago = async accion => { const { data, error } = await sb.functions.invoke("pago", { body: { accion } }); if (error || !data || !/^https:\/\/(checkout|billing)\.stripe\.com\//.test(data.url || "")) throw error || new Error("sin enlace"); location.href = data.url; };
  window.NUBE = { sb, va, sesion, empresa, activa, entra, datos, google, pago };
})();
