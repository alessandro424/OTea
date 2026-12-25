// Resumen público para la portada y las páginas por sector: cuántos contratos hay abiertos de cada actividad y dónde,
// con unos pocos ejemplos. Sale de anuncios públicos. Uso: node web/portada.js [carpeta de datos] [carpeta de salida]
const fs = require("fs"), path = require("path");
const M = require("../app/motor.js"); require("./sectores.js");
const SECTORES = {
  "obras-y-mantenimiento": "Obras y mantenimiento", "limpieza-y-medio-ambiente": "Limpieza y medio ambiente", "salud": "Salud", "educacion-y-servicios-sociales": "Educación y servicios sociales",
  "alimentacion-y-hosteleria": "Alimentación y hostelería", "transporte-y-vehiculos": "Transporte y vehículos", "ingenieria-y-consultoria": "Ingeniería y consultoría", "tecnologia": "Tecnología",
  "comunicacion-cultura-y-deporte": "Comunicación, cultura y deporte", "seguridad-y-emergencias": "Seguridad y emergencias", "suministros": "Suministros", "seguros-finanzas-e-inmuebles": "Seguros, finanzas e inmuebles"
};
const LIN = Object.keys(M.LINEAS).filter(k => M.LINEAS[k].g !== "Otros"), med = a => a.length ? a.sort((x, y) => x - y)[a.length >> 1] : null, suma = (o, k) => { if (k) o[k] = (o[k] || 0) + 1; };
// Algunos organismos publican en mayúsculas.
const legible = s => { s = s.replace(/\s+/g, " ").trim(); const L = s.replace(/[^\p{L}]/gu, ""); if (L.length && L.replace(/[^\p{Lu}]/gu, "").length / L.length > .7) s = s.toLowerCase(); return s.replace(/^\P{L}*\p{Ll}/u, x => x.toUpperCase()); };
const corta = (s, n) => { s = legible(s); return s.length > n ? s.slice(0, n).replace(/[\s,;:.(-]+\S*$/, "") + "…" : s; };

const clase = l => { const e = M.encaje(l, LIN), k = LIN.reduce((a, b) => (e[b]?.v || 0) > (e[a]?.v || 0) ? b : a); return (e[k]?.v || 0) >= .6 ? [k, e[k].v] : null; };
function resume(D, fecha) {
  const hoy = new Date(fecha + "T12:00:00"), act = Object.fromEntries(LIN.map(k => [k, { X: [] }])); let n = 0;
  for (const l of D) {
    if (!l.lim || l.lim < fecha) continue; n++;
    const c = clase(l); if (c) act[c[0]].X.push([l, c[1]]);
  }
  const mide = X => { const z = {}, o = {}; for (const [l] of X) { suma(z, l.ccaa); suma(o, l.o); }
    return { n: X.length, med: med(X.map(([l]) => l.imp).filter(x => x > 0)), dias: med(X.map(([l]) => M.dias(l.lim, hoy))), z }; };
  // Ejemplos con título propio, importe y al menos una semana por delante, de comunidades distintas si se puede.
  const ejemplos = X => { const S = [], C = new Set(), V = X.filter(([l]) => l.imp >= 15000 && l.ccaa && l.t.length > 25 && M.dias(l.lim, hoy) >= 7).sort((a, b) => b[1] - a[1] || Math.abs(Math.log(a[0].imp / 150000)) - Math.abs(Math.log(b[0].imp / 150000)));
    for (const v of [0, 1]) for (const [l] of V) if (S.length < 6 && !S.includes(l) && (v || !C.has(l.ccaa))) { S.push(l); C.add(l.ccaa); }
    return S.map(l => ({ t: corta(l.t, 110), o: corta(l.o, 70), z: l.ccaa, i: Math.round(l.imp), l: l.lim })); };
  const sec = {};
  for (const [s, g] of Object.entries(SECTORES)) { const X = LIN.filter(k => M.LINEAS[k].g === g).flatMap(k => act[k].X); if (!LIN.some(k => M.LINEAS[k].g === g)) throw new Error("Falta el sector " + g);
    const p = {}; for (const [l] of X) if (/simplificado/i.test(l.proc || "")) p.s = (p.s || 0) + 1; sec[s] = { ...mide(X), simp: p.s || 0, lotes: X.filter(([l]) => (l.nl || (l.lotes || []).length) > 1).length }; }
  const z = {}; for (const l of D) if (l.lim && l.lim >= fecha) suma(z, l.ccaa);
  return { fecha, n, z, sec, act: Object.fromEntries(LIN.map(k => [k, { ...mide(act[k].X), ej: ejemplos(act[k].X) }])) };
}
// Resumen de cada comunidad para sus páginas. Solo se usa al construir la web.
function zonas(D, fecha, nombres) {
  const hoy = new Date(fecha + "T12:00:00"), slug = Object.fromEntries(Object.entries(SECTORES).map(([s, g]) => [g, s])), R = {};
  const V = D.filter(l => l.lim && l.lim >= fecha), enlace = u => /^https:\/\/[^\s"<>]+$/.test(u || "") ? u : null;
  const imp = X => med(X.map(l => l.imp).filter(x => x > 0));
  for (const z of nombres) {
    const X = V.filter(l => l.ccaa === z), sec = {}, org = {}; 
    for (const l of X) { const c = clase(l); l._s = c ? slug[M.LINEAS[c[0]].g] : null; if (l._s) (sec[l._s] ||= []).push(l);
      const n = legible(l.o || ""), k = n.normalize("NFD").replace(/[^\p{L}\d]/gu, "").toLowerCase(); if (k) (org[k] ||= [n, 0])[1]++; }
    // Contratos recientes con importe y una semana por delante: uno por organismo y repartidos entre sectores.
    const C = X.filter(l => l._s && l.imp >= 15000 && l.t.length > 25 && M.dias(l.lim, hoy) >= 7 && enlace(l.url || l.ted)).sort((a, b) => (b.pub || "").localeCompare(a.pub || "") || (a.id > b.id ? 1 : -1)), ej = [], O = new Set();
    for (let v = 1; v <= 4 && ej.length < 10; v++) for (const l of C) if (ej.length < 10 && !O.has(l.o) && ej.filter(x => x._s === l._s).length < v) { ej.push(l); O.add(l.o); }
    R[z] = { n: X.length, med: imp(X), dias: med(X.map(l => M.dias(l.lim, hoy))), semana: X.filter(l => M.dias(l.lim, hoy) <= 7).length, orgs: Object.keys(org).length,
      sec: Object.fromEntries(Object.entries(sec).map(([s, Y]) => [s, [Y.length, imp(Y)]])), org: Object.values(org).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 6),
      ej: ej.sort((a, b) => a.lim.localeCompare(b.lim)).map(l => ({ t: corta(l.t, 130), o: corta(l.o, 80), i: Math.round(l.imp), l: l.lim, s: l._s, u: enlace(l.url || l.ted) })) };
    for (const l of X) delete l._s;
  }
  return { fecha, n: V.length, med: imp(V), z: R };
}
module.exports = { resume, zonas, SECTORES };
if (require.main === module) {
  const dir = process.argv[2] || path.join(__dirname, "salida"), J = f => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")), D = J("licitaciones.json"), F = J("meta.json")[0].fecha, r = resume(D, F), fuera = process.argv[3] || __dirname;
  if (!(r.n > 100)) throw new Error("Solo hay " + r.n + " abiertas: no se cambia nada");
  fs.mkdirSync(fuera, { recursive: true }); fs.writeFileSync(path.join(fuera, "portada.json"), JSON.stringify(r)); fs.writeFileSync(path.join(fuera, "zonas.json"), JSON.stringify(zonas(D, F, Object.keys(require("./territorios.js").T)))); console.log(r.n, "abiertas,", Object.values(r.act).reduce((a, x) => a + x.n, 0), "con actividad");
}
