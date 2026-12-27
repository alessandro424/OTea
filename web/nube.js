// Sesión, empresa y datos en Supabase. Lo usan las páginas públicas y la aplicación.
(() => {
  const C = window.CONFIG, sb = C.clave && window.supabase ? window.supabase.createClient(C.url, C.clave) : null;
  const va = p => { location.replace(p); return new Promise(() => { }); };
  const sesion = async () => sb ? (await sb.auth.getSession()).data.session : null;
  const empresa = async () => { const { data, error } = await sb.from("empresas").select("id,nombre,prueba_hasta,estado,periodo_fin,cancela").limit(1).maybeSingle(); if (error) throw error; return data; };
  const activa = e => !!e && (["active", "trialing", "past_due"].includes(e.estado) || new Date(e.prueba_hasta) > new Date());
  // Deja pasar a la aplicación solo con sesión, empresa y prueba o suscripción en vigor.
  let paso; const entra = () => paso ??= (async () => { if (!await sesion()) return va("/acceso/"); const e = await empresa(); if (!e) return va("/alta/"); if (!activa(e)) return va("/cuenta/"); return e; })().catch(e => { paso = null; throw e; });
  // «dura» guarda el fichero en el navegador ese tiempo, para los que son grandes y cambian poco.
  const baja = async (f, dura) => {
    const K = C.url + "/guardado/" + f, caja = dura && window.caches ? await caches.open("datos").catch(() => null) : null, g = caja && await caja.match(K);
    if (g && Date.now() - +g.headers.get("x-guardado") < dura) return g.blob();
    const { data, error } = await sb.storage.from("datos").download(f); if (error) throw error;
    if (caja) await caja.put(K, new Response(data, { headers: { "x-guardado": String(Date.now()) } })).catch(() => { }); return data; };
  // Lee solo un trozo de un fichero: las fichas de los competidores van una detrás de otra en ficheros grandes.
  const trozo = async (f, ini, n) => { await entra(); const s = await sesion(), r = await fetch(`${C.url}/storage/v1/object/authenticated/datos/${f}`, { headers: { apikey: C.clave, Authorization: "Bearer " + s.access_token, Range: `bytes=${ini}-${ini + n - 1}` } });
    if (!r.ok) throw new Error("trozo " + r.status); const b = await r.arrayBuffer(); return r.status === 206 ? b : b.slice(ini, ini + n); };
  const datos = async (f, dura) => { await entra(); const data = await baja(f, dura);
    // Los ficheros se suben comprimidos: se reconocen por sus dos primeros bytes.
    const b = new Uint8Array(await data.slice(0, 2).arrayBuffer()); return JSON.parse(await (b[0] === 31 && b[1] === 139 ? new Response(data.stream().pipeThrough(new DecompressionStream("gzip"))) : data).text()); };
  // Criterios de la empresa, para puntuar bien desde el primer momento.
  const criterios = async () => { try { const e = await entra(), { data } = await sb.from("docs").select("data").match({ empresa_id: e.id, col: "config", id: "criterios" }).maybeSingle(); return data ? data.data : {}; } catch { return {}; } };
  const google = async () => { try { const r = await fetch(C.url + "/auth/v1/settings", { headers: { apikey: C.clave } }); return !!(await r.json()).external.google; } catch { return false; } };
  const pago = async accion => { const { data, error } = await sb.functions.invoke("pago", { body: { accion } }); if (error || !data || !/^https:\/\/(checkout|billing)\.stripe\.com\//.test(data.url || "")) throw error || new Error("sin enlace"); location.href = data.url; };
  // Asistente con IA. «corte» indica que se perdió la conexión, no que el servidor dijera que no.
  let hayIA; const iaActiva = () => hayIA ??= (async () => { try { const r = await fetch(C.url + "/functions/v1/asistente", { headers: { apikey: C.clave } }); return r.ok && !!(await r.json()).activo; } catch { return false; } })();
  const ia = async (accion, d) => { const { data, error } = await sb.functions.invoke("asistente", { body: { accion, ...d } }); if (!error) return data;
    let m = ""; try { m = (await error.context.json()).error; } catch { } throw Object.assign(new Error(m || "El asistente no responde. Vuelve a intentarlo."), { corte: !m }); };
  // Leer un pliego puede pasar del límite de una petición: el servidor guarda lo leído y aquí se vuelve a pedir hasta que termina.
  const pliego = async id => { const fin = Date.now() + 6 * 60000; while (true) { let r; try { r = await ia("pliego", { id }); } catch (e) { if (!e.corte) throw e; r = { espera: true }; }
    if (r.listo) return r.listo; if (Date.now() > fin) throw new Error("Está tardando demasiado. Vuelve a intentarlo en unos minutos."); await new Promise(z => setTimeout(z, r.espera ? 8000 : 800)); } };
  window.NUBE = { iaActiva, ia, pliego, sb, va, sesion, empresa, activa, entra, datos, trozo, criterios, google, pago };
})();
