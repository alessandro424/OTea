// Resumen del pliego hecho con IA, dentro de la ficha de cada licitación. Si el asistente no está activo, no aparece.
(() => {
  const N = window.NUBE, S = {}; let act = null, sel = {}, ver = null;
  const LISTAS = [["trabajos", "Qué hay que hacer"], ["solvencia_tecnica", "Experiencia y medios que piden"], ["certificados", "Certificados y clasificación"], ["entregar", "Qué hay que entregar"], ["plazos", "Fechas y duración"], ["condiciones", "Condiciones del contrato"]];
  const pinta = (l, u) => { ver = [l, u]; const C = document.getElementById("pl-s"); if (!C) return; const { esc, eur, cfg } = u, id = l.id, s = S[id] || {}, hay = [l.pcap, l.ppt].some(x => /^https?:/.test(x || "")), por = sel[id];
    if (act == null) { arranca(); return; } if (!act || !hay && !por) { C.hidden = true; return; } C.hidden = false;
    if (hay && s.d === undefined && !s.pide) { s.pide = 1; S[id] = s; N.ia("pliego", { id, solo: true }).then(r => { s.d = r.listo || null; }, () => { s.d = null; }).then(() => { if (ver && ver[0].id === id) pinta(...ver); }); }
    const d = s.d, ul = (t, X) => X && X.length ? `<h3>${t}</h3><ul class="li">${X.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "", p = (t, x) => x ? `<h3>${t}</h3><p>${esc(x)}</p>` : "";
    const falta = d && d.faltan && d.faltan.length ? ` Solo hemos podido leer el pliego ${d.leidos[0] === "pcap" ? "administrativo" : "técnico"}.` : "";
    C.innerHTML = `<h3>${hay ? "Resumen del pliego" : "Opinión de la IA"}</h3>${por ? `<p>${por.v === "si" ? "Buena opción para tu empresa" : por.v === "duda" ? "Encaja solo en parte" : "No parece para tu empresa"}, según la IA: ${esc(por.por)}</p>` : ""}` + (!hay ? "" : d ? `<p>${esc(d.objeto)}</p>
      ${d.ojo.length ? `<div class="ojo"><h3>Mira esto antes de decidir</h3><ul class="li">${d.ojo.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
      ${d.facturacion_minima && cfg.factura && d.facturacion_minima > cfg.factura ? `<p class="mal">Piden ${eur(d.facturacion_minima)} de facturación al año, más de lo que indicaste. Valora ir con otra empresa.</p>` : ""}
      ${p("Solvencia económica", d.solvencia_economica || (d.facturacion_minima ? "Facturación mínima de " + eur(d.facturacion_minima) + " al año." : ""))}${LISTAS.slice(0, 3).map(([k, t]) => ul(t, d[k])).join("")}
      ${d.criterios.length ? `<h3>Cómo puntúan las ofertas</h3><ul class="li">${d.criterios.map(c => `<li>${esc(c.n)}${c.pts ? `: <strong>${c.pts.toLocaleString("es-ES")} puntos</strong>` : ""}</li>`).join("")}</ul>` : ""}
      ${LISTAS.slice(3).map(([k, t]) => ul(t, d[k])).join("")}${p("Garantías", d.garantias)}<p class="sec peq">Resumen hecho con IA. Puede tener errores: confirma en el pliego oficial antes de ofertar.${falta}</p>`
      : `<p class="sec">Solvencia, criterios, documentos y riesgos, sin leer el pliego entero.</p><div class="bot"><button type="button" class="b" id="pl-b"${s.va ? " disabled" : ""}>${s.va ? "Leyendo el pliego…" : "Resumir el pliego"}</button></div><p class="peq sec" role="status">${s.va ? "Puede tardar un par de minutos. Puedes seguir mirando otras licitaciones." : ""}</p><p class="peq mal" role="alert">${esc(s.e || "")}</p><p class="peq sec">Lo lee la IA de DeepSeek. Solo recibe documentos públicos.</p>`);
    const b = document.getElementById("pl-b"); if (b) b.onclick = () => pide(id); };
  async function pide(id) { const s = S[id] ||= {}, otra = () => { if (ver && ver[0].id === id) pinta(...ver); }; if (s.va) return; s.va = 1; s.e = ""; otra(); try { s.d = await resume(id); } catch (e) { s.e = e.message; } s.va = 0; otra(); }
  async function resume(id) { const fin = Date.now() + 6 * 60000; while (true) { let r; try { r = await N.ia("pliego", { id }); } catch (e) { if (!e.corte) throw e; r = { espera: true }; }
    if (r.listo) return r.listo; if (Date.now() > fin) throw new Error("Está tardando demasiado. Vuelve a intentarlo en unos minutos."); await new Promise(z => setTimeout(z, r.espera ? 8000 : 800)); } }
  async function arranca() { if (act === false) return; act = false; try { act = await N.iaActiva(); if (act) { const e = await N.entra(), { data } = await N.sb.from("docs").select("data").match({ empresa_id: e.id, col: "config", id: "seleccion" }).maybeSingle(); for (const x of (data && data.data.items) || []) sel[x.id] = x; } } catch { } if (ver && act) pinta(...ver); }
  window.PLIEGO = pinta; pinta.resume = resume; pinta.arranca = arranca; pinta.opina = id => sel[id]; pinta.anota = X => { sel = Object.fromEntries(X.map(x => [x.id, x])); if (ver) pinta(...ver); };
})();
