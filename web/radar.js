// Radar de la portada y de las páginas por sector: pinta en el mapa cuántos contratos admiten ofertas de cada actividad.
(() => {
  const $ = i => document.getElementById(i), P = window.PERFIL, PT = window.PUNTOS, f = $("ini"), cv = $("rad"), eti = $("eti"), zo = $("zo"), inp = $("act"), lis = $("lis"); if (!f) return;
  const base = (f.dataset.base || "").split(",").filter(Boolean), nom = f.dataset.nom, chis = [...f.querySelectorAll("[data-k]")], quieto = matchMedia("(prefers-reduced-motion:reduce)");
  const mil = n => Math.round(n).toLocaleString("es-ES", { useGrouping: "always" }), eur = n => mil(n >= 1e5 ? Math.round(n / 1e3) * 1e3 : Math.round(n / 100) * 100) + " €", low = k => { const n = P.LIN.find(x => x[0] === k)[1]; return n[0].toLowerCase() + n.slice(1); };
  const hoy = new Date().toLocaleDateString("sv"), dia = s => new Date(s + "T12:00:00").toLocaleDateString("es-ES", { day: "numeric", month: "long" });
  let D = null, k = null, libre = "", Z = {};
  zo.insertAdjacentHTML("beforeend", P.CCAA.map(c => `<option>${c}</option>`).join(""));

  // ---------- mapa ----------
  const C = [359, 272], TONO = [[47, 200, 186], [111, 155, 255], [255, 138, 168], [255, 176, 118]], tono = t => { t = Math.min(.999, Math.max(0, t)) * 3; const i = t | 0, r = t - i; return TONO[i].map((c, j) => Math.round(c + (TONO[i + 1][j] - c) * r)).join(); };
  const X = [], IDX = {}; for (const c in PT) { IDX[c] = X.length; for (let i = 0; i < PT[c].length; i += 2) { const x = PT[c][i], y = PT[c][i + 1]; X.push({ x, y, c, a: (Math.atan2(x - C[0], C[1] - y) + 2 * Math.PI) % (2 * Math.PI), rgb: tono(x / 1000 + y / 2600), r: 0, d: 0, h: 0, o: 1, p: 1, q: 1 }); } }
  // El lienzo deja sitio alrededor de España para que el barrido quepa entero.
  const osc = matchMedia("(prefers-color-scheme:dark)"); osc.addEventListener("change", () => raf || dibuja(null));
  const IZQ = 60, ARR = 130, AN = 940, AL = 910, R = 400, g = cv.getContext("2d"); let t0 = 0, raf = 0, sobre = "", esc = 1;
  function dibuja(fr) {
    g.setTransform(esc, 0, 0, esc, IZQ * esc, ARR * esc); g.clearRect(-IZQ, -ARR, AN, AL); g.lineWidth = 1; g.strokeStyle = osc.matches ? "rgba(150,185,235,.13)" : "rgba(80,130,210,.18)";
    for (const r of [100, 200, 300, R]) { g.beginPath(); g.arc(C[0], C[1], r, 0, 7); g.stroke(); }
    if (fr != null && fr < 2 * Math.PI) { const a = fr - Math.PI / 2, w = g.createConicGradient ? g.createConicGradient(a - .7, C[0], C[1]) : null; if (w) { w.addColorStop(0, "rgba(60,150,255,0)"); w.addColorStop(.7 / 6.2832, "rgba(60,150,255,.3)"); w.addColorStop(.7 / 6.2832 + .0005, "rgba(60,150,255,0)"); g.fillStyle = w; g.beginPath(); g.arc(C[0], C[1], R, 0, 7); g.fill(); }
      g.strokeStyle = osc.matches ? "rgba(140,205,255,.85)" : "rgba(60,120,235,.7)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(C[0], C[1]); g.lineTo(C[0] + Math.cos(a) * R, C[1] + Math.sin(a) * R); g.stroke(); }
    for (const p of X) { const v = fr == null ? 1 : Math.min(1, Math.max(0, (fr - p.a) / .45)), s = 1 - (1 - v) ** 3; p.r = p.d + (p.h - p.d) * s; p.o = p.p + (p.q - p.p) * s; const luz = v > 0 && v < 1 ? 1 - v : 0, m = sobre === p.c ? 1.25 : 1;
      g.beginPath(); g.arc(p.x, p.y, Math.max(1.3, p.r) * m + luz * 1.2, 0, 7); g.fillStyle = p.r < 1.35 && !luz ? osc.matches ? "rgba(140,170,215,.32)" : "rgba(95,130,185,.34)" : `rgba(${p.rgb},${p.o})`; g.fill(); }
  }
  const DUR = 1500; const paso = t => { const fr = (t - t0) / DUR * 2 * Math.PI; if (fr >= 2 * Math.PI + .46) { raf = 0; dibuja(null); return; } dibuja(fr); raf = requestAnimationFrame(paso); };
  function barre() { const mx = Math.max(1, ...Object.entries(Z).filter(([c]) => c !== "Estatal").map(x => x[1])); for (const p of X) { const n = Z[p.c] || 0; p.d = p.r; p.p = p.o; p.h = n ? 1.7 + 4 * Math.sqrt(n / mx) : 0; p.q = zo.value && zo.value !== p.c ? .22 : 1; if (n && !PT[p.c][2]) p.h = Math.max(p.h, 3); }
    cancelAnimationFrame(raf); if (quieto.matches) { raf = 0; for (const p of X) { p.d = p.h; p.p = p.q; } dibuja(null); } else { t0 = performance.now(); raf = requestAnimationFrame(paso); } }
  const mide = () => { const w = cv.clientWidth; if (!w) return; const e = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(w * e); cv.height = Math.round(w * AL / AN * e); esc = cv.width / AN; if (!raf) dibuja(null); }; new ResizeObserver(mide).observe(cv);
  const cerca = e => { const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * AN - IZQ, y = (e.clientY - b.top) / b.height * AL - ARR; let m = 18 ** 2, c = ""; for (const p of X) { const q = (p.x - x) ** 2 + (p.y - y) ** 2; if (q < m) { m = q; c = p.c; } } return c; };
  function rotula(c) { if (c === sobre) return; sobre = c; cv.style.cursor = c ? "pointer" : ""; const v = c || zo.value; eti.hidden = !v || !D; if (v && D) { const L = PT[v]; let x = 0, y = 1e4; for (let i = 0; i < L.length; i += 2) { x += L[i]; y = Math.min(y, L[i + 1]); } eti.textContent = `${v}: ${mil(Z[v] || 0)}`; eti.style.left = Math.min(84, Math.max(16, (x / (L.length / 2) + IZQ) / AN * 100)) + "%"; eti.style.top = (y + ARR) / AL * 100 + "%"; } if (!raf) dibuja(null); }
  cv.addEventListener("pointermove", e => { if (e.pointerType === "mouse") rotula(cerca(e)); }); cv.addEventListener("pointerleave", () => rotula("")); cv.addEventListener("click", e => { const c = cerca(e); if (!c) return; zo.value = zo.value === c ? "" : c; sobre = ""; pinta(); });

  // ---------- datos y texto ----------
  const vivo = () => !!D && (new Date(hoy) - new Date(D.fecha)) / 864e5 < 2;
  function pinta() {
    if (!D) return; const A = k ? [k] : base, z = zo.value, sec = !k && base.length; Z = {}; if (A.length) for (const a of A) for (const c in D.act[a].z) Z[c] = (Z[c] || 0) + D.act[a].z[c]; else Z = D.z;
    const n = A.length ? A.reduce((s, a) => s + D.act[a].n, 0) : D.n, q = k ? " de " + low(k) : sec ? " de " + nom : " públicos", m = z ? Z[z] || 0 : n, una = m === 1, cuando = vivo() ? una ? "admite ofertas ahora" : "admiten ofertas ahora" : `${una ? "admitía" : "admitían"} ofertas el ${dia(D.fecha)}`, med = k && D.act[k].med;
    $("viv").innerHTML = libre ? `Buscaremos «${P.e(libre)}» en el título, la descripción y los lotes de los <b>${mil(D.n)}</b> contratos abiertos.` : z && !m ? `Ahora no hay contratos${q} en ${z}. En toda España hay <b>${mil(n)}</b>.` : `<b>${mil(m)}</b> contrato${una ? "" : "s"}${una && !k && !sec ? " público" : q} ${cuando}${z ? " en " + z : ""}.${z ? ` En toda España, ${mil(n)}.` : med ? ` La mitad no pasa de ${eur(med)}.` : ""}`;
    chis.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.k === k))); barre(); sobre = "-"; rotula(""); ejemplos(A, z);
  }
  function ejemplos(A, z) { const u = $("ejs"); if (!u) return; const M = +u.dataset.max || 3, B = A.length ? A : ["limp", "insta", "cate", "tran"], L = []; for (let i = 0; i < 6; i++) for (const a of B) { const x = D.act[a].ej[i]; if (x && x.l >= hoy) L.push(x); }
    const S = (z ? [...L.filter(x => x.z === z), ...L.filter(x => x.z !== z)] : L).slice(0, M); u.closest("[data-ejs],section").hidden = !S.length; u.innerHTML = S.map(x => `<li><strong>${P.e(x.t)}</strong><span>${P.e(x.o)} · ${x.z === "Estatal" ? "Toda España" : x.z}</span><b>${mil(x.i)} €</b><small>Cierra el ${dia(x.l)}</small></li>`).join(""); }
  const cifras = () => { document.querySelectorAll("[data-s]").forEach(x => { if (D.sec[x.dataset.s]) x.textContent = mil(D.sec[x.dataset.s].n); }); document.querySelectorAll("[data-n]").forEach(x => { if (D.act[x.dataset.n]) x.textContent = mil(D.act[x.dataset.n].n); }); };
  const baja = u => fetch(u, { signal: AbortSignal.timeout(9000) }).then(r => r.ok ? r.json() : null).then(d => { if (d && d.act && d.z && (!D || d.fecha > D.fecha)) { D = d; pinta(); cifras(); } }).catch(() => { });

  // ---------- buscador de actividad ----------
  let O = [], sel = -1; const abre = s => { lis.hidden = !s; inp.setAttribute("aria-expanded", String(s)); if (!s) { sel = -1; inp.removeAttribute("aria-activedescendant"); } };
  const elige = x => { k = x; libre = ""; if (inp) { inp.value = x ? P.LIN.find(l => l[0] === x)[1] : ""; abre(false); } $("er").textContent = ""; pinta(); };
  if (inp) {
    const marca = () => { [...lis.children].forEach((o, i) => { o.setAttribute("aria-selected", String(i === sel)); if (i === sel) { inp.setAttribute("aria-activedescendant", o.id); o.scrollIntoView({ block: "nearest" }); } }); };
    const llena = () => { const q = inp.value.trim(); O = q.length > 1 ? (P.busca(q) || []).filter(x => x !== "propia" && x !== "otros").slice(0, 6) : []; sel = -1; lis.innerHTML = O.map((x, i) => { const [, n, d] = P.LIN.find(l => l[0] === x); return `<li role="option" id="op${i}" aria-selected="false" data-i="${i}"><span><strong>${P.e(n)}</strong><small>${P.e(d)}</small></span>${D && D.act[x] ? `<b>${mil(D.act[x].n)}</b>` : ""}</li>`; }).join(""); abre(O.length > 0); };
    let tt; inp.addEventListener("input", () => { k = null; libre = ""; $("er").textContent = ""; llena(); clearTimeout(tt); tt = setTimeout(() => { const q = inp.value.trim(); if (k) return; libre = q.length > 2 && !O.length ? q : ""; pinta(); }, 600); });
    inp.addEventListener("keydown", e => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { if (lis.hidden) llena(); if (O.length) { e.preventDefault(); sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + O.length + (sel < 0 && e.key === "ArrowUp" ? 1 : 0)) % O.length; marca(); } } else if (e.key === "Enter" && !lis.hidden) { e.preventDefault(); elige(O[Math.max(0, sel)]); } else if (e.key === "Escape" && !lis.hidden) { e.preventDefault(); abre(false); } });
    inp.addEventListener("blur", () => setTimeout(() => abre(false), 150)); lis.addEventListener("pointerdown", e => { const o = e.target.closest("[data-i]"); if (o) { e.preventDefault(); elige(O[+o.dataset.i]); } });
  }
  chis.forEach(b => b.onclick = () => elige(k === b.dataset.k ? null : b.dataset.k)); zo.onchange = () => { sobre = ""; pinta(); };
  // La página de la beta recuerda lo elegido, también si se llega desde la cabecera, la barra del móvil o el pie.
  const apunta = q => { const L = k ? [k] : base.length ? base : ["propia"]; try { sessionStorage.setItem("busqueda", JSON.stringify({ t: D ? $("viv").textContent : "", a: k ? P.LIN.find(x => x[0] === k)[1] : nom || q, s: window.MOTOR.LINEAS[L[0]].g, z: zo.value })); } catch { } };
  document.querySelectorAll('a[href="/acceso/#registro"]').forEach(a => a.addEventListener("click", () => { if (k || base.length || zo.value) apunta(""); }));
  f.onsubmit = e => { e.preventDefault(); const q = inp ? inp.value.trim() : ""; if (inp && !k && q.length > 1) { const x = (P.busca(q) || []).filter(y => y !== "propia" && y !== "otros"); if (x.length) k = x[0]; }
    if (!k && !base.length && q.length < 2) { if (zo.value) apunta(""); else try { sessionStorage.removeItem("busqueda"); } catch { } location.href = "/acceso/#registro"; return; } // El botón lleva a la beta aunque no se haya elegido actividad.
    const a = P.lee(), L = k ? [k] : base.length ? base : ["propia"]; P.guarda({ ...a, lineas: L, propias: L[0] === "propia" ? [q.slice(0, 59)] : a.propias || [], zonas: zo.value ? [zo.value] : [] }); pinta(); apunta(q); location.href = "/acceso/#registro"; };
  const u = new URLSearchParams(location.search).get("a"), b = P.lee(); if (u && P.LIN.some(x => x[0] === u)) { k = u; if (inp) inp.value = P.LIN.find(x => x[0] === u)[1]; } if (f.dataset.zona) zo.value = f.dataset.zona; else if (b.zonas && b.zonas.length === 1) zo.value = b.zonas[0];
  document.querySelectorAll("[data-a]").forEach(x => x.addEventListener("click", e => { e.preventDefault(); elige(x.dataset.a); f.scrollIntoView({ block: "center", behavior: quieto.matches ? "auto" : "smooth" }); chis.find(b => b.dataset.k === x.dataset.a)?.focus({ preventScroll: true }); }));
  mide(); baja("/portada.json").then(() => baja(window.CONFIG.url + "/storage/v1/object/public/publico/portada.json"));
})();
