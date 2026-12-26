// Respuestas del registro. Se guardan en el navegador hasta que se crea la empresa.
(() => {
  const L = window.MOTOR ? window.MOTOR.LINEAS : {}, K = "perfil";
  const LIN = Object.entries(L).map(([k, x]) => [k, x.n, x.d]);
  const GRUPOS = ["Obras y mantenimiento", "Limpieza y medio ambiente", "Ingeniería y consultoría", "Tecnología", "Educación y servicios sociales", "Salud", "Alimentación y hostelería", "Transporte y vehículos", "Comunicación, cultura y deporte", "Seguridad y emergencias", "Suministros", "Seguros, finanzas e inmuebles", "Otros"].map(g => [g, LIN.filter(([k]) => L[k].g === g)]);
  const sinT = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  // Texto por el que se encuentra cada actividad: su nombre, lo que incluye, sus palabras y los nombres de sus códigos CPV.
  const parte = s => sinT(s).split(/[^a-z0-9ñ]+/), casa = (x, T) => T.some(t => t.startsWith(x) || t.length > 5 && x.startsWith(t));
  const texto = {}, textoDe = ([k, n, d]) => { const p = window.MOTOR.PALABRAS[k]; return texto[k] ??= [...new Set(parte([n, d, L[k].b || "", ...p.f.flat(), ...p.m.flat(), ...Object.values(p.c)].join(" ")))]; };
  const RELLENO = /^(somos|soy|una?|mi|nuestra|empresas?|negocios?|autonom[oa]s?|servicios?|trabajos?|ventas?|hago|hacemos|hacer|nos|dedic\w+|ofre\w+|del?|la|el|los|las|al?|y|e|en|para|con|por|que)$/;
  // Primero, las actividades que cumplen todas las palabras. Si no hay, se quitan las de relleno («empresa de limpieza»), se prueba el oficio
  // por su raíz («cerrajero», cerrajería) y ganan las que cumplen más, mejor si es la primera («catering para colegios»). Delante, las que llevan esas palabras en el nombre.
  const busca = q => { const raiz = x => x.length > 4 ? x.replace(/(es|s)$/, "") : x, W = parte(q).filter(x => x.length > 1), Q = W.map(raiz); if (!Q.length) return null;
    const U = W.filter(x => !RELLENO.test(x)).map(x => x.length > 6 ? x.replace(/er[oa]s?$/, "er") : raiz(x)), P = U.length ? U : Q, orden = V => { const b = x => P.filter(w => casa(w, parte(x[1]))).length; return V.sort((x, y) => b(y) - b(x)).map(x => x[0]); };
    const T = LIN.filter(x => Q.every(w => casa(w, textoDe(x)))); if (T.length || !U.length) return orden(T);
    const C = LIN.map(x => [x, U.filter(w => casa(w, textoDe(x))).length]), mx = Math.max(...C.map(x => x[1])); if (!mx) return []; const V = C.filter(x => x[1] === mx).map(x => x[0]), V1 = V.filter(x => casa(U[0], textoDe(x))); return orden(V1.length ? V1 : V); };
  const CCAA = ["Andalucía", "Aragón", "Asturias", "Canarias", "Cantabria", "Castilla y León", "Castilla-La Mancha", "Cataluña", "Ceuta", "Comunitat Valenciana", "Extremadura", "Galicia", "Illes Balears", "La Rioja", "Madrid", "Melilla", "Murcia", "Navarra", "País Vasco"];
  const e = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const opciones = (X, tipo, n, si, corto) => X.map(([v, t, d]) => `<label class="op${corto ? " c" : ""}"><input type="${tipo}" name="${n}" value="${e(v)}"${si.map(String).includes(String(v)) ? " checked" : ""}><span><strong>${e(t)}</strong>${d && !corto ? `<small>${e(d)}</small>` : ""}</span></label>`).join("");
  const lee = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch { return {}; } };
  const guarda = p => { try { localStorage.setItem(K, JSON.stringify(p)); } catch { } };
  const olvida = () => { try { localStorage.removeItem(K); } catch { } };
  // De respuestas a criterios de puntuación, y al revés. Con otra empresa se llega, como mucho, al triple de lo que se puede en solitario.
  const criterios = p => ({ lineas: Object.fromEntries(LIN.map(([k]) => [k, p.lineas.includes(k) ? 1 : 0])), propias: p.propias || [], zonas: p.zonas || [], norte: false, min: p.min, ute: p.ute, max: p.sola ? p.ute : p.ute * 3, certs: p.certs || [], factura: p.factura || 0, nueva: !!p.nueva, sola: !!p.sola, desc: p.desc || "" });
  const respuestas = (c, nombre) => ({ nombre, lineas: Object.keys(c.lineas || {}).filter(k => c.lineas[k] && L[k]), propias: c.propias || [], zonas: c.zonas || [], min: c.min, ute: c.ute, certs: c.certs || [], factura: c.factura || 0, nueva: !!c.nueva, sola: !!c.sola, desc: c.desc || "" });
  window.PERFIL = { LIN, GRUPOS, busca, CCAA, e, opciones, lee, guarda, olvida, criterios, respuestas };
})();
