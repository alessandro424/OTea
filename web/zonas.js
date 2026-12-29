// Resumen de cada comunidad para sus páginas (territorios.js): cifras, provincias, organismos y tres listas de contratos abiertos.
// Lo usa portada.js al preparar los datos del día. Solo hace falta para construir la web.
const M = require("../app/motor.js");
// Provincias de cada comunidad; en los archipiélagos, islas. Cada fuente las escribe a su manera: «Valencia/València», «CiudadReal».
const PROV = {
  "Andalucía": ["Almería", "Cádiz", "Córdoba", "Granada", "Huelva", "Jaén", "Málaga", "Sevilla"], "Aragón": ["Huesca", "Teruel", "Zaragoza"], "Canarias": ["El Hierro", "Fuerteventura", "Gran Canaria", "La Gomera", "La Palma", "Lanzarote", "Tenerife"],
  "Castilla y León": ["Ávila", "Burgos", "León", "Palencia", "Salamanca", "Segovia", "Soria", "Valladolid", "Zamora"], "Castilla-La Mancha": ["Albacete", "Ciudad Real", "Cuenca", "Guadalajara", "Toledo"], "Cataluña": ["Barcelona", "Girona", "Lleida", "Tarragona"],
  "Comunitat Valenciana": ["Alicante", "Castellón", "Valencia"], "Extremadura": ["Badajoz", "Cáceres"], "Galicia": ["A Coruña", "Lugo", "Ourense", "Pontevedra"], "Illes Balears": ["Ibiza y Formentera", "Mallorca", "Menorca"], "País Vasco": ["Álava", "Bizkaia", "Gipuzkoa"]
};
const llano = s => s.normalize("NFD").replace(/[^\p{L}\d]/gu, "").toLowerCase(), OTRO = { eivissayformentera: "Ibiza y Formentera", araba: "Álava", vizcaya: "Bizkaia", guipuzcoa: "Gipuzkoa", lacoruna: "A Coruña", gerona: "Girona", lerida: "Lleida", orense: "Ourense" };
const provincia = (z, p) => { const P = PROV[z] || []; for (const x of (p || "").split("/")) { const k = llano(x), n = P.find(y => llano(y) === k) || OTRO[k]; if (P.includes(n)) return n; } return null; };
const VAGO = /^contrato de \p{L}+ \(contr\b|^lote \S*\d|enajenaci[oó]n|alienaci[oó]|subasta|aprovechamientos? de (madera|past)|concesi[oó]n demanial/iu;
const med = a => a.length ? a.sort((x, y) => x - y)[a.length >> 1] : null;

// h: lo que comparte con portada.js { SECTORES, clase, legible, corta }
function zonas(D, fecha, nombres, { SECTORES, clase, legible, corta }) {
  const hoy = new Date(fecha + "T12:00:00"), slug = Object.fromEntries(Object.entries(SECTORES).map(([s, g]) => [g, s])), R = {}, queda = l => M.dias(l.lim, hoy), semana = new Date(Date.parse(fecha) - 7 * 864e5).toISOString().slice(0, 10);
  const V = D.filter(l => l.lim && l.lim >= fecha), enlace = u => /^https:\/\/[^\s"<>]+$/.test(u || "") ? u : null, simple = l => /simplificado/i.test(l.proc || "");
  const imp = X => med(X.map(l => l.imp).filter(x => x > 0));
  for (const z of nombres) {
    const X = V.filter(l => l.ccaa === z), sec = {}, org = {}, prov = {}, S = new Map();
    for (const l of X) {
      const c = clase(l), s = c && slug[M.LINEAS[c[0]].g]; if (s) { if (c[1] >= .7) S.set(l, s); (sec[s] ||= []).push(l); }
      const n = legible(l.o || ""), k = llano(n); if (k) (org[k] ||= [n, 0])[1]++;
      const p = provincia(z, l.prov); if (p) prov[p] = (prov[p] || 0) + 1;
    }
    // Tres listas que no repiten contrato. En cada una, uno por organismo y repartidos entre sectores. Fuera los de sector dudoso, las ventas de bienes y los títulos que no dicen qué se compra.
    const claro = l => l.imp > 0 && l.t.length > 25 && !VAGO.test(l.t) && enlace(l.url || l.ted), C = X.filter(l => S.has(l) && claro(l)).sort((a, b) => (b.pub || "").localeCompare(a.pub || "") || (a.id > b.id ? 1 : -1)), ya = new Set();
    const ficha = l => ({ t: corta(l.t, 130), o: corta(l.o, 80), i: Math.round(l.imp), l: l.lim, s: S.get(l), u: enlace(l.url || l.ted), ...(simple(l) ? { p: 1 } : {}) }), orden = (a, b) => a.lim.localeCompare(b.lim) || (a.id > b.id ? 1 : -1);
    const elige = (Y, max) => {
      const E = [], O = new Set(), n = {};
      for (let v = 1; v <= 4; v++) for (const l of Y) { const t = llano(l.t).slice(0, 60), s = S.get(l); if (E.length >= max || O.has(l.o) || ya.has(t) || (n[s] || 0) >= v) continue; E.push(l); O.add(l.o); ya.add(t); n[s] = (n[s] || 0) + 1; }
      return E.sort(orden).map(ficha);
    };
    // Si hay muy pocos (Ceuta y Melilla), una sola lista con todos.
    const pocos = X.length < 40, ej = pocos ? X.filter(l => claro(l) && queda(l) >= 2).sort(orden).map(ficha) : elige(C.filter(l => l.imp >= 15000 && queda(l) >= 7), 10), pronto = pocos ? [] : elige(C.filter(l => l.imp >= 15000 && queda(l) >= 3 && queda(l) <= 10), 8), peq = pocos ? [] : elige(C.filter(l => l.imp >= 3000 && l.imp < 60000 && queda(l) >= 5).sort((a, b) => simple(b) - simple(a)), 8);
    const P = Object.entries(prov).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    R[z] = { n: X.length, med: imp(X), dias: med(X.map(queda)), semana: X.filter(l => queda(l) <= 7).length, orgs: Object.keys(org).length,
      nuevas: X.filter(l => l.pub > semana).length, simp: X.filter(simple).length, menos: X.filter(l => l.imp > 0 && l.imp < 60000).length,
      sec: Object.fromEntries(Object.entries(sec).map(([s, Y]) => [s, [Y.length, imp(Y)]])), org: Object.values(org).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 8),
      // El reparto por provincias solo se da si la dicen al menos la mitad de los anuncios.
      ...(P.length > 1 && P.reduce((a, x) => a + x[1], 0) >= X.length / 2 ? { prov: P } : {}), ej, pronto, peq };
  }
  return { fecha, n: V.length, med: imp(V), z: R };
}
module.exports = { zonas, provincia };
