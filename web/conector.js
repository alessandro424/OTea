// Apartado MCP: crea, cambia y quita el enlace personal que se añade en Claude.
(() => {
  const N = window.NUBE, $ = i => document.getElementById(i), fch = s => new Date(s).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" }); let hay = null, visto = false, seguro = false;
  const llama = async f => { const { data, error } = await N.sb.rpc(f); if (error) throw error; return data; };
  const pinta = () => { $("mc-e").innerHTML = `<p>${hay ? `Tienes un enlace creado el ${fch(hay.creada)}. ${hay.usada ? `Última consulta: ${fch(hay.usada)}.` : "Todavía no se ha usado."}` : "Todavía no tienes ninguno. Es personal: cada persona del equipo crea el suyo."}</p>`; $("mc-b").hidden = false; $("mc-b").textContent = hay ? "Cambiar mi enlace" : "Crear mi enlace"; $("mc-b").classList.toggle("p", !hay); $("mc-q").hidden = !hay; seguro = false; };
  const falla = t => { $("mc-x").textContent = t; };
  // Antes de ofrecer un enlace se comprueba que el conector está en marcha: a una visita normal contesta 405.
  const activo = () => fetch(window.CONFIG.url + "/functions/v1/mcp", { signal: AbortSignal.timeout(12000) }).then(r => r.status === 405).catch(() => false);
  async function lee() { falla(""); try { await N.entra(); if (!await activo()) { visto = false; $("mc-b").hidden = $("mc-q").hidden = true; $("mc-e").innerHTML = "<p>El conector todavía no está activado, así que aún no se pueden crear enlaces. Mientras tanto, aquí tienes cómo se conecta y qué podrás preguntar.</p>"; return; } hay = await llama("llave_mcp"); pinta(); } catch { $("mc-e").innerHTML = ""; falla("No se ha podido comprobar tu enlace. Vuelve a abrir este apartado en unos minutos."); } }
  const abre = () => { if (location.hash === "#mcp" && !visto) { visto = true; lee(); } else if (location.hash !== "#mcp") { visto = false; $("mc-u").hidden = true; $("mc-c").textContent = ""; $("mc-o").textContent = "claude mcp add --transport http liciradar TU_ENLACE"; } };
  $("mc-b").onclick = async () => { if (hay && !seguro) { seguro = true; $("mc-b").textContent = "Sí, cambiarlo"; $("mc-e").innerHTML = "<p>El enlace actual dejará de funcionar y tendrás que poner el nuevo en Claude.</p>"; return; }
    $("mc-b").disabled = true; falla(""); try { const u = window.CONFIG.url + "/functions/v1/mcp/" + await llama("crear_llave_mcp"); $("mc-c").textContent = u; $("mc-o").textContent = "claude mcp add --transport http liciradar " + u; $("mc-u").hidden = false; hay = { creada: new Date().toISOString(), usada: null }; pinta(); } catch { falla("No se ha podido crear el enlace. Vuelve a intentarlo."); } $("mc-b").disabled = false; };
  $("mc-q").onclick = async () => { falla(""); try { await llama("quitar_llave_mcp"); hay = null; $("mc-u").hidden = true; $("mc-c").textContent = ""; pinta(); $("mc-b").focus(); } catch { falla("No se ha podido desconectar. Vuelve a intentarlo."); } };
  addEventListener("hashchange", abre); abre();
})();
