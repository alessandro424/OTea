// Lo que cambia en cada comunidad para quien licita: [título, texto, nombre de la fuente, enlace oficial]. La primera línea dice dónde se publica y se usa también en el índice.
// Cada dato se leyó en su fuente oficial en la fecha REVISADO. Si cambias uno, vuelve a leer la fuente. Los planes anuales y los convenios caducan: repásalos cada enero.
const REVISADO = "2026-12-29";
const DONDE = "Dónde se publica y se presenta", REG = "Registro de licitadores", REC = "Si quieres recurrir", TACRC = "Tribunal Administrativo Central de Recursos Contractuales", BOE = id => "https://www.boe.es/buscar/act.php?id=" + id, DIA = id => "https://www.boe.es/diario_boe/txt.php?id=" + id;
const GUIA = '<a href="/guias/rolece-registro-de-licitadores/">ROLECE</a>', PLA = "la Plataforma de Contratación del Sector Público";
const P = {
  "Andalucía": [
    [DONDE, "La Junta tiene su propio portal, con un buscador de licitaciones en plazo. Las ofertas electrónicas se presentan en SiREC: date de alta antes, con certificado electrónico.", "Perfiles y licitaciones de la Junta", "https://www.juntadeandalucia.es/temas/contratacion-publica/perfiles-licitaciones.html"],
    [REG, `Andalucía tiene registro propio, que vale ante la Junta y las entidades locales andaluzas. El estatal, el ${GUIA}, vale en toda España.`, "Registro de Licitadores de Andalucía", "https://www.juntadeandalucia.es/temas/contratacion-publica/como-contratar/registro-licitadores.html"],
    [REC, "Resuelve el Tribunal Administrativo de Recursos Contractuales de la Junta, también para los ayuntamientos que no tengan el suyo. Sevilla y Málaga sí lo tienen.", "Tribunal de la Junta", "https://www.juntadeandalucia.es/temas/contratacion-publica/recurso/resoluciones-tarc.html"],
    ["Lo que está por salir", "La Junta tiene un buscador de contratación programada, con lo que sus organismos prevén licitar.", "Contratación programada", "https://www.juntadeandalucia.es/haciendayadministracionpublica/apl/pdc-front-publico/perfiles-licitaciones/contratacion-publica"]],
  "Aragón": [
    [DONDE, `La comunidad publica en ${PLA}, pero muchas ofertas a sus departamentos se presentan en su propio sistema, GLIC. Sigue siempre el enlace del anuncio.`, "Perfil del contratante de Aragón", "https://www.aragon.es/plataforma-de-contratacion-del-sector-publico/perfil-del-contratante"],
    [REG, `Hay registro aragonés, que vale ante la comunidad y sus entidades locales. Ojo: la inscripción caduca a los dos años. Para el trámite simplificado sirve este o el ${GUIA}.`, "Registro de Licitadores de Aragón", "https://www.aragon.es/plataforma-de-contratacion-del-sector-publico/registro-de-licitaciones"],
    [REC, "Aragón tiene tribunal propio, el Tribunal Administrativo de Contratos Públicos.", "Tribunal de Aragón", "https://www.aragon.es/tacpa"],
    ["Contratos menores, a tres empresas", "En servicios de más de 5.000 € sin IVA hay que consultar al menos a tres empresas, si es posible, o publicar el contrato. Preséntate a los organismos que te interesen.", "Ley 11/2023, art. 77", BOE("BOE-A-2023-10876")],
    ["Lo que está por salir", "Cada departamento aprueba un plan anual y tiene que señalar los contratos más adecuados para pymes y autónomos.", "Contratos públicos en transparencia", "https://www.aragon.es/transparencia/gestion-fondos-publicos/contratos-publicos"]],
  "Asturias": [
    [DONDE, `El Principado publica en ${PLA} y en un buscador propio. Para presentarte a sus licitaciones te remite a su Portal de Licitaciones, que es otra web.`, "Licitaciones del Principado", "https://miprincipado.asturias.es/perfil-contratante/licitaciones-adjudicaciones"],
    [REG, `Se usa el estatal, el ${GUIA}. Si tu empresa tiene el domicilio en Asturias, puedes elegir que tramite la inscripción el Principado.`, "Registro de licitadores", "https://miprincipado.asturias.es/registro-de-licitadores"],
    [REC, `Resuelve el ${TACRC}, por convenio. Vale también para los ayuntamientos que no tengan órgano propio.`, "Convenio de 2025", DIA("BOE-A-2025-21701")],
    ["Contratos menores abiertos", "Asturias tiene una página con los contratos menores a los que todavía puedes presentar oferta. Nosotros no los recogemos: míralos allí.", "Menores con plazo abierto", "https://miprincipado.asturias.es/perfil-contratante/ofertas-contratos-menores/plazo-abierto"],
    ["Lo que está por salir", "Las consejerías y organismos publican su plan anual de contratación.", "Planes anuales", "https://miprincipado.asturias.es/perfil-contratante/planes-anuales-contratacion"]],
  "Illes Balears": [
    [DONDE, `El Govern publica en ${PLA} desde julio de 2017. Mira en el pliego cómo se presenta la oferta.`, "Contratación pública del Govern", "https://www.caib.es/sites/contractaciopublica/es/inici/?campa=yes"],
    [REG, `Se usa el estatal, el ${GUIA}, y la Junta Consultiva balear tramita a las empresas de las islas. Las sociedades que se inscriben por primera vez tienen un trámite abreviado.`, "Junta Consultiva de Contratación", "https://www.caib.es/sites/jcca/es/informacion_general-4419/"],
    [REC, `Resuelve el ${TACRC}, por convenio. Vale también para los ayuntamientos que no tengan órgano propio.`, "Convenio de 2024", DIA("BOE-A-2024-19877")],
    ["Puedes ver las ofertas de los demás", "Tras adjudicar, el perfil tiene que publicar quién se presentó, el cuadro comparativo y los puntos de cada oferta, salvo lo confidencial. Es una buena forma de aprender.", "Ley 4/2011, art. 19", BOE("BOE-A-2011-7709")]],
  "Canarias": [
    [DONDE, `El Gobierno de Canarias publica en ${PLA}. Mira en el pliego cómo se presenta la oferta.`, "Perfil del contratante", "https://www.gobiernodecanarias.org/hacienda/contratacion/perfil_contratante/index.html"],
    ["IGIC en lugar de IVA", "En Canarias se aplica el IGIC, con un tipo general del 7 %. Si vienes de la península, revisa con qué impuesto está calculado el presupuesto.", "Decreto Legislativo 1/2025, art. 32", "https://www.gobiernodecanarias.org/boc/2025/207/3598.html"],
    [REG, `Se usa el estatal, el ${GUIA}. Es obligatorio en el trámite simplificado.`, "Inscripción desde Canarias", "https://www.gobiernodecanarias.org/hacienda/contratacion/Contratacion_Publica/rolece/index.html"],
    [REC, "Canarias tiene tribunal propio, también para los ayuntamientos y universidades que no tengan el suyo. El Cabildo de Gran Canaria sí lo tiene.", "Tribunal de Canarias", "https://www.gobiernodecanarias.org/hacienda/contratacion/tacp/faq/index.html"],
    ["Lo que está por salir", "Cada consejería tiene que aprobar su plan de contratación el año anterior, con la fecha estimada de cada licitación. Es orientativo.", "Directrices de septiembre de 2026", "https://www.gobiernodecanarias.org/boc/2026/192/3330.html"]],
  "Cantabria": [
    [DONDE, `El Gobierno de Cantabria y su Servicio de Salud publican en ${PLA}. Mira en el pliego cómo se presenta la oferta.`, "Perfil de contratante", "https://www.cantabria.es/perfil-contratante"],
    [REG, `Se usa el estatal, el ${GUIA}. Si tu empresa tiene el domicilio en Cantabria, lo tramita su Gobierno, durante todo el año.`, "Trámite de inscripción", "https://sede.cantabria.es/sede/catalogo-de-tramites/tramite/inscripcion-y-actualizacion-en-el-registro-oficial-de-licitadores-y-empresas-clasificadas-del-sector-publico/303"],
    [REC, `Resuelve el ${TACRC}, por convenio. Vale también para los ayuntamientos que no tengan órgano propio.`, "Convenio de 2024", DIA("BOE-A-2024-23162")],
    ["Lo que está por salir", "Una página reúne los planes de contratación de varios organismos. El Servicio de Salud ha publicado el suyo de 2026 y 2027, con los contratos que prevé. Son orientativos.", "Planes de contratación", "https://transparencia.cantabria.es/detalle/-/journal_content/56_INSTANCE_DETALLE/3551375/20485245"]],
  "Castilla-La Mancha": [
    [DONDE, `La Junta publica en ${PLA} desde junio de 2018. Su portal enlaza a cada perfil.`, "Perfil de contratante", "https://contratacion.castillalamancha.es/perfil-de-contratante"],
    ["Apúntate a Contrat@PYME", "Es un registro voluntario para pymes, autónomos y cooperativas con domicilio en la región. Los organismos pueden buscar ahí a quién invitar a sus contratos menores. No garantiza que te llamen.", "Contrat@PYME", "https://contratacion.castillalamancha.es/registro-electronico-contratpyme"],
    [REG, `El registro regional está integrado en el estatal, el ${GUIA}.`, "Registro de licitadores", "https://contratacion.castillalamancha.es/node/12"],
    [REC, `Resuelve el ${TACRC}, por un convenio de 2024.`, "Convenio con el tribunal", "https://contratacion.castillalamancha.es/novedad/nuevo-convenio-sobre-atribucion-de-competencias-en-materia-de-recursos-contractuales-al"],
    ["Lo que está por salir", "La región publica cada año un plan de contratación. El de 2026, tras su revisión, tenía 844 contratos. Es orientativo.", "Planes anuales", "https://contratacion.castillalamancha.es/planes-anuales-de-contratacion"]],
  "Castilla y León": [
    [DONDE, `La Junta publica en ${PLA} desde abril de 2018. Mira en el pliego dónde se presenta la oferta.`, "Contratación administrativa", "https://contratacion.jcyl.es/web/es/contratacion-administrativa.html"],
    [REG, `Hay registro propio, voluntario, que vale para las licitaciones del sector público de la comunidad. El estatal, el ${GUIA}, vale en toda España.`, "Registro de Licitadores", "https://contratacion.jcyl.es/web/es/servicios-para-licitadores/registro.html"],
    [REC, "Castilla y León tiene tribunal propio, que atiende también a las entidades locales y las universidades.", "Tribunal de Castilla y León", "https://www.cccyl.es/es/tribunal-administrativo-recursos-contractuales-castilla-leo"],
    ["Mira qué compra la Junta", "Sus contratos menores están en datos abiertos desde 2019 y se renuevan cada mes. Ya están firmados, pero dicen quién compra lo tuyo y a qué precio.", "Contratos menores en datos abiertos", "https://datosabiertos.jcyl.es/web/jcyl/set/es/sector-publico/contratos-menores/1284923842386"]],
  "Cataluña": [
    [DONDE, "La Generalitat tiene plataforma propia. Muchas ofertas se presentan con Sobre Digital, desde el enlace de cada anuncio; otras, con una presentación en línea más sencilla.", "Plataforma de contratación de Cataluña", "https://contractaciopublica.cat/ca/inici"],
    [REG, `El registro catalán se llama RELIC. Es gratis y se pide en cualquier momento. Si no actualizas tus datos en cinco años, queda suspendido. El estatal es el ${GUIA}.`, "Inscripción en el RELIC", "https://web.gencat.cat/ca/seu-electronica/tramitacio/8428-registre-d-empreses-licitadores-i-classificades-de-catalunya--re/mod/1"],
    [REC, "Resuelve el Tribunal Català de Contractes del Sector Públic, para la Generalitat y las administraciones locales.", "Tribunal catalán", "https://web.gencat.cat/en/generalitat/accio-govern/contractacio-publica/tccsp"],
    ["Lo que está por salir", "La Generalitat publica su previsión anual, la «contractació programada». Es orientativa: no la obliga a licitar.", "Contratación programada", "https://web.gencat.cat/ca/generalitat/accio-govern/contractacio-publica/contractacio-programada"]],
  "Comunitat Valenciana": [
    [DONDE, `La Generalitat publica en ${PLA} desde octubre de 2016. Mira en el pliego cómo se presenta la oferta.`, "Contratos de la Generalitat", "https://gvaoberta.gva.es/es/consulta-contratos-de-la-generalitat"],
    [REG, `Hay registro valenciano, sin plazo para apuntarse. Si ya estás en el ${GUIA}, no lo necesitas.`, "Registro de contratistas", "https://hisenda.gva.es/es/web/subsecretaria/contratacion-regcontratistas"],
    [REC, `Un convenio de 2025 lo encarga al ${TACRC}. La comunidad ha previsto crear un tribunal propio, así que comprueba en el pliego a cuál va tu recurso.`, "Convenio de 2025", DIA("BOE-A-2025-10948")],
    ["Mira quién vende ya a la Generalitat", "Su registro de contratos se renueva a diario y también deja consultar los menores: sirve para ver quién gana y a qué precio.", "Consulta de contratos", "https://gvaoberta.gva.es/es/consulta-contratos-de-la-generalitat"]],
  "Extremadura": [
    [DONDE, `La Junta publica en ${PLA}, y ahí se presentan también las ofertas.`, "Contratación pública de la Junta", "https://www.juntaex.es/temas/empresas/contratacion-publica"],
    ["Contratos menores, a tres empresas", "Hay que consultar al menos a tres empresas en obras desde 15.000 € y en servicios y suministros desde 3.000 €, con algunas excepciones. Date a conocer a los organismos de tu zona.", "Ley 12/2018, art. 20", BOE("BOE-A-2019-1791")],
    [REG, `El registro extremeño está integrado en el estatal, el ${GUIA}. Si tu domicilio está en Extremadura, lo tramita la Junta. Para el trámite simplificado tienes que estar inscrito.`, "Trámite de inscripción", "https://www.juntaex.es/w/1391"],
    [REC, "Resuelve la Comisión Jurídica de Extremadura, también para las administraciones locales.", "Comisión Jurídica", "https://www.juntaex.es/cjex/funciones"]],
  "Galicia": [
    [DONDE, "La Xunta tiene portal propio, Contratos Públicos de Galicia, y sus ofertas se presentan en SILEX. Instala el programa y prueba el certificado antes del último día.", "Contratos Públicos de Galicia", "https://www.contratosdegalicia.gal/"],
    [REG, `Hay registro gallego, abierto todo el año. Para el trámite simplificado tienes que estar inscrito; el estatal es el ${GUIA}.`, "Rexistro Xeral de Contratistas", "https://www.conselleriadefacenda.gal/areas-tematicas/patrimonio/rexistro-xeral-de-contratistas"],
    [REC, "Galicia tiene tribunal propio, que atiende también a las entidades locales y las universidades públicas.", "Tribunal de Galicia", "https://tacgal.xunta.gal/competencias_es.html"],
    ["El precio pesa al menos el 40 %", "Cuando se valoran varios criterios, el precio o el coste cuenta como mínimo 40 de cada 100 puntos, salvo que el organismo justifique otra cosa.", "Ley 14/2013, art. 33 bis", BOE("BOE-A-2014-1586")]],
  "La Rioja": [
    [DONDE, `La comunidad tiene plataforma propia, y sus licitaciones llegan también a ${PLA}. Mira en el pliego dónde se presenta la oferta.`, "Convenio de 2025", DIA("BOE-A-2025-25223")],
    [REG, `No hay registro riojano: se usa el estatal, el ${GUIA}. Si tu domicilio está en La Rioja, lo tramita su Administración. No tiene tasa.`, "Trámite de inscripción", "https://sede.hacienda.gob.es/es-es/procedimientos/paginas/default?procAdminId=2349"],
    [REC, `Resuelve el ${TACRC}, por convenio. Vale también para los ayuntamientos que no tengan órgano propio.`, "Convenio de 2024", DIA("BOE-A-2024-19982")]],
  "Madrid": [
    [DONDE, "La comunidad tiene portal propio y sus ofertas electrónicas se presentan con Licit@. Necesitas certificado electrónico.", "Portal de la Contratación Pública", "https://contratos-publicos.comunidad.madrid/"],
    [REG, `El registro madrileño ya no existe: se integró en el estatal, el ${GUIA}. Es voluntario, salvo para el trámite simplificado.`, "Registro de licitadores", "https://contratos-publicos.comunidad.madrid/servicios-consultas/registro-licitadores-empresas-clasificadas"],
    [REC, "Madrid tiene tribunal propio, que atiende también a las entidades locales y las universidades públicas. Es gratis para quien recurre y el plazo general es de 15 días hábiles.", "Preguntas sobre el recurso", "https://www.comunidad.madrid/hacienda/preguntas-frecuentes-recurso-especial-contratacion-publica"],
    ["Lo que está por salir", "Consejerías, agencias y empresas públicas como el Canal de Isabel II publican su plan anual de contratación en Excel.", "Planes anuales", "https://contratos-publicos.comunidad.madrid/perfil-contratante/publicidad-contrataciones/planes-anuales-contratacion"],
    ["Contratos menores ya adjudicados", "Se publican cada trimestre. Sirven para saber quién compra lo tuyo y cuánto paga.", "Buscador de menores", "https://contratos-publicos.comunidad.madrid/perfil-contratante/publicidad-contrataciones/contratos-menores"]],
  "Murcia": [
    [DONDE, `La Región publica en ${PLA}.`, "Perfil del contratante", "https://www.carm.es/web/pagina?IDCONTENIDO=52189&IDTIPO=11&RASTRO=c709%24m"],
    ["La sanidad va por otra puerta", "El Servicio Murciano de Salud tiene su propia plataforma para presentar ofertas, aunque anuncie en la del Estado. Usa la dirección que diga el pliego.", "Trámites del Servicio Murciano de Salud", "https://www.murciasalud.es/en/web/punto-de-acceso-electronico/tramites-y-procedimientos"],
    [REG, `El registro murciano se suprimió en 2023: ahora se usa el estatal, el ${GUIA}.`, "Orden de 8 de marzo de 2023", "https://www.borm.es/services/anuncio/ano/2023/numero/1547/pdf?id=817052"],
    [REC, `Resuelve el ${TACRC}, por convenio. Vale también para los ayuntamientos que no tengan órgano propio.`, "Convenio de 2024", DIA("BOE-A-2024-23999")]],
  "Navarra": [
    [DONDE, "Navarra tiene portal propio y las ofertas se presentan en PLENA. Hay dos versiones, una con programa y otra en la web: el anuncio te lleva a la que toca.", "Portal de Contratación de Navarra", "https://portalcontratacion.navarra.es/es/"],
    ["Tiene su propia ley de contratos", "La comunidad y sus ayuntamientos siguen la Ley Foral 2/2018. Por debajo del umbral europeo, el plazo mínimo para ofertar es de 15 días en el abierto y de cinco en el simplificado.", "Ley Foral 2/2018, art. 94", BOE("BOE-A-2018-6001")],
    [REG, "Hay un registro voluntario navarro para sociedades y cooperativas. Se pide con cita previa.", "Registro Voluntario de Licitadores", "https://www.navarra.es/es/tramites/on/-/line/Registro-voluntario-de-licitadores-de-la-Comunidad-Foral-de-Navarra"],
    ["Si quieres reclamar", "Resuelve el Tribunal Administrativo de Contratos Públicos de Navarra. Es gratis y tienes diez días, menos que en el resto de España.", "Tribunal de Navarra", "https://portalcontratacion.navarra.es/es/tribunal-administrativo-de-contratos-publicos-de-navarra"],
    ["Lo que está por salir", "El portal publica una lista de anuncios previos, con contratos que se prevé licitar.", "Anuncios previstos", "https://hacienda.navarra.es/sicpportal/ctaUltimosAnunciosPrevistos.aspx"]],
  "País Vasco": [
    [DONDE, "Euskadi tiene plataforma propia, KontratazioA, y ahí se presentan las ofertas electrónicas. Firma los documentos antes de subirlos: la plataforma solo firma el envío.", "Contratación Pública en Euskadi", "https://www.contratacion.euskadi.eus/inicio/"],
    [REG, `Hay registro vasco, con alta por internet. El estatal es el ${GUIA}.`, "Alta en el registro", "https://www.contratacion.euskadi.eus/alta-registro-licitadores/webkpe00-kperoc/es/"],
    [REC, "Resuelve el órgano vasco de recursos, el OARC, también para los ayuntamientos. Las tres diputaciones forales tienen los suyos.", "OARC / KEAO", "https://www.contratacion.euskadi.eus/informacion-general-oarc/webkpe00-kpeoarc/es/"],
    ["El convenio va en la oferta", "Tu oferta tiene que decir qué convenio colectivo vas a aplicar, y el salario no puede ser inferior al que marca. Vale también en diputaciones y ayuntamientos.", "Ley 3/2016, art. 5", "https://www.boe.es/buscar/act.php?id=BOE-A-2016-4172"],
    ["Lo que está por salir", "El Gobierno Vasco prevé 463 contratos y actuaciones en su plan de 2027.", "Plan de contratación 2027", "https://www.irekia.euskadi.eus/es/news/114725-plan-anual-contratacion-del-gobierno-vasco-preve-463-actuaciones-contractuales-para-2027-consejo-gobierno-2026"]],
  "Ceuta": [
    [DONDE, `La Ciudad no tiene portal propio: todos sus perfiles están en ${PLA}.`, "Convenio de 2026", DIA("BOE-A-2026-2592")],
    ["IPSI en lugar de IVA", "En Ceuta se aplica el IPSI, un impuesto municipal con sus propios tipos. Mira en el pliego cómo tienes que indicarlo en tu oferta.", "Ley 8/1991", BOE("BOE-A-1991-7645")],
    [REG, `No hay registro propio: se usa el estatal, el ${GUIA}.`, "Convenio de 2026", DIA("BOE-A-2026-2592")],
    [REC, `Resuelve el ${TACRC}, por convenio.`, "Convenio de 2024", DIA("BOE-A-2024-22777")]],
  "Melilla": [
    [DONDE, `La Ciudad publica en ${PLA} desde marzo de 2018.`, "Perfil del contratante", "https://www.melilla.es/melillaportal/contratante/"],
    ["IPSI en lugar de IVA", "En Melilla se aplica el IPSI, un impuesto municipal con sus propios tipos. Mira en el pliego cómo tienes que indicarlo en tu oferta.", "Ley 8/1991", BOE("BOE-A-1991-7645")],
    [REG, `No hay registro propio: se usa el estatal, el ${GUIA}.`, "Convenio de 2026", DIA("BOE-A-2026-5043")],
    [REC, `Resuelve el ${TACRC}, por convenio.`, "Convenio de 2024", DIA("BOE-A-2024-24316")],
    ["Los contratos grandes del año", "La Ciudad aprobó en diciembre de 2025 su plan de 2026, con los contratos sujetos a las normas europeas. Es orientativo.", "Plan de 2026 en el BOME", "https://bomemelilla.es/bome/BOME-B-2026-6343/articulo/13"]]
};
module.exports = { P, REVISADO };
