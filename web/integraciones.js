// Integraciones: solo se cuenta como disponible lo que ya funciona en la aplicación; lo demás lleva `pronto`.
const I = [
  { id: "int-excel", n: "Excel y hojas de cálculo", b: "Descarga tus listas con un botón: contratos, pipeline, renovaciones y competidores.", c: "Se baja un archivo CSV. Lo abren Excel, Google Sheets y LibreOffice, y sirve para importarlo en otros programas." },
  { id: "int-calendario", n: "Tu calendario", b: "Lleva los cierres de plazo y las tareas a la agenda que ya usas.", c: "Descargas un archivo de calendario y lo abres en Google Calendar, Outlook o el calendario de Apple. Si cambia una fecha, vuelve a descargarlo." },
  { id: "int-carpeta", n: "Tus carpetas en la nube", b: "Enlaza cada certificado o documento desde donde ya lo guardas.", c: "Pega el enlace de Google Drive, OneDrive, SharePoint o Dropbox. El archivo no se mueve de tu carpeta." },
  { id: "int-fuentes", n: "Portales oficiales", b: "Los anuncios llegan solos cada mañana, sin configurar nada.", c: "Leemos la Plataforma de Contratación del Sector Público, el diario europeo TED y los anuncios de Euskadi. Cada contrato enlaza con su anuncio oficial." },
  { id: "pregunta-a-claude", n: "Claude", pronto: true, b: "Pregunta por tus contratos, tu pipeline y tus competidores con tus palabras.", c: "Se conecta con un enlace personal desde los ajustes de Claude. Solo consulta: no cambia nada.", u: "/productos/pregunta-a-claude/" },
  { id: "int-mcp", n: "Otros asistentes de IA", pronto: true, b: "El mismo enlace servirá en otras aplicaciones que admitan conectores MCP.", c: "MCP es un estándar abierto para que un asistente consulte datos de otro programa." }
];
const F = [
  ["¿Se conecta con mi CRM o mi ERP?", "Todavía no de forma directa. Puedes descargar tus listas en CSV e importarlas en tu programa, si admite ese formato."],
  ["¿El calendario se actualiza solo?", "No. Es una descarga con las fechas de ese momento. Si algo cambia, descárgalo otra vez."],
  ["¿Necesito a alguien de informática?", "No. Excel, el calendario y los enlaces funcionan con un botón o copiando y pegando."],
  ["¿Quién puede ver lo que conecto?", "Solo las personas de tu empresa. Tus archivos siguen en tu carpeta y con sus propios permisos."]];
const PRONTO = '<span class="pro">Próximamente</span>';
const ficha = (ico, h) => x => `<li>${ico(x.id)}<${h}>${x.u ? `<a href="${x.u}">${x.n}</a>` : x.n}${x.pronto ? PRONTO : ""}</${h}><p>${x.b}</p>${h === "h3" ? `<p class="sec">${x.c}</p>` : ""}</li>`;
// Resumen para la portada.
const portada = ico => `<section id="integraciones"><div class="an"><div class="cabs"><h2>Funciona con lo que ya usas</h2><a href="/integraciones/">Ver todas las integraciones</a></div><ul class="inte">${I.map(ficha(ico, "strong")).join("")}</ul></div></section>`;
const pagina = ({ ico, cierre }) => `<!-- Integraciones: Excel, calendario, nube y asistentes de IA | Lleva tus licitaciones a Excel y a tu calendario, enlaza los documentos de tu nube y recibe cada mañana los anuncios de los portales oficiales. -->
{{cabecera}}<main><div class="an ind"><h1>Integraciones</h1><p class="ent">Usa {{nombre}} con tus hojas de cálculo, tu calendario y tus carpetas. No tienes que cambiar de herramientas.</p></div>
<section class="pega"><div class="an"><h2>Disponibles en la beta</h2><ul class="sec12 inp">${I.filter(x => !x.pronto).map(ficha(ico, "h3")).join("")}</ul></div></section>
<section><div class="an"><h2>Próximamente</h2><p class="sec ap">Ya están construidas y falta activarlas. Aún no tienen fecha.</p><ul class="sec12 inp">${I.filter(x => x.pronto).map(ficha(ico, "h3")).join("").replaceAll(PRONTO, "")}</ul></div></section>
<section><div class="an dosc"><h2>Preguntas frecuentes</h2><div>${F.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}</div></div></section>
${cierre}</main>{{pie}}<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: F.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) })}</script>`;
module.exports = { I, pagina, portada };
