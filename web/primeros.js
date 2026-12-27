// Primera entrada en la aplicación: lista corta de primeros pasos en el inicio y qué decir cuando no hay contratos que enseñar.
// Cada paso se marca solo con lo que pasa de verdad. El estado va en config/primeros, por persona (p_ID); lo crea el registro (web/alta.js).
(() => {
  const N = window.NUBE, H = window.HALLAZGOS; let A, db, uid = "", emp = null, gente = 1, P = null, pide = Promise.resolve(), ult = "";
  const $ = i => document.getElementById(i), e = s => A.esc(s), yo = () => P && uid ? P["p_" + uid] : null, S = () => Object.values(A.segui()).filter(s => s.estado);
  const apunta = x => { if (!yo() || Object.keys(x).every(k => yo()[k] === x[k])) return; const v = P["p_" + uid] = { ...yo(), ...x }; pinta(); pide = pide.then(() => db.doc("config/primeros").update({ ["p_" + uid]: v })).catch(() => { }); };
  const mejor = () => A.porDecidir().sort((a, b) => b[1].pt - a[1].pt)[0];
  const TXT = {
    perfil: () => yo().t === "une" ? ["Perfil de la empresa", "Ya lo completó tu equipo.", ""] : ["Perfil de tu empresa", "Ya puntúa los contratos por ti.", ""],
    nombre: () => ["Escribe tu nombre", "Así sabréis quién lleva cada contrato.", `<button type="button" class="lnk" data-prm="nombre">Escribirlo</button>`],
    abre: () => { const m = mejor(); return ["Abre un contrato", "Mira por qué encaja, qué pide y cuándo cierra.", m ? `<a href="#radar/${e(encodeURIComponent(m[0].id))}">Abrir el que más puntos tiene: ${m[1].pt}</a>` : `<button type="button" class="lnk" data-prm="revisa">Ver los que se acercan</button>`]; },
    solicita: () => ["Marca el primero que te interese", "Pulsa «Me interesa» y pasa a «Ofertas», el tablero donde llevas las tuyas. No se envía nada al organismo.", `<a href="#radar">Elegir uno</a>`],
    prepara: () => ["Prepara tu primera oferta", "La IA lee el pliego, te dice si llegas y escribe los borradores.", `<a href="#ofertas">Elegir el contrato</a>`],
    afina: () => ["Afina tu perfil", "Facturación, certificados y experiencia, para saber si te falta algo.", `<a href="/alta/?afinar=1">Responder</a>`],
    invita: () => ["Invita a tu equipo", "Hasta 10 personas, con el enlace que tienes en «Cuenta y equipo».", `<a href="/cuenta/">Ir a Cuenta y equipo</a>`],
    tablero: () => ["Mira lo que lleva el equipo", "En «Ofertas» están los contratos en marcha, con sus tareas y fechas.", `<a href="#seguimiento">Ver las ofertas</a>`] };
  function pinta() {
    const z = $("prm"); if (!z || !A) return; const y = yo(), si = y && !y.fuera && A.ok() && A.vista() === "hoy"; z.hidden = !si; if (!si) return;
    const q = P.resp || {}, L = H.pasos(y.t, { abierto: y.abierto, tablero: y.tablero, nombre: A.yo(), solicitados: S().some(s => s.estado !== "Descartada"), ia: window.GUIA.activa(), preparado: Object.keys(A.segui()).some(window.GUIA.empezada), afinado: ["factura", "certs", "experiencia"].every(k => q[k]), gente }), n = L.filter(x => x.hecho).length, fin = n === L.length, ahora = L.find(x => !x.hecho), en = S().filter(s => window.PIPE.VIVAS.includes(s.estado)).length, b = y.t === "une" ? H.busca(A.M, A.cfg()) : "";
    const t = fin ? "Ya conoces lo principal" : y.t === "une" ? `Ya estás en el equipo de ${emp ? emp.nombre : "tu empresa"}` : "Primeros pasos", d = fin ? "Cada mañana cargamos los anuncios nuevos: los que encajen contigo saldrán los primeros en «Contratos nuevos para ti»." : y.t === "une" ? `${b ? `Buscáis ${b}. ` : ""}${en ? `Hay ${H.plural(en, "contrato", "contratos")} en marcha.` : "Todavía no hay contratos en marcha."}` : "Cada contrato lleva de 0 a 100 puntos: cuanto más alto, mejor encaja con tu empresa.";
    const h = `<div><header><div><h2 id="prm-t">${e(t)}</h2><p>${e(d)}</p></div><button type="button" class="lnk" data-prm="cierra" aria-label="Cerrar los primeros pasos">Cerrar</button></header>${fin ? "" : `<p class="sr">${n} de ${L.length} pasos hechos</p><ol>${L.map(x => { const [a, p, c] = TXT[x.k](); return `<li class="${x.hecho ? "ya" : x === ahora ? "ahora" : ""}"${x === ahora ? ' aria-current="step"' : ""}><strong>${x.hecho ? '<span class="sr">Hecho: </span>' : ""}${e(a)}</strong><p>${e(p)}</p>${x.hecho || !c ? "" : `<span class="acc">${c}</span>`}</li>`; }).join("")}</ol>`}</div>`;
    if (h !== ult) { const f = z.contains(document.activeElement) ? document.activeElement.dataset.prm || document.activeElement.getAttribute("href") : null; ult = z.innerHTML = h; if (f) ([...z.querySelectorAll("a,button")].find(x => (x.dataset.prm || x.getAttribute("href")) === f) || z.querySelector("a,button")).focus({ preventScroll: true }); } }

  // ---------- estados vacíos ----------
  const cuantos = () => [...A.R()].filter(([l, r]) => r.ver === "ambar" && !(A.segui()[A.clave(l)] || {}).estado && (l.est === "Anuncio previo" || r.dias == null || r.dias >= 0)).length;
  const revisa = n => n ? `<button type="button" class="b p" data-prm="revisa">${n === 1 ? "Revisar el que se acerca" : `Revisar ${H.mil(n)} que se acercan`}</button>` : "", perfil = `<a class="b" href="/alta/?editar=1">Ampliar mi perfil</a>`;
  const hoy = () => { const n = cuantos(), ya = [...A.R().values()].some(r => r.ver === "verde"); return `<div class="vac"><p>${ya ? "Ya has decidido sobre todos los contratos que encajan. Cada mañana cargamos anuncios nuevos." : "Hoy ningún contrato encaja del todo con tu empresa. Suele cambiar al añadir una comunidad, otra actividad o un importe mayor."}</p><div class="bot">${revisa(n)}${perfil}</div></div>`; };
  // Contratos sin resultados: distingue si es por los filtros o porque no hay ninguno.
  const FIL = ["f-lin", "f-ccaa", "f-imp", "f-mom", "q"], lista = (n, tab) => { const f = FIL.some(i => $(i) && $(i).value), otros = tab === "verde" || tab === "dec" ? n.ambar : 0, x = f ? "con estos filtros" : "ahora mismo";
    return `<li class="vac"><p>${tab === "dec" ? `No te queda ningún contrato por decidir ${x}.` : tab === "verde" ? `Ningún contrato encaja del todo ${x}.` : tab === "ambar" ? `No hay contratos que revisar ${x}.` : `No hay contratos ${x}.`}${otros ? ` ${otros === 1 ? "Hay 1 que conviene" : `Hay ${H.mil(otros)} que conviene`} revisar.` : ""}${$("q").value.trim() && !otros ? " Prueba con otra palabra." : ""}</p><div class="bot">${otros ? revisa(otros) : ""}${f ? `<button type="button" class="b" data-prm="limpia">Quitar los filtros</button>` : perfil}</div></li>`; };

  document.addEventListener("click", v => { const b = v.target.closest("[data-prm]"); if (!b || !A) return; const q = b.dataset.prm;
    if (q === "cierra") { apunta({ fuera: 1 }); const h = $("h-tit"); h.tabIndex = -1; h.focus({ preventScroll: true }); }
    if (q === "nombre") { $("h-yo").closest("details").open = true; $("h-yo").scrollIntoView({ block: "center" }); $("h-yo").focus({ preventScroll: true }); }
    if (q === "revisa") { A.tab("ambar"); if (location.hash === "#radar") A.pintaLista(); else location.hash = "#radar"; scrollTo(0, 0); }
    if (q === "limpia") { FIL.forEach(i => { $(i).value = ""; }); $("q").dispatchEvent(new Event("input")); $("q").focus({ preventScroll: true }); } });
  // Abrir una ficha o las ofertas cuenta como paso hecho.
  const mira = () => { const h = location.hash; if (/^#radar\/./.test(h)) apunta({ abierto: 1 }); if (h.startsWith("#seguimiento")) apunta({ tablero: 1 }); pinta(); };
  addEventListener("hashchange", () => setTimeout(mira));
  window.PRIMEROS = { hoy, lista, pinta,
    monta(api) { A = api; const z = document.createElement("section"); z.id = "prm"; z.className = "prm"; z.hidden = true; z.setAttribute("aria-labelledby", "prm-t"); $("h-prm").append(z); },
    conecta(d) { db = d; db.doc("config/primeros").onSnapshot(s => { P = s.exists ? s.data() : null; mira(); }, () => { });
      (async () => { try { const s = await N.sesion(); uid = s.user.id; emp = await N.entra(); const { data } = await N.sb.from("miembros").select("user_id"); gente = (data || []).length || 1; mira(); } catch { } })(); } };
})();
