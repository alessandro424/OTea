// Integraciones: solo se cuenta como disponible lo que ya funciona en la aplicación; lo demás lleva `pronto`.
// `p`: sale también en el resumen de la portada. El estado de HubSpot depende de sus claves en Supabase (ver README). De Claude, ChatGPT y Gemini se dice en qué versión funcionan: cambia a menudo (ver README, «Conector para asistentes de IA»).
const I = [
  { id: "int-excel", n: "Excel", p: 1, b: "Descarga tu pipeline con sus fechas e importes, listo para ordenar y sumar.", c: "También puedes bajar en CSV los contratos, las renovaciones y los competidores, y abrirlos en Google Sheets o LibreOffice." },
  { id: "int-calendario", n: "Tu calendario", p: 1, b: "Lleva los cierres de plazo y las tareas a la agenda que ya usas.", c: "Descargas un archivo y lo abres en Google Calendar, Outlook o el calendario de Apple. Si cambia una fecha, descárgalo otra vez." },
  { id: "int-crm", n: "Odoo", p: 1, b: "Al solicitar un contrato se crea la oportunidad en Odoo, y se actualiza al cambiar de etapa.", c: "Desde la versión 15, con una clave de API. En Odoo Online hace falta el plan Personalizado." },
  { id: "int-rayo", n: "Zapier, Make y n8n", p: 1, b: "Envía tus oportunidades a otro CRM o programa sin escribir código.", c: "Pegas la dirección que te da la plataforma y eliges qué etapas se envían. Zapier necesita un plan de pago." },
  { id: "int-carpeta", n: "Tus carpetas en la nube", b: "Enlaza cada certificado o documento desde donde ya lo guardas.", c: "Pega el enlace de Google Drive, OneDrive, SharePoint o Dropbox. El archivo no se mueve de tu carpeta." },
  { id: "int-api", n: "API", b: "Consulta tu pipeline desde tus propios programas.", c: "Con una clave de tu empresa que solo permite leer. Puedes anularla cuando quieras." },
  { id: "int-fuentes", n: "Portales oficiales", b: "Los anuncios llegan solos cada mañana, sin configurar nada.", c: "Leemos la Plataforma de Contratación del Sector Público, el diario europeo TED y los anuncios de Euskadi. Cada contrato enlaza con su anuncio oficial." },
  { id: "int-mcp", n: "Claude", p: 1, b: "Pregunta por tus contratos, tu pipeline y tus competidores con tus palabras.", c: "Con cualquier plan, también el gratuito. Se conecta con un enlace personal y solo consulta: no cambia nada.", u: "/productos/pregunta-a-tu-asistente/" },
  { id: "int-mcp", n: "ChatGPT", p: 1, b: "Las mismas preguntas desde ChatGPT en el ordenador, con un plan de pago.", c: "Con Plus o Pro, en la aplicación de ordenador. Con Business, Enterprise o Edu, también en la web. En el móvil no funciona.", u: "/productos/pregunta-a-tu-asistente/" },
  { id: "int-mcp", n: "Gemini", p: 1, b: "Desde Antigravity, la aplicación gratuita de Google, o con Gemini Enterprise.", c: "La aplicación de Gemini aún no sirve: Google solo deja añadir conectores en Estados Unidos.", u: "/productos/pregunta-a-tu-asistente/" },
  { id: "int-crm", n: "HubSpot", p: 1, pronto: true, b: "Cada contrato que solicites creará un negocio en tu HubSpot.", c: "Elegirás el pipeline y la etapa que corresponde a cada una de las tuyas." }
];
const F = [
  ["¿Se conecta con mi CRM?", "Con Odoo, de forma directa. HubSpot está por llegar. Con otros puedes usar Zapier, Make o n8n, que tienen sus propios precios."],
  ["¿Qué datos se envían al CRM?", "El título, el organismo, el importe sin IVA, la fecha límite, la comunidad, la etapa, los puntos, el responsable y el enlace oficial. No se envían vuestros comentarios, notas, tareas ni vuestro precio."],
  ["¿Se actualizan solos Excel y el calendario?", "No. Son descargas con los datos de ese momento. Si algo cambia, descárgalos otra vez."],
  ["¿Quién puede ver lo que conecto?", "Solo las personas de tu empresa. Y solo puede cambiar las conexiones quien creó la cuenta."]];
const PRONTO = '<span class="pro">Próximamente</span>';
const ficha = (ico, h) => x => `<li>${ico(x.id)}<${h}>${x.u ? `<a href="${x.u}">${x.n}</a>` : x.n}${x.pronto ? PRONTO : ""}</${h}><p>${x.b}</p>${h === "h3" ? `<p class="sec">${x.c}</p>` : ""}</li>`;
// Resumen para la portada.
const portada = ico => `<section id="integraciones"><div class="an"><div class="cabs"><h2>Funciona con lo que ya usas</h2><a href="/integraciones/">Ver todas las integraciones</a></div><ul class="inte">${I.filter(x => x.p).map(ficha(ico, "strong")).join("")}</ul></div></section>`;
const pagina = ({ ico }) => `<!-- Integraciones con Excel, calendario, Odoo y Zapier | Qué puedes conectar en la beta, qué datos se envían a tu CRM y qué está por llegar. Excel, calendario, Odoo, Zapier, Make, n8n y API. -->
{{cabecera}}<main><div class="an ind"><h1>Lleva tus licitaciones a Excel, a tu calendario y a tu CRM</h1><p class="ent">{{nombre}} funciona con los programas que ya usas. No tienes que cambiar de herramientas.</p><div class="bot" style="margin-top:22px"><a class="b p" href="/acceso/#registro">{{cta}}</a></div><p class="sec peq" style="margin-top:12px">{{cta_nota}}</p></div>
<section class="pega"><div class="an"><h2>Disponibles en la beta</h2><ul class="sec12 inp">${I.filter(x => !x.pronto).map(ficha(ico, "h3")).join("")}</ul></div></section>
<section><div class="an"><h2>Próximamente</h2><p class="sec ap">Ya está construida y falta activarla. Aún no tiene fecha.</p><ul class="sec12 inp">${I.filter(x => x.pronto).map(ficha(ico, "h3")).join("").replaceAll(PRONTO, "")}</ul></div></section>
<section><div class="an dosc"><h2>Preguntas frecuentes</h2><div>${F.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}</div></div></section>
</main>{{pie}}<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: F.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) })}</script>`;
module.exports = { I, pagina, portada };
