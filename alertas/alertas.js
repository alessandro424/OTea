// Prepara el correo de alertas. Uso: node alertas.js <ajustes.json> <salida.json>
// ajustes.json: { alertas: config/alertas, criterios: config/criterios, seguimiento: { id: {...} } }, tal como se guardan en la página.
// No envía nada: escribe { enviar, motivo, para, asunto, html, texto, ids }. El envío lo hace enviar.py.
const fs = require("fs"), path = require("path"), M = require("../app/motor.js");
const APP = path.join(__dirname, "..", "app"), DAT = path.join(__dirname, "..", "datos");
const J = (f, d) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) { if (d !== undefined) return d; throw e; } };
const DEF = { activa: false, correos: "", frecuencia: "diaria", minimo: 68, ccaa: "", lineas: {}, cierre: 7, previos: true };
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const f = s => s ? s.slice(0, 10).split("-").reverse().join("/") : "sin fecha";
const URL_PAGINA = process.env.PUJANZA_URL || "";

function prepara({ alertas, criterios, seguimiento } = {}, { hoy, lics, enviadas }) {
  const a = { ...DEF, ...alertas }, no = motivo => ({ enviar: false, motivo });
  if (!a.activa) return no("Las alertas están apagadas");
  const para = [...new Set(String(a.correos).split(/[\s,;]+/).filter(x => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x)).map(x => x.toLowerCase()))];
  if (!para.length) return no("No hay destinatarios");
  const d = M.fecha(hoy).getDay();
  if (a.frecuencia === "laborables" && (d === 0 || d === 6)) return no("Hoy no toca: solo días laborables");
  if (a.frecuencia === "semanal" && d !== 1) return no("Hoy no toca: solo los lunes");
  const ya = new Set(enviadas.lics || []), ctx = { hoy: M.fecha(hoy) }, desde = a.frecuencia === "semanal" ? 8 : 3;
  const nuevas = lics.filter(l => l.alta && -M.dias(l.alta, ctx.hoy) <= desde && ![l.id, ...(l.ids || [])].some(i => ya.has(i)))
    .map(l => ({ l, r: M.puntuar(l, criterios, ctx) }))
    .filter(({ l, r }) => r.ver !== "gris" && r.pt >= a.minimo && a.lineas[r.linea] !== 0 && (a.previos || l.est !== "Anuncio previo")
      && (a.ccaa === "norte" ? M.NORTE.includes(l.ccaa) : !a.ccaa || l.ccaa === a.ccaa))
    .sort((x, y) => y.r.pt - x.r.pt);
  const cierran = Object.entries(seguimiento || {}).filter(([, s]) => ["En estudio", "Go"].includes(s.estado) && s.lim && s.tipo !== "venc")
    .map(([i, s]) => ({ i, s, d: M.dias(s.lim, ctx.hoy) })).filter(x => x.d >= 0 && x.d <= a.cierre && !(enviadas.cierres || []).includes(x.i + x.s.lim + (x.d <= 2 ? "!" : "")))
    .sort((x, y) => x.d - y.d);
  if (!nuevas.length && !cierran.length) return no("Nada nuevo que avisar");
  const n = nuevas.length, c = cierran.length;
  const asunto = [n && `${n} ${n === 1 ? "licitación nueva" : "licitaciones nuevas"}`, c && `${c} ${c === 1 ? "cierre próximo" : "cierres próximos"}`].filter(Boolean).join(" y ");
  const en = u => /^https:\/\//.test(u || "") ? u : null;
  const queda = x => x === 0 ? "cierra hoy" : x === 1 ? "queda 1 día" : `quedan ${x} días`;
  const bl = (t, u, m) => `<tr><td style="padding:12px 0;border-bottom:1px solid #dfe7f1">${en(u) ? `<a href="${esc(u)}" style="color:#0b5fff;font-weight:600">${esc(t)}</a>` : `<strong>${esc(t)}</strong>`}<br><span style="color:#4d5f78;font-size:14px">${esc(m)}</span></td></tr>`;
  const N = nuevas.slice(0, 25).map(({ l, r }) => [l.t, l.url || l.ted, `${r.pt} puntos · ${M.LINEAS[r.linea].n} · ${l.o} · ${M.eur(l.imp)} · ${l.est === "Anuncio previo" ? "anuncio previo" : "cierra el " + f(l.lim)}`]);
  const C = cierran.map(({ s, d }) => [s.t, s.url, `${queda(d)[0].toUpperCase() + queda(d).slice(1)}, ${f(s.lim)} · ${s.estado} · ${s.responsable || "sin responsable"}${s.accion ? " · " + s.accion : ""}`]);
  const sec = (t, X) => X.length ? `<h2 style="font-size:18px;margin:28px 0 4px">${t}</h2><table role="presentation" width="100%" style="border-collapse:collapse">${X.map(x => bl(...x)).join("")}</table>` : "";
  const html = `<div style="font:16px/1.5 Arial,sans-serif;color:#10233f;max-width:640px"><div style="padding:18px 20px;border-bottom:3px solid #0b5fff;font-weight:700;font-size:22px">pujanza</div><div style="padding:0 20px 24px">${sec("Cierran pronto y las estás siguiendo", C)}${sec("Nuevas que encajan", N)}${n > 25 ? `<p>Y ${n - 25} más en Pujanza.</p>` : ""}${en(URL_PAGINA) ? `<p style="margin-top:24px"><a href="${esc(URL_PAGINA)}" style="color:#0b5fff;font-weight:600">Abrir Pujanza</a></p>` : ""}<p style="color:#4d5f78;font-size:13px;margin-top:24px">Recibes este correo por los ajustes de Alertas de Pujanza. Se cambian o se apagan allí.</p></div></div>`;
  const tx = (t, X) => X.length ? t + "\n\n" + X.map(([a, u, m]) => `- ${a}\n  ${m}${en(u) ? "\n  " + u : ""}`).join("\n") + "\n\n" : "";
  return { enviar: true, para, asunto: "Pujanza: " + asunto, html, texto: tx("Cierran pronto y las estás siguiendo", C) + tx("Nuevas que encajan", N) + (URL_PAGINA ? "Abrir Pujanza: " + URL_PAGINA : ""), ids: { lics: nuevas.map(x => x.l.id), cierres: cierran.map(x => x.i + x.s.lim + (x.d <= 2 ? "!" : "")) } };
}
module.exports = { prepara, DEF };
if (require.main === module) {
  const [aj, out] = process.argv.slice(2), hoy = J(path.join(APP, "meta.json"))[0].fecha;
  const r = prepara(J(aj), { hoy, lics: J(path.join(APP, "licitaciones.json")), enviadas: J(path.join(DAT, "enviadas.json"), {}) });
  fs.writeFileSync(out, JSON.stringify(r, null, 1)); console.log(JSON.stringify({ enviar: r.enviar, motivo: r.motivo, para: r.para, asunto: r.asunto }));
}
