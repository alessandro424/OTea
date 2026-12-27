// Catálogo de funciones y una página para cada una. Solo se cuenta como disponible lo que ya funciona; lo demás lleva `pronto`.
const CTA = '<div class="bot"><a class="b p" href="/acceso/#registro">{{cta}}</a><span class="peq">{{cta_nota}}</span></div>';
const f = (n, t, s, ex = "") => `<li><b class="pts${n < 68 ? " med" : ""}">${n}</b><div><strong>${t}</strong><small>${s}</small></div>${ex}</li>`;
const P = {
  "documentacion-con-ia": {
    ti: "Preparar la documentación de una licitación con IA",
    n: "Documentación con IA", b: "Los borradores de tu oferta, por sobres", h: "La IA te prepara la documentación de la oferta",
    e: "Ordena por sobres lo que pide cada contrato y escribe los borradores con el formato del organismo. Tú los revisas, los firmas y los presentas.",
    m: ["Ejemplo de documentos de una oferta", '<ul class="lmk chk"><li class="si"><div><strong>Declaración responsable</strong><small>Sobre 1 · lista para firmar</small></div></li><li class="av"><div><strong>Memoria técnica</strong><small>Sobre 2 · 40 puntos · borrador por revisar</small></div></li><li class="av"><div><strong>Oferta económica</strong><small>Sobre 3 · falta tu precio</small></div></li><li class="no"><div><strong>Póliza del seguro</strong><small>Para adjuntar · la aportas tú</small></div></li></ul>'],
    q: ["Empieza con un borrador, no con una hoja en blanco", [["Todo lo que hay que entregar", "Una lista por sobres, con los puntos que vale cada documento, el máximo de páginas y en qué parte del pliego se pide."], ["Escrita con lo que sabe de tu empresa", "Usa tu actividad y tus certificados. Lo que no sabe lo deja marcado para que lo completes tú."], ["Avisos antes de presentar", "Te dice si falta un dato, si te pasas de páginas o si tu precio aparece en un sobre donde no debe."]]],
    p: [["Elige un contrato", "Llévalo a tu tablero y pide que prepare la documentación."], ["Revisa cada borrador", "Cambia lo que quieras o pide a la IA que rehaga un apartado."], ["Descarga en Word", "Un documento o la oferta entera, con una carpeta por sobre."]],
    f: [["¿Puedo presentar lo que escribe la IA sin revisarlo?", "No. Es un borrador y puede tener errores. Comprueba cada documento con el pliego: lo que firmas te compromete."], ["¿Presentáis la oferta por mí?", "No. La firma y la presenta tu empresa en el portal oficial."], ["¿Qué recibe la IA?", "El anuncio, el pliego, el perfil de tu empresa, la lista de documentos que guardas y el texto del material que hayas añadido, sin correos, teléfonos, DNI ni cuentas bancarias. Si pides un repaso, también tus borradores, con el precio y la firma tapados. No recibe tu precio, tus notas ni los datos de quien firma: se ponen al descargar. Usamos DeepSeek, que trata los datos en China."], ["¿Funciona con todos los contratos?", "Funciona mejor si el pliego está publicado y se puede leer. Si no, prepara la lista con lo que dice el anuncio y te avisa para que lo compruebes."], ["¿Tiene límite?", "Sí. Cada empresa tiene un límite de uso diario y otro mensual."]],
    g: ["como-rellenar-el-deuc", "como-presentarse-a-una-licitacion"]
  },
  "resumen-de-pliegos": {
    ti: "Resumen de pliegos con inteligencia artificial",
    n: "Resumen de pliegos con IA", b: "Lo importante, sin leer cien páginas", h: "Resumen de pliegos: entiende uno en unos minutos",
    e: "La inteligencia artificial lee el pliego y te dice qué hay que hacer, qué piden, cómo puntúan y qué riesgos tiene.",
    m: ["Ejemplo de resumen de un pliego", '<ul class="lmk res3"><li><div><small>Qué hay que hacer</small><strong>Limpieza diaria de seis colegios durante dos años</strong></div></li><li><div><small>Qué piden</small><strong>Facturar 150.000 € al año y tener la ISO 9001</strong></div></li><li><div><small>Cómo puntúan</small><strong>60 puntos el precio y 40 la memoria</strong></div></li><li><div><small>Atención</small><strong>Hay que quedarse con la plantilla actual</strong></div></li></ul>'],
    q: ["Decide antes si merece la pena", [["Lo que piden, claro", "Solvencia, certificados y documentos que hay que entregar."], ["Lo que cuesta ver", "Penalizaciones, plantilla que hay que asumir y otras condiciones."], ["Pregunta lo que no veas", "Escribe tu duda y la IA la contesta con lo que dice el pliego."]]],
    p: [["Abre un contrato", "Con el pliego publicado en internet."], ["Pide el resumen", "Puede tardar un par de minutos."], ["Revisa y decide", "La IA te da los puntos a favor y en contra. Decides tú."]],
    f: [["¿Sustituye a leer el pliego?", "No. Sirve para decidir rápido y puede tener errores. Antes de ofertar, lee el pliego: es lo que manda."], ["¿Lee todos los pliegos?", "No. Hace falta que el organismo lo haya publicado y que el archivo se pueda leer."], ["¿Qué IA usáis?", "DeepSeek, que trata los datos en China. Para el resumen solo recibe documentos públicos."]],
    g: ["solvencia-economica-y-tecnica", "como-presentarse-a-una-licitacion"]
  },
  "buscador-de-contratos": {
    ti: "Licitaciones puntuadas de 0 a 100 para tu empresa",
    n: "Buscador de contratos", b: "Las licitaciones, ordenadas para tu empresa", h: "Las licitaciones que encajan con tu empresa, las primeras",
    e: "Reunimos los anuncios de contratos públicos y damos a cada uno de 0 a 100 puntos según lo que vendes, dónde trabajas y el tamaño que puedes asumir.",
    m: ["Ejemplo de lista ordenada por puntos", `<ul class="lmk">${f(94, "Limpieza de colegios municipales", "Sevilla · 180.000 € · quedan 19 días")}${f(81, "Limpieza de centros de salud", "Málaga · 260.000 € · quedan 12 días")}${f(57, "Limpieza de una estación de autobuses", "Murcia · 95.000 € · fuera de tu zona")}</ul>`],
    q: ["Deja de revisar portales uno a uno", [["Todo en una lista", "Juntamos la plataforma del Estado, el diario europeo TED y los anuncios de Euskadi, y quitamos los repetidos."], ["Sabes por qué encaja", "Cada contrato explica qué tienes a favor y qué en contra: actividad, importe, zona, competencia y plazo."], ["Buscas con tus palabras", "Cuéntale a la IA qué contratos quieres, o filtra por actividad, comunidad, importe y plazo. La lista se puede llevar a Excel."]]],
    p: [["Cuéntanos qué haces", "Unas preguntas cortas sobre tu empresa."], ["Mira tu lista cada mañana", "Los contratos nuevos llegan ya puntuados."], ["Solicita los que quieras", "Pasan a tu pipeline con sus fechas."]],
    f: [["¿Puedo cambiar cómo se puntúa?", "Sí. Puedes cambiar importes, comunidades, actividades y cuánto pesa cada factor. Todo se vuelve a ordenar al momento."], ["¿Me avisáis por correo de cada contrato nuevo?", "No. La lista se pone al día cada mañana y la ves al entrar en tu cuenta. Las fechas de lo que elijas sí las puedes llevar a tu calendario."], ["¿Y si un contrato no aparece?", "Puedes puntuar a mano una licitación que hayas visto en otro sitio y guardarla en tu pipeline."]],
    g: ["como-presentarse-a-una-licitacion", "procedimiento-abierto-simplificado"]
  },
  "pipeline": {
    ti: "Gestión de licitaciones: tablero, tareas y plazos",
    n: "Pipeline", b: "De nuevo a ganado, sin perder un plazo", h: "Gestiona todas tus licitaciones en un tablero",
    e: "Pulsa «Solicitar» y el contrato entra en tu tablero. Desde ahí lo mueves de etapa hasta saber si has ganado.",
    m: ["Ejemplo de tablero con tres etapas", `<div class="tab t3"><div><p>En estudio</p><span><strong>Reforma de una biblioteca</strong>58.000 €<em>Quedan 21 días</em></span><span><strong>Pintura de colegios</strong>72.000 €<em>Quedan 16 días</em></span></div><div><p>Preparando oferta</p><span class="ur"><strong>Reforma de un centro de salud</strong>180.000 €<em>Cierra en 3 días</em></span></div><div><p>Presentada</p><span><strong>Arreglo de cubiertas</strong>74.000 €<em>Esperando resolución</em></span></div></div>`],
    q: ["Sabes qué toca hacer hoy", [["Las tareas se crean solas", "Al cambiar de etapa aparecen los pasos habituales, repartidos según los días que quedan."], ["Avisa de lo que va tarde", "Las tareas vencidas y los cierres cercanos se ven en rojo."], ["Aprendes de cada resultado", "Apunta quién ganó, a qué precio y por qué. Verás tu porcentaje de acierto."]]],
    p: [["Solicita un contrato", "Entra en la etapa «Nuevo»."], ["Muévelo cuando avance", "Nuevo, en estudio, preparando oferta y presentada."], ["Cierra con el resultado", "Ganada, perdida o descartada, con su motivo."]],
    f: [["¿Presentáis la oferta por mí?", "No. La oferta la presentas tú en el portal oficial del organismo. Aquí la preparas y sigues sus plazos."], ["¿Puedo verlo de otra forma que no sea un tablero?", "Sí. También hay vista de lista y de calendario, y puedes exportarlo a Excel."]],
    g: ["plazos-de-una-licitacion", "como-presentarse-a-una-licitacion"]
  },
  "requisitos-y-documentos": {
    ti: "Control de requisitos y documentos para licitar",
    n: "Requisitos y documentos", b: "Qué piden y qué tienes ya", h: "Comprueba si cumples los requisitos antes de empezar",
    e: "Guarda una vez tus certificados y documentos. En cada contrato verás qué requisitos cubres y qué te falta.",
    m: ["Ejemplo de requisitos de un contrato", '<ul class="lmk chk"><li class="si"><div><strong>ISO 9001</strong><small>Cubierto por tu certificado, válido hasta marzo de 2028</small></div></li><li class="si"><div><strong>Seguro de responsabilidad civil</strong><small>Cubierto por tu póliza</small></div></li><li class="av"><div><strong>ISO 14001</strong><small>Tu certificado caduca antes del cierre</small></div></li><li class="no"><div><strong>Clasificación empresarial</strong><small>Sin cubrir</small></div></li></ul>'],
    q: ["Menos sorpresas al final", [["Tus documentos, siempre localizados", "Apunta el nombre, el enlace y la fecha de caducidad de cada uno."], ["Caducidades a la vista", "Te avisamos en la ficha si un certificado caduca antes de que cierre el plazo."], ["Una lista para cada contrato", "Marca lo que cubres, lo que no y lo que está pendiente."]]],
    p: [["Añade tus documentos", "Certificados, seguros, cuentas o clasificación."], ["Abre un contrato", "Saca la lista de requisitos del anuncio."], ["Completa lo que falta", "O descártalo a tiempo si no llegas."]],
    f: [["¿Se suben los archivos?", "Guardamos el nombre, la fecha y un enlace al archivo, que sigue en tu carpeta de siempre."], ["¿Puedo fiarme solo de esta lista?", "No del todo. Sale de lo que dice el anuncio, así que confirma siempre los requisitos en el pliego."]],
    g: ["solvencia-economica-y-tecnica", "ute-para-licitar"]
  },
  "renovaciones": {
    ti: "Contratos públicos que vencen pronto y quién los tiene",
    n: "Renovaciones", b: "Contratos de otros que acaban pronto", h: "Contratos públicos que vencen pronto: llega antes que el anuncio",
    e: "Mira qué contratos públicos de tu actividad terminan en los próximos meses y quién los tiene ahora. Es probable que el organismo vuelva a sacarlos.",
    m: ["Ejemplo de contratos que terminan pronto", '<ul class="lmk fin"><li><div><strong>Mantenimiento de ascensores</strong><small>Universidad · lo tiene la empresa A</small></div><em>Marzo</em></li><li><div><strong>Mantenimiento de edificios</strong><small>Ayuntamiento · lo tiene la empresa B</small></div><em>Mayo</em></li><li><div><strong>Revisión de extintores</strong><small>Hospital · lo tiene la empresa C</small></div><em>Junio</em></li></ul>'],
    q: ["Prepárate con meses, no con días", [["Tiempo para hablar", "Puedes conocer al organismo antes de que publique el anuncio."], ["Sabes a quién te enfrentas", "Ves la empresa que lo tiene, el importe y cuántas ofertas hubo."], ["Lo sigues como uno más", "Añádelo a tu pipeline y te pondremos tareas para no olvidarlo."]]],
    p: [["Elige actividad y zona", "Y en cuántos meses debe terminar."], ["Guarda los que te interesen", "Pasan a tu pipeline."], ["Contacta con tiempo", "Y prepárate para cuando salga."]],
    f: [["¿La fecha es segura?", "Es una estimación. Sumamos la duración publicada a la fecha de inicio y no contamos las prórrogas."], ["¿Salen todos los contratos que terminan?", "No. Solo los adjudicados que publican su duración en las fuentes que leemos."]],
    g: ["plazos-de-una-licitacion", "contrato-menor"]
  },
  "competencia-y-precio": {
    ti: "Radar de competidores en licitaciones públicas",
    n: "Radar de competidores", b: "Qué ganan, qué pierden y a qué precio", h: "Mira qué licitaciones gana tu competencia y a qué precio",
    e: "Busca una empresa y abre su ficha: contratos ganados y perdidos, precios, clientes, quién la dirige, con quién compite y qué le termina pronto.",
    m: ["Ejemplo de ficha de un competidor", '<ul class="lmk res3"><li><div><small>Dinero ganado desde 2019</small><strong>4,2 millones de euros en 61 contratos</strong></div></li><li><div><small>Rebaja cuando tiene rivales</small><strong>12 %, frente al 9 % de su sector</strong></div></li><li><div><small>Contratos que conserva</small><strong>6 de cada 10 cuando vuelven a salir</strong></div></li><li><div><small>Le terminan este año</small><strong>8 contratos, por 510.000 €</strong></div></li></ul>'],
    q: ["Conoce a tu rival antes de ofertar", [["Todo lo que ha ganado", "Año a año, con el organismo, las fechas, el presupuesto, el precio y cuántas empresas se presentaron."], ["Lo que pierde y lo que quita", "Contratos que tenía y ahora lleva otra empresa, y los que ha ganado a otras."], ["A quién vende", "Cada organismo que le compra, desde cuándo, cuánto y el teléfono y correo oficiales."], ["Quién está detrás", "Administradores, grupo, domicilio, capital y contacto, según el Registro Mercantil y el diario oficial europeo."], ["Dónde puedes adelantarte", "Los contratos que le terminan pronto y los concursos abiertos que le encajan."], ["Un precio de partida", "En cada contrato, la rebaja habitual para ganar otros parecidos."], ["Compara empresas", "Hasta tres a la vez: dinero, precios, zonas, clientes en común y contratos que se han quitado."], ["Un estudio de tu sector", "Elige sector, comunidad y fechas. Verás quién gana más, quién rebaja más y qué contratos terminan pronto."], ["Llévatelo", "Descarga en PDF o en Excel la ficha, la comparación o el estudio, con las fechas que elijas."]]],
    p: [["Busca o explora", "Más de 130.000 empresas, por nombre, NIF, sector, comunidad o tamaño."], ["Sigue a tus rivales", "Hasta 12, con sus novedades juntas."], ["Decide tu precio", "Sabiendo a quién te enfrentas y cómo gana."]],
    f: [["¿Veo también las ofertas que no ganó?", "No todas. Los datos públicos dicen quién gana y cuántos se presentaron. El resto de empresas suele salir en las actas: cuando el anuncio las publica, te damos el enlace."], ["¿Cómo sabéis que ha perdido un contrato?", "Buscamos cuándo un organismo vuelve a sacar un contrato muy parecido y lo gana otra empresa. Es una deducción nuestra, no un dato oficial."], ["¿De dónde salen los nombres y los contactos?", "De registros públicos. Los cargos, del Registro Mercantil. El correo y el teléfono, de los anuncios del diario oficial europeo. No todas las empresas los tienen publicados y no mostramos correos personales ni móviles."], ["¿Cada cuánto se actualiza?", "Las adjudicaciones nuevas entran cada mañana. No aparecen las que el organismo no publica."], ["¿Puedo elegir las fechas?", "Sí. Un año, tres, cinco o los días que quieras. Las descargas usan las mismas fechas. Lo que termina pronto se enseña siempre, aunque el contrato sea anterior."], ["¿Me aseguráis ganar con el precio orientativo?", "No. También cuentan la calidad de tu oferta y lo que diga el pliego."]],
    g: ["ute-para-licitar", "solvencia-economica-y-tecnica"]
  },
  "mapa": {
    ti: "Mapa de licitaciones públicas en España",
    n: "Mapa", b: "Dónde hay trabajo para ti", h: "Mapa de licitaciones: mira en qué comunidades te buscan", mapa: true,
    e: "Elige tu actividad y descubre dónde se concentran los contratos abiertos. Dentro de tu cuenta también verás las renovaciones.",
    q: ["Decide dónde crecer", [["Todo el país de un vistazo", "Cuantos más contratos abiertos hay, más destaca la comunidad."], ["De la zona a la lista", "Pulsa una comunidad y mira sus contratos."], ["También lo que vendrá", "Cambia la vista para ver los contratos de otros que terminan pronto."]]],
    p: [["Elige tu actividad", "Hay 55 para escoger."], ["Compara comunidades", "Por número de contratos abiertos."], ["Entra en la que te interese", "Y revisa sus oportunidades."]],
    f: [["¿Se puede ver por provincias?", "Todavía no. El mapa llega hasta la comunidad autónoma."], ["¿Cada cuánto cambia?", "Los datos se cargan una vez al día, por la mañana."]],
    g: ["procedimiento-abierto-simplificado", "contrato-menor"]
  },
  "trabajo-en-equipo": {
    ti: "Preparar licitaciones en equipo, con tareas y fechas",
    n: "Trabajo en equipo", b: "Tareas, fechas y comentarios", h: "Prepara cada licitación en equipo, sin preguntar cómo va",
    e: "Invita a tu equipo con un enlace. Todos ven los mismos contratos, quién se encarga y qué falta.",
    m: ["Ejemplo de tareas repartidas", '<ul class="lmk chk"><li class="si"><div><strong>Leer los pliegos</strong><small>Ana · hecho</small></div></li><li class="si"><div><strong>Comprobar los certificados</strong><small>Luis · hecho</small></div></li><li class="pe"><div><strong>Aprobar el precio</strong><small>Marta · para el jueves</small></div></li><li class="pe"><div><strong>Terminar la memoria técnica</strong><small>Ana · para el lunes</small></div></li></ul>'],
    q: ["Cada uno sabe lo suyo", [["Un responsable por contrato", "Y tareas con nombre y fecha para cada persona."], ["La conversación, en su sitio", "Los comentarios se quedan en la ficha del contrato."], ["Fechas en tu calendario", "Descarga los plazos y ábrelos en la agenda que ya usas."]]],
    p: [["Comparte tu enlace", "Hasta 10 personas, por el mismo precio."], ["Repartid los contratos", "Cada uno con su responsable."], ["Revisad cómo va", "Con los resultados por persona y por etapa."]],
    f: [["¿Se paga por usuario?", "No. El precio es por empresa, con hasta 10 personas incluidas."], ["¿Quién puede ver nuestros datos?", "Solo las personas de tu empresa. Cada empresa tiene los suyos separados."]],
    g: ["como-presentarse-a-una-licitacion", "plazos-de-una-licitacion"]
  },
  "pregunta-a-tu-asistente": {
    ti: "Consultar licitaciones con Claude, ChatGPT y Gemini",
    n: "Pregunta a tu asistente de IA", b: "Con Claude, ChatGPT o Gemini", h: "Pregunta por tus contratos como a un compañero", charla: true,
    e: "Conecta tus licitaciones a Claude, a ChatGPT o a Gemini desde Antigravity. Escribes como hablas y te contesta con los datos de tu empresa.",
    q: ["Respuestas sin buscar en menús", [["Conoce tu situación", "Mira tus contratos puntuados, las renovaciones y tu pipeline."], ["Te ahorra preparar informes", "Pídele un resumen para la reunión o la lista de lo que va con retraso."], ["Solo mira, no toca", "No cambia nada, no presenta ofertas y no lee los comentarios del equipo."]]],
    p: [["Crea tu enlace personal", "Con un botón, dentro de tu cuenta. El mismo vale para los tres."], ["Pégalo en tu asistente", "Te enseñamos los pasos de Claude, ChatGPT y Gemini."], ["Pregunta lo que quieras", "No hace falta saber de informática."]],
    f: [["¿Qué plan necesito en Claude?", "Cualquiera, también el gratuito, que admite un solo conector propio. En los planes Team y Enterprise lo añade un propietario de la organización."], ["¿Y en ChatGPT?", "Con Plus o Pro, en la aplicación de ordenador. Con Business, Enterprise o Edu, también en la web. En el móvil y en el plan gratuito no funciona."], ["¿Puedo usarlo en la aplicación de Gemini?", "Todavía no: Google solo deja añadir conectores en Estados Unidos. Sí puedes usarlo en Antigravity, la aplicación de Google para ordenador, que usa Gemini y tiene un plan gratuito, y en Gemini Enterprise."], ["¿El asistente está incluido en el precio?", "No. Necesitas tu propia cuenta de Claude, de ChatGPT o de Google. Cada una tiene sus condiciones y sus precios."], ["¿Es seguro?", "Tu enlace funciona como una contraseña: quien lo tenga puede leer tus datos. Puedes cambiarlo o quitarlo cuando quieras. Lo que preguntes pasa a tu cuenta del asistente, con las condiciones de Anthropic, OpenAI o Google."]]
  }
};
const CHARLA = [
  ["¿Qué me conviene mirar esta semana?", "Tienes tres contratos que encajan bien. El mejor es la limpieza de colegios de Sevilla: 94 puntos, 180.000 € y 19 días para ofertar. Los otros dos cierran antes del viernes."],
  ["¿Qué llevamos con retraso?", "Dos tareas. «Aprobar el precio» de la reforma del centro de salud venció ayer y la lleva Marta. «Reunir la documentación» vence hoy y no tiene responsable."],
  ["Prepárame un resumen para la reunión del lunes", "Hay 6 ofertas en marcha por 640.000 €. Una cierra en 3 días. Hay dos presentadas, a la espera de resultado. Lo urgente es aprobar el precio del centro de salud."],
  ["¿Qué contratos de otros acaban antes del verano?", "He encontrado tres de tu actividad. El mayor es el mantenimiento de edificios de un ayuntamiento, que termina en mayo. Conviene llamar en febrero."]];
const charla = () => `<div class="cha"><p class="yo" id="ch-q">${CHARLA[0][0]}</p><p class="el" id="ch-a" aria-live="polite">${CHARLA[0][1]}</p><div class="chs" role="group" aria-label="Preguntas de ejemplo">${CHARLA.map(([q], i) => `<button type="button" class="chi" data-h="${i}" aria-pressed="${!i}">${q}</button>`).join("")}</div></div><script>(()=>{const C=${JSON.stringify(CHARLA)},B=document.querySelectorAll("[data-h]");B.forEach(b=>b.onclick=()=>{B.forEach(x=>x.setAttribute("aria-pressed",String(x===b)));document.getElementById("ch-q").textContent=C[b.dataset.h][0];document.getElementById("ch-a").textContent=C[b.dataset.h][1]})})()</script>`;
const PRONTO = '<span class="pro">Próximamente</span>';
const lista = (ico, sin) => `<ul class="sec12 prod">${Object.entries(P).filter(([s]) => s !== sin).map(([s, v]) => `<li>${ico(s)}<h2><a href="/productos/${s}/">${v.n}</a>${v.pronto ? PRONTO : ""}</h2><p class="sec">${v.e}</p></li>`).join("")}</ul>`;
const menu = ico => Object.entries(P).map(([s, v]) => `<li><a href="/productos/${s}/">${ico(s)}<span><strong>${v.n}</strong><small>${v.pronto ? "Próximamente" : v.b}</small></span></a></li>`).join("");
function pagina(s, { ico, form, sitio, lista: guias, guia }) {
  const v = P[s], otros = Object.keys(P), i = otros.indexOf(s), sig = [1, 2, 3].map(k => otros[(i + k) % otros.length]);
  const der = v.mapa ? '<div class="rad"><canvas id="rad" aria-hidden="true"></canvas><span id="eti" hidden></span></div>' : v.charla ? `<div class="mkt">${charla()}<p class="sec peq">Conversación de ejemplo, con datos inventados.</p></div>` : `<div class="mkt"><div class="mk" role="img" aria-label="${v.m[0]}">${v.m[1]}</div><p class="sec peq">Ejemplo con datos inventados.</p></div>`;
  const ld = [{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [["Productos", sitio + "/productos/"], [v.n, `${sitio}/productos/${s}/`]].map(([name, item], j) => ({ "@type": "ListItem", position: j + 1, name, item })) }, { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: v.f.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }];
  return `<!-- ${v.ti} | ${v.e} -->
{{cabecera}}<main>
<div class="hero"><div class="an${v.mapa ? "" : " fun"}"><div class="hiz"><p class="mig">${ico(s)}<a href="/productos/">Todos los productos</a></p><h1>${v.h}</h1>${v.pronto ? `<p class="avi">${PRONTO}Los productos sin esta etiqueta entran en la beta.</p>` : ""}<p class="ent">${v.e}</p>${v.mapa ? form : CTA}</div>${der}</div></div>
<section><div class="an dosc"><h2>${v.q[0]}</h2><dl class="ls">${v.q[1].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl></div></section>
<section><div class="an"><h2>Cómo ${v.pronto ? "funcionará" : "funciona"}</h2><ol class="pasos">${v.p.map(([a, b]) => `<li><h3>${a}</h3><p class="sec">${b}</p></li>`).join("")}</ol></div></section>
<section><div class="an dosc"><h2>Preguntas frecuentes</h2><div>${v.f.map(([q, a], i) => `<details${i ? "" : " open"}><summary>${q}</summary><p>${a}</p></details>`).join("")}</div></div></section>
<section><div class="an"><div class="cabs"><h2>Guías relacionadas</h2><a href="/guias/">Ver todas las guías</a></div>${guias((v.g || ["como-presentarse-a-una-licitacion", "plazos-de-una-licitacion"]).map(guia))}</div></section>
<section><div class="an"><div class="cabs"><h2>Sigue con otro producto</h2><a href="/productos/">Ver todos</a></div><ul class="sect">${sig.map(x => `<li><a href="/productos/${x}/">${ico(x)}<strong>${P[x].n}</strong></a></li>`).join("")}</ul></div></section>
</main>{{pie}}${v.mapa ? '<script src="/config.js"></script><script src="/puntos.js"></script><script src="/motor.js"></script><script src="/perfil.js"></script><script src="/radar.js"></script>' : ""}<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`;
}
const indice = ico => `<!-- Software de licitaciones públicas con IA para empresas | Encuentra contratos públicos para tu empresa, entiende el pliego y prepara la documentación con ayuda de la IA. Gratis en la beta de {{beta_año}}. -->
{{cabecera}}<main><div class="an ind"><h1>Software de licitaciones con IA para pymes</h1><p class="ent">Encuentra el contrato, comprueba si cumples y prepara la oferta con tu equipo y con ayuda de la IA. Todo entra en la beta gratuita.</p>${lista(ico)}</div></main>{{pie}}`;
module.exports = { P, pagina, indice, menu };
