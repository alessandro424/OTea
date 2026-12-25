// Prepara lo que se sube a la web pública: anuncios de todos los sectores, quién gana y qué contratos terminan.
// Uso: node carga/amplio.js <salida>   (en datos/, después de «norm.py amplio»). Nada de aquí sale de los contratos de una empresa concreta.
const fs = require("fs"), path = require("path"), out = process.argv[2], J = (f, si) => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : si;
const M = require("../app/motor.js"), { une, limpia, marcaNuevas, meta, NUTS } = require("./comun.js"), HOY = process.env.RADAR_HOY, dia = n => { const d = new Date(HOY + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
fs.mkdirSync(out, { recursive: true });

const L = une(J("cand_amplio.json")); limpia(L, { desc: 360, crit: 10, lotes: 8, lote: 110 });
for (const l of L) { delete l.act; if (l.pad) l.pad = l.pad.slice(0, 1); if (l.solv) l.solv = l.solv.slice(0, 3).map(x => x.slice(0, 180)); if (l.t.length > 260) l.t = l.t.slice(0, 257).trim() + "…"; }
const nuevas = marcaNuevas(L, "vistas_amplio.json", HOY);

// Adjudicaciones oficiales de todos los sectores (carga/placsp.py) y, para tecnología, las que ya se habían buscado en Licit.
const G = ["643", "1044"].flatMap(f => Object.entries(J(`amplio_${f}.json`, {}).gana || {}).map(([id, x]) => ({ id: "G" + id, ...x })));
const suma = (f, n, u) => { const d = new Date(f + "T12:00:00Z"); if (u === "ANN") d.setUTCMonth(d.getUTCMonth() + Math.round(n * 12)); else if (u === "MON") d.setUTCMonth(d.getUTCMonth() + Math.round(n)); else if (u === "DAY") d.setUTCDate(d.getUTCDate() + n); else return null; return d.toISOString().slice(0, 10); };
const corta = (s, n) => (s || "").replace(/\s+/g, " ").trim().slice(0, n), media = a => a.reduce((x, y) => x + y, 0) / a.length, med = a => a.sort((x, y) => x - y)[a.length >> 1];
for (const g of G) {
  const T = g.adj.reduce((a, x) => a + (x[1] || 0), 0); g.f = (g.adj[0][2] || g.act).slice(0, 10); if (g.f > HOY || g.f < "2020") g.f = g.act;
  g.tot = T || null; g.of = g.adj.map(x => x[3]).filter(n => n > 0 && n < 500); g.uno = g.adj.length === 1;
  g.baja = g.uno && T && g.imp && T <= g.imp && T > g.imp * .2 ? (1 - T / g.imp) * 100 : null; g.fin = g.dur && g.dur[0] > 0 && g.dur[0] < 400 ? suma(g.f, ...g.dur) : null;
}
// Competencia: contratos con el código CPV más parecido que tenga al menos ocho ejemplos. Un grupo sirve a muchos anuncios.
const P = {}; for (const g of G) for (const n of [5, 4, 3]) { const c = (g.cpv[0] || "").slice(0, n); if (c.length === n) (P[c] ??= []).push(g); }
const hechos = {}, grupo = c => hechos[c] ??= (() => { const X = P[c], w = {}, of = X.flatMap(g => g.of.length ? [media(g.of)] : []), ba = X.map(g => g.baja).filter(b => b != null); for (const g of X) for (const a of new Set(g.adj.map(a => a[0]))) w[a] = (w[a] || 0) + 1;
  return { ids: [], n: X.length, lic: of.length >= 5 ? Math.round(media(of) * 10) / 10 : null, baja: ba.length >= 5 ? Math.round(med(ba) * 10) / 10 : null, top: Object.entries(w).filter(x => x[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 6), org: 1 }; })();
const viejo = J("intel.json", {}), C = [], NIF = {}; for (const g of G) if (g.nif) (NIF[g.nif] ??= []).push(g);
for (const l of L) {
  const v = [l.id, ...(l.ids || [])].map(i => viejo[i]).find(Boolean), c = (l.cpv || [])[0] || "", k = [5, 4, 3].map(n => c.slice(0, n)).find(x => x.length > 2 && P[x] && P[x].length >= 8);
  // Contratos anteriores del mismo organismo con un código de la misma familia.
  const prev = (l.nif && NIF[l.nif] || []).filter(g => g.cpv.some(x => x.slice(0, 3) === c.slice(0, 3))).sort((a, b) => b.f.localeCompare(a.f)).slice(0, 6).map(g => [corta(g.t, 140), g.adj[0][0], g.uno ? g.tot : null, g.imp, g.f, g.of[0] || null, g.url, g.cpv[0]]);
  if (v && !v.ko && v.lic != null) C.push({ id: l.id, n: v.n, lic: v.lic, baja: v.baja, top: v.top, org: 1, prev: (v.prev || []).slice(0, 10).concat(prev) });
  else if (prev.length && k) { const { ids, ...x } = grupo(k); C.push({ id: l.id, ...x, prev }); }
  else if (prev.length) C.push({ id: l.id, n: 0, lic: null, baja: null, org: 1, prev });
  else if (k) grupo(k).ids.push(l.id);
}
C.push(...Object.values(hechos).filter(x => x.ids.length));

// Renovaciones: contratos adjudicados que terminan en los próximos 13 meses. El resto de lo reciente solo sirve para ver quién gana.
const cc = g => NUTS[(g.nuts || "").slice(0, 4)] || null, V = G.filter(g => g.adj.length < 6).map(g => ({ id: g.id, t: corta(g.t, 170), o: corta(g.o, 110), nif: g.nif || undefined, ccaa: cc(g), cpv: g.cpv.slice(0, 2), adj: g.adj.slice(0, 2).map(a => corta(a[0], 70)).join(" y ") + (g.adj.length > 2 ? ` y ${g.adj.length - 2} más` : ""), imp: g.tot || (g.uno ? g.imp : null), ini: g.f, fin: g.fin, lic: g.of.length ? Math.round(media(g.of)) : null, url: g.url }));
const vence = V.filter(x => x.fin && x.fin >= HOY && x.fin <= dia(395) && x.fin > x.ini && M.dias(x.fin, M.fecha(x.ini)) >= 90), ya = new Set(vence.map(x => x.id));
const gana = V.filter(x => !ya.has(x.id)).sort((a, b) => b.ini.localeCompare(a.ini)).slice(0, 5000).map(({ fin, ...x }) => ({ ...x, g: 1 }));
const tec = (J("venc.json", { mer: [] }).mer || []).map(({ base, ver, en, est, k, mio, ...x }) => x);
const R = [...tec, ...vence, ...gana]; for (const x of R) for (const k in x) if (x[k] == null) delete x[k];

// Para el radar de competidores: lo adjudicado que ya hemos leído, una ficha comprimida por empresa y un índice que dice dónde está cada una.
// Completa el histórico de carga/historico.py, que se renueva de vez en cuando. Se busca por NIF y, si el anuncio no lo trajo, por nombre.
const EMP = new Map(), fija = s => "~" + s.slice(80), corto = u => (u || "").startsWith("https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=") ? fija(u) : u, juridica = s => { s = String(s || "").toUpperCase().replace(/[\s.-]/g, ""); return /^([A-HJNP-SUVW]\d{7}[0-9A-J]|[A-Z]{2}[A-Z0-9]{7,13})$/.test(s) ? s : null; };
for (const g of G) for (const a of g.adj) { const c = juridica(a[4]) || M.nomE(a[0]).replace(/ /g, ""); if (!c || a[4] && !juridica(a[4])) continue; const e = EMP.get(c) || EMP.set(c, []).get(c); if (e.length < 400) e.push([g.f, g.act, corta(g.t, 160), corta(g.o, 110), g.cpv[0] || "", (g.nuts || "").slice(0, 5), a[1] || null, g.uno ? g.imp || null : null, a[3] > 0 && a[3] < 500 ? a[3] : null, a[5] || null, a[6] || null, g.fin && g.fin > g.f ? g.fin : null, corto(g.url), corta(a[0], 90), g.adj.length, (g.actas || []).map(x => [x[0], x[1].replace(/^.*DocumentIdParam=/, "~")])]); }
fs.mkdirSync(path.join(out, "rivales"), { recursive: true });
const trozos = [], dondeE = {}; let posE = 0; for (const [c, L] of EMP) { const b = require("node:zlib").gzipSync(JSON.stringify(L.sort((x, y) => y[0].localeCompare(x[0])))); dondeE[c] = [posE, b.length, L.length]; trozos.push(b); posE += b.length; }
fs.writeFileSync(path.join(out, "rivales/dia.bin"), Buffer.concat(trozos)); fs.writeFileSync(path.join(out, "rivales/dia.json"), JSON.stringify({ hasta: HOY, n: G.length, e: dondeE }));

const w = (f, x) => fs.writeFileSync(path.join(out, f), JSON.stringify(x));
w("licitaciones.json", L); w("competencia.json", C); w("vencimientos.json", R); w("meta.json", [meta(L, J("estado.json"), HOY, process.env.RADAR_HORA, nuevas, J("amplio_643.json", {}).fin && J("amplio_1044.json", {}).fin)]);
console.log(JSON.stringify({ licitaciones: L.length, nuevas, competencia: C.length, renovaciones: tec.length + vence.length, adjudicados: gana.length, empresas: EMP.size }));
