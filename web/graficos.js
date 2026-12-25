// Gráficos del radar de competidores que no estaban en la ficha: mapa, reparto de rebajas, vencimientos, cara a cara y comparaciones.
// Devuelven texto SVG o HTML. Todo elemento con dato lleva su cartel en data-tip y su cifra escrita.
(() => {
  const e = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]), n1 = n => Math.round(n * 10) / 10;
  const escala = (m, veces = 3) => { m = Math.max(m, 1); const paso = [1, 2, 2.5, 5, 10].map(k => k * 10 ** Math.floor(Math.log10(m / veces || 1))).find(k => m / k <= veces + 1) || m; return { paso, techo: Math.ceil(m / paso) * paso }; };
  const rejilla = (W, y, { paso, techo }, val, x0) => { const L = []; for (let v = 0; v <= techo + 1e-6; v += paso) L.push(`<line x1="${x0}" x2="${W}" y1="${n1(y(v))}" y2="${n1(y(v))}" class="gl"/><text x="${x0 - 6}" y="${n1(y(v)) + 4}" text-anchor="end">${e(val(v))}</text>`); return L.join(""); };
  // D: [{t: etiqueta, v: valor, tip, par: periodo sin terminar}]
  function columnas(D, { val = String, titulo = "", W = 640, H = 220 } = {}) {
    const b = 26, E = escala(Math.max(...D.map(d => d.v))), y = v => H - b - v / E.techo * (H - b - 14), an = (W - 64) / Math.max(D.length, 1), gr = Math.min(28, an * .62), salto = Math.ceil(D.length / 13);
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${e(titulo)}">${rejilla(W, y, E, val, 60)}${D.map((d, i) => { const x = 62 + an * i + (an - gr) / 2, h = Math.max(d.v > 0 ? 2 : 0, H - b - y(d.v)), q = Math.min(4, h); return `<g data-tip="${e(d.tip)}" tabindex="0"><rect x="${n1(62 + an * i)}" y="0" width="${n1(an)}" height="${H - b}" fill="transparent"/>${h ? `<path class="co1${d.par ? " par" : ""}" d="M${n1(x)} ${H - b}v${n1(-(h - q))}q0 ${-n1(q)} ${n1(q)} ${-n1(q)}h${n1(gr - 2 * q)}q${n1(q)} 0 ${n1(q)} ${n1(q)}v${n1(h - q)}z"/>` : ""}${i % salto ? "" : `<text x="${n1(62 + an * (i + .5))}" y="${H - 8}" text-anchor="middle">${e(d.t)}</text>`}</g>`; }).join("")}</svg>`;
  }
  // Z: {comunidad: {n, tip}}
  function mapa(MAPA, Z, titulo) {
    const m = Math.max(...Object.values(Z).map(z => z.n), 1);
    return `<svg class="mpa" viewBox="0 0 880 780" role="group" aria-label="${e(titulo)}">${Object.entries(MAPA).map(([k, c]) => { const z = Z[k], p = z ? Math.round(16 + 84 * Math.sqrt(z.n / m)) : 0, f = z ? `color-mix(in oklab,var(--s1) ${p}%,var(--sup))` : "var(--gri)"; return `<g data-tip="${e(z ? z.tip : k + ": ningún contrato")}"${z ? ' tabindex="0"' : ""}>${c.c ? `<circle cx="${c.x}" cy="${c.y}" r="15" style="fill:${f}"/>` : `<path d="${c.d}" style="fill:${f}"/>`}${z ? `<text x="${c.x}" y="${c.y + 9}" text-anchor="middle" style="fill:${p > 66 ? "var(--verink)" : "var(--ink)"}">${z.n.toLocaleString("es-ES")}</text>` : ""}</g>`; }).join("")}</svg>`;
  }
  // Varias empresas en el tiempo. S: [{n, v: [números]}]; E: etiquetas del eje; tip(i) el cartel de cada momento.
  function lineas(E, S, { val, tip, titulo, W = 960, H = 300 }) {
    const b = 28, x0 = 74, K = escala(Math.max(...S.flatMap(s => s.v))), y = v => H - b - v / K.techo * (H - b - 14), x = i => x0 + 16 + (W - x0 - 32) * (E.length > 1 ? i / (E.length - 1) : .5), an = (W - x0) / Math.max(E.length, 1), salto = Math.ceil(E.length / (W / 68));
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${e(titulo)}">${rejilla(W, y, K, val, x0)}${E.map((t, i) => i % salto ? "" : `<text x="${n1(x(i))}" y="${H - 6}" text-anchor="middle">${e(t)}</text>`).join("")}${S.map((s, j) => `<polyline class="ln c${j + 1}" points="${s.v.map((v, i) => n1(x(i)) + "," + n1(y(v))).join(" ")}"/>${s.v.map((v, i) => `<circle class="pt c${j + 1}" cx="${n1(x(i))}" cy="${n1(y(v))}" r="4.5"/>`).join("")}`).join("")}${E.map((_, i) => `<g class="cz" data-tip="${e(tip(i))}" tabindex="0"><line x1="${n1(x(i))}" x2="${n1(x(i))}" y1="8" y2="${H - b}"/><rect x="${n1(x(i) - an / 2)}" y="0" width="${n1(an)}" height="${H - b}" fill="transparent"/></g>`).join("")}</svg>`;
  }
  // Barras por empresa dentro de cada fila. F: [{k, v: [{n: valor, t: texto}]}]
  const grupos = (F, N) => { const m = Math.max(...F.flatMap(f => f.v.map(v => v.n)), 1); return `<ul class="grp">${F.map(f => `<li><span>${e(f.k)}</span><div>${f.v.map((v, i) => `<p data-tip="${e(`${N[i]}: ${v.t}`)}"><i><b class="c${i + 1}" style="width:${v.n > 0 ? Math.max(.6, v.n / m * 100) : 0}%"></b></i><small>${e(v.t)}</small></p>`).join("")}</div></li>`).join("")}</ul>`; };
  // Un cuadro por medida, con una barra por empresa. L: [{t: título, m: nota, v: [{n, t}]}]
  const medidas = (L, N) => `<div class="mds">${L.map(d => { const m = Math.max(...d.v.map(v => v.n || 0), 1e-9); return `<section><h4>${e(d.t)}</h4>${d.v.map((v, i) => `<p data-tip="${e(`${N[i]}: ${v.t}`)}"><b>${e(v.t)}</b><i><u class="c${i + 1}" style="width:${v.n > 0 ? Math.max(1, v.n / m * 100) : 0}%"></u></i></p>`).join("")}${d.m ? `<small>${e(d.m)}</small>` : ""}</section>`; }).join("")}</div>`;
  // Cara a cara con cada rival: a la izquierda lo perdido y a la derecha lo quitado. L: [{n, h: enlace, p, g}]
  const duelo = (L, A = "Ha perdido contra ella", B = "Le ha quitado") => { const m = Math.max(...L.flatMap(x => [x.p, x.g]), 1), b = (n, c) => `<i class="${c}"><b style="width:${n / m * 100}%"></b></i>`; return `<div class="due"><p class="dc"><span></span><span>${A}</span><span>${B}</span></p>${L.map(x => `<p data-tip="${e(`${x.n}: ${B.toLowerCase()} ${x.g}, ${A.toLowerCase()} ${x.p}`)}"><a href="${e(x.h)}">${e(x.n)}</a><span class="iz"><small>${x.p || ""}</small>${b(x.p, "c2")}</span><span>${b(x.g, "c1")}<small>${x.g || ""}</small></span></p>`).join("")}</div>`; };
  // Tabla de calor. C: columnas; F: [{k, h: enlace, v: [números], t: [textos]}]
  const calor = (C, F, titulo) => { const m = Math.max(...F.flatMap(f => f.v), 1); return `<div class="cal-w" tabindex="0" role="region" aria-label="${e(titulo)}"><table class="cal-c"><thead><tr><th></th>${C.map(c => `<th scope="col">${e(c)}</th>`).join("")}</tr></thead><tbody>${F.map(f => `<tr><th scope="row"><a href="${e(f.h)}">${e(f.k)}</a></th>${f.v.map((v, i) => { const p = v > 0 ? Math.round(12 + 88 * Math.sqrt(v / m)) : 0; return `<td data-tip="${e(`${f.k} en ${C[i]}: ${v > 0 ? f.t[i] : "nada"}`)}" style="--p:${p}%${p > 66 ? ";color:var(--verink)" : ""}">${v > 0 ? e(f.t[i].replace(" mil €", " m")) : ""}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div>`; };
  const leyenda = N => `<p class="ley3">${N.map((n, i) => `<span><i class="c${i + 1}"></i>${e(n)}</span>`).join("")}</p>`;
  // Cuántas veces rebaja cuánto, de cinco en cinco puntos.
  const TRAMOS = ["0–5 %", "5–10 %", "10–15 %", "15–20 %", "20–25 %", "25–30 %", "+30 %"], rebajas = B => { const R = TRAMOS.map(() => 0); for (const b of B) R[Math.min(6, Math.floor(b / 5))]++; return R; };
  // Los próximos doce meses, con los contratos que terminan en cada uno.
  const MES = "ene feb mar abr may jun jul ago sep oct nov dic".split(" ");
  function proximos(V, hoy) { const L = []; let y = +hoy.slice(0, 4), m = +hoy.slice(5, 7); for (let i = 0; i < 13; i++) { const k = `${y}-${String(m).padStart(2, "0")}`, X = V.filter(x => x.fin.startsWith(k)); L.push({ k, t: MES[m - 1], y, n: X.length, imp: X.reduce((s, x) => s + (!x.marca && x.imp || 0), 0) }); m === 12 ? (y++, m = 1) : m++; } return L; }
  const G = { columnas, mapa, lineas, grupos, medidas, duelo, calor, leyenda, rebajas, TRAMOS, proximos };
  if (typeof module !== "undefined") module.exports = G; else window.GRAF = G;
})();
