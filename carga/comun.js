// Pasos que comparten build.js (versión de Irontec) y amplio.js (web pública).
const fs = require("fs"), s = x => (x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""), pal = t => new Set(s(t).split(/[^a-z0-9]+/).filter(w => w.length > 3));
const NUTS = { ES11: "Galicia", ES12: "Asturias", ES13: "Cantabria", ES21: "País Vasco", ES22: "Navarra", ES23: "La Rioja", ES24: "Aragón", ES30: "Madrid", ES41: "Castilla y León", ES42: "Castilla-La Mancha", ES43: "Extremadura", ES51: "Cataluña", ES52: "Comunitat Valenciana", ES53: "Illes Balears", ES61: "Andalucía", ES62: "Murcia", ES63: "Ceuta", ES64: "Melilla", ES70: "Canarias" };
// Quita los anuncios previos cuya licitación ya ha salido.
function une(c) {
  const N = {}; for (const m of c) if (m.est === "Abierta") { m._p = pal(m.t); for (const k of new Set([m.nif, s(m.o).slice(0, 22)])) if (k) (N[k] ??= []).push(m); }
  const r = c.filter(l => { if (l.est !== "Anuncio previo") return true; const a = pal(l.t), d = [...(N[l.nif] || []), ...(N[s(l.o).slice(0, 22)] || [])].find(m => { let n = 0; a.forEach(w => m._p.has(w) && n++); const x = Math.min(a.size, m._p.size); return x >= 3 && n / x >= .8; }); if (d) (d.ids ??= []).push(l.id); return !d; });
  c.forEach(l => delete l._p); return r;
}
const limpia = (c, T) => c.forEach(l => { l.desc = (l.desc || "").slice(0, T.desc); l.crit = (l.crit || []).slice(0, T.crit); l.lotes = (l.lotes || []).slice(0, T.lotes); if (T.lote) l.lotes = l.lotes.map(x => x.slice(0, T.lote)); for (const k in l) if (l[k] == null || l[k] === "" || Array.isArray(l[k]) && !l[k].length) delete l[k]; });
// Primera vez que se ve cada licitación, para marcar las nuevas.
function marcaNuevas(c, VF, HOY) {
  const ini = !fs.existsSync(VF), V = ini ? {} : JSON.parse(fs.readFileSync(VF, "utf8")); let nuevas = 0;
  c.forEach(l => { const ks = [l.id, ...(l.ids || [])], k = ks.find(x => x in V), a = k === undefined ? (ini || l.pub && (new Date(HOY) - new Date(l.pub.slice(0, 10))) / 864e5 > 15 ? "" : HOY) : V[k]; ks.forEach(x => V[x] ??= a); if (a) { l.alta = a; if (a === HOY) nuevas++; } });
  if (!process.env.RADAR_ENSAYO) fs.writeFileSync(VF, JSON.stringify(V)); return nuevas;
}
const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sept", "oct", "nov", "dic"], fch = x => { if (!x) return "sin fecha"; const [a, b, d] = x.slice(0, 10).split("-"); return +d + " " + MES[b - 1] + " " + a; };
function meta(c, E, HOY, HORA, nuevas, entero) {
  const n = {}, m = x => (x || 0).toLocaleString("es-ES", { useGrouping: "always" }); c.forEach(x => n[x.src] = (n[x.src] || 0) + 1); const viejo = k => E.fuentes[k] && E.fuentes[k] < HOY ? ` No respondió en la última carga: datos del ${fch(E.fuentes[k])}.` : "";
  return { fecha: HOY, hora: HORA, nuevas, fuentes: [
    ["PLACSP", `${m(n.PLACSP)} anuncios vivos de la Plataforma de Contratación del Sector Público, de todos los sectores.${entero ? "" : " Todavía se están completando los anteriores al 21 de diciembre."}${viejo("placsp")}`],
    ["TED", `${m(n.TED)} anuncios españoles más del diario oficial europeo, de contratos sobre el umbral europeo.${viejo("ted")}`],
    ["Contratación pública de Euskadi", `${m(n.Euskadi)} licitaciones abiertas más, de cualquier importe.${viejo("eus")}`],
    ["Licit", `${m(n.Licit)} anuncios más de tecnología, y parte del histórico de adjudicaciones.${viejo("lic")}`]] };
}
module.exports = { une, limpia, marcaNuevas, meta, NUTS };
