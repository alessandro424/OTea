// Respuestas del registro. Se guardan en el navegador hasta que se crea la empresa.
(() => {
  const L = window.MOTOR ? window.MOTOR.LINEAS : {}, K = "perfil";
  const LIN = Object.entries(L).map(([k, x]) => [k, x.n, x.d]);
  const GRUPOS = ["Obras y mantenimiento", "Limpieza y medio ambiente", "Ingeniería y consultoría", "Tecnología", "Educación y servicios sociales", "Salud", "Alimentación y hostelería", "Transporte y vehículos", "Comunicación, cultura y deporte", "Seguridad y emergencias", "Suministros", "Seguros, finanzas e inmuebles", "Otros"].map(g => [g, LIN.filter(([k]) => L[k].g === g)]);
  const sinT = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  // Texto por el que se encuentra cada actividad: su nombre, lo que incluye, sus palabras y los nombres de sus códigos CPV.
  const texto = {}; const halla = q => { const Q = sinT(q).split(/[^a-z0-9ñ]+/).filter(x => x.length > 1).map(x => x.length > 4 ? x.replace(/(es|s)$/, "") : x); return Q.length ? LIN.filter(([k, n, d]) => { const p = window.MOTOR.PALABRAS[k], T = texto[k] ??= [...new Set(sinT([n, d, L[k].b || "", ...p.f.flat(), ...p.m.flat(), ...Object.values(p.c)].join(" ")).split(/[^a-z0-9ñ]+/))]; return Q.every(x => T.some(t => t.startsWith(x) || t.length > 5 && x.startsWith(t))); }).map(x => x[0]) : null; };
  // Si con todas las palabras no sale nada, se quitan las de relleno («empresa de limpieza») y se prueba el oficio por su raíz («cerrajero», cerrajería).
  const RELLENO = /^(somos|soy|una?|mi|nuestra|empresas?|autonom[oa]s?|servicios?|trabajos?|hago|hacemos|hacer|nos|dedic\w+|ofre\w+|de|del|la|el|los|las|al?|y|e|en|para|con|por|que)$/;
  const busca = q => { const R = halla(q); if (!R || R.length) return R; const L = sinT(q).split(/[^a-z0-9ñ]+/).filter(x => x && !RELLENO.test(x)).map(x => x.length > 6 ? x.replace(/er[oa]s?$/, "er") : x); return halla(L.join(" ")) || []; };
  const CCAA = ["Andalucía", "Aragón", "Asturias", "Canarias", "Cantabria", "Castilla y León", "Castilla-La Mancha", "Cataluña", "Ceuta", "Comunitat Valenciana", "Extremadura", "Galicia", "Illes Balears", "La Rioja", "Madrid", "Melilla", "Murcia", "Navarra", "País Vasco"];
  const e = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const opciones = (X, tipo, n, si, corto) => X.map(([v, t, d]) => `<label class="op${corto ? " c" : ""}"><input type="${tipo}" name="${n}" value="${e(v)}"${si.map(String).includes(String(v)) ? " checked" : ""}><span><strong>${e(t)}</strong>${d && !corto ? `<small>${e(d)}</small>` : ""}</span></label>`).join("");
  const lee = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch { return {}; } };
  const guarda = p => { try { localStorage.setItem(K, JSON.stringify(p)); } catch { } };
  const olvida = () => { try { localStorage.removeItem(K); } catch { } };
  // De respuestas a criterios de puntuación, y al revés.
  const criterios = p => ({ lineas: Object.fromEntries(LIN.map(([k]) => [k, p.lineas.includes(k) ? 1 : 0])), propias: p.propias || [], zonas: p.zonas || [], norte: false, min: p.min, ute: p.ute, max: p.sola ? p.ute : Math.max(3000000, p.ute * 3), certs: p.certs || [], factura: p.factura || 0, nueva: !!p.nueva, sola: !!p.sola, desc: p.desc || "" });
  const respuestas = (c, nombre) => ({ nombre, lineas: Object.keys(c.lineas || {}).filter(k => c.lineas[k] && L[k]), propias: c.propias || [], zonas: c.zonas || [], min: c.min, ute: c.ute, certs: c.certs || [], factura: c.factura || 0, nueva: !!c.nueva, sola: !!c.sola, desc: c.desc || "" });
  window.PERFIL = { LIN, GRUPOS, busca, CCAA, e, opciones, lee, guarda, olvida, criterios, respuestas };
})();
