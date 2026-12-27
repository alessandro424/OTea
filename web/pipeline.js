// Pipeline de la web pública: tablero por etapas, ficha de cada oportunidad, tareas, requisitos, documentos de la empresa e IA.
// La primera parte son reglas sin pantalla (se prueban en pruebas/pipeline.js); la segunda pinta y guarda.
(() => {
  const ETAPAS = ["Nuevo", "En estudio", "Preparando oferta", "Presentada", "Ganada", "Perdida", "Descartada"], VIVAS = ETAPAS.slice(0, 4), FIN = ETAPAS.slice(4);
  const VIEJAS = { Vigilar: "Nuevo", Go: "Preparando oferta", "Oferta presentada": "Presentada", "No-go": "Descartada" };
  const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const fecha = s => { const [y, m, d] = String(s).slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d, 12); };
  const mas = (f, n) => { const d = fecha(f); d.setDate(d.getDate() + n); return iso(d); }, entre = (a, b) => Math.round((fecha(b) - fecha(a)) / 864e5);
  // Fines de semana y fiestas nacionales de fecha fija se adelantan al último día laborable; si ya ha pasado, al siguiente.
  const FIESTA = new Set("01-01 01-06 05-01 08-15 10-12 11-01 12-06 12-08 12-25".split(" ")), labora = f => fecha(f).getDay() % 6 !== 0 && !FIESTA.has(f.slice(5));
  const habil = (f, hoy) => { let a = f, b = f; while (!labora(a)) a = mas(a, -1); if (a >= hoy) return a; while (!labora(b)) b = mas(b, 1); return b; };
  const clave = () => Math.random().toString(36).slice(2, 9), igual = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
  // Tareas de cada etapa. El número es la parte del plazo que se deja pasar: 0,5 es la mitad del tiempo que queda.
  const PLAN = {
    "En estudio": [["Leer los pliegos", .1], ["Comprobar solvencia y certificados", .2], ["Decidir si vais solos o con otra empresa", .3], ["Enviar dudas al organismo", .35]],
    "Preparando oferta": [["Calcular equipo, horas y costes", .45], ["Aprobar el precio", .65], ["Terminar la memoria técnica", .8], ["Reunir la documentación administrativa", .85], ["Firmar y presentar la oferta", 1]]
  };
  function plan(etapa, s, hoy) {
    if (s.tipo === "venc") return etapa === "En estudio" ? [{ t: "Contactar con el organismo", f: habil(mas(hoy, 3), hoy) }, { t: "Averiguar cuándo saldrá la nueva licitación", f: habil(mas(hoy, 14), hoy) }] : etapa === "Presentada" ? [{ t: "Mirar si ya hay adjudicación", f: habil(mas(hoy, 14), hoy) }] : [];
    if (etapa === "Presentada") return [{ t: "Mirar si ya hay adjudicación", f: habil(mas(hoy, 14), hoy) }];
    const P = PLAN[etapa] || [], lim = s.lim && String(s.lim).slice(0, 10), n = lim ? entre(hoy, lim) : null;
    return P.map(([t, p], i) => { if (n == null) return { t, f: habil(mas(hoy, (i + 1) * 3), hoy) }; if (n < 0) return { t, f: "" };
      // La oferta se firma el día antes: el último día fallan los portales.
      const f = mas(hoy, p === 1 ? Math.max(0, n - 1) : Math.max(Math.min(n, 1), Math.floor(n * p))), h = habil(f, hoy); return { t, f: h > lim ? lim : h }; });
  }
  const pendientes = s => (s.tareas || []).filter(t => !t.h), primera = T => T.filter(t => !t.h).sort((a, b) => (a.f || "9").localeCompare(b.f || "9"))[0];
  // Completa cada cambio antes de guardarlo: historial, responsable, tareas de la etapa y próxima acción.
  function parche(antes, p, foto, quien, ahora = new Date()) {
    const a = { ...(foto || {}), ...(antes || {}) }, hoy = iso(ahora), q = { ...p }, de = a.estado || "";
    if (p.estado !== undefined && p.estado !== de) {
      q.hist = [...(a.hist || []), { f: ahora.toISOString(), de, a: p.estado, q: quien || "" }].slice(-80);
      if (p.estado && !a.responsable && quien && p.responsable === undefined) q.responsable = quien;
      if (VIVAS.includes(p.estado)) { const T = p.tareas || a.tareas || [], N = plan(p.estado, a, hoy).filter(x => !T.some(t => igual(t.t, x.t))).map(x => ({ k: clave(), q: q.responsable || a.responsable || "", ...x })); if (N.length || T.length) q.tareas = T.concat(N); }
      if (p.estado === "Nuevo" && !(q.tareas || []).length && p.accion === undefined) { q.accion = a.accion || "Decidir si la estudiáis"; if (!a.fecha) { const f = habil(mas(hoy, 2), hoy), l = a.lim && a.tipo !== "venc" && String(a.lim).slice(0, 10); q.fecha = l && l >= hoy && l < f ? l : f; } }
    }
    if (q.tareas) { const s = primera(q.tareas); q.accion = s ? s.t : ""; q.fecha = s ? s.f || "" : ""; }
    return q;
  }
  const migra = d => d && VIEJAS[d.estado] ? { ...d, estado: VIEJAS[d.estado] } : d;
  const plano = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const VAC = new Set("para como esta este cada tiene debe segun sobre entre desde hasta certificado certificados certificacion documento documentos empresa equivalente norma sistema gestion vigente vigor".split(" "));
  // Busca en la biblioteca el documento que responde a un requisito. Exige el número exacto en las normas (ISO 9001 no vale por ISO 14001).
  function cruza(req, B, lim) {
    const r = plano(req), n = x => (plano(x).match(/\b\d{4,5}\b/g) || []);
    const d = (B || []).find(b => { const N = n(b.n), t = plano(b.n); if (N.length) return N.some(x => n(req).includes(x)); const W = t.split(/[^a-z0-9ñ]+/).filter(w => (w.length > 3 || ["ens", "ute", "rc"].includes(w)) && !VAC.has(w)); return W.length > 0 && W.every(w => new RegExp("\\b" + w).test(r)); });
    return d ? { d, cad: !!(d.cad && d.cad < (lim ? String(lim).slice(0, 10) : iso(new Date()))) } : null;
  }
  // Requisitos a partir del resumen del pliego o, si no lo hay, de lo que dice el anuncio.
  function requisitos(res, anuncio) {
    const F = res ? [["Solvencia", [res.solvencia_economica || (res.facturacion_minima ? "Facturación mínima de " + res.facturacion_minima.toLocaleString("es-ES") + " € al año" : "")]], ["Solvencia", res.solvencia_tecnica], ["Certificado", res.certificados], ["Entregar", res.entregar]] : [["Requisito", anuncio && anuncio.req], ["Solvencia", anuncio && anuncio.solv]];
    return F.flatMap(([c, X]) => (X || []).filter(Boolean).map(t => ({ k: clave(), c, t: String(t).slice(0, 350), e: "" }))).slice(0, 40);
  }
  // Cuántas oportunidades han llegado a cada etapa y qué tal le va a cada persona.
  function balance(S) {
    const llega = e => S.filter(s => { const v = [s.estado, ...(s.hist || []).map(h => h.a)], n = Math.max(...v.map(x => x === "Ganada" || x === "Perdida" ? 3 : VIVAS.indexOf(x))); return n >= VIVAS.indexOf(e); }).length;
    const P = {}; for (const s of S) { const p = P[(s.responsable || "").trim() || "Sin asignar"] ??= { vivas: 0, imp: 0, pres: 0, gan: 0, per: 0, tarde: 0 }; if (VIVAS.includes(s.estado)) { p.vivas++; p.imp += s.imp || 0; p.tarde += pendientes(s).filter(t => t.f && t.f < iso(new Date())).length; } if (s.estado === "Presentada") p.pres++; if (s.estado === "Ganada") p.gan++; if (s.estado === "Perdida") p.per++; }
    return { embudo: VIVAS.map(e => [e, llega(e)]).concat([["Ganada", S.filter(s => s.estado === "Ganada").length]]), gente: Object.entries(P).sort((a, b) => b[1].vivas - a[1].vivas) };
  }
  const PURO = { ETAPAS, VIVAS, FIN, plan, parche, migra, cruza, requisitos, balance, pendientes, iso, mas, entre, habil };
  if (typeof module !== "undefined") { module.exports = PURO; return; }

  /* ---------- pantalla ---------- */
  let A, B = [], F = {}, abierta = null, ia = false, coge = null, aviso = "", arr = null, ido = null; const W = {}, ER = {}, RES = {}, N = window.NUBE;
  const $ = i => document.getElementById(i), hoy = () => iso(new Date());
  const S = () => A.segui(), yo = () => A.yo(), vivo = i => A.alDia([i, S()[i]])[1];
  const guarda = (i, p) => { A.guarda(i, p); pinta(true); };
  const lic = i => A.idx()[i], enlace = i => "#seguimiento/" + encodeURIComponent(i);
  const queda = s => { if (!s.lim) return ["Sin fecha límite", ""]; const n = entre(hoy(), s.lim); if (s.tipo === "venc") return ["Termina el " + A.fch(s.lim), ""]; if (["Presentada", ...FIN].includes(s.estado)) return ["Plazo: " + A.fch(s.lim), ""]; return n < 0 ? ["Plazo terminado", "mal"] : n === 0 ? ["Termina hoy", "mal"] : [`${n === 1 ? "Queda 1 día" : `Quedan ${n} días`}`, n < 7 ? "mal" : ""]; };
  const opE = (e, quita) => ETAPAS.map(o => `<option${o === e ? " selected" : ""}>${o}</option>`).join("") + (quita ? `<option value="">Quitar de tus ofertas</option>` : "");
  const persona = n => (n || "").trim().split(/\s+/).slice(0, 2).map(x => x[0]).join("").toUpperCase();

  // Una tarjeta con datos incompletos no puede dejar en blanco el tablero.
  const tarjeta = (i, s) => { try { return carta(i, { ...s, t: s.t || "Contrato sin título", o: s.o || "" }); } catch (x) { console.error(x); return `<li class="tj"><a href="${A.esc(enlace(i))}">${A.esc(s.t || "Contrato sin título")}</a></li>`; } };
  function carta(i, s) {
    const e = A.esc, [q, m] = queda(s), T = s.tareas || [], h = T.filter(t => t.h).length, p = primera(T), tarde = p && p.f && p.f < hoy(), v = suya(i);
    return `<li class="tj" draggable="true" data-i="${e(i)}"><a href="${e(enlace(i))}" draggable="false">${e(s.t)}</a><p class="meta">${e(s.o)}</p>
      <p class="tjd"><strong>${s.imp == null ? "Sin importe" : e(A.eur(s.imp))}</strong><span class="${m}">${e(q)}</span></p>
      ${VIVAS.includes(s.estado) && (p || s.accion) ? `<p class="tja${tarde ? " mal" : ""}">${e(p ? p.t : s.accion)}${(p ? p.f : s.fecha) ? `, ${e(corta(p ? p.f : s.fecha))}` : ""}</p>` : ""}
      ${T.length && VIVAS.includes(s.estado) ? `<div class="bar" role="img" aria-label="${h} de ${T.length} tareas hechas"><i style="width:${h / T.length * 100}%"></i></div>` : ""}
      ${v ? `<p style="margin-top:8px"><span class="et ${v.v}">${{ si: "IA: presentarse", condiciones: "IA: con condiciones", no: "IA: no presentarse" }[v.v] || ""}</span></p>` : ""}
      ${(t => t ? `<p style="margin-top:8px"><span class="et ${/trabajando/.test(t) ? "si" : ""}">${e(t)}</span></p>` : "")(window.GUIA.linea(i))}
      <div class="tjp">${s.responsable ? `<span class="av" title="${e(s.responsable)}">${e(persona(s.responsable))}</span>` : `<span class="av nadie" role="img" aria-label="Sin asignar" title="Sin asignar"></span>`}<select data-mueve="${e(i)}" data-k="mv${e(i)}" aria-label="Etapa de ${e(s.t.slice(0, 60))}">${opE(s.estado)}</select></div></li>`;
  }
  const corta = f => fecha(f).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
  const propias = () => Object.keys(S()).map(i => [i, vivo(i)]).filter(([, s]) => s.estado && (!$("sg-quien").value || (s.responsable || "").trim() === $("sg-quien").value));
  const mill = n => n >= 1e6 ? (n / 1e6).toLocaleString("es-ES", { maximumFractionDigits: 1 }) + " M€" : A.eur(n);
  function tablero() {
    const E = propias(), C = ETAPAS.slice(0, 6);
    if (!E.length) return `<div class="vac"><p>Todavía no tienes ofertas en marcha. Abre un contrato en Contratos y pulsa «Me interesa»: entrará en la etapa Nuevo.</p><p style="margin-top:16px"><a class="b p" style="text-decoration:none;display:inline-block" href="#radar">Ver contratos</a></p></div>`;
    const orden = (a, b) => (a[1].lim || "9").localeCompare(b[1].lim || "9"), des = E.filter(x => x[1].estado === "Descartada").length;
    return `<p class="sec peq" id="tb-a" role="status">${A.esc(aviso)}</p><div class="tb" tabindex="0" role="region" aria-label="Tablero por etapas">${C.map(e => { const X = E.filter(x => x[1].estado === e).sort(orden), t = X.reduce((a, x) => a + (x[1].imp || 0), 0), fin = FIN.includes(e), V = fin ? X.slice().sort((a, b) => (b[1].act || "").localeCompare(a[1].act || "")).slice(0, 15) : X;
      return `<section class="co" data-col="${e}"><h3>${e} <span class="sec">${X.length}</span></h3><p class="sec peq">${t ? mill(t) : "&nbsp;"}</p><ul>${V.map(x => tarjeta(...x)).join("") || `<li class="hue">${{ Nuevo: "Aquí entra lo que marcas con «Me interesa»", "En estudio": "Lo que estáis valorando", "Preparando oferta": "Decidido: preparando la oferta", Presentada: "A la espera de adjudicación", Ganada: "Contratos ganados", Perdida: "Lo que no salió" }[e]}</li>`}</ul>${X.length > V.length ? `<p class="sec peq">Y ${X.length - V.length} más en Lista</p>` : ""}</section>`; }).join("")}</div>${des ? `<p class="sec peq" style="margin-top:12px">${des === 1 ? "Hay 1 descartada" : `Hay ${des} descartadas`}. Se ven en Lista.</p>` : ""}`;
  }
  function mueve(i, e) { const s = S()[i]; if (!s || (s.estado || "") === e) return; const n = (s.tareas || []).length; A.guarda(i, { estado: e }); const m = (S()[i].tareas || []).length - n; aviso = `«${s.t.length > 60 ? s.t.slice(0, 58).trim() + "…" : s.t}» pasa a ${e || "fuera de tus ofertas"}.${m > 0 ? ` ${m === 1 ? "Hemos añadido 1 tarea" : `Hemos añadido ${m} tareas`} con fecha.` : ""}${["Ganada", "Perdida"].includes(e) ? " Abre su ficha y anota qué ha pasado." : ""}`; pinta(true); }

  /* ficha de una oportunidad */
  const ul = X => `<ul class="li">${X.map(x => `<li>${A.esc(x)}</li>`).join("")}</ul>`, errIA = k => `<p class="mal peq" role="alert">${A.esc(ER[abierta + k] || "")}</p>`, va = k => W[abierta + k];
  function ficha() {
    const i = abierta, s0 = S()[i], e = A.esc; if (!s0 || !s0.estado && !(s0.tareas || []).length) return `<a class="lnk" href="#seguimiento">Volver a Ofertas</a><p class="vac">Esta licitación no está en tus ofertas.</p>`;
    const s = vivo(i), l = lic(i), T = s.tareas || [], R = s.req || [], Q = s.coment || [], [q, m] = queda(s), H = (s.hist || []).slice().reverse(), f = { ...F[i], decision: suya(i) }, u = x => /^https:\/\//.test(x || ""), P = l || s, he = T.filter(t => t.h).length;
    const cerrada = ["Ganada", "Perdida"].includes(s.estado), docs = [["Anuncio", s.url], ["Pliego administrativo", P.pcap], ["Pliego técnico", P.ppt]].filter((x, j, a) => u(x[1]) && a.findIndex(y => y[1] === x[1]) === j);
    const tar = T.slice().sort((a, b) => (a.h ? 1 : 0) - (b.h ? 1 : 0) || (a.f || "9").localeCompare(b.f || "9")), leido = RES[i], pli = !!s.propio || [P.pcap, P.ppt].some(x => /^https?:/.test(x || ""));
    return `<a class="lnk" href="#seguimiento">Volver a Ofertas</a>
    <div class="pf"><div class="pfm">
     <header><h2 tabindex="-1" id="pf-h" data-k="h">${e(s.t)}</h2><p class="sec" style="margin-top:6px">${e(s.o)}${s.ccaa ? " · " + e(s.ccaa) : ""}</p>
      <div class="ets" role="group" aria-label="Etapa">${ETAPAS.map(x => `<button type="button" data-et="${x}" data-k="et${x}" aria-pressed="${s.estado === x}">${x}</button>`).join("")}</div>
      ${m && q === "Plazo terminado" && VIVAS.slice(0, 3).includes(s.estado) ? `<div class="avi" style="margin-top:14px"><span>El plazo terminó el ${e(A.fch(s.lim))}. ¿Presentasteis la oferta?</span><span><button class="lnk" data-et="Presentada">Sí, presentada</button> &nbsp; <button class="lnk" data-et="Descartada">No</button></span></div>` : ""}</header>

     ${s.tipo === "venc" || cerrada ? "" : window.OFERTA.bloque(i)}
     ${cerrada ? `<section class="bl"><h3>Qué habéis aprendido</h3><div class="dos"><label>Motivo principal<select data-c="motivo" data-k="motivo"><option value="">Sin indicar</option>${A.MOTIVOS.map(x => `<option${s.motivo === x ? " selected" : ""}>${x}</option>`).join("")}</select></label><label>Empresa ganadora<input data-c="ganador" data-k="ganador" value="${e(s.ganador || "")}" autocomplete="off"></label><label>Precio ganador, sin IVA<input data-c="pganador" data-k="pganador" type="number" min="0" value="${e(s.pganador || "")}"></label></div></section>` : ""}

     <section class="bl"><div class="cabh2"><h3>Tareas</h3><span class="sec peq">${T.length ? `${he} de ${T.length} hechas` : ""}</span></div>${T.length ? `<div class="bar"><i style="width:${he / T.length * 100}%"></i></div>` : `<p class="sec">Al pasar a «En estudio» o «Preparando oferta» se crean las tareas habituales, con fechas repartidas hasta el cierre.</p>`}
      <ul class="tas">${tar.map(t => `<li class="${t.h ? "ya" : ""}"><label class="ck"><input type="checkbox" data-th="${t.k}" data-k="th${t.k}"${t.h ? " checked" : ""}><span>${e(t.t)}</span></label><input type="text" list="h-gente" data-tq="${t.k}" data-k="tq${t.k}" value="${e(t.q || "")}" placeholder="Sin asignar" aria-label="Quién: ${e(t.t)}"><input type="date" data-tf="${t.k}" data-k="tf${t.k}" value="${e(t.f || "")}" class="${!t.h && t.f && t.f < hoy() ? "mal" : ""}" aria-label="Fecha: ${e(t.t)}"><button class="qui" data-tx="${t.k}" aria-label="Quitar: ${e(t.t)}">×</button></li>`).join("")}</ul>${queIdo("tareas")}
      <form data-f="tarea" class="fila2"><input name="t" data-k="nt" placeholder="Añadir una tarea" aria-label="Añadir una tarea" maxlength="160" required><input name="f" type="date" aria-label="Fecha de la tarea"><button class="b">Añadir</button></form></section>

     ${s.tipo === "venc" ? "" : `<section class="bl"><div class="cabh2"><h3>Requisitos</h3><span class="sec peq">${R.length ? `${R.filter(r => est(r, s) === "si").length} de ${R.length} cubiertos${R.some(r => est(r, s) === "no") ? `, ${R.filter(r => est(r, s) === "no").length} sin cubrir` : ""}` : ""}</span></div>
      ${R.length ? `<ul class="req">${R.map(r => { const x = est(r, s), c = !r.e && cruza(r.t, B, s.lim); return `<li class="${x}"><div><span class="sec peq">${e(r.c)}</span><p>${e(r.t)}</p>${c ? `<p class="peq ${c.cad ? "mal" : "sec"}">${c.cad ? `«${e(c.d.n)}» caduca antes del cierre` : `Cubierto por «${e(c.d.n)}» de vuestros documentos`}</p>` : ""}</div><select data-re="${r.k}" data-k="re${r.k}" aria-label="Estado del requisito"><option value="">${c ? (c.cad ? "Hay que renovarlo" : "Lo tenemos") : "Por ver"}</option><option value="si"${r.e === "si" ? " selected" : ""}>Lo tenemos</option><option value="no"${r.e === "no" ? " selected" : ""}>Nos falta</option></select><button class="qui" data-rx="${r.k}" aria-label="Quitar requisito">×</button></li>`; }).join("")}</ul>` : `<p class="sec">Apunta lo que exige el contrato y marca lo que ya tenéis. Se compara solo con <a href="#documentos">los documentos de tu empresa</a>.</p>`}
      ${queIdo("req")}<form data-f="req" class="fila2"><input name="t" data-k="nr" placeholder="Añadir un requisito" aria-label="Añadir un requisito" maxlength="350" required><button class="b">Añadir</button></form>
      ${!R.length && (l || ia && pli) ? `<div class="bot"><button class="b" data-do="req"${va("req") ? " disabled" : ""}>${va("req") ? "Leyendo…" : ia && pli ? "Sacarlos del pliego con IA" : "Traerlos del anuncio"}</button></div>` : ""}${errIA("req")}</section>`}

     ${ia && s.tipo !== "venc" ? `<section class="bl iab"><div class="cabh2"><h3>¿Os presentáis? Análisis con IA</h3></div>${f.decision ? decision(f.decision, s) : `<p class="sec">Compara el contrato con vuestro perfil, requisitos y documentos, y propone si presentarse, qué falta y qué preguntar.</p>`}<div class="bot"><button class="b${f.decision ? "" : " p"}" data-do="decision"${va("decision") ? " disabled" : ""}>${va("decision") ? "Analizando…" : f.decision ? "Volver a analizar" : "Analizar"}</button></div>${errIA("decision")}</section>
     <section class="bl iab"><h3>Pregunta al pliego</h3>${(f.qs || []).slice(-6).map(x => `<div class="qa"><p><strong>${e(x.p)}</strong></p><p>${e(x.r)}</p>${x.d ? `<p class="sec peq">${e(x.d)}</p>` : ""}</div>`).join("")}${pli ? `<form data-f="pregunta" class="fila2"><input name="t" data-k="nq" placeholder="¿Hay que subrogar personal?" aria-label="Pregunta sobre el pliego" maxlength="400" required><button class="b"${va("pregunta") ? " disabled" : ""}>${va("pregunta") ? "Buscando…" : "Preguntar"}</button></form>` : `<p class="sec">La fuente no da enlace al pliego de este contrato.</p>`}${errIA("pregunta")}</section>` : ""}
     ${s.tipo !== "venc" && cerrada ? window.OFERTA.bloque(i) : ""}

     <section class="bl"><h3>Comentarios del equipo</h3>${Q.map(c => `<div class="qa"><p class="sec peq">${e(c.q || "Sin nombre")}, ${e(A.fch(c.f.slice(0, 10)))}</p><p style="white-space:pre-line">${e(c.t)}</p></div>`).join("")}<form data-f="coment" class="fila2"><input name="t" data-k="nc" placeholder="Escribe un comentario" aria-label="Escribe un comentario" maxlength="1500" required><button class="b">Enviar</button></form></section>
    </div>
    <aside class="pfa"><dl class="dat" style="margin:0;grid-template-columns:minmax(0,1fr)"><div><dt>Presupuesto sin IVA</dt><dd>${s.imp == null ? "No publicado" : e(A.eur(s.imp))}</dd></div><div><dt>${s.tipo === "venc" ? "Fin del contrato" : "Límite para ofertar"}</dt><dd class="${m}">${s.lim ? e(A.fch(s.lim)) : "Sin fecha"}${m || q.startsWith("Quedan") ? `<span class="peq" style="display:block;font-weight:400">${e(q)}</span>` : ""}</dd></div>${s.exp ? `<div><dt>Expediente</dt><dd>${e(s.exp)}</dd></div>` : ""}</dl>
     <label>Responsable<input data-c="responsable" data-k="responsable" list="h-gente" value="${e(s.responsable || "")}" autocomplete="off"></label><label>Nuestro precio, sin IVA<input data-c="precio" data-k="precio" type="number" min="0" value="${e(s.precio || "")}"></label>${s.imp && +s.precio ? `<p class="sec peq">${+s.precio <= s.imp ? `Baja del ${((1 - s.precio / s.imp) * 100).toLocaleString("es-ES", { maximumFractionDigits: 1 })} %` : `<span class="mal">Supera el presupuesto</span>`}</p>` : ""}
     <label>Notas<textarea data-c="notas" data-k="notas">${e(s.notas || "")}</textarea></label>
     <div style="display:grid">${l ? `<a href="#radar/${encodeURIComponent(l.id)}">Ver puntuación y competencia</a>` : ""}${docs.map(([t, x]) => `<a href="${e(x)}" target="_blank" rel="noopener">${t}</a>`).join("")}</div>
     ${window.CRM ? window.CRM.boton(i) : ""}
     <div><h3>Historial</h3><ul class="his">${H.slice(0, 12).map(h => `<li>${h.a ? `Pasa a <strong>${e(h.a)}</strong>` : "Sale de tus ofertas"}<span class="sec peq">${e(A.fch(h.f.slice(0, 10)))}${h.q ? ", " + e(h.q) : ""}</span></li>`).join("") || `<li class="sec">Sin cambios todavía</li>`}</ul></div>
     <button class="lnk" data-et="" style="color:var(--mal)">Quitar de tus ofertas</button></aside></div>`;
  }
  // Si la IA ya leyó este contrato al hacer la lista corta, se aprovecha esa valoración.
  const suya = i => (F[i] || {}).decision || (o => o && o.d)(window.PLIEGO.opina(idL(i)));
  const est = (r, s) => { if (r.e) return r.e; const c = cruza(r.t, B, s.lim); return c ? c.cad ? "no" : "si" : ""; };
  const decision = (d, s) => `<p class="ver ${d.v}"><strong>${{ si: "La IA os presentaría", condiciones: "La IA se presentaría con condiciones", no: "La IA no se presentaría" }[d.v]}</strong></p><p>${A.esc(d.motivo)}</p><div class="lin2">${d.favor.length ? `<div><h4>A favor</h4>${ul(d.favor)}</div>` : ""}${d.contra.length ? `<div><h4>En contra</h4>${ul(d.contra)}</div>` : ""}${d.falta.length ? `<div><h4>Qué os falta</h4>${ul(d.falta)}</div>` : ""}${d.dudas.length ? `<div><h4>Qué preguntar al organismo</h4>${ul(d.dudas)}</div>` : ""}</div>${d.pasos.some(p => !(s.tareas || []).some(t => igual(t.t, p.t))) ? `<div class="bot"><button class="b" data-do="pasos">Añadir ${d.pasos.length === 1 ? "la tarea propuesta" : `las ${d.pasos.length} tareas propuestas`}</button></div>` : ""}<p class="sec peq">Hecho con IA el ${A.esc(A.fch(d.fecha))}${d.pliego ? "" : ", sin leer el pliego. Sácale antes los requisitos para afinarlo"}. La decisión es vuestra.</p>`;

  // Quitar una tarea o un requisito se puede deshacer mientras no se salga de la ficha.
  const suelta = (c, k) => { const L = S()[abierta][c] || [], n = L.findIndex(x => x.k === k); if (n < 0) return; ido = { i: abierta, c, x: L[n], n }; guarda(abierta, { [c]: L.filter(x => x.k !== k) }); const b = $("pf").querySelector("[data-ido]"); if (b) b.focus({ preventScroll: true }); };
  const vuelve = () => { if (!ido || ido.i !== abierta) return; const { c, x, n } = ido, L = (S()[abierta][c] || []).slice(); ido = null; if (!L.some(y => y.k === x.k)) L.splice(n, 0, x); guarda(abierta, { [c]: L }); const b = $("pf").querySelector(`[data-tx="${x.k}"],[data-rx="${x.k}"]`); if (b) b.focus({ preventScroll: true }); };
  const queIdo = c => ido && ido.i === abierta && ido.c === c ? `<p class="peq" role="status">Has quitado «${A.esc(ido.x.t.length > 70 ? ido.x.t.slice(0, 68).trim() + "…" : ido.x.t)}». <button type="button" class="lnk" data-ido="1" data-k="ido">Deshacer</button></p>` : "";

  /* documentos de la empresa */
  const TIPO = ["Certificado", "Solvencia", "Administrativo", "Proyecto de referencia", "Otro"], SUG = ["ISO 9001", "ISO 14001", "ROLECE", "Corriente de pago con Hacienda", "Corriente de pago con la Seguridad Social", "Seguro de responsabilidad civil", "Cuentas anuales", "Clasificación empresarial"];
  function documentos() { const e = A.esc, falta = SUG.filter(x => !B.some(b => igual(b.n, x)));
    return `<p class="sec" style="max-width:70ch;margin:12px 0 20px">Apunta aquí lo que te piden una y otra vez: certificados, solvencia, seguros y proyectos. Lo comparamos con los requisitos de cada licitación y te avisamos 30 días antes de que caduque.</p>
     ${B.length ? `<table class="stack"><thead><tr><th>Documento</th><th>Tipo</th><th>Caduca</th><th></th></tr></thead><tbody>${B.slice().sort((a, b) => (a.cad || "9").localeCompare(b.cad || "9")).map(b => { const n = b.cad ? entre(hoy(), b.cad) : null; return `<tr><td>${/^https:\/\//.test(b.url || "") ? `<a href="${e(b.url)}" target="_blank" rel="noopener">${e(b.n)}</a>` : e(b.n)}${b.nota ? `<div class="meta">${e(b.nota)}</div>` : ""}</td><td data-e="Tipo">${e(b.c)}</td><td data-e="Caduca" class="${n != null && n <= 30 ? "mal" : ""}">${b.cad ? e(A.fch(b.cad)) + (n < 0 ? ", caducado" : n <= 30 ? `, en ${n} días` : "") : "No caduca"}</td><td><button class="lnk" data-bx="${b.k}" aria-label="Quitar ${e(b.n)}">Quitar</button></td></tr>`; }).join("")}</tbody></table>` : ""}
     <form data-f="doc" class="bdoc"><h3>Añadir un documento</h3>${falta.length ? `<div class="cl" style="flex-wrap:wrap">${falta.map(x => `<button type="button" class="b" data-sug="${e(x)}">${e(x)}</button>`).join("")}</div>` : ""}<div class="dos"><label>Nombre<input name="n" id="bd-n" data-k="bdn" maxlength="120" required></label><label>Tipo<select name="c">${TIPO.map(x => `<option>${x}</option>`).join("")}</select></label><label>Caduca el<input name="cad" type="date"></label><label>Enlace al archivo<input name="url" type="url" placeholder="https://"></label></div><label>Detalle<input name="nota" maxlength="300" placeholder="Alcance, importe o cliente"></label><div class="bot"><button class="b p">Guardar documento</button></div><p class="mal peq" role="alert" id="bd-e"></p></form>`; }

  /* pintar sin perder el sitio donde se está escribiendo */
  function pinta(fuerza) {
    if (!A || !A.ok()) return; const cv = A.cv(), P = $("pf"), T = $("tablero"), D = $("biblio"), act = document.activeElement, dentro = [P, T, D].find(x => x.contains(act)), escribe = dentro && /^(INPUT|TEXTAREA)$/.test(act.tagName) && act.type !== "checkbox";
    const cab = document.querySelectorAll("#v-seguimiento > :not(#pf)"); P.hidden = !abierta; cab.forEach(x => { if (abierta) x.classList.add("oc-p"); else x.classList.remove("oc-p"); });
    T.hidden = cv !== "tab"; D.hidden = cv !== "doc"; if (!fuerza && (escribe || coge)) return;
    const k = dentro && act.dataset.k, tb = T.querySelector(".tb"), x = tb ? tb.scrollLeft : 0, ab = [...P.querySelectorAll("details")].map(d => d.open), med = [...P.querySelectorAll("form [name]")].concat([...D.querySelectorAll("form [name]")]).map(z => [z.closest("form").dataset.f, z.name, z.value, abierta]);
    if (abierta) P.innerHTML = ficha(); else if (cv === "tab") { T.innerHTML = tablero(); const n = T.querySelector(".tb"); if (n) n.scrollLeft = x; } else if (cv === "doc") D.innerHTML = documentos();
    P.querySelectorAll("details").forEach((d, i) => { if (ab[i]) d.open = true; }); if (P.dataset.i === String(abierta)) for (const [f, n, v] of med) { const z = document.querySelector(`[data-f="${f}"] [name="${n}"]`); if (z && v && f !== pinta.limpia) z.value = v; } pinta.limpia = ""; P.dataset.i = String(abierta);
    if (k) { const n = [P, T, D].map(z => z.querySelector(`[data-k="${CSS.escape(k)}"]`)).find(Boolean); if (n) n.focus({ preventScroll: true }); }
  }
  async function pide(que, hace) { const i = abierta, K = i + que; if (W[K]) return; W[K] = 1; ER[K] = ""; pinta(true); try { await hace(i); } catch (e) { ER[K] = e.message || "No ha funcionado. Vuelve a intentarlo."; } delete W[K]; if (abierta === i) pinta(true); }
  const pon = async (i, p) => { const v = F[i] = { ...(F[i] || {}), ...p }; await A.db().doc("fichas/" + i).set(v); };
  const hoyDice = i => { const l = A && i && lic(i); return l ? { pt: A.pt(l), imp: l.imp ?? null, lim: l.est === "Anuncio previo" ? null : l.lim || null, ccaa: l.ccaa || null } : null; };
  const idL = i => (lic(i) || S()[i] || {}).id || i, cambiaT = (k, p) => guarda(abierta, { tareas: (S()[abierta].tareas || []).map(t => t.k === k ? { ...t, ...p } : t) });
  async function resumen(i) { if (!RES[i]) RES[i] = await window.PLIEGO.resume(idL(i)); return RES[i]; }
  const HACE = {
    req: () => pide("req", async i => { const s = vivo(i), l = lic(i), con = ia && !!s.propio || ia && [(l || s).pcap, (l || s).ppt].some(x => /^https?:/.test(x || "")); const X = con ? requisitos(await resumen(i)) : requisitos(null, { req: l ? A.req(l) : [], solv: l && l.solv }); if (!X.length) throw new Error(con ? "El pliego no detalla requisitos. Añádelos a mano." : "El anuncio no detalla requisitos. Míralos en el pliego y añádelos a mano."); A.guarda(i, { req: (S()[i].req || []).concat(X) }); }),
    decision: () => pide("decision", async i => { const d = await N.ia("decision", { id: idL(i), op: i, requisitos: (S()[i].req || []).map(r => ({ t: r.t, e: est(r, vivo(i)) })) }); await pon(i, { decision: d }); }),
    oferta: () => { const i = abierta, s = S()[i]; A.guarda(i, { ...(s.estado === "Nuevo" ? { estado: "En estudio" } : {}), ia: hoy() }); location.hash = window.GUIA.enl(i); window.OFERTA.cadena(i); },
    pasos: () => { const T = S()[abierta].tareas || [], l = S()[abierta].lim, X = suya(abierta).pasos.filter(p => !T.some(t => igual(t.t, p.t))).map(p => { const f = habil(mas(hoy(), p.dias || 3), hoy()); return { k: clave(), t: p.t, q: S()[abierta].responsable || "", f: l && l.slice(0, 10) >= hoy() && l.slice(0, 10) < f ? l.slice(0, 10) : f }; }); guarda(abierta, { tareas: T.concat(X) }); }
  };
  const guardaB = X => { const antes = B; B = X; pinta(true); A.db().doc("config/biblioteca").set({ items: X }).catch(() => { B = antes; pinta(true); const e = $("bd-e"); if (e) e.textContent = "No se ha podido guardar. Vuelve a intentarlo."; }); };
  const FORMA = {
    tarea: d => guarda(abierta, { tareas: (S()[abierta].tareas || []).concat({ k: clave(), t: d.t, f: d.f || "", q: S()[abierta].responsable || yo() || "" }) }),
    req: d => guarda(abierta, { req: (S()[abierta].req || []).concat({ k: clave(), c: "Requisito", t: d.t, e: "" }) }),
    coment: d => guarda(abierta, { coment: (S()[abierta].coment || []).concat({ f: new Date().toISOString(), q: yo() || "", t: d.t }).slice(-200) }),
    pregunta: d => pide("pregunta", async i => { if (!RES[i]) await resumen(i); const r = await N.ia("pregunta", { id: idL(i), p: d.t }); await pon(i, { qs: ((F[i] || {}).qs || []).concat({ p: d.t, r: r.r, d: r.donde }).slice(-20) }); }),
    doc: d => { if (B.some(b => igual(b.n, d.n))) { $("bd-e").textContent = "Ya hay un documento con ese nombre."; return false; } if (d.url && !/^https:\/\//.test(d.url)) { $("bd-e").textContent = "El enlace tiene que empezar por https://"; return false; } guardaB(B.concat({ k: clave(), ...d }).slice(-200)); }
  };
  function oye() {
    const V = $("v-seguimiento");
    V.addEventListener("submit", v => { const f = v.target.closest("[data-f]"); if (!f) return; v.preventDefault(); const d = Object.fromEntries([...new FormData(f)].map(([k, x]) => [k, x.trim()])); if (!(d.t || d.n)) return; pinta.limpia = f.dataset.f; if (FORMA[f.dataset.f](d) === false) pinta.limpia = ""; });
    V.addEventListener("click", v => { const b = v.target.closest("button,[data-cvd]"); if (!b) return; const d = b.dataset;
      if (d.cvd) { A.cv(d.cvd); return; } if (d.sug) { $("bd-n").value = d.sug; const c = b.closest("form").elements.c; c.value = /ISO|Clasif/.test(d.sug) ? "Certificado" : /Cuentas|Seguro/.test(d.sug) ? "Solvencia" : "Administrativo"; b.closest("form").elements.cad.focus(); return; }
      if (d.bx) return guardaB(B.filter(x => x.k !== d.bx)); if (!abierta) return;
      if (d.et !== undefined) { const i = abierta; mueve(i, d.et); if (!d.et) location.hash = "seguimiento"; return; } if (d.do) return HACE[d.do]();
      if (d.tx) return suelta("tareas", d.tx); if (d.rx) return suelta("req", d.rx); if (d.ido) return vuelve(); });
    V.addEventListener("change", v => { const d = v.target.dataset, x = v.target.value; if (d.mueve) return mueve(d.mueve, x); if (!abierta) return;
      if (d.th) cambiaT(d.th, { h: v.target.checked ? hoy() : "" }); else if (d.tq) cambiaT(d.tq, { q: x.trim() }); else if (d.tf) cambiaT(d.tf, { f: x }); else if (d.re) guarda(abierta, { req: S()[abierta].req.map(r => r.k === d.re ? { ...r, e: x } : r) }); else if (d.c) guarda(abierta, { [d.c]: x.trim() }); });
    document.addEventListener("click", v => { if (v.target.closest("[data-xls]") && location.hash.startsWith("#seguimiento") && !excel()) $("dl-e").textContent = "Todavía no hay nada que descargar."; });
    const T = $("tablero"), quita = () => T.querySelectorAll(".sobre").forEach(c => c.classList.remove("sobre"));
    T.addEventListener("dragstart", v => { const t = v.target.closest && v.target.closest(".tj"); if (!t) return; coge = t.dataset.i; t.classList.add("va"); v.dataTransfer.effectAllowed = "move"; v.dataTransfer.setData("text/plain", coge); });
    T.addEventListener("dragend", () => { if (coge) { coge = null; quita(); T.querySelectorAll(".va").forEach(t => t.classList.remove("va")); } });
    T.addEventListener("dragover", v => { const c = v.target.closest(".co"); if (!coge || !c) return; v.preventDefault(); if (!c.classList.contains("sobre")) { quita(); c.classList.add("sobre"); } });
    T.addEventListener("drop", v => { const c = v.target.closest(".co"); if (!coge || !c) return; v.preventDefault(); const i = coge; coge = null; quita(); mueve(i, c.dataset.col); pinta(true); });
  }
  // Descarga en Excel: se hace aquí mismo, sin servidor. Devuelve cuántas lleva.
  function excel(todas) { const L = (todas ? Object.keys(S()).map(i => [i, vivo(i)]).filter(x => x[1].estado) : propias()).sort((a, b) => ETAPAS.indexOf(a[1].estado) - ETAPAS.indexOf(b[1].estado) || (a[1].lim || "9").localeCompare(b[1].lim || "9")); if (L.length) A.baja(`ofertas-${hoy()}.xlsx`, new Blob([window.EXCEL.pipeline(L.map(([i, s]) => [i, s, hoyDice(i)]))], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" })); return L.length; }
  window.PIPE = { ...PURO,
    // Al cambiar de etapa se anota lo que dice hoy el anuncio: es lo que viaja al CRM (ver Conexiones).
    parche: (a, p, f, i) => { const q = parche(a, p, f, A ? yo() : ""), c = p.estado && p.estado !== (a || {}).estado && hoyDice(i); return c ? { ...q, crm: c } : q; },
    async alDia(i) { const c = hoyDice(i); if (c) A.guarda(i, { crm: c }); await A.espera(i); },
    monta(api) { A = api; oye(); window.OFERTA.monta({ A: () => A, leido: i => !!RES[i], s: i => S()[i] || {}, lic: i => lic(i) || S()[i] || {}, idL, enlace, resumen, cruza: (t, l) => cruza(t, B, l), ia: () => ia, abierta: () => abierta, pinta, tareas: (i, X) => { const T = S()[i].tareas || [], L = X.filter(x => !T.some(t => igual(t.t, x.t))).map(x => ({ k: clave(), t: x.t, f: x.f || "", q: S()[i].responsable || "" })); if (L.length) A.guarda(i, { tareas: T.concat(L) }); return L.length; } }); N.iaActiva().then(x => { ia = x; pinta(); window.OFERTA.pinta(); }); },
    conecta(db) { window.OFERTA.conecta(db); db.doc("config/biblioteca").onSnapshot(s => { B = s.exists && Array.isArray(s.data().items) ? s.data().items : []; pinta(); window.OFERTA.pinta(); }, () => { }); db.collection("fichas").onSnapshot(s => { F = {}; s.docs.forEach(d => { F[d.id] = d.data(); }); pinta(); }, () => { }); },
    abre(i, s) { const c = (i || null) !== abierta; abierta = i || null; if (c) { aviso = ""; ido = null; pinta(true); scrollTo(0, 0); const h = $("pf-h"); if (h) h.focus({ preventScroll: true }); if (abierta && ia && !RES[abierta]) { const j = abierta; N.ia("pliego", { id: idL(j), solo: true }).then(r => { if (r.listo) RES[j] = r.listo; }, () => { }); } } },
    pinta, enlace, excel,
    // Lo que sale en «Te toca»: plazos vencidos sin resolver y documentos a punto de caducar.
    avisos(mio) { const X = Object.keys(S()).map(i => [i, vivo(i)]).filter(([, s]) => VIVAS.slice(0, 3).includes(s.estado) && s.tipo !== "venc" && s.lim && entre(hoy(), s.lim) < 0 && mio(s)).map(([i, s]) => ({ i, s, d: entre(hoy(), s.lim), t: "El plazo terminó: di si presentasteis la oferta" })).concat(window.GUIA.avisos(mio));
      return X.concat(B.filter(b => b.cad && entre(hoy(), b.cad) <= 30).map(b => ({ i: "", s: { t: b.n, responsable: "Documentos" }, d: entre(hoy(), b.cad), t: "Renovar un documento" }))); },
    equipo() { const E = propias().map(x => x[1]); if (!E.length) return ""; const b = balance(E), m = Math.max(1, b.embudo[0][1]);
      return `<div class="lin2" style="margin-top:36px"><div><h3>De nuevas a ganadas</h3><div class="emb">${b.embudo.map(([n, x]) => `<div><span>${n}</span><i><b style="width:${x / m * 100}%"></b></i><span>${x}</span></div>`).join("")}</div><p class="sec peq">Cuántas han llegado a cada etapa.</p></div><div class="scroll"><h3>Por persona</h3><table><thead><tr><th>Responsable</th><th class="n">En marcha</th><th class="n">Importe</th><th class="n">Tareas vencidas</th><th class="n">Ganadas</th></tr></thead><tbody>${b.gente.map(([n, p]) => `<tr><td>${A.esc(n)}</td><td class="n">${p.vivas}</td><td class="n">${p.imp ? mill(p.imp) : "–"}</td><td class="n${p.tarde ? " mal" : ""}">${p.tarde}</td><td class="n">${p.gan + p.per ? `${p.gan} de ${p.gan + p.per}` : "–"}</td></tr>`).join("")}</tbody></table></div></div>`; }
  };
})();
