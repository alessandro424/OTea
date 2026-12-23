// Respuestas del registro. Se guardan en el navegador hasta que se crea la empresa.
(() => {
  const L = window.MOTOR ? window.MOTOR.LINEAS : {}, K = "perfil";
  const LIN = Object.entries(L).map(([k, x]) => [k, x.n, x.d]);
  const CCAA = ["Andalucía", "Aragón", "Asturias", "Canarias", "Cantabria", "Castilla y León", "Castilla-La Mancha", "Cataluña", "Ceuta", "Comunitat Valenciana", "Extremadura", "Galicia", "Illes Balears", "La Rioja", "Madrid", "Melilla", "Murcia", "Navarra", "País Vasco"];
  const e = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const opciones = (X, tipo, n, si, corto) => X.map(([v, t, d]) => `<label class="op${corto ? " c" : ""}"><input type="${tipo}" name="${n}" value="${e(v)}"${si.map(String).includes(String(v)) ? " checked" : ""}><span><strong>${e(t)}</strong>${d && !corto ? `<small>${e(d)}</small>` : ""}</span></label>`).join("");
  const lee = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch { return {}; } };
  const guarda = p => { try { localStorage.setItem(K, JSON.stringify(p)); } catch { } };
  const olvida = () => { try { localStorage.removeItem(K); } catch { } };
  // De respuestas a criterios de puntuación, y al revés.
  const criterios = p => ({ lineas: Object.fromEntries(LIN.map(([k]) => [k, p.lineas.includes(k) ? 1 : 0])), propias: p.propias || [], zonas: p.zonas || [], norte: false, min: p.min, ute: p.ute, max: p.sola ? p.ute : Math.max(3000000, p.ute * 3), certs: p.certs || [], factura: p.factura || 0, nueva: !!p.nueva, sola: !!p.sola });
  const respuestas = (c, nombre) => ({ nombre, lineas: Object.keys(c.lineas || {}).filter(k => c.lineas[k]), propias: c.propias || [], zonas: c.zonas || [], min: c.min, ute: c.ute, certs: c.certs || [], factura: c.factura || 0, nueva: !!c.nueva, sola: !!c.sola });
  window.PERFIL = { LIN, CCAA, e, opciones, lee, guarda, olvida, criterios, respuestas };
})();
