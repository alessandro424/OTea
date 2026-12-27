// Hace un archivo .xlsx de verdad en el navegador, sin enviar nada a ningún sitio. Se prueba en pruebas/excel.js.
// Un .xlsx es un ZIP con unos cuantos XML dentro; aquí van sin comprimir, que es más simple y Excel lo abre igual.
(() => {
  const X = new TextEncoder(), TABLA = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
  const crc = b => { let c = ~0; for (const x of b) c = TABLA[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0; };
  function zip(F) {
    const T = [], C = []; let pos = 0;
    // La fecha interna es fija (1-1-2020): no le importa a nadie y así el mismo contenido da el mismo archivo.
    const parte = (firma, medio, n, b, c, fin = []) => { const v = new DataView(new ArrayBuffer(firma === 0x04034b50 ? 30 : 46)); let i = 0; const p4 = x => { v.setUint32(i, x, true); i += 4; }, p2 = x => { v.setUint16(i, x, true); i += 2; }; p4(firma); medio.forEach(p2); p2(20); p2(0x800); p2(0); p2(0); p2(0x5021); p4(c); p4(b.length); p4(b.length); p2(n.length); p2(0); fin.forEach(([t, x]) => t === 4 ? p4(x) : p2(x)); return new Uint8Array(v.buffer); };
    for (const [nombre, texto] of F) { const n = X.encode(nombre), b = typeof texto === "string" ? X.encode(texto) : texto, c = crc(b); C.push(parte(0x02014b50, [20], n, b, c, [[2, 0], [2, 0], [2, 0], [4, 0], [4, pos]]), n); const L = [parte(0x04034b50, [], n, b, c), n, b]; L.forEach(x => { pos += x.length; }); T.push(...L); }
    const tam = C.reduce((s, x) => s + x.length, 0), v = new DataView(new ArrayBuffer(22)); v.setUint32(0, 0x06054b50, true); v.setUint16(8, F.length, true); v.setUint16(10, F.length, true); v.setUint32(12, tam, true); v.setUint32(16, pos, true);
    const S = [...T, ...C, new Uint8Array(v.buffer)], R = new Uint8Array(S.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of S) { R.set(x, i); i += x.length; } return R;
  }
  // Quita lo que XML no admite. Un texto que empiece por = + - @ lleva un apóstrofo delante: así Excel nunca lo toma por una fórmula, ni al editarlo ni al guardarlo como CSV.
  const texto = s => { s = String(s ?? "").slice(0, 32000).replace(/[\ud800-\udbff][\udc00-\udfff]|[\u0000-\u0008\u000b\u000c\u000e-\u001f\ud800-\udfff\ufffe\uffff]/g, c => c.length > 1 ? c : ""); return /^\s*[=+\-@]/.test(s) ? "'" + s : s; };
  const xml = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const letra = n => (n > 25 ? letra(Math.floor(n / 26) - 1) : "") + String.fromCharCode(65 + n % 26);
  // Excel cuenta los días desde el 30-12-1899.
  const dia = s => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s || ""), t = m && Date.UTC(m[1], m[2] - 1, m[3]); return m && m[1] > 1900 && new Date(t).toISOString().slice(0, 10) === m[0] ? Math.round(t / 864e5) + 25569 : null; };
  // Un libro con una o varias hojas. Cada hoja: [nombre, columnas, filas]; cada columna: [título, ancho, tipo], con tipo "texto", "fecha", "euros", "numero" o "enlace".
  const PX = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', MX = "http://schemas.openxmlformats.org/spreadsheetml/2006/main", OX = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", KX = "http://schemas.openxmlformats.org/package/2006/", TX = "application/vnd.openxmlformats-officedocument.spreadsheetml.";
  function pagina(columnas, filas) {
    const E = { texto: 2, fecha: 3, euros: 4, numero: 5, enlace: 6 }, enl = [], celda = (v, c, f) => { const r = letra(c) + f, t = columnas[c][2], n = t === "fecha" ? dia(v) : typeof v === "number" && isFinite(v) ? v : null;
      if (t === "fecha" || t === "euros" || t === "numero") return n == null ? "" : `<c r="${r}" s="${E[t]}"><v>${n}</v></c>`;
      const s = texto(v); if (!s) return ""; const va = t === "enlace" && /^https?:\/\/\S+$/i.test(s) && s.length <= 2000; if (va) enl.push([r, s]);
      return `<c r="${r}" t="inlineStr" s="${va ? E.enlace : E.texto}"><is><t xml:space="preserve">${xml(s)}</t></is></c>`; };
    const cuerpo = filas.map((F, i) => `<row r="${i + 2}">${columnas.map((_, c) => celda(F[c], c, i + 2)).join("")}</row>`).join(""), rango = `A1:${letra(columnas.length - 1)}${filas.length + 1}`;
    return { rango, hoja: `${PX}<worksheet xmlns="${MX}" xmlns:r="${OX}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${columnas.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c[1]}" customWidth="1"/>`).join("")}</cols><sheetData><row r="1">${columnas.map((c, i) => `<c r="${letra(i)}1" t="inlineStr" s="1"><is><t>${xml(texto(c[0]))}</t></is></c>`).join("")}</row>${cuerpo}</sheetData><autoFilter ref="${rango}"/>${enl.length ? `<hyperlinks>${enl.map(([r], i) => `<hyperlink ref="${r}" r:id="rId${i + 1}"/>`).join("")}</hyperlinks>` : ""}</worksheet>`,
      rel: enl.length ? `${PX}<Relationships xmlns="${KX}relationships">${enl.map(([, u], i) => `<Relationship Id="rId${i + 1}" Type="${OX}/hyperlink" Target="${xml(u)}" TargetMode="External"/>`).join("")}</Relationships>` : "" };
  }
  function libros(H) {
    const xf = (num, letraN, x = "") => `<xf numFmtId="${num}" fontId="${letraN}" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyAlignment="1"><alignment vertical="top"${x}/></xf>`, ya = new Set();
    // Excel no admite dos hojas con el mismo nombre ni más de 31 letras.
    const L = H.map(([n, c, f], i) => { let k = texto(n).replace(/[\\/?*[\]:']/g, " ").slice(0, 31); if (ya.has(k.toLowerCase())) k = k.slice(0, 27) + " " + (i + 1); ya.add(k.toLowerCase()); return { n: xml(k), ...pagina(c, f) }; });
    return zip([
      ["[Content_Types].xml", `${PX}<Types xmlns="${KX}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${TX}sheet.main+xml"/>${L.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${TX}worksheet+xml"/>`).join("")}<Override PartName="/xl/styles.xml" ContentType="${TX}styles+xml"/></Types>`],
      ["_rels/.rels", `${PX}<Relationships xmlns="${KX}relationships"><Relationship Id="rId1" Type="${OX}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ["xl/workbook.xml", `${PX}<workbook xmlns="${MX}" xmlns:r="${OX}"><sheets>${L.map((h, i) => `<sheet name="${h.n}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets><definedNames>${L.map((h, i) => `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${h.n}'!${h.rango.replace(/([A-Z]+)(\d+)/g, "$$$1$$$2")}</definedName>`).join("")}</definedNames></workbook>`],
      ["xl/_rels/workbook.xml.rels", `${PX}<Relationships xmlns="${KX}relationships">${L.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${OX}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${L.length + 1}" Type="${OX}/styles" Target="styles.xml"/></Relationships>`],
      ["xl/styles.xml", `${PX}<styleSheet xmlns="${MX}"><numFmts count="2"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="#,##0.00\\ &quot;€&quot;"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><u/><sz val="11"/><color rgb="FF0563C1"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>${xf(0, 1, ' wrapText="1"')}${xf(0, 0, ' wrapText="1"')}${xf(164, 0)}${xf(165, 0)}${xf(0, 0)}${xf(0, 2)}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
      ...L.flatMap((h, i) => [[`xl/worksheets/sheet${i + 1}.xml`, h.hoja], ...(h.rel ? [[`xl/worksheets/_rels/sheet${i + 1}.xml.rels`, h.rel]] : [])])
    ]);
  }
  const libro = (hoja, columnas, filas) => libros([[hoja, columnas, filas]]);
  // El pipeline, con los mismos datos que se envían a un CRM: sin notas, comentarios, tareas ni precio propio.
  const COLUMNAS = [["Título", 60, "texto"], ["Organismo", 36, "texto"], ["Importe sin IVA", 17, "euros"], ["Fecha límite", 13, "fecha"], ["Comunidad", 20, "texto"], ["Etapa", 19, "texto"], ["Puntuación", 12, "numero"], ["Responsable", 20, "texto"], ["Enlace oficial", 46, "enlace"], ["Identificador", 28, "texto"]];
  // L: [identificador, oportunidad, lo que dice hoy el anuncio o null].
  const pipeline = L => libro("Pipeline", COLUMNAS, L.map(([i, s, h]) => { const c = h || s.crm || {}; return [s.t || "Contrato sin título", s.o, c.imp ?? s.imp, "lim" in c ? c.lim : s.lim, c.ccaa || s.ccaa, s.estado, c.pt, s.responsable, s.url, i]; }));
  globalThis.EXCEL = { libro, libros, pipeline, COLUMNAS, zip };
})();
