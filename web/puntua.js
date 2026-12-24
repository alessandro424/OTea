// Demostración de la puntuación: el mismo motor de la aplicación con tres contratos de ejemplo.
(() => {
  const $ = i => document.getElementById(i), P = window.PERFIL, M = window.MOTOR, f = $("pun"); if (!f) return;
  const lim = new Date(Date.now() + 19 * 864e5).toLocaleDateString("sv"), B = { id: "e", o: "Ayuntamiento", lim, est: "Abierta" };
  const E = [{ ...B, t: "Servicio de limpieza de colegios públicos", ccaa: "Andalucía", imp: 180000, cpv: ["90911200"], proc: "Abierto simplificado" }, { ...B, t: "Obras de reforma del centro de salud", ccaa: "Galicia", imp: 740000, cpv: ["45215100"], proc: "Abierto" }, { ...B, t: "Suministro de ordenadores portátiles", ccaa: "Madrid", imp: 48000, cpv: ["30213100"], proc: "Abierto simplificado" }], K = ["limp", "obra", "ofic"], MX = { encaje: 45, tamano: 15, territorio: 15, competencia: 15, plazo: 10 };
  $("pa").innerHTML = P.GRUPOS.map(([g, X]) => `<optgroup label="${g}">${X.filter(x => x[0] !== "propia" && x[0] !== "otros").map(([k, n]) => `<option value="${k}">${P.e(n)}</option>`).join("")}</optgroup>`).join(""); $("pz").innerHTML += P.CCAA.map(c => `<option>${c}</option>`).join(""); $("pa").value = "limp"; $("pz").value = "Andalucía";
  const pinta = () => { const l = E[+f.elements.con.value], u = +$("pu").value, r = M.puntuar(l, P.criterios({ lineas: [$("pa").value], zonas: $("pz").value ? [$("pz").value] : [], min: 12000, ute: u, nueva: $("pn").checked }), { hoy: new Date() });
    $("pt").textContent = r.pt; $("pt").className = "n " + ({ verde: "si", ambar: "qz" }[r.ver] || ""); $("pv").textContent = { verde: "Encaja contigo", ambar: "Merece una revisión" }[r.ver] || "No es para ti";
    for (const k in MX) { $("b-" + k).style.transform = `scaleX(${r.s[k] / MX[k]})`; $("v-" + k).textContent = Math.round(r.s[k]) + " de " + MX[k]; }
    $("pc").textContent = r.tope ? `Las barras suman ${Math.round(r.suma)}, pero se queda en ${r.pt} porque ${r.tope}.` : "";
    $("pr").innerHTML = r.pros.slice(0, 3).map(x => `<li>${P.e(x)}</li>`).join("") + r.contras.slice(0, 2).map(x => `<li class="no">${P.e(x)}</li>`).join(""); };
  f.addEventListener("change", e => { if (e.target.name === "con") { $("pa").value = K[+e.target.value]; $("pz").value = E[+e.target.value].ccaa; } pinta(); }); f.onsubmit = e => e.preventDefault(); pinta();
})();
