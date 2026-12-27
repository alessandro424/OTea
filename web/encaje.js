// Lista corta: la IA lee los pliegos de los mejores contratos y dice por qué encaja cada uno, qué puede dejar fuera a la empresa y qué falta por confirmar.
// Lo usan el registro (web/alta.js) y la aplicación (web/buscador.js y web/pliego.js).
(() => {
  const e = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]), con = l => [l.pcap, l.ppt].some(x => /^https?:/.test(x || ""));
  const ET = { si: ["si", "Buena opción"], condiciones: ["condiciones", "Con condiciones"], no: ["no", "No os conviene"] };
  const parte = (t, L, vacio) => L && L.length ? `<div><h4>${t}</h4><ul class="li">${L.slice(0, 3).map(x => `<li>${e(x)}</li>`).join("")}</ul></div>` : vacio ? `<div><h4>${t}</h4><p class="sec peq">${vacio}</p></div>` : "";
  const html = d => `<div class="enc"><p><span class="et ${ET[d.v][0]}">${ET[d.v][1]}</span> ${e(d.motivo)}</p><div class="lin2">${parte("Por qué encaja", d.favor)}${parte("Motivos para quedar fuera", d.contra, "Nada claro en lo que ha leído.")}${parte("Por confirmar", d.falta)}</div><p class="sec peq">${d.pliego ? "Según el pliego" : "Según el anuncio: no ha podido leer el pliego"}.</p></div>`;
  // Una frase que cuenta el resultado sin adornarlo.
  const balance = D => { const n = v => D.filter(d => d.v === v).length, s = n("si"), c = n("condiciones"), t = D.length; if (!t) return ""; if (!s && !c) return t === 1 ? "Tras leerlo, no te conviene." : `Tras leer los ${t}, ninguno te conviene ahora mismo.`; return [s ? s === 1 ? "1 es buena opción" : `${s} son buenas opciones` : "", c ? c === 1 ? "1 depende de resolver algo" : `${c} dependen de resolver algo` : "", n("no") ? n("no") === 1 ? "1 no te conviene" : `${n("no")} no te convienen` : ""].filter(Boolean).join(", ").replace(/, ([^,]*)$/, " y $1") + "."; };
  const PURO = { html, balance };
  if (typeof module !== "undefined") { module.exports = PURO; return; }
  const N = window.NUBE;
  async function mira(l) { if (con(l)) try { await N.pliego(l.id); } catch (x) { if (/límite|disponible/.test(x.message)) throw x; } return N.ia("decision", { id: l.id }); }
  // Lee varios a la vez y avisa según terminan. Devuelve las opiniones que han salido bien.
  const lee = async (L, avisa) => (await Promise.all(L.map(async l => { try { const d = await mira(l); avisa(l, d); return [l.id, d]; } catch (x) { avisa(l, null, x.message); return null; } }))).filter(Boolean);
  window.ENCAJE = { ...PURO, lee };
})();
