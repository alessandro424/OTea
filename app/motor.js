// Motor de prefiltrado: lo usan igual la página y el proceso de carga.
// Cada línea sale del offering publicado por Irontec y de sus contratos públicos ganados.
(function (g) {
  // En catalán, «ens» también significa «entidades»: «els ens locals» no es el Esquema Nacional de Seguridad.
  const ENS = /esquema nacional de seguridad|(?<!(?:^|[^a-zà-ú])(?:els|dels|als|pels|altres|i|o) )\bens\b(?! (?:locals?|p[uú]blics?|municipals?|instrumentals?|dependents?|adscrits?|vinculats?|del sector))/;
  const LINEAS = {
    com: { n: "Comunicaciones", d: "IVOZ, iSBC, contact center ciudadano, telefonía IP, redes",
      f: [/\bivoz\b|i::voz/, /telefon[ií]a (ip|fija|corporativa|de voz)|telefon[ií]a sobre ip|veu ip|telefonia ip/, /central(it|et)a|centraletes/, /\bvoip\b|voz (sobre )?ip|voz ip|\bsip\b|\bsbc\b|trunk/, /contact ?cent(er|re)|call ?cent(er|re)|centro de (llamadas|contacto)/, /comunicaciones unificadas|comunicacions unificades/, /atenci[oó]n (telef[oó]nica|omnicanal|multicanal)|omnicanal/, /\basterisk\b/, /megafon[ií]a ip|interfon[ií]a/, /\b(010|012)\b.*(atenci|servicio|tel[eé]f)|(atenci|servicio|tel[eé]f).*\b(010|012)\b/],
      m: [/telefon[ií]a|telef[oó]nic/, /telecomunicaci|telecomunicacions/, /wi-?fi|inal[aá]mbric/, /electr[oó]nica de red|red corporativa|redes de datos|infraestructura de red|\blan\b|switch/, /servicios? de voz|voz y datos|veu i dades/, /comunicaciones (de|del|en|para)/],
      c: { "64214": 1, "3255": 1, "6421": .7, "6422": .5, "79512": .9, "79511": .7, "50334": .9, "5033": .7, "3242": .6, "3241": .6, "3252": .5, "3250": .5, "642": .5, "3232": .3, "3234": .4, "72315": .7, "51300": .5, "727": .5 } },
    cloud: { n: "Cloud & IT", d: "Proxmox, CPD, nube soberana e híbrida, Kubernetes, backup, soporte N3",
      f: [/proxmox|\bceph\b/, /virtualizaci[oó]n|virtualitzaci/, /hiperconverg/, /kubernetes|openshift|contenedores de aplicaciones|plataforma de contenedores/, /\bcpd\b|centro de (proceso|procesamiento) de datos|data ?cent(er|re)/, /nube (privada|soberana|h[ií]brida|p[uú]blica)|cloud (privad|soberan|h[ií]brid|p[uú]blic|computing)/, /open ?source|software libre|c[oó]digo abierto|programari lliure/, /nextcloud|zimbra|\blinux\b/, /administraci[oó]n de sistemas/],
      m: [/\bcloud\b|\bnube\b|n[uú]vol/, /back-?up|copias? de seguridad|c[oò]pies de seguretat/, /servidores?\b|almacenamiento|\bcabina/, /infraestructuras? (tecnol[oó]gic|inform[aá]tic|tic\b|digital|de sistemas)/, /sistemas inform[aá]ticos|soporte (t[eé]cnico )?(inform[aá]tic|a usuarios|de sistemas)|service ?desk|microinform[aá]tic/, /hosting|alojamiento|allotjament/, /recuperaci[oó]n ante desastres|continuidad/, /servicios? (tic|it|inform[aá]ticos?)\b|serveis (tic|inform)/, /monitorizaci[oó]n/],
      c: { "723": .5, "7225": .8, "7261": .7, "725": .6, "724": .6, "726": .5, "4882": .7, "4871": .6, "488": .5, "3023": .3, "3021": .3, "503": .4, "7131": .2, "7222": .5, "722": .4, "720": .4, "480": .2 } },
    ciber: { n: "Ciberseguridad", d: "CiberSOC, adecuación ENS y NIS2, pentesting, SIEM con Wazuh",
      f: [/ciberseg|cibersegur/, /esquema nacional de seguridad|(?<!(?:^|[^a-zà-ú])(?:els|dels|als|pels|altres|i|o) )\bens\b(?! (?:locals?|p[uú]blics?|municipals?|instrumentals?|dependents?|adscrits?|vinculats?|del sector))|\bnis ?2\b|iso ?27001/, /\bsoc\b|\bsiem|\bxdr\b|\bedr\b|\bmdr\b/, /pentest|test de intrusi|hacking [eé]tico|red team/, /ciber(ataque|amenaza|incidente|resiliencia|inteligencia|vigilancia)/, /seguridad (de la informaci|inform[aá]tica|tic\b|l[oó]gica|perimetral de red|gestionada)|seguretat (de la informaci|inform[aà]tica)/, /plan de resiliencia/, /firewall|cortafuegos|tallafocs|antivirus/],
      m: [/protecci[oó]n de datos|rgpd|\bdpd\b/, /\bwaf\b|endpoint/, /gesti[oó]n de identidades|zero trust|doble factor|\bmfa\b/, /vulnerabilidad/],
      c: { "48732": 1, "4873": .8, "72212732": 1, "487": .4, "79417": .6, "79714": .1, "72800": .5, "728": .5 } },
    soft: { n: "Software", d: "Portales, sede electrónica, apps, APIs, evolutivo y refactorización de legacy",
      f: [/desarrollo (de|del|e|y|web)[^.]{0,40}(software|aplicaci|plataforma|web|portal|m[oó]vil|sistema)/, /desarrollo (de )?(software|web)|desenvolupament (de )?(programari|web)/, /aplicaci[oó]n(es)? (web|m[oó]vil|inform[aá]tic|corporativ|municipal)|\bapps?\b|aplicacions? (web|m[oò]bil|inform)/, /portal(es)? (web|ciudadan|de (la )?transparencia|corporativ)|p[aá]ginas? web|sitios? web|pàgina web/, /mantenimiento (evolutivo|correctivo|adaptativo|web)|manteniment (evolutiu|correctiu)/, /sede electr[oó]nica|carpeta ciudadana|administraci[oó]n electr[oó]nica|tramitaci[oó]n (electr[oó]nica|digital|de expedientes)|gesti[oó]n de expedientes/, /canal (de relaci[oó]n )?digital|canal de relaci[oó]n|plataforma (digital|web|tecnol[oó]gica|corporativa)/, /\bsuitecrm\b|\bsolr\b|\bmoodle\b|\bdrupal\b|\bliferay\b|\bwordpress\b|\bangular\b|\bapis?\b/, /migraci[oó]n (de|y)[^.]{0,30}(plataforma|aplicaci|sistema)/],
      m: [/\bsoftware\b|programari/, /plataforma/, /transformaci[oó]n digital|digitalizaci|modernizaci[oó]n/, /sistema de (gesti[oó]n|informaci[oó]n)|sistemas de informaci/, /soluci[oó]n (tecnol[oó]gic|inform[aá]tic|digital)/, /facturaci[oó]n electr[oó]nica|\bcrm\b/, /asistencia t[eé]cnica[^.]{0,60}(inform[aá]tic|digital|tic\b|tecnol)/, /oficina t[eé]cnica[^.]{0,60}(inform[aá]tic|digital|tic\b|tecnol)/],
      c: { "7221": .9, "7226": .8, "7223": .8, "7224": .7, "7220": .7, "7241": .8, "7242": .8, "722": .6, "724": .6, "7200": .5, "720": .5, "7210": .4, "482": .4, "489": .3, "480": .3, "484": .2 } },
    data: { n: "Datos e IA", d: "IA conversacional, IA soberana, gobierno del dato, analítica, datos abiertos",
      f: [/inteligencia artificial|intel·lig[eè]ncia artificial|\bia\b|\bllm\b|ia generativa/, /chatbot|voicebot|asistente (virtual|conversacional)|agentes? (conversacional|virtual)/, /gobierno del dato|gobernanza (del|de) dato|data ?lake|lago de datos|espacios? de datos|oficina del dato/, /big data|anal[ií]tica (avanzada|de datos)|ciencia de datos|machine learning|aprendizaje autom[aá]tico/, /datos abiertos|open data|dades obertes/, /cuadros? de mando|business intelligence|\bpower ?bi\b/],
      m: [/\bdatos\b[^.]{0,30}(plataforma|integraci|explotaci|an[aá]lisis)|(plataforma|integraci[oó]n|explotaci[oó]n|an[aá]lisis) de datos/, /anal[ií]tica|anal[ií]tica web/, /automatizaci[oó]n (de|inteligente)|\brpa\b/, /\biot\b|sensor[ií]zaci|ciudad inteligente|smart (city|cities)|gemelo digital/],
      c: { "7231": .7, "7233": .5, "7232": .6, "486": .4, "4861": .5, "7930": .1, "73": .1 } },
    seg: { n: "Ironsys", d: "CCTV con analítica de vídeo, intrusión, perimetral, control de accesos",
      f: [/videovigil|v[ií]deo ?vigil|videoseguridad/, /\bcctv\b|circuito cerrado/, /c[aá]maras (?!de (inhal|fr[ií]o|conserv|refrig))(de|ip|para)/, /(sistemas?|instalaci[oó]n|alarmas?|protecci[oó]n)[^.]{0,30}(intrusi[oó]n|antiintrusi|perimetral)/, /anal[ií]tica de v[ií]deo|visi[oó]n artificial/, /lectura de matr[ií]culas|lectores de matr[ií]cula/],
      m: [/control(es)? de acces/, /sistemas? de seguridad/, /alarma/, /termogr[aá]f/],
      c: { "32323": 1, "32235": 1, "3512": .9, "35125": 1, "3232": .4, "50610": .7, "5061": .7, "35121": .7, "79711": .6, "51310": .3 } }
  };
  // Las mismas reglas de arriba escritas para leerlas en la página. Hay una lista por regla y en el mismo orden: una prueba comprueba que cada palabra la cumple.
  const PALABRAS = {
    com: { f: [["IVOZ"], ["telefonía IP", "telefonía fija", "telefonía corporativa"], ["centralita"], ["VoIP", "voz IP", "SIP", "SBC"], ["contact center", "call center", "centro de llamadas"], ["comunicaciones unificadas"], ["atención telefónica", "omnicanal"], ["Asterisk"], ["megafonía IP", "interfonía"], ["servicio 010", "servicio 012"]],
      m: [["telefonía"], ["telecomunicaciones"], ["wifi", "inalámbrico"], ["electrónica de red", "red corporativa", "LAN"], ["servicios de voz", "voz y datos"], ["comunicaciones de…"]],
      c: { "3255": "equipo telefónico", "6421": "servicios telefónicos y de datos", "79512": "centro de llamadas", "79511": "operador telefónico", "5033": "mantenimiento de telecomunicaciones", "72315": "gestión de red de datos" } },
    cloud: { f: [["Proxmox", "Ceph"], ["virtualización"], ["hiperconvergencia"], ["Kubernetes", "OpenShift"], ["CPD", "centro de proceso de datos"], ["nube privada", "nube híbrida", "nube pública"], ["open source", "software libre", "código abierto"], ["Nextcloud", "Zimbra", "Linux"], ["administración de sistemas"]],
      m: [["cloud", "nube"], ["backup", "copias de seguridad"], ["servidores", "almacenamiento"], ["infraestructura tecnológica", "infraestructura informática"], ["sistemas informáticos", "soporte a usuarios", "service desk"], ["hosting", "alojamiento"], ["recuperación ante desastres", "continuidad"], ["servicios TIC", "servicios informáticos"], ["monitorización"]],
      c: { "7225": "sistemas y apoyo", "7261": "apoyo informático", "4882": "servidores", "4871": "copias de seguridad", "724": "servicios de internet", "725": "servicios informáticos" } },
    ciber: { f: [["ciberseguridad"], ["Esquema Nacional de Seguridad", "ENS", "NIS2", "ISO 27001"], ["SOC", "SIEM", "XDR", "EDR"], ["pentest", "test de intrusión", "hacking ético"], ["ciberataque", "ciberamenaza", "ciberincidente"], ["seguridad de la información", "seguridad informática", "seguridad gestionada"], ["plan de resiliencia"], ["firewall", "cortafuegos", "antivirus"]],
      m: [["protección de datos", "RGPD", "DPD"], ["WAF", "endpoint"], ["gestión de identidades", "zero trust", "MFA"], ["vulnerabilidades"]],
      c: { "48732": "seguridad de datos", "4873": "software de seguridad", "72212732": "desarrollo de software de seguridad", "79417": "consultoría en seguridad" } },
    soft: { f: [["desarrollo de aplicaciones", "desarrollo de plataforma"], ["desarrollo web", "desarrollo de software"], ["aplicación web", "aplicación móvil", "app"], ["portal web", "página web", "sitio web"], ["mantenimiento evolutivo", "mantenimiento correctivo"], ["sede electrónica", "administración electrónica", "gestión de expedientes"], ["plataforma digital", "canal digital"], ["SuiteCRM", "Solr", "Moodle", "Drupal", "Liferay", "WordPress", "API"], ["migración de plataforma", "migración de aplicaciones"]],
      m: [["software"], ["plataforma"], ["transformación digital", "digitalización", "modernización"], ["sistema de gestión", "sistema de información"], ["solución tecnológica", "solución digital"], ["facturación electrónica", "CRM"], ["asistencia técnica informática"], ["oficina técnica digital"]],
      c: { "7221": "programación de software", "7223": "software a medida", "7226": "servicios de software", "7224": "análisis de sistemas", "7241": "servicios de proveedor web", "7242": "desarrollo de internet" } },
    data: { f: [["inteligencia artificial", "IA", "LLM"], ["chatbot", "voicebot", "asistente virtual"], ["gobierno del dato", "data lake", "oficina del dato"], ["big data", "analítica avanzada", "machine learning"], ["datos abiertos", "open data"], ["cuadro de mando", "business intelligence", "Power BI"]],
      m: [["plataforma de datos", "análisis de datos"], ["analítica"], ["automatización inteligente", "RPA"], ["IoT", "ciudad inteligente", "gemelo digital"]],
      c: { "7231": "tratamiento de datos", "7232": "bases de datos", "7233": "clasificación de datos", "4861": "software de bases de datos" } },
    seg: { f: [["videovigilancia"], ["CCTV", "circuito cerrado"], ["cámaras IP"], ["sistema de intrusión", "protección perimetral"], ["analítica de vídeo", "visión artificial"], ["lectura de matrículas"]],
      m: [["control de accesos"], ["sistema de seguridad"], ["alarma"], ["termográfica"]],
      c: { "3512": "vigilancia y seguridad", "35125": "sistema de vigilancia", "32235": "circuito cerrado", "32323": "equipos de vídeo", "5061": "mantenimiento de equipos de seguridad", "79711": "supervisión de alarmas" } }
  };
  // Fabricante o producto cerrado ajeno al catálogo: casi siempre va dirigido a su canal.
  const AJENO = [[/\boracle\b/, "Oracle"], [/microsoft|office ?365|\bm365\b|\bazure\b/, "Microsoft"], [/\bsap\b/, "SAP"], [/\badobe\b/, "Adobe"], [/\bautocad\b|autodesk/, "Autodesk"], [/\besri\b|arcgis/, "Esri"], [/salesforce/, "Salesforce"], [/servicenow/, "ServiceNow"], [/\bcisco\b|webex/, "Cisco"], [/\bavaya\b/, "Avaya"], [/\bmitel\b|unify\b/, "Mitel"], [/alcatel/, "Alcatel"], [/fortinet|fortigate/, "Fortinet"], [/palo alto/, "Palo Alto"], [/\bibm\b/, "IBM"], [/citrix/, "Citrix"], [/\bsplunk\b/, "Splunk"], [/veeam/, "Veeam"], [/red ?hat/, "Red Hat"], [/\bversia\b/, "Versia"], [/absysnet/, "AbsysNet"], [/\bgenesys\b/, "Genesys"], [/\baranda\b/, "Aranda"], [/gestiona\b.*espublico|esp[uú]blico/, "esPublico"], [/\btetra\b/, "TETRA"], [/matlab/, "MATLAB"], [/bloomberg/, "Bloomberg"], [/vmware|broadcom/, "VMware"], [/\bnutanix\b/, "Nutanix"], [/\bhuawei\b/, "Huawei"], [/\belastic\b/, "Elastic"], [/\bliferay\b.*licenc|licenc.*\bliferay\b/, "Liferay"], [/\bsas\b/, "SAS"]];
  const FUERA = [/inhalaci|sanitari[ao]s? de|monitores? de paciente|medicament|f[aá]rmac|\(doe\)|\bdoe\b|quir[uú]rg|pr[oó]tesis|reactivo|hospitalari[oa]s? de|cl[ií]nicos? de laboratorio|ec[oó]grafo|radiolog|resonancia|radioterapia/, /residencial de[l]?(\s| la )?menor|plaza residencial|socorrismo|comedor|catering|limpieza|jardiner|residuos|transporte (escolar|de viajeros|sanitario)|autob[uú]s|veh[ií]culo|cami[oó]n/, /asfaltad|carretera|conductivo|t[eé]cnico-legal|(?<![a-zà-ú])obres (d['’]|de )|saneamiento|abastecimiento|edar\b|alumbrado|climatizaci|ascensor|fotovolt|instalaci[oó]n el[eé]ctrica|(?<![a-zà-ú])obras? de|(?<![a-zà-ú])reforma|rehabilitaci[oó]n|direcci[oó]n facultativa|redacci[oó]n (del? )?proyecto|incendios?\b/, /servicio de vigilancia(?!.*(video|ciber))|vigilantes? de seguridad|vigilancia (en|de) (estaciones|edificios)|vigilancia y seguridad|seguridad y vigilancia/, /patrocinio|imprenta|impresi[oó]n (de|y)|vestuario|uniform|mobiliario|papeler|suscripci[oó]n (anual )?a (la )?(revista|base de datos)|revistas|seguros? de|p[oó]liza|traducci[oó]n|agencia de viajes|organizaci[oó]n (de|del) (evento|c)|campa[nñ]a de (comunicaci|publici|sensib)|publicidad|medios de comunicaci|producci[oó]n audiovisual/, /multifuncion|fotocopiador|impresoras?|t[oó]ner|consumibles/, /satel[ií]te|sat[eè]l·lit|a[eé]rea? no tripul|\bdron|buque|naval|armament|misil|municion/, /cartograf|topogr[aá]f|geot[eé]cnic|arqueol[oó]g/, /(?<![a-zà-ú])formaci[oó]n (en|de|para)|(?<![a-zà-ú])cursos? de|impartici[oó]n|acci[oó]n formativa|actividad formativa/];
  const LIC = /licencias?|llic[eè]ncies|suscripci[oó]n(es)?|subscripci|renovaci[oó]n (de|del) (la )?(licencia|soporte|suscripci|mantenimiento)/;
  const HARD = /adquisici[oó]n|suministro|subministrament|compra de|equipamiento|port[aá]til|ordenador|monitor|perif[eé]ric/;
  const NORTE = ["País Vasco", "Navarra", "La Rioja", "Cantabria", "Asturias", "Galicia"];
  const DEF = { min: 12000, ute: 600000, max: 3000000, dias: 7, verde: 68, ambar: 48, norte: true, lineas: { com: 1, cloud: 1, ciber: 1, soft: 1, data: 1, seg: 1 }, pesos: { encaje: 45, tamano: 15, territorio: 15, competencia: 15, plazo: 10 } };
  const low = s => (s || "").toLowerCase();
  const DIA = 864e5;
  const fecha = s => { if (!s) return null; const [y, m, d] = s.slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d); };
  const dias = (s, hoy) => { const f = fecha(s); if (!f) return null; const h = new Date(hoy); h.setHours(0, 0, 0, 0); return Math.round((f - h) / DIA); };
  const eur = n => n == null ? "sin importe publicado" : Math.round(n).toLocaleString("es-ES", { useGrouping: "always" }) + " €";

  // Completa la última palabra de la coincidencia, para que se lea «aplicaciones» y no «aplicaci».
  const entera = (t, m) => (m[0] + t.slice(m.index + m[0].length).match(/^[a-zà-ÿ0-9·]*/)[0]).trim();

  // Actividades de otros sectores: las añade web/sectores.js, solo en la web pública. Cada una puntúa por su código CPV y, si falta, por palabras.
  const sinT = x => low(x).normalize("NFD").replace(/[\u0300-\u036f]/g, ""), GRUPO = "Tecnología"; let amplio = false;
  const regla = w => new RegExp("(^|[^a-z0-9ñ])" + sinT(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + (w.length < 5 && w === w.toUpperCase() ? "(?![a-z0-9ñ])" : ""));
  function amplia(S) {
    if (amplio) return; amplio = true; for (const k in LINEAS) LINEAS[k].g = GRUPO;
    for (const k in S) { const x = S[k]; DEF.lineas[k] = 0; LINEAS[k] = { n: x.n, d: x.d, g: x.g, b: x.b, s: 1, f: x.f.map(regla), m: x.m.map(regla), c: Object.fromEntries(Object.entries(x.c).map(([p, v]) => [p, v[0]])) };
      PALABRAS[k] = { f: x.f.map(w => [w]), m: x.m.map(w => [w]), c: Object.fromEntries(Object.entries(x.c).map(([p, v]) => [p, v[1]])) }; }
  }
  const activa = (cfg, k) => LINEAS[k].s ? !!(cfg.lineas && cfg.lineas[k]) : !cfg.lineas || cfg.lineas[k] !== 0;
  // El código más concreto manda: «90911» pesa por la regla «9091» aunque también exista «90».
  function porCodigo(l, C) { let c = 0, cc = null; (l.cpv || []).forEach((p, i) => { let q = p.length; while (q > 1 && !(p.slice(0, q) in C)) q--; const v = q > 1 ? C[p.slice(0, q)] * (i ? .6 : 1) : 0; if (v > c) { c = v; cc = p; } }); return [c, cc]; }
  function sector(l, L, t, x) {
    const [c, cpv] = porCodigo(l, L.c), hay = (l.cpv || []).length, w = [], ve = (h, R) => { let n = 0; for (const r of R) { const m = h.t.match(r); if (m) { n++; if (w.length < 4) w.push(entera(h.o, { 0: m[0].slice(m[1].length), index: m.index + m[1].length })); } } return n; };
    const f = ve(t, L.f), g = f ? 0 : ve(t, L.m), e = f || g ? 0 : ve(x, L.f);
    const pal = f ? .8 + (f > 1 ? .1 : 0) : g ? .45 : e ? .4 : 0;
    // Con código CPV, las palabras solo suben o confirman: si el código es de otra actividad, como mucho queda en «Revisar».
    return { v: Math.min(1, c ? .9 * c + (f ? .15 : g ? .05 : 0) : hay ? pal * .6 : pal), w: [...new Set(w)], cpv, c };
  }
  function encaje(l, solo) {
    const t = low(l.t), extra = low([(l.lotes || []).join(" "), l.desc].join(" ")).slice(0, 1800), out = {};
    let tS, xS;
    for (const k in LINEAS) {
      if (solo && !solo.includes(k)) continue;
      const L = LINEAS[k]; let v = 0; const w = [];
      if (L.s) { const p = h => { const n = sinT(h); return { t: n, o: n.length === h.length ? h : n }; }; out[k] = sector(l, L, tS ??= p(t), xS ??= p(extra)); continue; }
      for (const r of L.f) { const m = t.match(r); if (m) { v += v ? .15 : .8; w.push(entera(t, m)); } else { const e = extra.match(r); if (e) { v += v ? .06 : .42; w.push(entera(extra, e)); } } }
      for (const r of L.m) { const m = t.match(r); if (m) { v += v ? .1 : .4; w.push(entera(t, m)); } }
      let c = 0, cc = null; (l.cpv || []).forEach((p, i) => { for (const q in L.c) if (p.startsWith(q) && L.c[q] * (i ? .7 : 1) > c) { c = L.c[q] * (i ? .7 : 1); cc = p; } });
      v += c * (v ? .3 : .5);
      out[k] = { v: Math.min(1, v), w: [...new Set(w)].slice(0, 4), cpv: cc, c };
    }
    return out;
  }
  function puntuar(l, cfg, ctx) {
    cfg = Object.assign({}, DEF, cfg); const P = cfg.pesos, hoy = (ctx && ctx.hoy) || new Date(), t = low(l.t);
    const act = Object.keys(LINEAS).filter(k => activa(cfg, k)), e = encaje(l, act), ord = act.sort((a, b) => e[b].v - e[a].v); let k = ord[0], top = e[k] || { v: 0, w: [] };
    const pros = [], contras = [], ko = [], req = [], por = {}; let dudosa = false, na = 0, nb = 0;
    const corta = f => { por[f] = [...pros.slice(na).map(x => [1, x]), ...contras.slice(nb).map(x => [0, x])]; na = pros.length; nb = contras.length; };
    // Palabras propias de la empresa: cuentan como una línea más.
    const pal = (cfg.propias || []).filter(x => x && x.length > 2), sin = x => low(x).normalize("NFD").replace(/[\u0300-\u036f]/g, ""), tS = sin(l.t), xS = pal.length ? sin([(l.lotes || []).join(" "), l.desc].join(" ")) : "", ini = (h, x) => new RegExp("(^|[^a-z0-9ñ])" + sin(x).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(h);
    const mias = pal.filter(x => ini(tS, x)), masMias = mias.length ? [] : pal.filter(x => ini(xS, x));
    if (amplio && (mias.length || masMias.length) && top.v < .4 && LINEAS.propia) { k = "propia"; top = { v: 0, w: [] }; }
    const S = !k || !!LINEAS[k].s; k ??= "propia";
    let en = Math.min(1, Math.max(top.v, mias.length ? .8 : masMias.length ? .45 : 0) + (mias.length && top.v >= .4 ? .1 : 0));
    if (mias.length || masMias.length) pros.push("Aparece lo que buscas: " + (mias.length ? mias : masMias).slice(0, 4).join(", "));
    const perim = /firewall|cortafuegos|antivirus|\bedr\b/.test(t); if (perim && k === "seg") { en *= .3; contras.push("Es seguridad informática, no videovigilancia"); }
    const movil = /m[oó]vil(es)?\b|m[oò]bil\b|acceso a internet|telecomunicaciones|banda ancha|\bmpls\b/.test(t) && k === "com" && !/ivoz|centralita|telefon[ií]a ip|contact center|call center/.test(t);
    if (movil) { en *= .6; contras.push("Incluye líneas, móvil o conectividad de operadora: mejor como socio de una operadora"); }
    const agentes = k === "com" && /(servicio|prestaci[oó]n)[^.]{0,40}(atenci[oó]n (telef[oó]nica|ciudadana|al)|gesti[oó]n telef[oó]nica|\b01[02]\b|recogida de informaci)/.test(t) && !/plataforma|sistema|soluci[oó]n|mantenimiento/.test(t);
    if (agentes) { en *= .62; contras.push("Servicio con agentes: Irontec encaja aportando la plataforma, no el personal"); }
    const aj = AJENO.find(([r]) => r.test(t)), fu = FUERA.find(r => r.test(t)), propio = /ivoz|i::voz|proxmox|asterisk/.test(t);
    const migra = /migraci[oó]n|sustituci[oó]n|alternativa/.test(t);
    if (S) {} else if (aj && !propio && !migra) { en *= LIC.test(t) ? .15 : .45; contras.push("Producto de " + aj[1] + ", fuera del catálogo de Irontec"); }
    if (S) {} else if (fu && !(top.w[0] && t.indexOf(top.w[0]) >= 0 && t.indexOf(top.w[0]) < t.search(fu))) { en *= .3; contras.push("El objeto principal es otro servicio (" + t.match(fu)[0].trim() + ")"); }
    else if (l.tipo === "Obras" && !top.cpv) { en *= .6; contras.push("Es un contrato de obras: mira si puedes hacer la parte técnica"); }
    if (!S && LIC.test(t) && !propio && !aj) { en *= .55; contras.push("Compra o renovación de licencias"); }
    if (!S && HARD.test(t) && l.tipo === "Suministros" && !["seg", "com"].includes(k) && !propio) { en *= .7; contras.push("Suministro de equipos, con poco servicio"); }
    // Con anuncios de todos los sectores, una palabra suelta no basta si el código es de otro oficio.
    if (amplio && !S && !top.cpv && !mias.length && (l.cpv || []).length && !/^(72|48|64|32|30|35|50|51|79|71|73)/.test(l.cpv[0])) { en *= .5; contras.push("Su código CPV (" + l.cpv[0] + ") es de otro sector"); }
    if (S && k !== "propia" && top.v && !top.cpv && (l.cpv || []).length) contras.push("Su código CPV (" + l.cpv[0] + ") es de otra actividad");
    if (S && top.cpv) pros.push("Es de " + LINEAS[k].n + ", por su código CPV " + top.cpv + (top.w.length ? " y por «" + top.w[0] + "»" : "")); else if (top.w.length) pros.push("Coincide con " + LINEAS[k].n + ": " + top.w.join(", ")); else if (top.cpv) pros.push("Solo coincide por CPV " + top.cpv + ". Confirma el objeto en el pliego");
    const s = { encaje: en * P.encaje }; corta("encaje");
    const i = l.imp, an = l.dur && l.dur[1] === "ANN" ? l.dur[0] : l.dur && l.dur[1] === "MON" ? l.dur[0] / 12 : 1;
    let z = .5;
    if (i == null) contras.push("Importe no publicado: hay que buscarlo en el pliego");
    else if (i < cfg.min) { z = .1; contras.push("Importe bajo: " + eur(i)); }
    else if (i <= cfg.ute) { z = i < 30000 ? .7 : 1; pros.push(eur(i) + ", dentro del rango de contratos ganados"); }
    else if (i <= cfg.max) { z = .55; contras.push(eur(i) + ": por encima de lo ganado hasta ahora en un solo contrato. Valora UTE" + ((l.lotes || []).length > 1 ? " o ir a un lote" : "")); }
    else { z = .15; contras.push(eur(i) + ": tamaño para UTE o subcontratación"); }
    // Solvencia económica por defecto (art. 87.3 LCSP): vez y media el valor anual. Por debajo de 60.000 € puede no pedirse.
    if (cfg.factura && i >= 60000) { const pide = 1.5 * i / Math.max(1, an); if (pide > cfg.factura) { z *= .5; contras.push("Podrían pedir una facturación anual de " + eur(pide) + ", más que la tuya. Míralo en el pliego o valora una UTE"); } }
    s.tamano = z * P.tamano; corta("tamano");
    const cli = ctx && ctx.cliente && ctx.cliente(l), nor = NORTE.includes(l.ccaa);
    let te = cfg.norte ? .45 : .7; if (nor) te = .8; else if (l.ccaa === "Madrid") te = .65; if (cli) te = 1;
    if (cli) pros.push("Ya es cliente: " + cli.n + (cli.n > 1 ? " contratos ganados" : " contrato ganado")); else if (nor) pros.push("Zona norte (" + l.ccaa + ")"); else if (l.ccaa === "Madrid") pros.push("Madrid, cubierto por la delegación");
    if (cfg.zonas && cfg.zonas.length && !cli) { const mia = cfg.zonas.includes(l.ccaa); te = mia ? 1 : l.ccaa && l.ccaa !== "Estatal" ? .25 : .7; if (nor || l.ccaa === "Madrid") pros.pop(); if (mia) pros.push("En tu zona (" + l.ccaa + ")"); else if (l.ccaa && l.ccaa !== "Estatal") contras.push("Fuera de tu zona (" + l.ccaa + ")"); }
    s.territorio = te * P.territorio; corta("territorio");
    let c = .6; const pr = low(l.proc);
    if (/sin publicidad/.test(pr)) { c = .05; contras.push("Negociado sin publicidad: suele estar reservado a un proveedor"); if (!cli && !propio) ko.push("Negociado sin publicidad"); }
    else if (/simplificado/.test(pr)) { c = .8; pros.push("Procedimiento simplificado: menos carga documental"); }
    else if (/derivado|basado/.test(pr)) { c = .1; contras.push("Contrato basado: solo para empresas ya homologadas en el acuerdo marco"); if (!cli) ko.push("Requiere estar en el acuerdo marco"); }
    if (cfg.nueva && i != null && i < 60000 && /simplificado/.test(pr)) { c += .15; pros.push("Buen primer contrato: simplificado y de menos de 60.000 €"); }
    const it = ctx && ctx.intel && ctx.intel(l);
    if (it && it.lic != null) { if (it.lic <= 3) { c += .2; pros.push("Poca competencia: " + num(it.lic) + " ofertas de media en contratos parecidos"); } else if (it.lic >= 7) { c -= .25; contras.push("Mucha competencia: " + num(it.lic) + " ofertas de media en contratos parecidos"); } }
    const precio = (l.crit || []).filter(x => /precio|econ[oó]mic|price|preu|cost/i.test(x[0] || "")).reduce((a, x) => a + (x[1] || 0), 0);
    if (precio >= 70 && precio <= 100) { c -= .2; contras.push("El precio pesa " + num(precio) + " puntos: poco margen para la memoria técnica"); } else if (precio > 0 && precio <= 45) { c += .15; pros.push("El precio pesa solo " + num(precio) + " puntos"); }
    s.competencia = Math.max(0, Math.min(1, c)) * P.competencia; corta("competencia");
    const d = l.est === "Anuncio previo" ? null : dias(l.lim, hoy); let pl = .5;
    if (l.est === "Anuncio previo") { const m = l.pub ? -dias(l.pub, hoy) : 0, v = l.lim && dias(l.lim, hoy) < 0; dudosa = v || m > 120; if (v) { pl = .2; contras.push("Anuncio previo con fecha ya pasada (" + l.lim.split("-").reverse().join("/") + "): comprueba en PLACSP si sigue viva"); } else if (m > 120) { pl = .4; contras.push("Anuncio previo de hace " + Math.round(m / 30) + " meses: comprueba si ya salió la licitación"); } else { pl = 1; pros.push("Anuncio previo: aún se puede pedir reunión antes del pliego"); } }
    else if (d == null) contras.push("Sin fecha límite en la fuente");
    else if (d < 0) { pl = 0; ko.push("Plazo cerrado"); }
    else if (d < cfg.dias) { pl = .15; contras.push(d === 0 ? "Cierra hoy" : "Quedan " + d + (d === 1 ? " día" : " días")); }
    else { pl = d < 15 ? .65 : 1; pros.push("Quedan " + d + " días para presentar"); }
    s.plazo = pl * P.plazo; corta("plazo");
    const sol = low([(l.solv || []).join(" "), extraTxt(l)].join(" "));
    if (ENS.test(sol)) req.push("Pide ENS: Irontec declara categoría Alta");
    if (/27001/.test(sol)) req.push("Pide ISO 27001: Irontec la declara");
    if (/20000/.test(sol)) req.push("Pide ISO 20000-1: Irontec la declara");
    if (/iso ?9001/.test(sol)) req.push("Pide ISO 9001: no aparece en la web de Irontec, confirmar");
    if (/iso ?14001/.test(sol)) req.push("Pide ISO 14001: no aparece en la web de Irontec, confirmar");
    if (amplio && /45001/.test(sol)) req.push("Pide ISO 45001: confirmar");
    if (cfg.certs) for (const [r, n] of [[ENS, "ENS"], [/27001/, "ISO 27001"], [/20000/, "ISO 20000-1"], [/iso ?9001/, "ISO 9001"], [/iso ?14001/, "ISO 14001"], [/45001/, "ISO 45001"]]) if (r.test(sol)) { const j = req.findIndex(x => x.startsWith("Pide " + n + ":")); if (j >= 0) req[j] = cfg.certs.includes(n) ? "Pide " + n + ": la tienes" : "Pide " + n + ": no la has marcado en tu perfil"; }
    if (l.clasif && l.clasif.length) req.push("Pide clasificación empresarial " + l.clasif.join(", ") + (cfg.certs && cfg.certs.includes("Clasificación") ? ": comprueba que tu grupo y categoría valen" : ": confirmar"));
    const tot = Object.values(P).reduce((a, b) => a + b, 0);
    let pt = Math.round(Object.values(s).reduce((a, b) => a + b, 0) / tot * 100);
    const suma = pt; let tope = ""; const corte = (m, t) => { if (pt > m) { pt = m; tope = t; } };
    if (i != null && (i > cfg.max * 3 || (i > cfg.max && (l.lotes || []).length < 2))) corte(cfg.verde - 1, "el importe es demasiado grande para ir en solitario");
    if (cfg.zonas && cfg.zonas.length && !cli && l.ccaa && l.ccaa !== "Estatal" && !cfg.zonas.includes(l.ccaa)) corte(cfg.verde - 1, "está fuera de las comunidades donde trabajas");
    if (dudosa) corte(cfg.verde - 1, "el anuncio previo puede estar caducado");
    if (en < .4) { if (!ko.length) ko.push(contras.length && en < top.v ? contras[0] : "Encaje bajo con el offering"); corte(cfg.ambar - 1, "el encaje con el offering no llega al 40 %"); }
    else if (en < .6) corte(cfg.verde - 1, "el encaje con el offering no llega al 60 %");
    if (ko.length) corte(cfg.ambar - 1, ko[0][0].toLowerCase() + ko[0].slice(1));
    const ver = pt >= cfg.verde ? "verde" : pt >= cfg.ambar ? "ambar" : "gris";
    if (ver === "gris" && !ko.length) ko.push("Puntuación por debajo del corte");
    return { pt, ver, en, suma, tope, por, w: top.w, linea: k, lineas: ord.filter(x => e[x].v >= .4 && x !== "propia" && e[x].v >= top.v - .35).slice(0, 3), s, pros, contras, ko, req, dias: d, precio: precio || null };
  }
  const extraTxt = l => (l.crit || []).map(x => x[0]).join(" ") + " " + (l.desc || "");
  const num = n => (Math.round(n * 10) / 10).toLocaleString("es-ES");
  // Agrupa por empresa los contratos adjudicados que aparecen en los datos y son del ámbito de Irontec.
  const nomE = s => low(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[.,]/g, "").replace(/[^a-z0-9ñ]+/g, " ").replace(/\b(s ?l ?u?|s ?a ?u?|s ?l ?l|s ?m ?e|sociedad (limitada|anonima)( unipersonal)?|unipersonal)\b/g, " ").replace(/\s+/g, " ").trim();
  function empresas(comp, venc, org, solo) {
    const E = {}, afin = {}; const mete = (n, c) => { const k = nomE(n); if (!k) return; const e = E[k] ??= { k, n, c: [], v: {} }, i = c.u || c.t + c.f; if (e.v[i]) { Object.assign(e.v[i], { fin: e.v[i].fin || c.fin, ccaa: e.v[i].ccaa || c.ccaa }); return; } e.v[i] = c; e.c.push(c); };
    for (const x of venc) if (!x.mio && x.adj) mete(x.adj, { t: x.t, o: x.o, ccaa: x.ccaa, imp: x.imp > 100 ? x.imp : null, f: x.ini, fin: x.fin, of: x.lic, u: x.url });
    for (const c of comp) for (const p of c.prev || []) { if (!p[1] || /irontec/i.test(p[1])) continue; const a = afin[p[0]] ??= Object.values(encaje({ t: p[0], cpv: p[7] ? [p[7]] : [] }, solo)).some(e => e.v >= .5) ? 1 : 2; if (a === 1) mete(p[1], { t: p[0], ...org(c.id), imp: p[2] > 100 ? p[2] : null, pre: p[3] > 100 ? p[3] : null, f: p[4], of: p[5], u: p[6] }); }
    const med = a => { a.sort((x, y) => x - y); return a.length < 3 ? null : a[Math.floor(a.length / 2)]; };
    return Object.values(E).map(({ v, ...e }) => ({ ...e, total: e.c.reduce((a, c) => a + (c.imp || 0), 0), org: new Set(e.c.map(c => c.o)).size, baja: med(e.c.filter(c => c.imp && c.pre && c.imp <= c.pre && c.imp > c.pre * .2).map(c => (1 - c.imp / c.pre) * 100)) })).sort((a, b) => b.c.length - a.c.length || b.total - a.total);
  }
  // Precio orientativo a partir de la baja habitual. La fórmula y el umbral que valen son los del pliego.
  function precio(l, it, mio) {
    if (!l.imp) return null; const b = it && it.baja != null ? it.baja : null, ref = b == null ? null : Math.round(l.imp * (1 - b / 100)), P = mio || ref || l.imp, baja = (1 - P / l.imp) * 100;
    const eco = (l.crit || []).filter(c => /econ[oó]mic|precio|\bprezi|oferta econ/i.test(c[0]) && c[1] > 0 && c[1] <= 100), peso = eco.length ? Math.max(...eco.map(c => c[1])) : null;
    const riesgo = P > l.imp ? "supera" : baja > 25 || (b != null && P < ref * .9) ? "baja" : null;
    return { baja_habitual: b, orientativo: ref, precio: P, baja, peso, puntos: peso && ref ? peso * Math.min(1, ref / P) : null, riesgo };
  }
  g.MOTOR = { amplia, esAmplio: () => amplio, activa, PALABRAS, MARCAS: AJENO.map(x => x[1]), empresas, nomE, precio, LINEAS, DEF, puntuar, encaje, dias, fecha, eur, num, low, NORTE };
  if (typeof module !== "undefined") module.exports = g.MOTOR;
})(typeof window !== "undefined" ? window : globalThis);
