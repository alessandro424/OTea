// Búsqueda con IA en Oportunidades: escribes o pegas lo que buscas y la IA lo convierte en filtros; los contratos salen de los datos ya cargados y la IA lee los primeros.
// La primera parte son reglas sin pantalla (se prueban en pruebas/oferta.js); la segunda pinta.
(() => {
  const plano = s => " " + String(s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim() + " ";
  const VAC = new Set("para con los las del una uno por que servicio servicios suministro suministros contrato contratos publico publicos publica publicas".split(" "));
  // Raíz sencilla: quita la última o las dos últimas letras para que valgan plurales y femeninos.
  const raices = p => { const W = plano(p).trim().split(" ").filter(w => w.length > 2), U = W.filter(w => !VAC.has(w)); return (U.length ? U : W).map(w => w.length > 6 ? w.slice(0, -2) : w.length > 4 ? w.slice(0, -1) : w); };
  const sale = (t, R) => R.length > 0 && R.every(w => t.includes(" " + w));
  const cerrada = (l, r) => l.est !== "Anuncio previo" && r.dias != null && r.dias < 0;
  // P son pares [licitación, puntuación]. Devuelve lo que coincide, de más a menos, y cuántas quedan fuera por no publicar el importe.
  function filtra(f, P, M) {
    const si = f.palabras.map(raices), no = (f.excluye || []).map(raices), X = []; let sinImp = 0;
    for (const [l, r] of P) {
      if (cerrada(l, r) || f.zonas.length && !f.zonas.includes(l.ccaa) || f.dias && l.est !== "Anuncio previo" && r.dias != null && r.dias < f.dias) continue;
      if ((f.min || f.max) && l.imp != null && (l.imp < f.min || f.max && l.imp > f.max)) continue;
      const t = plano(l.t); if (no.some(w => sale(t, w))) continue;
      const x = plano([l.t, (l.lotes || []).join(" "), l.desc].join(" ")), p = si.some(w => sale(t, w)) ? 1 : si.some(w => sale(x, w)) ? .6 : 0, E = f.lineas.length ? M.encaje(l, f.lineas) : {}, e = Math.max(0, ...Object.values(E).map(y => y.v)), rel = Math.min(1, Math.max(p, e) + (p && e >= .5 ? .1 : 0));
      if (rel < .5) continue; if ((f.min || f.max) && l.imp == null) { sinImp++; continue; } X.push({ l, r, rel });
    }
    return { X: ordena(X, f.orden), sinImp };
  }
  const nota = x => x.rel * 60 + x.r.pt * .4, lim = x => x.l.est === "Anuncio previo" || !x.l.lim ? "9" : x.l.lim, V = { si: 0, duda: 1, no: 3 };
  // «ia» son las opiniones por licitación: manda la opinión solo cuando se ordena por encaje.
  const ordena = (X, o, ia = {}) => X.slice().sort((a, b) => o === "valor" ? (b.l.imp || 0) * b.rel - (a.l.imp || 0) * a.rel || nota(b) - nota(a) : o === "plazo" ? lim(a).localeCompare(lim(b)) || nota(b) - nota(a) : (V[ia[a.l.id]?.v] ?? 2) - (V[ia[b.l.id]?.v] ?? 2) || nota(b) - nota(a));
  const PURO = { raices, filtra, ordena };
  if (typeof module !== "undefined") { module.exports = PURO; return; }

  /* ---------- pantalla ---------- */
  const N = window.NUBE, $ = i => document.getElementById(i); let A, ia = false, z, va = "", er = "", Q = null, tope = 15, turno = 0;
  const e = s => A.esc(s), VER = { si: ["si", "Buena opción"], duda: ["condiciones", "Encaja en parte"], no: ["no", "No parece para ti"] };
  const datos = f => [f.min || f.max ? `Importe: ${f.min && f.max ? `de ${A.eur(f.min)} a ${A.eur(f.max)}` : f.max ? `hasta ${A.eur(f.max)}` : `desde ${A.eur(f.min)}`}` : "", f.zonas.length ? `Dónde: ${f.zonas.join(", ")}` : "", f.dias ? `Con ${f.dias} días o más para ofertar` : "", f.palabras.length ? `Palabras: ${f.palabras.join(", ")}` : "", f.excluye.length ? `Sin: ${f.excluye.join(", ")}` : ""].filter(Boolean);
  const linea = x => { const { l, r } = x, o = Q.ia[l.id], v = o && VER[o.v], s = A.segui()[A.clave(l)];
    return `<li><a class="fila" href="#radar/${encodeURIComponent(l.id)}"><span class="pt ${r.ver}" title="Puntos de encaje">${r.pt}</span><span><strong>${e(l.t)}</strong><span class="meta" style="display:block">${e(l.o || "")}${l.ccaa ? " · " + e(l.ccaa) : ""}${s && s.estado ? ` <span class="et on">${e(s.estado)}</span>` : ""}</span>${v ? `<span class="bio"><span class="et ${v[0]}">${v[1]}</span> ${e(o.por)}</span>` : ""}</span><span class="d"><b>${l.imp == null ? "Sin importe" : e(A.eur(l.imp))}</b><span class="${r.dias != null && r.dias < 7 && l.est !== "Anuncio previo" ? "mal" : "sec"}">${e(A.plazo(l, r))}</span></span></a>${o && o.d ? window.ENCAJE.html(o.d) : Q.lee && Q.lee[l.id] ? `<p class="enc sec peq">${e(Q.lee[l.id])}</p>` : ""}</li>`; };
  // Los tres que mejor encajan y todavía no se han leído a fondo.
  const pend = () => Q ? ordena(Q.X, "encaje", Q.ia).filter(x => (o => o && o.v !== "no" && !o.d && !(Q.lee || {})[x.l.id])(Q.ia[x.l.id])).slice(0, 3).map(x => x.l) : [];
  async function estudia() { const T = turno, q = Q, L = pend(); if (!L.length) return; va = "estudia"; q.lee = { ...q.lee, ...Object.fromEntries(L.map(l => [l.id, "Leyendo el pliego… Tarda uno o dos minutos."])) }; pinta();
    await window.ENCAJE.lee(L, (l, d, m) => { if (d) { q.ia[l.id] = { ...q.ia[l.id], d }; delete q.lee[l.id]; } else q.lee[l.id] = m; if (T === turno) pinta(); });
    // Lo leído se guarda con la selección, sin perder lo que ya hubiera de otros contratos.
    const X = Object.fromEntries(window.PLIEGO.todas().map(x => [x.id, x])); for (const l of L) if (q.ia[l.id].d) X[l.id] = q.ia[l.id]; const items = Object.values(X).slice(-60); window.PLIEGO.anota(items); A.db().doc("config/seleccion").set({ fecha: new Date().toISOString().slice(0, 10), items }).catch(() => { }); if (T === turno) { va = ""; pinta(); } }
  function pinta() {
    if (!z) return; z.hidden = !ia; z.parentNode.classList.toggle("conia", ia && !!Q); if (!ia) return; const act = document.activeElement, k = z.contains(act) && act.id, t = $("bi-q") ? $("bi-q").value : "", O = Q ? ordena(Q.X, Q.ord, Q.ia) : [];
    const pos = k === "bi-q" ? [act.selectionStart, act.selectionEnd] : null;
    z.innerHTML = `<form id="bi-f"><label for="bi-q">Cuéntale a la IA qué contratos buscas</label><textarea id="bi-q" rows="3" maxlength="6000" placeholder="Limpiamos colegios y oficinas en Madrid. Podemos con contratos de 50.000 a 300.000 € y queremos los de más importe."></textarea><p class="sec peq">También puedes pegar un catálogo, un presupuesto o la descripción de tu empresa. Lo lee la IA de DeepSeek: no pongas datos personales.</p>
      <div class="bot"><button class="b p" id="bi-b"${va ? " disabled" : ""}>${va === "busca" ? "Buscando…" : "Buscar con IA"}</button><button type="button" class="b" id="bi-m"${va ? " disabled" : ""}>${va === "mejores" ? "Eligiendo…" : "Las mejores para mi empresa"}</button></div></form><p class="mal peq" role="alert">${e(er)}</p>`
      + (Q ? `<div class="bir"><div class="cabh2"><h3 tabindex="-1" id="bi-h">${e(Q.t)}</h3><button type="button" class="lnk" id="bi-x">Volver a la lista completa</button></div>${Q.f ? `<p class="sec peq">${datos(Q.f).map(e).join(" · ")}</p>` : ""}
      <div class="bin"><p class="sec peq" role="status">${O.length === 1 ? "1 contrato" : `${O.length.toLocaleString("es-ES")} contratos`}. ${va === "lee" ? "La IA está leyendo los primeros…" : Q.err ? e(Q.err) : Q.leidos ? `La IA ha leído ${Q.leidos === 1 ? "1 anuncio" : `${Q.leidos} anuncios`} y puede equivocarse.` : ""}${Q.sinImp ? ` ${Q.sinImp === 1 ? "Otro no publica" : `Otros ${Q.sinImp} no publican`} el importe.` : ""}</p>${O.length > 1 ? `<label>Orden<select id="bi-o">${[["encaje", "Mejor encaje"], ["valor", "Mayor importe"], ["plazo", "Cierre más cercano"]].map(([v, n]) => `<option value="${v}"${v === Q.ord ? " selected" : ""}>${n}</option>`).join("")}</select></label>` : ""}</div>${!va && pend().length ? `<div class="bot"><button type="button" class="b" id="bi-e">${pend().length === 1 ? "Leer el pliego del mejor" : `Leer los pliegos de los ${pend().length} mejores`}</button></div>` : ""}
      ${O.length ? `<ul class="lista">${O.slice(0, tope).map(linea).join("")}</ul>${O.length > tope ? `<button type="button" class="lnk" id="bi-n">Mostrar 15 más</button>` : ""}` : `<p class="vac">Ningún contrato abierto coincide. Prueba con otro importe, más zonas o palabras más generales.</p>`}</div>` : "");
    $("bi-q").value = t; if (k && $(k)) { $(k).focus({ preventScroll: true }); if (pos) $(k).setSelectionRange(...pos); }
  }
  // La IA lee los veinte primeros y dice cuáles convienen y por qué.
  async function lee(texto, mia) { const T = turno, L = ordena(Q.X, Q.ord).slice(0, 20).map(x => x.l.id); if (!L.length) { va = ""; pinta(); return []; } va = "lee"; pinta(); let items = []; try { items = (await N.ia("elige", { ids: L, busca: texto })).items.map(x => (o => o && o.d ? { ...x, d: o.d } : x)(window.PLIEGO.opina(x.id))); if (T !== turno) return []; Q.ia = Object.fromEntries(items.map(x => [x.id, x])); Q.leidos = items.length; if (mia) { window.PLIEGO.anota(items); A.db().doc("config/seleccion").set({ fecha: new Date().toISOString().slice(0, 10), items }).catch(() => { }); } } catch (x) { if (T === turno) Q.err = x.message; } if (T === turno) { va = ""; pinta(); } return items; }
  const muestra = () => { pinta(); const h = $("bi-h"); if (h) h.focus({ preventScroll: true }); };
  async function busca() { const q = $("bi-q").value.trim(); if (q.length < 4) { er = "Escribe qué contratos buscas."; pinta(); $("bi-q").focus(); return; } const T = ++turno; va = "busca"; er = ""; pinta();
    try { const f = await N.ia("busca", { q }); if (T !== turno) return; const { X, sinImp } = filtra(f, A.R(), A.M); tope = 15; Q = { t: f.entendido || "Esto es lo que hemos encontrado", f, X, sinImp, ord: f.orden, ia: {} }; muestra(); await lee(q); } catch (x) { if (T === turno) { er = x.message; va = ""; pinta(); } } }
  async function mejores() { const T = ++turno, X = [...A.R()].filter(([l, r]) => r.ver !== "gris" && !cerrada(l, r) && !(A.segui()[A.clave(l)] || {}).estado).map(([l, r]) => ({ l, r, rel: 1 })).sort((a, b) => b.r.pt - a.r.pt).slice(0, 20); er = "";
    if (!X.length) { er = "Ahora mismo ningún contrato sin decidir encaja con tu perfil. Amplíalo en «Perfil y puntuación» o busca con tus palabras."; pinta(); return; } va = "mejores"; tope = 15; Q = { t: "Las mejores para tu empresa", X, ord: "encaje", ia: {} }; muestra(); if (T === turno) { await lee("", true); A.refresca(); } }
  window.BUSCA = { ...PURO, pinta,
    et: l => { const o = window.PLIEGO.opina && window.PLIEGO.opina(l.id); return o && o.v === "si" ? ` <span class="et si">IA: buena opción</span>` : ""; }, por: l => { const o = window.PLIEGO.opina && window.PLIEGO.opina(l.id); return o && o.v !== "no" ? `<p class="por">Según la IA: ${e(o.por)}</p>` : ""; },
    monta(api) { A = api; z = document.createElement("section"); z.id = "bia"; z.className = "bia"; z.hidden = true; z.setAttribute("aria-label", "Buscar con IA"); document.querySelector("#v-radar .izq").prepend(z);
      z.addEventListener("submit", v => { v.preventDefault(); busca(); }); z.addEventListener("change", v => { if (v.target.id === "bi-o") { Q.ord = v.target.value; pinta(); } });
      z.addEventListener("click", v => { const i = v.target.id; if (i === "bi-m") mejores(); else if (i === "bi-e") estudia(); else if (i === "bi-n") { tope += 15; pinta(); } else if (i === "bi-x") { turno++; va = ""; Q = null; pinta(); $("bi-q").focus({ preventScroll: true }); } });
      N.iaActiva().then(async x => { ia = x; pinta(); if (x) { await window.PLIEGO.arranca(); A.refresca(); const h = $("h-dn"); if (h && !$("h-bi")) h.insertAdjacentHTML("afterend", `<p style="padding-bottom:10px"><a id="h-bi" href="#radar">Buscar con IA</a></p>`); } }); } };
})();
