// Inicio y menú de la aplicación: cifras del día, cómo va cada oferta y los desplegables. Lo que se calcula aquí sale de lo ya cargado.
(() => {
  const $ = i => document.getElementById(i), P = window.PIPE, NOM = { hoy: "Inicio", radar: "Contratos", seguimiento: "Ofertas", mapa: "Mapa", vencimientos: "Terminan pronto", competencia: "Competidores", criterios: "Perfil y puntuación", mcp: "Claude y ChatGPT", conexiones: "Conexiones", ofertas: "Preparar ofertas", documentos: "Documentos", alertas: "Alertas" };
  let A; const hoy = () => P.iso(new Date());
  const vivas = () => Object.entries(A.segui()).map(A.alDia).filter(([, s]) => P.VIVAS.includes(s.estado));
  const plazo = s => { if (s.estado === "Presentada") return ["Esperando resultado", ""]; if (!s.lim) return ["Sin fecha", ""]; const n = P.entre(hoy(), s.lim); return s.tipo === "venc" ? ["Termina el " + A.fch(s.lim), ""] : n < 0 ? ["Plazo terminado", "mal"] : n === 0 ? ["Cierra hoy", "mal"] : [`Cierra en ${n} ${n === 1 ? "día" : "días"}`, n < 7 ? "mal" : ""]; };
  function pinta(D, nu, T) {
    const V = vivas(), e = A.esc, ok = A.ok(), tarde = T.filter(t => t.d < 0).length, cie = V.filter(([, s]) => ["En estudio", "Preparando oferta"].includes(s.estado) && s.lim && s.tipo !== "venc" && (n => n >= 0 && n <= 7)(P.entre(hoy(), s.lim))).length, con = V.length > 0;
    const C = !ok || !con ? [] : [[tarde, tarde === 1 ? "tarea atrasada" : "tareas atrasadas", "#hoy", tarde ? "mal" : ""], [cie, cie === 1 ? "cierra en 7 días" : "cierran en 7 días", "#seguimiento", cie ? "mal" : ""], [V.length, V.length === 1 ? "oferta en marcha" : "ofertas en marcha", "#seguimiento", ""], [D.length, D.length === 1 ? "contrato sin decidir" : "contratos sin decidir", "#radar", "", 1]];
    $("h-cif").hidden = !C.length; $("h-cif").innerHTML = C.map(([n, t, h, c, dec], i) => `<li><a href="${h}"${i ? dec ? ' data-dcd="1"' : "" : ' data-toca="1"'}><b class="${c}">${n}</b><span>${t}</span></a></li>`).join("");
    // Lo urgente que lleva otra persona: si no, quien entra cree que está todo al día.
    const O7 = V.filter(([, s]) => ["En estudio", "Preparando oferta"].includes(s.estado) && s.lim && s.tipo !== "venc" && s.responsable && A.yo() && s.responsable.trim().toLowerCase() !== A.yo().trim().toLowerCase() && (n => n >= 0 && n <= 7)(P.entre(hoy(), s.lim))).sort((a, b) => a[1].lim.localeCompare(b[1].lim));
    $("h-equ").hidden = !O7.length; $("h-equ").innerHTML = O7.length ? `<strong>Del equipo:</strong> ${O7.slice(0, 2).map(([i, s]) => `<a href="${e(P.enlace(i))}">${e(s.t.length > 60 ? s.t.slice(0, 58).trim() + "…" : s.t)}</a> ${e(plazo(s)[0].toLowerCase())}. Lo lleva ${e(s.responsable)}.`).join(" ")}` : "";
    $("h-mas").hidden = !ok || T.length <= 5; $("h-mas").innerHTML = T.length > 5 ? `<a href="#seguimiento">Y ${T.length - 5} más en Ofertas</a>` : "";
    pintaIA(V);
    $("b-toca").hidden = $("b-of").hidden = ok && !con; $("h-ys").textContent = A.yo() ? "Cambiar mi nombre" : "Escribe tu nombre";
    $("h-ofv").textContent = V.length > 4 ? `Ver las ${V.length}` : "Ver todas"; $("h-dv").textContent = D.length > 3 ? `Ver los ${D.length}` : "Ver todos";
    const O = V.filter(([, s]) => s.estado !== "Nuevo").sort((a, b) => (a[1].estado === "Presentada") - (b[1].estado === "Presentada") || (a[1].lim || "9").localeCompare(b[1].lim || "9")).slice(0, 4), q = x => V.filter(([, s]) => s.estado === x).length;
    $("h-of").innerHTML = `<ol class="vet">${P.VIVAS.map(x => `<li class="${q(x) ? "" : "cero"}"><a href="#seguimiento"><b>${q(x)}</b> ${x}</a></li>`).join("")}</ol><ul class="vof">${O.map(([i, s]) => { const Z = s.tareas || [], h = Z.filter(t => t.h).length, [pl, c] = plazo(s); return `<li><a href="${e(P.enlace(i))}"><span class="oft1"><strong>${e(s.t)}</strong><span class="meta">${e(s.estado)}${s.responsable ? " · " + e(s.responsable) : ""}</span></span><span class="ofb1">${Z.length && s.estado !== "Presentada" ? `<span class="bar"><i style="width:${h / Z.length * 100}%"></i></span><span class="peq sec">${h} de ${Z.length} tareas</span>` : ""}</span><span class="ofp1 ${c}">${pl}</span></a></li>`; }).join("")}</ul>${O.length ? "" : `<p class="sec peq">Todavía no estás preparando ninguna. Abre un contrato nuevo y pásalo a «En estudio».</p>`}`;
  }
  // La IA: lo que espera una respuesta o, si no hay nada, la entrada para empezar. Sin IA no se anuncia.
  function pintaIA(V) {
    const G = window.GUIA, z = $("h-ia"), X = V.map(([i, s]) => [i, s, G.linea(i)]).filter(x => x[2]).sort((a, b) => (a[1].lim || "9").localeCompare(b[1].lim || "9")); z.hidden = !G.activa() && !X.length || !A.ok(); if (z.hidden) { z.innerHTML = ""; return; }
    z.innerHTML = `<section class="via"><h3>Prepara la oferta con IA</h3>${X.length ? `<ul>${X.slice(0, 3).map(([i, s, t]) => `<li><a href="${A.esc(G.enl(i))}">${A.esc(s.t.length > 70 ? s.t.slice(0, 68).trim() + "…" : s.t)}</a><span>${A.esc(t)}</span></li>`).join("")}</ul>` : `<p>Lee el pliego, dice qué te falta y escribe los borradores. Tú revisas, firmas y presentas.</p>`}<a class="b${X.length ? "" : " p"}" href="#ofertas">${X.length ? "Ver todas" : "Elegir un contrato"}</a></section>`;
  }
  const cierra = x => document.querySelectorAll("#nav .ngr[open]").forEach(d => { if (d !== x) d.open = false; });
  const ruta = v => { cierra(); const w = v === "seguimiento" && location.hash.startsWith("#documentos") ? "documentos" : v, d = w === "documentos"; $("v-seguimiento").classList.toggle("docs", d); $("sg-h").textContent = d ? "Documentos de tu empresa" : "Ofertas"; document.title = NOM[w] + " · Adjudio"; document.querySelectorAll("#nav a[data-v]").forEach(a => a.dataset.v === w ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")); document.querySelectorAll("#nav .ngr").forEach(d => d.classList.toggle("aqui", !!d.querySelector('.npa [aria-current=page]'))); };
  document.querySelector(".salta").onclick = v => { v.preventDefault(); $("contenido").focus(); };
  window.PANEL = { pinta: (...x) => { try { pinta(...x); } catch (z) { console.error(z); } }, ruta, monta(api) { A = api;
    document.addEventListener("focusin", v => { if (v.target.id === "bi-q") $("bia").classList.add("ab"); }); $("gfa").addEventListener("toggle", A.grafica);
    document.addEventListener("click", v => { const s = v.target.closest("#nav .ngr"); cierra(s); if (v.target.closest("[data-dcd],#h-dv")) A.decidir(); if (v.target.closest("[data-toca]")) { v.preventDefault(); $("b-toca").scrollIntoView({ block: "start" }); } });
    document.addEventListener("keydown", v => { if (v.key === "Escape") { const d = document.querySelector("#nav .ngr[open]"); if (d) { d.open = false; d.querySelector("summary").focus(); } } });
    $("h-bus").addEventListener("submit", v => { v.preventDefault(); $("q").value = $("h-q").value; $("q").dispatchEvent(new Event("input")); location.hash = "#radar"; });
    $("fil").onclick = () => { const a = $("fils").classList.toggle("ab"); $("fil").setAttribute("aria-expanded", a); }; } };
})();
