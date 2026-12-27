// Lo que el registro y la primera entrada cuentan sobre los contratos. Sin pantalla: solo datos que entran y textos que salen.
// El recuento de cada pregunta sale del resumen público (portada.json); lo demás, de los anuncios y del mismo motor que usa la aplicación.
(g => {
  const mil = n => Math.round(n).toLocaleString("es-ES", { useGrouping: "always" }), eur = n => mil(n >= 1e5 ? Math.round(n / 1e3) * 1e3 : Math.round(n / 100) * 100) + " €";
  const sinT = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const une = L => L.length < 2 ? L.join("") : L.slice(0, -1).join(", ") + (/^h?i(?!e)/i.test(L.at(-1)) ? " e " : " y ") + L.at(-1);
  const plural = (n, uno, varios) => `${mil(n)} ${n === 1 ? uno : varios}`;

  // Cuántos contratos abiertos hay de esas actividades y en esas comunidades. null si no se puede saber (solo «Otra actividad» o sin elegir).
  function abiertos(D, r) {
    const A = (r.lineas || []).filter(k => D && D.act && D.act[k]); if (!A.length) return null;
    const total = A.reduce((s, k) => s + D.act[k].n, 0), Z = r.zonas || [], en = Z.length ? A.reduce((s, k) => s + Z.reduce((t, z) => t + (D.act[k].z[z] || 0), 0), 0) : total;
    return { total, en, estatal: Z.length ? A.reduce((s, k) => s + (D.act[k].z.Estatal || 0), 0) : 0, med: A.length === 1 ? D.act[A[0]].med : null };
  }
  // Frase que acompaña a cada pregunta. «paso» es la pregunta en la que está.
  function cuenta(D, r, paso, hoy) {
    const x = abiertos(D, r), Z = r.zonas || []; if (!D || !D.n) return "";
    const viejo = !hoy || (new Date(hoy) - new Date(D.fecha)) / 864e5 >= 2, dia = new Date(D.fecha + "T12:00:00").toLocaleDateString("es-ES", { day: "numeric", month: "long" }), cuando = viejo ? ` el ${dia}` : " ahora mismo";
    if (!x) return (r.lineas || []).length ? `Buscaremos tus palabras en ${plural(D.n, "contrato abierto", "contratos abiertos")}.` : paso === "actividad" ? `Hay ${plural(D.n, "contrato abierto", "contratos abiertos")}${cuando} en toda España. Marca lo tuyo y verás cuántos te tocan.` : "";
    const de = " de " + (r.lineas.filter(k => D.act[k]).length === 1 ? "tu actividad" : "tus actividades");
    if (paso === "tamano" && x.med && x.total >= 10) return `La mitad de los contratos abiertos de tu actividad supera los ${eur(x.med)}.`;
    if (paso !== "actividad" && Z.length) { const donde = Z.length > 2 ? "tus comunidades" : une(Z);
      if (!x.en) return `${cuando[1].toUpperCase() + cuando.slice(2)} no hay contratos abiertos${de} en ${donde}. En toda España hay ${mil(x.total)}: puedes añadir otra comunidad.`;
      return `${plural(x.en, "contrato abierto", "contratos abiertos")}${de}${cuando} en ${donde}${x.estatal ? `, y ${mil(x.estatal)} de ámbito estatal` : ""}.`; }
    return `${plural(x.total, "contrato abierto", "contratos abiertos")}${de}${cuando} en toda España.`;
  }

  // Puntúa los anuncios que todavía admiten ofertas y los separa: los que encajan y los que conviene revisar.
  function puntua(M, X, C, c, hoy = new Date()) {
    const I = {}; (C || []).forEach(x => (x.ids || [x.id]).concat(x.id).forEach(i => { I[i] = x; }));
    const intel = l => { for (const i of [l.id, ...(l.ids || [])]) if (I[i]) return I[i]; }, R = X.map(l => [l, M.puntuar(l, c, { hoy, intel })]).filter(([l, q]) => l.est === "Anuncio previo" || q.dias == null || q.dias >= 0), por = v => R.filter(([, q]) => q.ver === v).sort((a, b) => b[1].pt - a[1].pt);
    return { total: X.length, todo: R, si: por("verde"), quiza: por("ambar") };
  }
  // Motivos cortos por los que encaja un contrato, sin códigos ni tecnicismos.
  function motivos(M, l, q) {
    const bien = f => ((q.por || {})[f] || []).filter(x => x[0]).map(x => x[1]), hay = (f, re) => bien(f).some(x => re.test(x)), R = [], t = bien("encaje").find(x => /^Aparece lo que buscas/.test(x));
    if (t) R.push("Menciona «" + t.split(": ")[1].split(", ")[0] + "»"); else if (q.linea && q.linea !== "propia" && M.LINEAS[q.linea]) R.push("Es de " + M.LINEAS[q.linea].n[0].toLowerCase() + M.LINEAS[q.linea].n.slice(1));
    if (hay("territorio", /^En tu zona/)) R.push("Está en " + l.ccaa);
    if (hay("tamano", /dentro de/)) R.push("Es de tu tamaño");
    if (hay("competencia", /^Buen primer contrato/)) R.push("Buen primer contrato"); else if (hay("competencia", /simplificado/)) R.push("Trámite simplificado");
    if (hay("competencia", /^Poca competencia/)) R.push("Suele haber pocas ofertas");
    return R.slice(0, 4);
  }
  // Por qué un contrato no llega a encajar del todo.
  const pega = q => q.tope ? q.tope[0].toUpperCase() + q.tope.slice(1) : (q.contras || [])[0] || "";
  // Muchos anuncios vienen todo en mayúsculas o todo en minúsculas.
  function titulo(s, n = 150) { s = String(s || "").replace(/\s+/g, " ").trim(); const L = s.replace(/[^\p{L}]/gu, ""); if (L.length > 6 && L.replace(/[^\p{Lu}]/gu, "").length / L.length > .7) s = s.toLowerCase(); s = s.replace(/^\P{L}*\p{Ll}/u, x => x.toUpperCase()); return s.length > n ? s.slice(0, n).replace(/[\s,;:.(-]+\S*$/, "") + "…" : s; }

  // Si salen pocos, qué cambio de las respuestas daría más, con el número de verdad. «b» es lo que devuelve puntua().
  function ideas(M, b, C, c, tallas, hoy = new Date()) {
    // Lo que no es de su actividad no va a encajar por cambiar la zona o el tamaño: así solo se repasan unos pocos.
    const X = b.todo.filter(([, q]) => q.en >= .6).map(x => x[0]), V = [];
    if ((c.zonas || []).length) V.push({ k: "zona", t: "Buscar en toda España", c: { ...c, zonas: [] } });
    const mas = (tallas || []).find(t => t.ute > c.ute); if (mas) V.push({ k: "tamano", t: "Subir el tamaño: " + mas.t[0].toLowerCase() + mas.t.slice(1), c: { ...c, ute: mas.ute, max: c.sola ? mas.ute : mas.ute * 3 } });
    return V.map(v => ({ ...v, n: puntua(M, X, C, v.c, hoy).si.length })).filter(v => v.n > b.si.length).sort((x, y) => y.n - x.n);
  }
  // Palabras que de verdad salen en los anuncios abiertos de su zona: así una empresa de Sevilla no ve «neteja» entre las sugerencias.
  // Las que ya dicen lo mismo que la actividad («limpieza» en Limpieza) no afinan nada y se quitan; primero van las frases, que son más precisas.
  function palabras(X, posibles, zonas, ya = [], n = 12, nombres = []) {
    const G = sinT(nombres.join(" ")).split(/[^a-z0-9]+/);
    const Z = zonas || [], P = [...new Set(posibles)].filter(w => !G.includes(sinT(w)) && !ya.some(y => sinT(y) === sinT(w))), V = X.filter(l => !Z.length || !l.ccaa || Z.includes(l.ccaa)).map(l => sinT([l.t, l.desc, (l.lotes || []).join(" ")].join(" ")));
    const R = P.map(w => { const re = new RegExp("(^|[^a-z0-9ñ])" + sinT(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")); return [w, V.filter(t => re.test(t)).length]; }).filter(x => x[1]), frase = x => x[0].trim().includes(" ");
    return R.sort((a, b) => frase(b) - frase(a) || b[1] - a[1]).slice(0, n);
  }
  // Web de la empresa a partir del correo del trabajo. Los correos personales no dicen nada.
  const PERSONAL = /^(gmail|googlemail|hotmail|outlook|live|msn|yahoo|ymail|icloud|me|mac|aol|gmx|proton|protonmail|telefonica|movistar|orange|ono|vodafone|terra|ya|wanadoo|euskaltel|jazztel|mundo-r|telecable|r)$/;
  const webDe = correo => { const d = (/@([a-z0-9.-]+\.[a-z]{2,})$/i.exec(correo || "") || [])[1]; return d && !PERSONAL.test(d.toLowerCase().split(".")[0]) && !/\.test$/i.test(d) ? d.toLowerCase() : ""; };

  // Resumen de lo que busca una empresa, para quien entra invitado.
  function busca(M, c) {
    const L = Object.keys(c.lineas || {}).filter(k => c.lineas[k] && M.LINEAS[k] && k !== "propia").map(k => M.LINEAS[k].n), W = c.propias || [], Z = c.zonas || [];
    const que = L.length > 3 ? `${L.slice(0, 3).join(", ")} y ${plural(L.length - 3, "actividad más", "actividades más")}` : L.length ? une(L) : W.length ? "«" + W.slice(0, 3).join("», «") + "»" : "";
    return que ? `${que}, en ${Z.length > 3 ? plural(Z.length, "comunidad", "comunidades") : Z.length ? une(Z) : "toda España"}` : "";
  }

  // Primeros pasos en la aplicación. «h» es lo que ya ha pasado de verdad; nada se marca a mano.
  function pasos(tipo, h) {
    const T = { crea: [["perfil", 1], ["abre", h.abierto || h.solicitados], ["solicita", h.solicitados], ...(h.ia ? [["prepara", h.preparado]] : []), ["afina", h.afinado], ["invita", h.gente > 1]], une: [["perfil", 1], ["nombre", h.nombre], ["abre", h.abierto], ["tablero", h.tablero]] }[tipo] || [];
    return T.map(([k, x]) => ({ k, hecho: !!x }));
  }
  g.HALLAZGOS = { abiertos, cuenta, puntua, motivos, pega, titulo, ideas, palabras, webDe, busca, pasos, mil, eur, une, plural };
  if (typeof module !== "undefined" && module.exports) module.exports = g.HALLAZGOS;
})(typeof window !== "undefined" ? window : globalThis);
