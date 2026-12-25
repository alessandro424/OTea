// Radar de competidores: comparar hasta tres empresas (#competencia/NIF~NIF) y hacer un estudio de un grupo (#competencia/~estudio).
// Las cuentas están en web/rival.js, los gráficos en web/graficos.js y las descargas en web/informe.js.
(() => {
  const R = window.RIVAL, G = window.GRAF, I = window.INFORME, T = R.T, { $, e, num, pct, din, ctos, con, enl } = T;
  const volver = '<p><a href="#competencia">Todos los competidores</a></p>', botones = '<button class="b p" data-des="pdf">Descargar PDF</button><button class="b" data-des="xls">Descargar Excel</button>', rutas = K => "#competencia/" + (K.length > 1 ? K : [...K, ""]).map(encodeURIComponent).join("~");
  let actual = null, est = { q: "", s: "", z: "", n: "15" }, sel = "";
  const lista = L => L.length ? L.map(x => `<li><button data-mete="${e(x[0])}"><strong style="font-weight:600">${e(x[1])}</strong><span>${ctos(x[2])}</span><span class="meta" style="margin:0">${e(x[0])}${R.CCAA[x[8]] ? " · " + R.CCAA[x[8]] : ""}</span></button></li>`).join("") : '<li class="vac" style="padding:14px 4px">Ninguna empresa con esas palabras. Prueba con menos o con su NIF.</li>';
  // De a ocho en ocho, para no pedir cien fichas a la vez.
  async function todas(K, avance = () => { }) { const L = []; let i = 0, n = 0; await Promise.all(Array.from({ length: 8 }, async () => { while (i < K.length) { const j = i++; L[j] = await T.ficha(K[j]).catch(() => null); avance(++n); } })); return L.filter(Boolean); }

  // ---------- comparar ----------
  function sugiere(F) {
    const K = new Set(F.map(f => f.k)), L = [], mete = (k, n, p) => { if (!K.has(k) && T.nif(k)) { K.add(k); L.push([k, n, p]); } };
    for (const f of F) for (const x of R.duelos(f.C, f.P, f.G).slice(0, 5)) mete(x.k, x.n, "compite con " + f.n); for (const x of T.sigue()) mete(x.k, x.n, "la sigues"); return L.slice(0, 8);
  }
  const anade = F => F.length > 2 ? "" : `<div class="rv-q cm-q nop"><label>${F.length ? "Añadir otra empresa" : "Empieza por una empresa"}<input id="cm-q" type="search" autocomplete="off" placeholder="Nombre o NIF. También puede ser la tuya"></label><ul class="rk" id="cm-r" hidden></ul></div>${(S => S.length ? `<div class="sug nop"><p class="sec peq">Sugerencias</p><div class="bot">${S.map(([k, n, p]) => `<button class="b ch" data-mete="${e(k)}" title="${e(p)}">${e(n)}</button>`).join("")}</div></div>` : "")(sugiere(F))}`;
  const cruzada = (M, F, k, met) => G.grupos(M.slice(0, 8).map(m => ({ k: k(m.k), v: m.v.map(v => ({ n: v ? v[met] : 0, t: v && v.n ? `${v.imp >= 100 ? din(v.imp) + " · " : ""}${ctos(v.n)}` : "–" })) })), F.map(f => f.n));
  async function compara(K, vivo) {
    const F0 = (await todas(K)).slice(0, 3), F = F0.map(f => T.corta(f)); if (!vivo()) return; await T.organismos(); if (!vivo()) return; const N = F.map(f => f.n); actual = { t: "compara", d: F };
    const quien = `<ul class="cm-l">${F.map((f, i) => `<li><i class="c${i + 1}"></i><a href="${enl(f.k)}">${e(f.n)}</a><button class="lnk" data-saca="${e(f.k)}" aria-label="Quitar ${e(f.n)}">Quitar</button></li>`).join("")}</ul>`;
    let h = `${volver}<div class="rv-c"><div><h2 id="rv-h" tabindex="-1">Comparar empresas</h2><p class="sec" style="margin-top:6px">Hasta tres, con las mismas fechas y las mismas cuentas.</p></div>${F.length > 1 ? `<div class="bot nop">${botones}</div>` : ""}</div><p class="mal peq" id="rv-e" role="alert"></p>${F.length ? quien : ""}${anade(F)}`;
    if (F.length > 1) {
      const V = I.evolucion(F), X = R.cruces(F), C = R.comunes(F), ley = G.leyenda(N), P = X.reduce((a, x) => { a[x.a]++; return a; }, F.map(() => 0));
      h += `${T.controlP()}<section class="bl"><h3>Cara a cara</h3>${ley}${G.medidas(I.medidas(F), N)}</section>
       ${V.E.length > 1 ? `<section class="bl"><h3>Dinero ganado en el tiempo</h3>${ley}${G.lineas(V.E, V.S, { ...(innerWidth < 760 ? { W: 560, H: 340 } : {}), val: din, titulo: "Dinero ganado por cada empresa en cada periodo", tip: i => `${V.nom[i][0].toUpperCase() + V.nom[i].slice(1)}. ${V.S.map(s => `${s.n}: ${din(s.v[i])}`).join(". ")}` })}${F[0].r.sueltos ? `<p class="sec peq">${T.sueltosP(F[0].r)}</p>` : ""}<details><summary>Ver en tabla</summary><div class="cal-w"><table><thead><tr><th>Periodo</th>${N.map(n => `<th class="n">${e(n)}</th>`).join("")}</tr></thead><tbody>${V.nom.map((n, i) => `<tr><td>${n}</td>${V.S.map(s => `<td class="n">${din(s.v[i])}</td>`).join("")}</tr>`).reverse().join("")}</tbody></table></div></details></section>` : ""}
       <div class="rv-2"><section class="bl"><h3>En qué sectores ganan</h3>${ley}${cruzada(I.conSect(F), F, T.sect, "imp")}</section><section class="bl"><h3>En qué comunidades ganan</h3>${ley}${cruzada(I.conZonas(F), F, x => x, "imp")}</section></div>
       <section class="bl"><h3>Clientes en común</h3>${C.length ? `<p class="sec">${con(C.length, "organismo ha comprado", "organismos han comprado")} a más de una.</p>${ley}${cruzada(C, F, x => x, "imp")}${C.length > 8 ? `<p class="sec peq">Se ven los 8 con más dinero. En el Excel están todos.</p>` : ""}` : `<p class="sec">Ningún organismo ha comprado a más de una en este periodo.</p>`}</section>
       <section class="bl"><h3>Contratos que se han quitado</h3>${X.length ? `<p class="sec">${N.map((n, i) => `${e(n)} ha ganado ${con(P[i], "contrato que tenía", "contratos que tenían")} ${F.length > 2 ? "las otras" : "la otra"}`).join(". ")}.</p><table class="stack rv-t"><thead><tr><th>Fecha</th><th>Contrato</th><th>Lo tenía</th><th>Lo ganó</th></tr></thead><tbody>${X.slice(0, 20).map(({ de, a, x }) => `<tr><td data-e="Fecha">${T.api().fch(x.f)}</td><td>${T.ext(x.u, e(x.t))}<div class="meta">${e(x.o)}</div></td><td data-e="Lo tenía">${e(N[de])}</td><td data-e="Lo ganó"><strong style="font-weight:600">${e(N[a])}</strong></td></tr>`).join("")}</tbody></table>` : `<p class="sec">No hemos visto ningún contrato que haya pasado de una a otra en este periodo.</p>`}</section>
       <section class="bl"><h3>Quiénes son</h3><div class="cal-w" tabindex="0" role="region" aria-label="Datos de cada empresa"><table class="qui"><thead><tr><th></th>${N.map(n => `<th scope="col">${e(n)}</th>`).join("")}</tr></thead><tbody>${I.quienes(F).map(([t, v]) => `<tr><th scope="row">${t}</th>${v.map(x => `<td>${e(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></section>`;
    }
    $("rv").innerHTML = h;
  }

  // ---------- estudio ----------
  const mias = () => T.api().empresas().filter(x => x.c.length && !/^ute\b/i.test(x.n)).map(x => T.halla(x.k)?.[0]).filter(Boolean);
  function controles() {
    const D = [...new Set(T.idx().e.map(x => x[7]))].filter(Boolean).map(k => [k, T.divi(k)]).sort((a, b) => a[1].localeCompare(b[1], "es")), op = (k, t, O) => `<label>${t}<select data-est="${k}">${O.map(([v, n]) => `<option value="${e(v)}"${est[k] === v ? " selected" : ""}>${e(n)}</option>`).join("")}</select></label>`, s = T.sigue().length;
    return `<div class="fil est nop">${op("q", "Qué empresas", [["mias", "Las que ganan en mis actividades"], ["filtro", "Las de un sector y una comunidad"], ...(s ? [["sigo", `Las que sigo (${s})`]] : [])])}${est.q === "filtro" ? op("s", "Sector", [["", "Todos"], ...D]) + op("z", "Comunidad", [["", "Toda España"], ...Object.values(R.CCAA).sort((a, b) => a.localeCompare(b, "es")).map(z => [z, z])]) : ""}${est.q === "sigo" ? "" : op("n", "Cuántas", [["10", "Las 10 primeras"], ["15", "Las 15 primeras"], ["25", "Las 25 primeras"]])}</div>${T.controlP()}`;
  }
  async function haz(avance) {
    const f = est.q === "filtro", z = f && est.z ? Object.keys(R.CCAA).find(k => R.CCAA[k] === est.z) : "", c = f ? { s: est.s, z: est.z } : {};
    const K = est.q === "sigo" ? T.sigue().map(x => x.k) : f ? R.candidatas(T.idx().e, { s: est.s, z }) : [...new Set(mias())].slice(0, 60), B = await todas(K, n => avance(n, K.length));
    const F = B.map(x => T.corta(x, c)).filter(x => x.V.length).sort((a, b) => b.r.total - a.r.total || b.r.k - a.r.k).slice(0, est.q === "sigo" ? 12 : +est.n); await T.organismos();
    const tit = est.q === "sigo" ? "Las empresas que sigues" : f ? `${est.s ? T.divi(est.s) : "Todos los sectores"} · ${est.z || "Toda España"}` : "Las que ganan en tus actividades";
    const nota = f ? `Las cifras cuentan solo los contratos ${est.s ? "de este sector" : ""}${est.s && est.z ? " y " : ""}${est.z ? "de esta comunidad" : ""}${est.s || est.z ? "" : "publicados"}. Entran empresas ${est.s ? "que tienen este sector como el principal" : "de cualquier sector"}, así que puede faltar alguna que trabaje aquí de forma secundaria.` : est.q === "mias" ? "Son las empresas con contratos recientes parecidos a los que buscas. Las cifras cuentan todos sus contratos, también los de otras actividades." : "Las cifras cuentan todos los contratos de cada empresa.";
    return I.estudio(F, tit, nota);
  }
  function cuerpo(E) {
    const { F } = E, hoy = T.hoy(), Z = E.Z.slice(0, 12), m = F[0]?.r.total || 1;
    if (!F.length) return `<p class="vac">Ninguna empresa con contratos en este periodo. Prueba con unas fechas más amplias o con otro sector.</p>`;
    return `<div class="kp k3"><div><span>Empresas</span><b>${num(F.length)}</b></div><div><span>Dinero ganado entre todas</span><b>${din(E.suma)}</b></div><div><span>Contratos que terminan en 12 meses</span><b>${num(E.X.length)}</b></div></div>
     <ul class="cla">${E.S.map(s => `<li>${e(s)}</li>`).join("")}</ul><p class="sec peq" style="max-width:84ch;margin-top:14px">${e(E.nota)}</p>
     <div class="rv-2"><section class="bl"><h3>Quién gana más</h3><ul class="bra rkg">${F.map(f => `<li><span><a href="${enl(f.k)}">${e(f.n)}</a></span><i><b style="width:${f.r.total / m * 100}%"></b></i><small>${din(f.r.total)} · ${E.suma ? Math.round(f.r.total / E.suma * 100) : 0} % · ${ctos(f.r.k)}${f.r.antes && f.r.antes.n >= 3 && f.r.antes.imp > 0 ? ` · ${T.mas(f.r.total / f.r.antes.imp - 1)} frente al periodo anterior` : ""}</small></li>`).join("")}</ul></section>
     <div><section class="bl"><h3>Quién gana más contratos y quién rebaja más</h3><p class="sec peq">Cuanto mayor es el punto, más dinero ha ganado. Pulsa uno para abrir su ficha.</p>${T.nube(F, true) || '<p class="sec">Hacen falta al menos cinco empresas con rebajas publicadas.</p>'}</section>
     <section class="bl"><h3>Contratos que terminan cada mes</h3>${E.X.length ? G.columnas(G.proximos(E.X, hoy).map(x => ({ t: x.t, v: x.n, tip: `${x.t} ${x.y}: terminan ${ctos(x.n)}${x.imp >= 100 ? ", " + din(x.imp) : ""}` })), { val: v => Number.isInteger(v) ? num(v) : "", titulo: "Contratos de estas empresas que terminan cada mes" }) : '<p class="sec">Ninguno en los próximos 12 meses.</p>'}</section>
     ${F.some(f => f.P.length + f.G.length) ? `<section class="bl"><h3>Quién quita contratos y quién los pierde</h3>${G.duelo([...F].filter(f => f.P.length + f.G.length).sort((a, b) => b.G.length + b.P.length - a.G.length - a.P.length).slice(0, 8).map(f => ({ n: f.n, h: enl(f.k), p: f.P.length, g: f.G.length })), "Ha perdido", "Ha quitado")}</section>` : ""}</div></div>
     ${Z.length > 1 ? `<section class="bl"><h3>Dónde gana cada una</h3><p class="sec peq">Contratos ganados en cada comunidad. Más color, más contratos.</p>${G.calor(Z.map(z => I.corto[z.k] || z.k), F.map((f, i) => ({ k: f.n, h: enl(f.k), v: Z.map(z => z.v[i].n), t: Z.map(z => num(z.v[i].n)) })), "Contratos de cada empresa en cada comunidad")}</section>` : ""}
     <section class="bl"><h3>Lo que termina antes</h3>${E.X.length ? `<table class="stack rv-t"><thead><tr><th>Termina</th><th>Contrato</th><th>Lo tiene</th><th class="n">Precio</th></tr></thead><tbody>${E.X.slice(0, 15).map(x => `<tr><td data-e="Termina">${T.api().fch(x.fin)}</td><td>${T.ext(x.u, e(x.t))}<div class="meta">${e(x.o)}</div></td><td data-e="Lo tiene"><a href="${enl(x.de.k)}">${e(x.de.n)}</a></td><td class="n" data-e="Precio">${x.marca === 1 ? "Acuerdo marco" : x.marca === 2 ? "Importe dudoso" : T.precio(x)}</td></tr>`).join("")}</tbody></table>${E.X.length > 15 ? `<p class="sec peq">Los 15 primeros de ${num(E.X.length)}. En el Excel están todos.</p>` : ""}` : `<p class="sec">Ninguno, según la duración publicada.</p>`}</section>
     <section class="bl"><h3>Quién les compra más</h3><table class="stack rv-t cli"><thead><tr><th>Organismo</th><th>A quién compra más</th><th class="n">Empresas</th><th class="n">Dinero</th></tr></thead><tbody>${E.O.slice(0, 12).map(o => { const i = o.v.reduce((m, v, j) => v.imp > o.v[m].imp ? j : m, 0); return `<tr><td>${e(o.k)}</td><td data-e="A quién compra más">${e(F[i].n)}</td><td class="n" data-e="Empresas">${num(o.v.filter(v => v.n).length)}</td><td class="n" data-e="Dinero">${o.imp >= 100 ? din(o.imp) : "–"}</td></tr>`; }).join("")}</tbody></table></section>`;
  }
  let vez = 0;
  async function estudio(vivo) {
    if (!est.q) { const x = T.sectorEx(); est.q = x.s || x.z ? "filtro" : mias().length ? "mias" : "filtro"; if (x.s) est.s = x.s; if (x.z) est.z = R.CCAA[x.z] || ""; }
    const v = ++vez; actual = null; $("rv").innerHTML = `${volver}<div class="rv-c"><div><h2 id="rv-h" tabindex="-1">Estudio de competidores</h2><p class="sec" style="margin-top:6px;max-width:78ch">Elige un grupo de empresas y unas fechas. Verás quién gana, a qué precio, dónde y qué contratos terminan pronto.</p></div><div class="bot nop" id="es-b" hidden>${botones}</div></div><p class="mal peq" id="rv-e" role="alert"></p>${controles()}<div id="es-c"><p class="sec" style="margin-top:24px" role="status" id="es-p">Reuniendo los contratos…</p></div>`;
    const E = await haz((n, t) => { if (v === vez && $("es-p")) $("es-p").textContent = `Reuniendo los contratos: ${n} de ${t} empresas…`; }); if (!vivo() || v !== vez || !$("es-c")) return;
    actual = { t: "estudio", d: E }; $("es-c").innerHTML = cuerpo(E); $("es-b").hidden = !E.F.length;
  }

  const oye = () => {
    const c = $("rv"); let s;
    c.addEventListener("click", v => {
      const b = v.target.closest("button"); if (!b) return; const d = b.dataset, K = sel.split("~").filter(Boolean);
      if (d.mete && !K.includes(d.mete)) location.hash = rutas([...K, d.mete].slice(0, 3)); else if (d.saca) location.hash = rutas(K.filter(k => k !== d.saca)); else if (d.des && actual) T.descarga(b, async () => I[`${actual.t}_${d.des}`](actual.d));
    });
    c.addEventListener("input", v => {
      if (v.target.id === "cm-q") { clearTimeout(s); s = setTimeout(() => { const L = T.encuentra(v.target.value), U = $("cm-r"); if (!U) return; U.hidden = !L; U.innerHTML = L ? lista(L) : ""; }, 160); }
      else if (v.target.dataset.est) { const k = v.target.dataset.est; est[k] = v.target.value; const y = scrollY; estudio(() => sel.startsWith("~estudio")).then(() => scrollTo({ top: y })); c.querySelector(`[data-est="${k}"]`)?.focus({ preventScroll: true }); }
    });
  };
  let oido = false;
  window.COMPARA = { async pinta(k, vivo) { if (!oido) { oido = true; oye(); } const nueva = k !== sel; sel = k; if (k === "~estudio") await estudio(vivo); else await compara(k.split("~").filter(Boolean).slice(0, 3), vivo); if (nueva && vivo()) { scrollTo({ top: 0 }); $("rv-h")?.focus({ preventScroll: true }); } } };
})();
