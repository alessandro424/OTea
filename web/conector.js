// Apartado MCP: crea, cambia y quita el enlace personal que se añade en Claude, ChatGPT o Gemini, y enseña los pasos de cada uno.
(() => {
  const N = window.NUBE, $ = i => document.getElementById(i), fch = s => new Date(s).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" }); let hay = null, visto = false, seguro = false;
  const llama = async f => { const { data, error } = await N.sb.rpc(f); if (error) throw error; return data; };
  const pinta = () => { $("mc-e").innerHTML = `<p>${hay ? `Tienes un enlace creado el ${fch(hay.creada)}. ${hay.usada ? `Última consulta: ${fch(hay.usada)}.` : "Todavía no se ha usado."}` : "Todavía no tienes ninguno. Es personal: cada persona del equipo crea el suyo."}</p>`; $("mc-b").hidden = false; $("mc-b").textContent = hay ? "Cambiar mi enlace" : "Crear mi enlace"; $("mc-b").classList.toggle("p", !hay); $("mc-q").hidden = !hay; seguro = false; };
  // Los pasos y el destino de los datos cambian con el asistente elegido. Las órdenes llevan el enlace solo mientras se ve en pantalla.
  const DATOS = { claude: ["Claude", "Anthropic"], chatgpt: ["ChatGPT", "OpenAI"], gemini: ["Google", "Google"] };
  const elige = k => { for (const x in DATOS) $("mc-" + x).hidden = x !== k; for (const b of $("mc-t").children) b.setAttribute("aria-pressed", String(b.dataset.as === k)); $("mc-d").textContent = `Lo que preguntes y lo que Adjudio responda pasa a tu cuenta de ${DATOS[k][0]}, con las condiciones de ${DATOS[k][1]}. Adjudio no ve tu conversación, solo las consultas que le llegan.`; };
  const ordenes = u => { for (const c of document.querySelectorAll("#v-mcp [data-orden]")) c.textContent = c.dataset.orden + (u || "TU_ENLACE"); };
  $("mc-t").onclick = e => { const b = e.target.closest("[data-as]"); if (b) elige(b.dataset.as); }; elige("claude"); ordenes();
  const falla = t => { $("mc-x").textContent = t; };
  // Antes de ofrecer un enlace se comprueba que el conector está en marcha: a una visita normal contesta 405.
  const activo = () => fetch(window.CONFIG.url + "/functions/v1/mcp", { signal: AbortSignal.timeout(12000) }).then(r => r.status === 405).catch(() => false);
  async function lee() { falla(""); try { await N.entra(); if (!await activo()) { visto = false; $("mc-b").hidden = $("mc-q").hidden = true; $("mc-e").innerHTML = "<p>El conector todavía no está activado, así que aún no se pueden crear enlaces. Mientras tanto, aquí tienes cómo se conecta y qué podrás preguntar.</p>"; return; } hay = await llama("llave_mcp"); pinta(); } catch { $("mc-e").innerHTML = ""; falla("No se ha podido comprobar tu enlace. Vuelve a abrir este apartado en unos minutos."); } }
  const abre = () => { if (location.hash === "#mcp" && !visto) { visto = true; lee(); } else if (location.hash !== "#mcp") { visto = false; $("mc-u").hidden = true; $("mc-c").textContent = ""; ordenes(); } };
  $("mc-b").onclick = async () => { if (hay && !seguro) { seguro = true; $("mc-b").textContent = "Sí, cambiarlo"; $("mc-e").innerHTML = "<p>El enlace actual dejará de funcionar y tendrás que poner el nuevo en los asistentes donde lo uses.</p>"; return; }
    $("mc-b").disabled = true; falla(""); try { const u = window.CONFIG.url + "/functions/v1/mcp/" + await llama("crear_llave_mcp"); $("mc-c").textContent = u; ordenes(u); $("mc-u").hidden = false; hay = { creada: new Date().toISOString(), usada: null }; pinta(); } catch { falla("No se ha podido crear el enlace. Vuelve a intentarlo."); } $("mc-b").disabled = false; };
  $("mc-q").onclick = async () => { falla(""); try { await llama("quitar_llave_mcp"); hay = null; $("mc-u").hidden = true; $("mc-c").textContent = ""; ordenes(); pinta(); $("mc-b").focus(); } catch { falla("No se ha podido desconectar. Vuelve a intentarlo."); } };
  addEventListener("hashchange", abre); abre();
})();
