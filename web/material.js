// Material de la empresa (catálogos, presentaciones, memorias). Los archivos se leen en el navegador y no se suben: solo se guarda su texto, sin correos, teléfonos ni DNI.
// La primera parte son reglas sin pantalla (se prueban en pruebas/material.js); la segunda pinta y guarda.
(() => {
  const TOPE = { mb: 15, archivos: 8, letras: 60000, total: 240000, abierto: 4e7 };
  // El mismo filtro está en supabase/functions/asistente/index.ts; una prueba comprueba que coinciden.
  const NIF = "TRWAGMYFPDXBNJZSQVHLCKE", esDni = m => { const n = m.replace(/\D/g, ""), l = /[a-z]$/i.exec(m)[0].toUpperCase(); return n.length === 8 && /\d-?[A-Z]$/.test(m) || NIF[n % 23] === l; };
  const quita = s => { let n = 0; const X = () => { n++; return " "; };
    const t = String(s ?? "").replace(/[^\s@<>]+@[^\s@<>]+\.\w+/g, X).replace(/\bES\d{2}(?:[ -]?\d{4}){5}\b/gi, X)
      .replace(/\b(?:D\.?N\.?I|N\.?I\.?E|N\.?I\.?F|pasaporte)\b\.?(?:\s*(?:n[ºo°]\.?|n[uú]m(?:ero)?\.?|:))*\s*(?:[A-Z]{1,3}[ -]?)?\d[\d. -]{4,11}\d(?:[ -]?[A-Z]\b)?/gi, X)
      .replace(/\b\d{1,2}\.?\d{3}\.?\d{3}(?:[- ]?[A-Z]|[a-z])\b/g, m => esDni(m) ? X() : m).replace(/\b[XYZ][- ]?\d{7}[- ]?[A-Z]\b/gi, X)
      .replace(/\+\d{1,3}(?:[ .-]?\d){7,12}\b/g, X).replace(/(?:\+?34[\s.-]?)?\b[6-9](?:[^\S\n.-]?[.-]?\d){8}\b(?!\s*(?:€|eur))/gi, X);
    return [t, n]; };
  // Junta espacios y quita las cabeceras y pies que se repiten en todas las páginas.
  const ordena = t => { const L = String(t).replace(/\r/g, "\n").replace(/[\u0000-\u0008\u000b-\u001f\u007f\u00ad\u200b-\u200f\ufeff]/g, "").split("\n").map(x => x.replace(/[^\S\n]+/g, " ").trim()), N = {}, V = {}; for (const x of L) if (x.length > 7) N[x] = (N[x] || 0) + 1; return L.filter(x => !(N[x] > 3) || !V[x] && (V[x] = 1)).join("\n").replace(/\n{3,}/g, "\n\n").trim(); };
  // Un currículo es de una persona, no de la empresa: no se admite.
  const personal = (n, t) => /curr[ií]cul|(^|[^a-z])cv([^a-z]|$)|n[oó]mina|(^|[^a-z])(dni|nie|pasaporte)([^a-z]|$)|vida laboral/i.test(n) || /^\W{0,20}(curr[ií]culum|vida laboral|n[oó]mina)/i.test(t.slice(0, 200));
  const xml = s => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16) || 32)).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d || 32)).replace(/&(lt|gt|quot|apos|amp);/g, (_, k) => ({ lt: "<", gt: ">", quot: '"', apos: "'", amp: "&" })[k]);
  const fallo = m => Object.assign(new Error(m), { claro: 1 });
  async function infla(b) { const L = new Blob([b]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(), T = []; let n = 0; for (;;) { const { done, value } = await L.read(); if (done) break; n += value.length; if (n > TOPE.abierto) { L.cancel(); throw fallo("El archivo es demasiado grande por dentro."); } T.push(value); } return new Uint8Array(await new Blob(T).arrayBuffer()); }
  // Lee de un ZIP solo las partes que se piden, por su índice final.
  async function abre(b, quiere) { const v = new DataView(b.buffer, b.byteOffset, b.length), F = {}; let p = b.length - 22; while (p >= 0 && v.getUint32(p, true) !== 0x06054b50) p--; if (p < 0) throw new Error("zip"); let n = v.getUint16(p + 10, true); p = v.getUint32(p + 16, true);
    while (n-- > 0 && v.getUint32(p, true) === 0x02014b50) { const m = v.getUint16(p + 10, true), t = v.getUint32(p + 20, true), l = v.getUint16(p + 28, true), x = v.getUint16(p + 30, true), c = v.getUint16(p + 32, true), o = v.getUint32(p + 42, true), k = new TextDecoder().decode(b.subarray(p + 46, p + 46 + l));
      if (quiere.test(k)) { const i = o + 30 + v.getUint16(o + 26, true) + v.getUint16(o + 28, true), d = b.subarray(i, i + t); F[k] = new TextDecoder().decode(m ? await infla(d) : d); } p += 46 + l + x + c; } return F; }
  const deXml = (x, a) => xml(x.replace(new RegExp(`<${a}:t(?:\\s[^>]*)?>([^<]*)</${a}:t>|</${a}:p>|<${a}:(?:br|cr|tab)\\b[^>]*>|<[^>]*>`, "g"), (m, t) => t != null ? t : m === `</${a}:p>` || m.startsWith(`<${a}:br`) ? "\n" : /:(cr|tab)/.test(m) ? " " : ""));
  async function dePdf(b, pdf, tope = TOPE.letras) { const L = await pdf(), T = [], d = await L.getDocument({ data: b, isEvalSupported: false, disableFontFace: true, verbosity: 0 }).promise.catch(x => { throw fallo(/password/i.test(x.name + x.message) ? "El PDF tiene contraseña. Guárdalo sin ella y vuelve a añadirlo." : "No se ha podido abrir el PDF."); });
    try { let n = 0; for (let i = 1; i <= Math.min(d.numPages, tope > TOPE.letras ? 600 : 300) && n < tope * 1.2; i++) { const g = await d.getPage(i), c = await g.getTextContent(); const s = c.items.map(x => (x.str || "") + (x.hasEOL ? "\n" : "")).join(""); T.push(s); n += s.length; g.cleanup(); } } finally { d.loadingTask.destroy(); } return T.join("\n\n"); }
  // Devuelve { n: nombre, t: texto limpio, q: datos quitados, c: si se ha cortado }.
  // Con «P» lee un pliego: admite más texto y no mira si es un documento personal, porque es público.
  async function lee(f, pdf, P) {
    const TL = P ? P.letras : TOPE.letras, TM = P ? P.mb : TOPE.mb;
    const n = quita(f.name.replace(/[<>\u0000-\u001f]/g, " "))[0].replace(/\s+/g, " ").trim().slice(0, 100) || "Documento"; if (!f.size) throw fallo("El archivo está vacío."); if (f.size > TM * 1e6) throw fallo(P ? `«${n}» pesa más de ${TM} MB.` : `Pesa más de ${TM} MB. Súbelo por partes o pega el texto.`);
    const b = new Uint8Array(await f.arrayBuffer()), h = [...b.subarray(0, 4)].map(x => x.toString(16).padStart(2, "0")).join(""); let t = "";
    if (h === "25504446") t = await dePdf(b, pdf, TL);
    else if (h === "504b0304") { let F; try { F = await abre(b, /^(word\/document\.xml|ppt\/slides\/slide\d+\.xml)$/); } catch (x) { throw x.claro ? x : fallo("No se ha podido abrir el archivo."); } const w = F["word/document.xml"], D = Object.keys(F).filter(k => k.startsWith("ppt/")).sort((x, y) => x.match(/\d+/) - y.match(/\d+/)); if (!w && !D.length) throw fallo("Ese tipo de archivo no lo leemos. Usa PDF, Word, PowerPoint o texto."); t = w ? deXml(w, "w") : D.map(k => deXml(F[k], "a")).join("\n\n"); }
    else if (h === "d0cf11e0") throw fallo("Es un formato antiguo de Office. Guárdalo como PDF, .docx o .pptx.");
    else { try { t = new TextDecoder("utf-8", { fatal: true }).decode(b); } catch { t = new TextDecoder("windows-1252").decode(b); } if ((t.slice(0, 4000).match(/[\u0000-\u0008\u000e-\u001f\ufffd]/g) || []).length > 3) throw fallo("Ese tipo de archivo no lo leemos. Usa PDF, Word, PowerPoint o texto."); }
    t = ordena(t); if (t.length < (P ? 500 : 60)) throw fallo(P ? `No hemos encontrado texto en «${n}». Si es un documento escaneado, no podemos leerlo.` : "No hemos encontrado texto. Si es un documento escaneado, pega lo importante en el recuadro de arriba."); if (!P && personal(f.name, t)) throw fallo("Parece un documento personal, como un currículo o una nómina. No lo hemos añadido.");
    const [x, q] = quita(t), y = ordena(x); return { n, t: y.slice(0, TL), q, c: y.length > TL };
  }
  const PLIEGO = { mb: 25, letras: 480000 };
  const PURO = { TOPE, PLIEGO, quita, ordena, personal, abre, deXml, lee, sinContacto: s => quita(s)[0] };
  if (typeof module !== "undefined") { module.exports = PURO; return; }

  /* ---------- pantalla ---------- */
  const e = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]), clave = () => Math.random().toString(36).slice(2, 10);
  let L; const pdf = () => L ??= import("/leepdf/pdf.js").then(m => { m.GlobalWorkerOptions.workerSrc = "/leepdf/pdf.worker.js"; return m; }).catch(() => { L = null; throw fallo("No se ha podido cargar el lector de PDF. Comprueba tu conexión."); });
  const mil = n => n.toLocaleString("es-ES", { useGrouping: "always" }), pag = n => { const p = Math.max(1, Math.round(n / 2600)); return p === 1 ? "1 página de texto" : `Unas ${mil(p)} páginas de texto`; };
  // Lista de archivos con lo que se va a enviar a la vista. «M» es la lista viva y «cambia» avisa de cada cambio.
  function panel(z, M, cambia) {
    let va = 0, er = [];
    const pinta = foco => { z.innerHTML = `<label class="mta${va ? " va" : ""}"><input type="file" id="mf" multiple accept=".pdf,.docx,.pptx,.txt,.md,.csv"${va ? " disabled" : ""}><span><strong>${va ? "Leyendo…" : "Añadir archivos"}</strong><small>PDF, Word, PowerPoint o texto. Hasta ${TOPE.archivos} archivos de ${TOPE.mb} MB.</small></span></label><ul class="mtl">${M.map((x, i) => `<li><div><strong>${e(x.n)}</strong><small>${pag(x.t.length)}${x.q ? `. Hemos quitado ${x.q === 1 ? "1 dato personal" : `${mil(x.q)} datos personales`}` : ""}${x.c ? ". Solo la primera parte: era muy largo" : ""}</small><details><summary>Ver el texto que guardamos</summary><pre tabindex="0">${e(x.t.slice(0, 6000))}${x.t.length > 6000 ? "…" : ""}</pre></details></div><button type="button" class="lnk" data-mx="${i}" aria-label="Quitar ${e(x.n)}">Quitar</button></li>`).join("")}</ul><p class="mal peq" role="alert">${er.map(e).join("<br>")}</p>`; if (foco) z.querySelector("#mf")?.focus({ preventScroll: true }); };
    const suma = async F => { if (va) return; va = 1; er = []; pinta(); for (const f of F) try { if (M.length >= TOPE.archivos) throw fallo(`Caben ${TOPE.archivos} archivos como mucho.`); const x = await lee(f, pdf), hay = M.reduce((a, y) => a + y.t.length, 0); if (M.some(y => y.t === x.t)) throw fallo("Ya lo habías añadido."); if (hay + x.t.length > TOPE.total) throw fallo("Es demasiado texto en total. Quita algún archivo."); M.push({ k: clave(), f: new Date().toLocaleDateString("sv"), ...x }); } catch (x) { if (!x.claro) console.error(x); er.push(`${f.name}: ${x.claro ? x.message : "no se ha podido leer."}`); } va = 0; pinta(1); cambia(); };
    z.onchange = v => { if (v.target.id === "mf") { const F = [...v.target.files]; if (F.length) suma(F); } v.stopPropagation(); }; z.onclick = v => { const b = v.target.closest("[data-mx]"); if (b) { M.splice(+b.dataset.mx, 1); er = []; pinta(1); cambia(); } };
    z.ondragover = v => { v.preventDefault(); z.classList.add("en"); }; z.ondragleave = () => z.classList.remove("en"); z.ondrop = v => { v.preventDefault(); z.classList.remove("en"); if (v.dataTransfer.files.length) suma([...v.dataTransfer.files]); };
    pinta(); return { va: () => !!va };
  }
  // Cada texto va en su fila, separada por empresa como el resto de sus datos. config/material es el índice.
  const fila = (emp, k) => ({ empresa_id: emp, col: "fichas", id: "material:" + k }), ok = ({ error, data }) => { if (error) throw error; return data; }, INDICE = { col: "config", id: "material" };
  const trae = async (sb, emp) => { const d = ok(await sb.from("docs").select("data").match({ empresa_id: emp, ...INDICE }).maybeSingle()), l = (d && d.data.lista) || []; return (await Promise.all(l.map(async x => { const y = ok(await sb.from("docs").select("data").match(fila(emp, x.k)).maybeSingle()); return y && { ...x, t: y.data.t || "" }; }))).filter(Boolean); };
  async function guarda(sb, emp, M, antes = []) {
    for (const x of M) if (!antes.some(y => y.k === x.k)) ok(await sb.from("docs").upsert({ ...fila(emp, x.k), data: { n: x.n, t: x.t } }));
    ok(await sb.from("docs").upsert({ empresa_id: emp, ...INDICE, data: { lista: M.map(({ k, n, f, q, c }) => ({ k, n, f, q, c })) } }));
    for (const x of antes) if (!M.some(y => y.k === x.k)) ok(await sb.from("docs").delete().match(fila(emp, x.k)));
  }
  window.MATERIAL = { ...PURO, clave, panel, trae, guarda, pliego: f => lee(f, pdf, PLIEGO) };
})();
