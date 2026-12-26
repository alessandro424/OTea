// Páginas por sector: textos y plantilla. Las cifras salen de portada.json y se ponen al día en el navegador (radar.js).
const BOE = id => "https://www.boe.es/buscar/act.php?id=" + id;
const LCSP = ["Ley 9/2017, de Contratos del Sector Público", BOE("BOE-A-2017-12902")];
const F = (ley, id) => [ley, BOE(id)];
// n: nombre corto. t: titular y título de buscador. d: descripción de buscador, detrás de la cifra. e: entrada. a: ayuda [título, texto, producto]. r: sectores cercanos. q: quién compra. p: lo que piden [título, explicación, artículo, norma]. c: consejos. f: preguntas. g: guías.
const V = {
  "obras-y-mantenimiento": {
    n: "obras", t: "Licitaciones de obras, reformas y mantenimiento",
    d: "Desde qué importe te piden clasificación, cuáles van por trámite simplificado y qué ayuntamientos compran.",
    e: "Reformas, carreteras, instalaciones, ascensores y mantenimiento de edificios públicos. Elige lo que haces y mira cuántas obras admiten ofertas y de qué tamaño.",
    a: ["¿Te piden clasificación?", "En la beta, cada obra avisa si el anuncio exige clasificación empresarial y si el importe está por encima de lo que haces en solitario.", "requisitos-y-documentos"], r: ["ingenieria-y-consultoria", "limpieza-y-medio-ambiente", "suministros"],
    q: "Compran sobre todo ayuntamientos, diputaciones, comunidades autónomas, universidades y empresas públicas de vivienda, agua o transporte.",
    p: [["Clasificación en las obras grandes", "Con un valor estimado de 500.000 € o más, tienes que estar clasificado como contratista de obras. Por debajo puedes demostrar tu solvencia de otras formas.", "art. 77", LCSP],
      ["Obras parecidas a la que se licita", "Lo habitual es una relación de obras de los últimos cinco años, con certificados de buena ejecución de las más importantes.", "art. 88", LCSP],
      ["Registro de Empresas Acreditadas", "Quien contrata o subcontrata trabajos en una obra tiene que estar inscrito en el REA de su comunidad. Vale para toda España.", "arts. 4 y 6", F("Ley 32/2006, de subcontratación en la construcción", "BOE-A-2006-18205")]],
    c: ["Empieza por obras de menos de 80.000 €: pueden ir por el procedimiento abreviado, que no pide acreditar la solvencia.", "Mira si hay visita a la obra y si es obligatoria. Suele tener una fecha única.", "Revisa las mediciones antes de poner precio: el error de otro acaba en tu margen."],
    f: [["¿Puedo optar a una obra si mi empresa es nueva?", "Sí. Si tu empresa tiene menos de cinco años y el contrato no llega a 500.000 €, no pueden exigirte una lista de obras anteriores. Demuestras tu capacidad con el equipo técnico, la maquinaria u otros medios."], ["¿Hasta qué importe se usa el procedimiento simplificado?", "En obras, hasta 2.000.000 € de valor estimado. Tiene plazos más cortos y menos papeles que el abierto normal."]],
    g: ["solvencia-economica-y-tecnica", "ute-para-licitar"] },
  "limpieza-y-medio-ambiente": {
    n: "limpieza", t: "Licitaciones de limpieza, jardinería y residuos",
    d: "Qué plantilla tendrías que asumir, qué experiencia piden y qué importes se mueven en cada actividad.",
    e: "Colegios, oficinas, parques, recogida de residuos y agua. Elige tu actividad y mira cuántos contratos hay, de qué importe y cuándo cierran.",
    a: ["Los contratos de limpieza se repiten", "Muchos vuelven a salir cuando terminan. En la beta verás cuáles acaban pronto, con fecha estimada, y qué empresa los lleva ahora.", "renovaciones"], r: ["obras-y-mantenimiento", "alimentacion-y-hosteleria", "seguridad-y-emergencias"],
    q: "Compran ayuntamientos, colegios, hospitales, universidades, confederaciones hidrográficas y mancomunidades de residuos.",
    p: [["Personal que tienes que asumir (subrogación)", "Si el convenio obliga a quedarse con la plantilla actual, el pliego debe dar la antigüedad, la jornada y el salario de cada persona. Ese dato decide casi todo el precio.", "art. 130", LCSP],
      ["Servicios parecidos de los últimos tres años", "Si el pliego no dice otra cosa, basta con que tu mejor año sume el 70 % de la anualidad media del contrato.", "art. 90", LCSP],
      ["Comunicación previa para mover residuos", "Transportistas, negociantes y agentes de residuos tienen que comunicar su actividad a la comunidad autónoma antes de empezar.", "Ley 7/2022", F("Ley 7/2022, de residuos y suelos contaminados", "BOE-A-2022-5809")]],
    c: ["Calcula primero el coste de la plantilla que asumes. Si no sale con el presupuesto, descarta pronto.", "Los contratos grandes suelen dividirse en lotes por edificio o zona. Puedes ir solo a los que te encajen.", "Mira cuándo vence el contrato actual: visitar el centro antes de que salga el nuevo te da ventaja."],
    f: [["¿Tengo que quedarme siempre con la plantilla anterior?", "No siempre. Depende del convenio colectivo que se aplique o de lo que diga la ley, no del pliego. En limpieza de edificios es muy habitual. Comprueba el convenio de tu provincia."], ["¿Hay contratos reservados?", "Sí. Una parte se reserva a centros especiales de empleo de iniciativa social y a empresas de inserción. El anuncio lo indica, y otras empresas no pueden presentarse."]],
    g: ["solvencia-economica-y-tecnica", "procedimiento-abierto-simplificado"] },
  "salud": {
    n: "salud", t: "Licitaciones de material sanitario y servicios de salud",
    d: "Lotes, marcado CE, muestras y qué hospitales y servicios de salud compran.",
    e: "Fungibles, equipos médicos, medicamentos, laboratorio, ambulancias y fisioterapia. Elige lo que vendes y mira qué importes se mueven.",
    a: ["¿A qué precio se vende a un hospital?", "En la beta podrás abrir la ficha de otra empresa y ver qué contratos ha ganado, a quién vende y con qué rebaja.", "competencia-y-precio"], r: ["educacion-y-servicios-sociales", "suministros", "ingenieria-y-consultoria"],
    q: "Compran los servicios de salud de cada comunidad, hospitales y consorcios sanitarios, mutuas colaboradoras y centros de investigación.",
    p: [["Marcado CE de los productos", "Los productos sanitarios necesitan marcado CE. Prepara la declaración de conformidad y las fichas técnicas: las suelen pedir por cada referencia.", "RD 192/2023", F("Real Decreto 192/2023, de productos sanitarios", "BOE-A-2023-7416")],
      ["Ventas parecidas de los últimos tres años", "Se acreditan con certificados de hospitales y otros clientes. Si el pliego no dice otra cosa, basta con el 70 % de la anualidad media.", "arts. 89 y 90", LCSP],
      ["Calidad por encima del precio en asistencia", "En los servicios sanitarios del anexo IV, los criterios de calidad tienen que pesar al menos el 51 %.", "art. 145.4", LCSP]],
    c: ["Los suministros sanitarios casi siempre van por lotes. Oferta solo las referencias que puedas servir durante todo el contrato.", "Si piden muestras, apunta su fecha de entrega aparte: puede ser distinta de la de la oferta.", "En acuerdos marco, ganar te permite vender, pero no garantiza un volumen de pedidos."],
    f: [["¿Puedo presentarme solo a un lote?", "Sí, salvo que el pliego lo limite. El anuncio dice cuántos lotes hay y a cuántos puedes optar."], ["¿Qué pasa si mi producto no es idéntico al descrito?", "Si el pliego nombra una marca o un tipo, debe admitir productos equivalentes. Tienes que demostrar en la oferta que el tuyo cumple lo mismo."]],
    g: ["solvencia-economica-y-tecnica", "plazos-de-una-licitacion"] },
  "educacion-y-servicios-sociales": {
    n: "formación y servicios sociales", t: "Licitaciones de formación y servicios sociales",
    d: "Ayuda a domicilio, cursos y ocio educativo: qué titulaciones piden, cuánto pesa la calidad y quién compra.",
    e: "Cursos, ayuda a domicilio, centros de día, escuelas infantiles y campamentos. Aquí el proyecto suele pesar más que el precio: elige lo tuyo y mira qué hay abierto.",
    a: ["Una memoria técnica entre varios", "La calidad pesa mucho en estos contratos. En la beta repartes la memoria, el precio y los documentos entre tu equipo, con fecha para cada tarea.", "trabajo-en-equipo"], r: ["salud", "comunicacion-cultura-y-deporte", "alimentacion-y-hosteleria"],
    q: "Compran ayuntamientos, diputaciones, consejerías de educación y bienestar social, servicios de empleo y universidades.",
    p: [["Certificado para trabajar con menores", "Todo el personal en contacto habitual con menores necesita el certificado negativo de delitos sexuales y de trata.", "art. 57", F("Ley Orgánica 8/2021, de protección a la infancia", "BOE-A-2021-9347")],
      ["Calidad por encima del precio", "En los servicios sociales y educativos del anexo IV, los criterios de calidad pesan al menos el 51 %. Tu proyecto cuenta más que tu baja.", "art. 145.4", LCSP],
      ["Personal que tienes que asumir", "En ayuda a domicilio y residencias es frecuente. El pliego debe detallar las condiciones de cada persona.", "art. 130", LCSP]],
    c: ["Guarda una memoria técnica base y adáptala al municipio: población, centros y horarios reales.", "Comprueba las titulaciones que exigen a cada puesto antes de poner nombres en la oferta.", "Mira la duración con prórrogas: un contrato de este tipo puede acompañarte varios años."],
    f: [["¿Pueden presentarse fundaciones y asociaciones?", "Sí, si su actividad encaja con el objeto del contrato y cumplen la solvencia. Algunos contratos sociales se reservan a ciertas entidades, y el anuncio lo indica."], ["¿Y si trabajo por mi cuenta como docente?", "También puedes licitar. Los contratos menores de servicios, de menos de 15.000 € sin IVA, son una buena puerta de entrada."]],
    g: ["contrato-menor", "como-presentarse-a-una-licitacion"] },
  "alimentacion-y-hosteleria": {
    n: "comedores y catering", t: "Licitaciones de comedores, catering y alimentos",
    d: "Comedores escolares, cafeterías, vending y víveres: qué registro sanitario piden y qué importes tienen.",
    e: "Comedores escolares, cafeterías, máquinas de vending y suministro de víveres. Desde el bar de una piscina municipal hasta el menú de un hospital.",
    a: ["¿Hasta dónde llega tu cocina?", "Dinos en qué comunidades trabajas y qué importe puedes asumir. En la beta, los comedores que no están a tu alcance bajan en tu lista.", "buscador-de-contratos"], r: ["educacion-y-servicios-sociales", "limpieza-y-medio-ambiente", "transporte-y-vehiculos"],
    q: "Compran consejerías de educación, colegios, hospitales, residencias, universidades, centros penitenciarios y ayuntamientos.",
    p: [["Registro sanitario", "Las empresas alimentarias se inscriben en el Registro General Sanitario o en el de su comunidad, según lo que hagan y a quién vendan.", "art. 2", F("Real Decreto 191/2011, del registro sanitario", "BOE-A-2011-4293")],
      ["Personal de cocina y comedor", "Si el convenio obliga a asumir la plantilla, el pliego debe dar sus condiciones. Cuenta también las horas de monitores.", "art. 130", LCSP],
      ["Calidad por encima del precio en comedores", "En los servicios de hostelería del anexo IV, la calidad pesa al menos el 51 %: menús, producto de cercanía, dietas y personal.", "art. 145.4", LCSP]],
    c: ["Ten listos los menús por temporada y por alergia. Se repiten en casi todas las ofertas.", "En cafeterías y vending, la Administración puede cobrarte un canon. Calcúlalo como un coste fijo.", "En alimentos frescos, mira si el precio puede revisarse durante el contrato antes de fijarlo."],
    f: [["¿Hace falta cocina propia?", "Depende del pliego. En línea fría o caliente suelen pedir cocina central. En comedores con cocina en el centro, normalmente usas la suya."], ["¿Puede licitar un bar o un restaurante pequeño?", "Sí. Las cafeterías de centros municipales, piscinas y hogares de mayores suelen ser contratos pequeños y locales."]],
    g: ["contrato-menor", "procedimiento-abierto-simplificado"] },
  "transporte-y-vehiculos": {
    n: "transporte", t: "Licitaciones de transporte, vehículos y talleres",
    d: "Rutas escolares, autobuses, mensajería, renting y reparación: autorizaciones, lotes por ruta e importes.",
    e: "Rutas escolares, autobuses, mensajería, renting, maquinaria y talleres. Elige lo que haces y mira en qué comunidades hay más contratos.",
    a: ["Mira dónde te sale a cuenta", "En transporte, los kilómetros en vacío deciden. En el mapa ves en qué comunidades se concentran los contratos de tu actividad.", "mapa"], r: ["suministros", "educacion-y-servicios-sociales", "seguridad-y-emergencias"],
    q: "Compran consejerías de educación, ayuntamientos, diputaciones, empresas de transporte público, policía, bomberos y organismos del Estado.",
    p: [["Autorización de transporte", "El transporte por carretera de viajeros o mercancías por cuenta de otros necesita autorización administrativa.", "art. 42", F("Ley 16/1987, de Ordenación de los Transportes Terrestres", "BOE-A-1987-17803")],
      ["Condiciones del transporte escolar", "Hay normas propias sobre vehículos, seguros y acompañantes en las rutas con menores.", "arts. 8 y 12", F("Real Decreto 443/2001, de transporte escolar", "BOE-A-2001-8503")],
      ["Trabajos parecidos de los últimos tres años", "Se acreditan con certificados. Si el pliego no dice otra cosa, basta con el 70 % de la anualidad media.", "arts. 89 y 90", LCSP]],
    c: ["En rutas escolares, cada ruta suele ser un lote. Calcula los kilómetros en vacío antes de elegir.", "En suministro de vehículos, compara el plazo de entrega que exigen con el de tu fábrica: puede haber penalización.", "En talleres, mira la distancia máxima al parque móvil. A veces decide quién puede presentarse."],
    f: [["¿Puedo presentarme con vehículos que aún no tengo?", "Muchos pliegos admiten un compromiso de adscribir los medios si ganas. Comprueba si piden tenerlos el día de la oferta o al firmar."], ["¿Se puede licitar solo una parte de las rutas?", "Sí, cuando el contrato va por lotes. El pliego dice a cuántos puedes optar y cuántos puedes ganar."]],
    g: ["plazos-de-una-licitacion", "ute-para-licitar"] },
  "ingenieria-y-consultoria": {
    n: "ingeniería y consultoría", t: "Licitaciones de ingeniería, arquitectura y consultoría",
    d: "Qué puede hacer un estudio pequeño, cómo puntúa el equipo y cuándo basta un seguro para acreditar solvencia.",
    e: "Proyectos, direcciones de obra, estudios, asesoría jurídica, auditoría y prevención. Hay sitio para estudios pequeños: mira importes y plazos por especialidad.",
    a: ["Tus certificados, siempre a mano", "En la beta apuntas una vez el seguro, los títulos y las certificaciones, con su caducidad, y ves cuáles sirven en cada contrato.", "requisitos-y-documentos"], r: ["obras-y-mantenimiento", "tecnologia", "seguros-finanzas-e-inmuebles"],
    q: "Compran ministerios, consejerías, ayuntamientos, universidades, puertos y empresas públicas que necesitan proyectos o apoyo técnico.",
    p: [["Seguro en lugar de facturación", "En servicios profesionales, la solvencia económica puede acreditarse con un seguro de responsabilidad civil en vez de con el volumen de negocio.", "art. 87", LCSP],
      ["Calidad por encima del precio", "En los contratos de carácter intelectual, como proyectos de arquitectura o ingeniería, la calidad pesa al menos el 51 %.", "art. 145.4", LCSP],
      ["Habilitación según la profesión", "Los servicios de prevención necesitan acreditación, y la auditoría de cuentas, inscripción en el ROAC.", "RD 39/1997 y Ley 22/2015", F("Real Decreto 39/1997, de los Servicios de Prevención", "BOE-A-1997-1853")]],
    c: ["El equipo que propones suele puntuar. Guarda currículos y certificados con fechas, importes y cliente.", "Calcula las horas de verdad: en proyectos, una baja grande se paga con tu tiempo.", "Los trabajos de menos de 15.000 € sin IVA pueden ser contratos menores. Preséntate a los técnicos de tu zona."],
    f: [["¿Puede presentarse un estudio pequeño o un autónomo?", "Sí. Además, si tu empresa tiene menos de cinco años y el contrato no está sujeto a regulación armonizada, no pueden exigirte una lista de trabajos anteriores."], ["¿Quien redacta el proyecto puede hacer la obra?", "Pueden excluirte si haber preparado el contrato te da ventaja y no hay otra forma de evitarla. Antes de hacerlo tienen que escucharte. Lo regula el artículo 70 de la ley de contratos."]],
    g: ["solvencia-economica-y-tecnica", "contrato-menor"], x: [F("Ley 22/2015, de Auditoría de Cuentas", "BOE-A-2015-8147")] },
  "tecnologia": {
    n: "informática", t: "Licitaciones de informática, software y ciberseguridad",
    d: "Cuándo piden el Esquema Nacional de Seguridad, qué perfiles exigen y qué organismos compran.",
    e: "Desarrollo, sistemas, telefonía, ciberseguridad, datos y videovigilancia. Elige lo que haces y mira qué hay abierto y de qué importe.",
    a: ["¿Piden ENS o ISO 27001?", "Dinos qué certificados tienes. En la beta, cada contrato avisa si el anuncio menciona ENS, ISO 27001 o ISO 20000-1 y no los tienes.", "requisitos-y-documentos"], r: ["ingenieria-y-consultoria", "suministros", "comunicacion-cultura-y-deporte"],
    q: "Compran ministerios, consejerías, ayuntamientos, diputaciones que dan servicio a pueblos pequeños, universidades y hospitales.",
    p: [["Esquema Nacional de Seguridad", "Se aplica también a las empresas que prestan servicios tecnológicos a la Administración. Muchos pliegos piden el certificado y su categoría.", "art. 2.3", F("Real Decreto 311/2022, del Esquema Nacional de Seguridad", "BOE-A-2022-7191")],
      ["Proyectos parecidos de los últimos tres años", "Si el pliego no dice otra cosa, basta con que tu mejor año sume el 70 % de la anualidad media del contrato.", "art. 90", LCSP],
      ["Perfiles con nombre y experiencia", "La dedicación, las titulaciones y las certificaciones del equipo pueden ser requisito o dar puntos.", "arts. 76 y 145", LCSP]],
    c: ["Mira si la compra está centralizada: en algunos casos solo venden las empresas de un acuerdo marco.", "Lee la parte de migración y devolución del servicio. Suele llevar más trabajo del que parece.", "Si solo te falta un certificado, valora ir en UTE o apoyarte en los medios de otra empresa."],
    f: [["¿Es obligatorio tener el ENS para presentarse?", "Depende del pliego. Puede pedirse para licitar, para firmar o durante el contrato. Mira la categoría exigida y el momento en que hay que tenerlo."], ["¿Puedo ofrecer software libre?", "Sí. Si el pliego describe una solución concreta, debe admitir equivalentes, y te toca demostrar que cumples lo mismo."]],
    g: ["solvencia-economica-y-tecnica", "ute-para-licitar"] },
  "comunicacion-cultura-y-deporte": {
    n: "comunicación, cultura y deporte", t: "Licitaciones de publicidad, eventos, cultura y deporte",
    d: "Campañas, imprenta, sonido, museos, piscinas y viajes: qué pesa la propuesta creativa y qué importes hay.",
    e: "Campañas, imprenta, conciertos, vídeo, museos, piscinas y viajes. Ocho actividades muy distintas: elige la tuya y mira solo sus contratos.",
    a: ["Dilo con tus palabras", "«Alquiler de carpas», «socorristas», «visitas guiadas». En la beta escribes lo que haces y lo buscamos en el título, la descripción y los lotes.", "buscador-de-contratos"], r: ["educacion-y-servicios-sociales", "tecnologia", "suministros"],
    q: "Compran ayuntamientos, consejerías de cultura y turismo, museos, teatros, universidades, patronatos deportivos y televisiones públicas.",
    p: [["Calidad por encima del precio en cultura", "En los servicios culturales y de eventos del anexo IV, la calidad pesa al menos el 51 %. Tu propuesta creativa cuenta.", "art. 145.4", LCSP],
      ["Trabajos parecidos de los últimos tres años", "Una lista de servicios con importe, fecha y cliente. Si el pliego no dice otra cosa, basta con el 70 % de la anualidad media.", "art. 90", LCSP],
      ["Certificado para trabajar con menores", "Lo necesita quien tenga contacto habitual con menores, como monitores deportivos o talleres escolares.", "art. 57", F("Ley Orgánica 8/2021, de protección a la infancia", "BOE-A-2021-9347")]],
    c: ["Los encargos de menos de 15.000 € sin IVA suelen ser contratos menores. Date a conocer a los ayuntamientos de tu zona.", "Si hay parte creativa, comprueba quién se queda con los derechos y durante cuánto tiempo.", "En fiestas y eventos, busca los anuncios del año pasado: suelen repetirse por las mismas fechas."],
    f: [["¿Tengo que ir a todo el contrato?", "No, si está dividido en lotes. En imprenta, sonido o actividades es habitual que cada parte vaya por separado."], ["¿Pueden presentarse artistas o profesionales autónomos?", "Sí. Las actuaciones de un artista concreto pueden contratarse sin concurso, pero la producción o el sonido suelen licitarse."]],
    g: ["contrato-menor", "como-presentarse-a-una-licitacion"] },
  "seguridad-y-emergencias": {
    n: "seguridad", t: "Licitaciones de vigilancia, seguridad y emergencias",
    d: "Qué autorización necesitas, qué plantilla asumes y quién compra equipos para policía y bomberos.",
    e: "Vigilantes, alarmas, equipos para policía y bomberos y protección civil. Elige lo que haces y mira qué admite ofertas y de qué importe.",
    a: ["¿Contra quién vas a competir?", "En la beta puedes seguir hasta 12 empresas y ver qué ganan, qué pierden y qué contratos les terminan pronto.", "competencia-y-precio"], r: ["tecnologia", "limpieza-y-medio-ambiente", "transporte-y-vehiculos"],
    q: "Compran ministerios, policías locales, consorcios de bomberos, museos, hospitales, universidades y empresas públicas de transporte.",
    p: [["Autorización como empresa de seguridad", "Para prestar servicios de seguridad privada hace falta autorización administrativa. Instalar alarmas conectadas puede requerir solo una declaración responsable.", "art. 18", F("Ley 5/2014, de Seguridad Privada", "BOE-A-2014-3649")],
      ["Personal que tienes que asumir", "En vigilancia es muy habitual. El pliego debe dar antigüedad, jornada y salario de cada persona.", "art. 130", LCSP],
      ["Suministros o servicios parecidos", "De los últimos tres años y acreditados con certificados. Si el pliego no dice otra cosa, basta con el 70 % de la anualidad media.", "arts. 89 y 90", LCSP]],
    c: ["Calcula el coste de la plantilla que asumes con el convenio del año en que empieza el contrato.", "Vigilancia y control de accesos no son lo mismo: el segundo a veces lo hacen auxiliares, sin empresa de seguridad.", "En equipamiento, revisa las normas técnicas y las tallas. Suelen pedir muestras."],
    f: [["¿Necesito autorización para vender equipamiento policial?", "Para la mayoría del material, no. Las armas, las municiones y algunos productos de defensa tienen sus propias normas, y el pliego las cita."], ["¿Puedo subcontratar la vigilancia?", "Solo con otra empresa autorizada y si el pliego lo permite. Revisa el apartado de subcontratación antes de contar con ello."]],
    g: ["solvencia-economica-y-tecnica", "ute-para-licitar"] },
  "suministros": {
    n: "suministros", t: "Licitaciones de suministros: mobiliario, ropa y energía",
    d: "Papelería, ferretería, material eléctrico y químicos: lotes, muestras y cuándo puedes ir a una sola parte.",
    e: "Muebles, papelería, uniformes, ferretería, material eléctrico, energía y productos químicos. Muchos van por lotes: puedes ofertar solo lo que vendes.",
    a: ["Muchas ofertas pequeñas a la vez", "Si te presentas a varios suministros al mes, lo difícil es no mezclar plazos. En la beta los llevas en un tablero, con sus tareas y fechas.", "pipeline"], r: ["obras-y-mantenimiento", "salud", "tecnologia"],
    q: "Compran todo tipo de organismos: ayuntamientos, colegios, universidades, hospitales, empresas de agua, policía y ejército.",
    p: [["Ventas parecidas de los últimos tres años", "Se acreditan con certificados de tus clientes. Si el pliego no dice otra cosa, basta con el 70 % de la anualidad media.", "art. 89", LCSP],
      ["Fichas técnicas y muestras", "Pueden pedir descripciones, fotografías, muestras o certificados de calidad de lo que ofreces.", "art. 89", LCSP],
      ["Menos papeles en los contratos pequeños", "Por debajo de 60.000 € de valor estimado puede usarse el procedimiento abreviado, que no pide acreditar la solvencia.", "art. 159.6", LCSP]],
    c: ["Oferta solo los lotes que puedas servir a ese precio durante toda la duración del contrato.", "Suma el transporte y el montaje: muchos pliegos los incluyen en el precio.", "Si la cantidad es estimada, el pedido real puede ser menor. No calcules tu precio con el máximo."],
    f: [["¿Puede venderle a la Administración una tienda pequeña?", "Sí. Los suministros de menos de 15.000 € sin IVA pueden ir por contrato menor, y muchos contratos se dividen en lotes."], ["¿Pueden cambiar el precio durante el contrato?", "Solo si el pliego prevé la revisión y se cumplen las condiciones de la ley. En la mayoría de los suministros, el precio que ofreces es el que cobras hasta el final."]],
    g: ["procedimiento-abierto-simplificado", "contrato-menor"] },
  "seguros-finanzas-e-inmuebles": {
    n: "seguros e inmuebles", t: "Licitaciones de seguros, alquileres y concesiones",
    d: "Pólizas, mediación, locales, bares y aparcamientos públicos: quién puede presentarse y qué canon piden.",
    e: "Pólizas de ayuntamientos y hospitales, mediación, alquiler de locales y explotación de bares, quioscos o aparcamientos. Elige lo tuyo y mira qué hay abierto.",
    a: ["Las pólizas vuelven a salir", "En la beta verás qué contratos de seguros terminan pronto, con fecha estimada, para pedir la siniestralidad con tiempo.", "renovaciones"], r: ["ingenieria-y-consultoria", "alimentacion-y-hosteleria", "transporte-y-vehiculos"],
    q: "Compran ayuntamientos, diputaciones, universidades, hospitales y empresas públicas que aseguran su actividad o gestionan locales.",
    p: [["Registro de distribuidores de seguros", "Corredurías y agentes tienen que estar inscritos en el registro de la Dirección General de Seguros o en el de su comunidad.", "art. 133", F("Real Decreto-ley 3/2020, de distribución de seguros", "BOE-A-2020-1651")],
      ["Los alquileres tienen sus propias reglas", "La compraventa y el arrendamiento de inmuebles quedan fuera de la ley de contratos. Se rigen por la normativa de patrimonio.", "art. 9", LCSP],
      ["Siniestralidad de los últimos años", "Para poner precio a una póliza necesitas los siniestros anteriores. Si no están en el pliego, pídelos dentro del plazo de consultas.", "Consejo práctico", null]],
    c: ["En flotas y responsabilidad civil, compara franquicias y límites antes que la prima.", "En quioscos, bares y aparcamientos, mira el canon mínimo y las inversiones que te obligan a hacer.", "Comprueba si es un contrato, una concesión o un alquiler: cambian los plazos, las garantías y los recursos."],
    f: [["¿Puede presentarse una correduría a una póliza?", "La póliza la firma la aseguradora. La correduría puede licitar los contratos de mediación, o presentar la oferta de una aseguradora cuando el pliego lo admite."], ["¿Dónde salen los alquileres de locales públicos?", "Muchos se anuncian en la misma plataforma que los contratos, aunque sigan otras reglas. Otros solo aparecen en la web o el boletín del organismo."]],
    g: ["plazos-de-una-licitacion", "como-presentarse-a-una-licitacion"], x: [F("Ley 33/2003, del Patrimonio de las Administraciones Públicas", "BOE-A-2003-20254")] },
};
const mil = n => Math.round(n).toLocaleString("es-ES", { useGrouping: "always" }), eur = n => mil(n >= 1e5 ? Math.round(n / 1e3) * 1e3 : Math.round(n / 100) * 100) + " €";
const e = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const dia = f => new Date(f + "T12:00:00").toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });

// h: { D: resumen, SECTORES, acts: slug → [[k, nombre]], lista, guia, sitio, nombre }
function pagina(slug, h) {
  const v = V[slug], n = h.SECTORES[slug], S = h.D.sec[slug], A = h.acts(slug).map(([k, t]) => [k, t, h.D.act[k]]).sort((a, b) => b[2].n - a[2].n), bajo = n.toLowerCase(), url = `${h.sitio}/licitaciones/${slug}/`;
  const Ej = []; for (let i = 0; Ej.length < 4 && i < 6; i++) for (const [, , a] of A) if (Ej.length < 4 && a.ej[i]) Ej.push(a.ej[i]);
  const fu = [...new Map(v.p.map(x => x[3]).filter(Boolean).concat(v.x || []).map(x => [x[1], x])).values()];
  const desc = `${mil(S.n)} contratos abiertos el ${dia(h.D.fecha).replace(/ de \d+$/, "")}. ${v.d}`, com = Object.entries(S.z).filter(([z]) => h.com(z)).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const ld = [{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [["Licitaciones por sector", h.sitio + "/licitaciones/"], [n, url]].map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) }, { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: v.f.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }];
  return `<!-- ${v.t} | ${desc} -->
{{cabecera}}<main class="vert">
<div class="hero"><div class="an"><div class="hiz"><p class="mig">${h.ico(slug)}<a href="/licitaciones/">Todos los sectores</a></p><h1>${v.t}</h1><p class="ent">${v.e}</p>
<form id="ini" data-base="${A.map(a => a[0]).join()}" data-nom="${bajo}"><div class="chs" role="group" aria-label="Actividad">${A.map(([k, t]) => `<button type="button" class="chi" data-k="${k}" aria-pressed="false">${t}</button>`).join("")}</div><label class="zon">¿Dónde trabajas?<select id="zo"><option value="">En toda España</option></select></label><p class="viv" id="viv" aria-live="polite"><b>${mil(S.n)}</b> contratos de ${bajo} admitían ofertas el ${dia(h.D.fecha)}.</p><p class="mal" id="er" role="alert"></p><div class="bot"><button class="b p">{{cta}}</button><span class="peq">{{cta_nota}}</span></div></form></div>
<div class="rad"><canvas id="rad" aria-hidden="true"></canvas><span id="eti" hidden></span></div></div></div>
<section class="jun"><div class="an"><div class="cabs"><h2>Algunos contratos abiertos</h2><a href="#importes">Ver importes por actividad</a></div><ul class="ejs" id="ejs" data-max="4">${Ej.map(x => h.ej(x)).join("")}</ul></div></section>
<section id="importes"><div class="an dosc"><div><h2>Cuánto se contrata y quién compra</h2><p class="sec ap">${v.q}</p><dl class="dat"><div><dt>Importe típico, sin IVA</dt><dd>${eur(S.med)}</dd></div><div><dt>Días para ofertar, lo normal</dt><dd>${S.dias}</dd></div><div><dt>Con trámite simplificado</dt><dd>${mil(S.simp)}</dd></div><div><dt>Divididos en lotes</dt><dd>${mil(S.lotes)}</dd></div></dl><p class="sec peq ap">Importe típico: la mitad de los contratos lo supera. Datos del ${dia(h.D.fecha)}, de anuncios públicos.</p></div><table class="acts"><caption class="ocu">Contratos abiertos por actividad</caption><thead><tr><th scope="col">Actividad</th><th scope="col">Abiertos</th><th scope="col">Importe típico</th></tr></thead><tbody>${A.map(([k, t, a]) => `<tr><th scope="row"><a href="#ini" data-a="${k}">${t}</a></th><td data-n="${k}">${mil(a.n)}</td><td>${a.med ? eur(a.med) : "Sin dato"}</td></tr>`).join("")}</tbody></table></div></section>
<section><div class="an dosc"><div><h2>Qué te van a pedir</h2><p class="sec ap">Lo más habitual en este sector. En cada contrato manda siempre su pliego.</p></div><dl class="ls">${v.p.map(([t, d, a, l]) => `<div><dt>${t}</dt><dd>${d} ${l ? `<a href="${l[1]}" rel="noopener">${l[0].split(",")[0]}, ${a}</a>` : ""}</dd></div>`).join("").replace(/Ley 7\/2022, Ley 7\/2022/, "Ley 7/2022").replace(/Real Decreto 192\/2023, RD 192\/2023/, "Real Decreto 192/2023").replace(/Real Decreto 39\/1997, RD 39\/1997 y Ley 22\/2015/, "Real Decreto 39/1997")}</dl></div></section>
<section class="ayu"><div class="an ban2"><div><h2>${v.a[0]}</h2><p class="sec ap">${v.a[1]}</p></div><div class="bot"><a class="b p" href="/acceso/#registro">{{cta}}</a><a class="b" href="/productos/${v.a[2]}/">Ver cómo funciona</a></div></div></section>
<section><div class="an dosc"><h2>Tres consejos antes de ofertar</h2><ol class="con">${v.c.map(c => `<li>${c}</li>`).join("")}</ol></div></section>
<section><div class="an dosc"><h2>Preguntas frecuentes</h2><div>${v.f.map(([q, a], i) => `<details${i ? "" : " open"}><summary>${q}</summary><p>${a}</p></details>`).join("")}</div></div></section>
<section><div class="an"><h2>Dónde hay más contratos de ${v.n}</h2><ul class="sect">${com.map(([z, c]) => `<li><a href="/licitaciones/${h.com(z).s}/"><strong>${h.com(z).n}</strong><span>${mil(c)}</span></a></li>`).join("")}</ul></div></section>
<section><div class="an"><h2>Para preparar tu oferta</h2>${h.lista(v.g.map(h.guia))}<h3 class="coms">Sectores cercanos</h3><ul class="com">${v.r.map(x => `<li><a href="/licitaciones/${x}/">${h.SECTORES[x]}</a></li>`).join("")}</ul><p class="sec peq fue">Fuentes: ${fu.map(([t, u]) => `<a href="${u}" rel="noopener">${t}</a>`).join(" · ")}. Información general, revisada el 24 de diciembre de 2026.</p></div></section>
</main>{{pie:Encuentra tu próximo contrato de ${v.n}|Déjanos tu correo y te avisamos en cuanto se abra la beta. Es totalmente gratuita, sin tarjeta y para toda tu empresa.}}<script src="/config.js"></script><script src="/puntos.js"></script><script src="/motor.js"></script><script src="/perfil.js"></script><script src="/radar.js"></script><script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`;
}
module.exports = { V, pagina, mil, eur, e, dia };
