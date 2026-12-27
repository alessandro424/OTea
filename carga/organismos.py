# Contacto oficial de un organismo: qué se puede enseñar en la ficha de una licitación. Lo usan carga/placsp.py y carga/norm.py.
# Nunca el nombre de una persona, un correo con nombre o apellidos ni un móvil. Ante la duda no se enseña: la ficha enlaza al anuncio.
import re
from contactos import llano,CORREO,LIBRES
# Principios de palabra que solo usa un servicio, un cargo o una materia. Todo lo que no esté aquí ni en el nombre del organismo se descarta.
SERVICIO=re.compile(r'^(e?licita|concurs|contrat|contract|kontrat|compra|compres|aprovision|adquisic|suministr|subministr|admin|admon|adtiva|info|oferta|tender|oficina|ofic$|registr|erregistro|contact|general|gerenc|xerenc|direcci|direccio|dir$|subdirec|secret|vicesecret|idazkari|interven|tesorer|alcald|alkate|batlia|ayuntam|ajuntam|concello|udala|ayto|aytos|ajto|junta|xunta|mesa$|pleno|gobierno|govern|presiden|vicepres|perfil|contratante|servicio|servei|servizo|serv$|depart|dpto|depto|dep$|dept|seccio|secc$|unidad|unitat|uni$|area|negociad|gestio|xestio|atencion|atencio|ciudadan|economic|econom|financ|finanz|hacienda|hisenda|facenda|juridic|asesor|tecnic|proyect|project|obra$|obras$|obres$|urbanis|mantenim|manteniment|patrimon|logistic|asunto|assumpt|expedient|tramit|notifica|consult|comision|comissio|comite|consej|consell|consorc|delegac|deleg$|rector|vicerr|decan|jefatur|division|equipo|central|correo$|mail$|buzon|publicit|institu|entidad|entitat|organo|tribunal|mancomun|diputac|cabildo|ministe|viceconse|concejal|regidor|coordina|sociedad|empresa|fundac|agencia|agenc|autorid|autorit|patronato|sede$|sgc$|sg$|auxiliar|procedim|plataforma|placsp$|proveedor|pliego|obraspub|mesade|mesacontr|juntade|turismo$|comunicacion$|contabilidad$|urbanismo$|cultura$|deportes$|educacion$|medioambiente$|medioambient$|desarrollo$|informatica$)')
MATERIA=re.compile(r'^(public|municipal|local|provincial|insular|foral|estatal|nacional|regional|autonom|comarca|social|human|recurso|recurs|material|cultur|educac|educat|ensenan|ensenya|formac|universi|universit|sanit|sanidad|salud|salut|osasun|hospital|bienestar|benestar|igual|turism|turisme|deport|esport|juventud|joventut|infan|mayor|famil|empleo|ocupac|trabajo|treball|laboral|industr|comerc|innova|investiga|recerca|cienc|cientif|tecnolog|digital|informat|sistema|telecom|comunica|transport|moviliz|movilid|mobilit|infraestr|carret|vivien|habitat|urban|territor|ordenac|medio|medi$|ambient|natura|agric|agrar|ganad|ramad|pesca|rural|alimenta|agua|aigua|aigues|sanea|residu|limpiez|neteja|energ|segurid|segur|emergenc|polic|bomber|defens|militar|ejercit|armada|naval|aere|interior|exterior|justic|relacion|instituc|partic|transparen|calidad|qualitat|planifica|promoc|desarroll|desenvol|equipa|centro|centre|complejo|organismo|colaborad|delegad|consejero|conseller|director|gerent|jefe|cap$|responsable|adjunt|ejecut|executiv|mercantil|limitada|anonima|estad|parque|parc|museo|biblio|archiv|arxiu|teatr|musica|patrim|arquitect|ingenier|tribut|recauda|presupuest|contab|cuenta|auditor|supervis|control|inspecc|prevenc|operac|explota|produc|negocio|corporat|region|reino|principad|comunid|comunitat|generalit|sector|puert|port$|autopor|aeropuert|ferrocarr|hidro|confedera|mutua|segundo|primer|interes|especial|grupo|red$|ciudad|ciutat|villa|distrito|distrit|barrio|inversion|accion$|transformac|estrateg|residenc|forestal|cineget|piscic|interventor|aparejador)')
PROVINCIAS=set('alava albacete alicante almeria asturias avila badajoz baleares barcelona bilbao bizkaia burgos caceres cadiz cantabria castellon ceuta cordoba coruna cuenca euskadi galicia gipuzkoa girona granada guadalajara huelva huesca jaen lleida logrono lugo madrid malaga mallorca melilla murcia navarra ourense oviedo palencia palmas pontevedra rioja salamanca segovia sevilla soria tarragona tenerife teruel toledo valencia valladolid vigo zamora zaragoza espana aragon andalucia extremadura canarias cataluna catalunya castilla mancha'.split())
UNEN=set('de del la las el los les els y e i en para per a al con amb por d l lo da do das dos o u s m p n sa sl sau smp sme slu oa mp aie ii iii iv cc aa rr hh tic'.split())
# Nombres y apellidos frecuentes en España. Son la segunda barrera: tumban la palabra aunque lleve al lado «contratación».
NOMBRES=set('paola sole aaron abel adela adolfo adrian agustin ainhoa ainara aitor aitziber alba alberto alejandra alejandro alex alfonso alfredo alicia alvaro amaia amalia amaya amparo ana anabel ander andrea andres andreu angel angela angeles angels anna antonia antonio araceli arantxa ariadna arnau arturo asier asuncion aurora barbara beatriz begona belen benito berta blanca borja bruno candela carla carles carlos carlota carme carmen carolina catalina cecilia celia cesar clara claudia concepcion conchi consuelo cristian cristina cristobal cruz daniel david diana diego dolores domingo eduardo elena elisa eloy elvira emilia emilio emma encarna encarnacion enric enrique ernesto esperanza esteban ester esther eugenia eugenio eulalia eva fatima federico felipe felix fermin fernando ferran fran francesc francisca francisco gabriel gema gemma gerard gerardo german gloria gonzalo gorka gregorio guadalupe guillem guillermo gustavo hector hugo idoia ignacio iker imanol imma inaki ines inigo inma inmaculada irene iria iris isabel ismael ivan izaskun jacinto jaime jaume javi javier jesus joan joana joaquin joaquina jon jone jordi jorge jose josefa josefina josep josu juan juana juanjo juanma judit judith julen julia julian julio karmele koldo laia laura lara leire leonor leticia lidia lluis lola lorena lorenzo lourdes lucas lucia luis luisa luz macarena magdalena maite manel manolo manu manuel manuela mar marc marcos margarita maria mariano marina mario marisa marisol marta marti martin mateo matias maximo mayte mercedes merce merche miguel mikel milagros mireia miren miriam moises monica montse montserrat nacho natalia natividad nerea nestor nicolas nieves nora nuria noelia octavio olga oriol oscar pablo paco paloma patricia patxi pau paula paz pedro pep pepa pepe pere pilar puri purificacion quim rafa rafael ramiro ramon raquel raul rebeca remedios ricardo rita roberto rocio rodrigo rogelio roger roman rosa rosario ruben ruth salvador samuel sandra santi santiago sara sebastian sergi sergio silvia sofia soledad sonia susana tamara tania tere teresa tomas toni trinidad unai urko valentin vanesa vanessa veronica vicent vicenta vicente victor victoria virginia xabier xavi xavier yaiza yolanda zaida zurine'.split())
APELLIDOS=set('garcia rodriguez gonzalez fernandez lopez martinez sanchez perez gomez martin jimenez ruiz hernandez diaz moreno munoz alvarez romero gutierrez alonso navarro torres dominguez ramos vazquez ramirez gil serrano morales molina suarez blanco castro ortega delgado ortiz marin rubio nunez medina castillo sanz cortes iglesias garrido guerrero santos lozano cano cruz mendez flores prieto herrera leon marquez cabrera gallego calvo vidal campos vega reyes fuentes carrasco diez caballero aguilar nieto santana pascual herrero montero lorenzo hidalgo gimenez ibanez ferrer duran vicente benitez mora arias vargas carmona crespo roman pastor soto saez velasco soler moya esteban parra bravo gallardo rojas pardo merino franco espinosa izquierdo lara rivas silva rivera casado arroyo redondo camacho rey vera otero luque montes rios sierra segura carrillo marcos marti soriano bernal robles palacios valero vila exposito benito andres varela pereira macias guerra heredia bueno roldan mateo villar contreras miranda guillen mateos escudero aguilera casas menendez aparicio estevez beltran padilla gracia rovira calderon abad galindo conde salas mendoza quintana estudillo contador etxeberria aguirre zabala goikoetxea echeverria urrutia agirre puig serra roca bosch pons sala costa riera ventura vives'.split())
PEGADO=[x for x in NOMBRES|APELLIDOS if len(x)>4]
def persona(w,suyas):
    """¿La palabra es, o lleva pegado, un nombre o un apellido que no es del organismo?"""
    if w in suyas or w in PROVINCIAS: return False
    return w in NOMBRES or w in APELLIDOS or any((w.startswith(x) or w.endswith(x)) and x not in suyas for x in PEGADO)
def correo(m,nombre=''):
    """El correo si es de la oficina: «contratacion@», «secretaria.general@», «chipiona@» para el Ayuntamiento de Chipiona."""
    m=str(m or '').strip().lower()
    if not CORREO.match(m): return None
    u,d=m.split('@'); W=[w for w in re.split(r'[^a-z]+',u) if w]; suyas={w for w in llano(nombre).split() if len(w)>2}|{w for w in re.split(r'[^a-z]+',d.rsplit('.',1)[0]) if len(w)>3}
    if not W or any(persona(w,()) for w in W): return None  # ni siquiera si el nombre es el del organismo («Fundación Ana Prueba»)
    sirve=[w for w in W if SERVICIO.match(w) or re.search(r'contrata|contracta|licitaci|compras$|secretaria$|ayuntamiento|ajuntament|perfil',w)]
    # Lo que no se reconoce solo se admite si es muy corto: una sigla, como en «contratacion.sms».
    if any(len(w)>4 and w not in sirve and w not in suyas and w not in PROVINCIAS and not MATERIA.match(w) for w in W): return None
    if sirve: return m
    return m if not LIBRES.search(d) and any(len(w)>3 and w in suyas for w in W) else None
def telefono(t):
    """Nueve cifras de un fijo. Si hay varios o lleva extensión, el primero. Los móviles no valen."""
    x=re.match(r'\D{0,3}(?:(?:00)?\s?0?34\D{0,3})?([89](?:[ .\-/]{0,3}\d){8})(?!\d)',str(t or '').strip()); n=re.sub(r'\D','',x[1]) if x else ''
    return n if len(n)==9 and len(set(n))>2 else None
def unidad(s,nombre=''):
    """El departamento que atiende, solo si todas sus palabras son de un servicio, una materia o el propio organismo."""
    s=re.sub(r'\s+',' ',str(s or '')).strip(' .,;:-'); W=llano(s).split(); suyas=set(llano(nombre).split())
    if not 4<len(s)<=140 or re.search(r'[@\d]|//|www',s) or not any(SERVICIO.match(w) for w in W): return None
    if any(not(w in suyas or w in UNEN or w in PROVINCIAS or SERVICIO.match(w) or MATERIA.match(w)) or persona(w,suyas) for w in W): return None
    return s if {w for w in W if w not in UNEN}-suyas else None  # si solo repite el nombre del organismo, no dice nada nuevo
def recurso(s):
    """Dónde se recurre. Suele ser un tribunal administrativo; vale también el propio organismo."""
    s=re.sub(r'\s+',' ',str(s or '')).strip(' .,;:-'); W=llano(s).split()
    # El central es el más repetido y cada anuncio lo escribe a su manera.
    if ' '.join(W).startswith('tribunal administrativo central de recursos contractuales') and '@' not in s and not set(W)&NOMBRES: return 'Tribunal Administrativo Central de Recursos Contractuales'
    if not 8<len(s)<=160 or '@' in s or not re.match(r'(recurso especial )?(tribunal|organo|organ|oficina|junta|comision|consejo|consell|ministerio|consejeria|conselleria|departamento|ayuntamiento|ajuntament|diputacion|gobierno|xunta|cabildo|universidad|titular)\b',' '.join(W)): return None
    return None if re.search(r'\b(d|dna|don|dona|sr|sra)\b \w+ \w+',' '.join(W)) and set(W)&NOMBRES else s
UNO=re.compile(r'\b(alcald|alkate|batlia|presiden|vicepresiden|gerenc|xerenc|gerent|rectorad|rectora?\b(?! )|vicerrector|direccion|direccio|subdireccion|director|secretari[oa] (general|de estado|xeral|tecnica)|subsecretaria|consejer[oa]\b|consejeria delegada|conseller\b|viceconsejer|viceconseller|concejal|regidor|ministr[oa]\b|delegacion|delegad[oa]\b|decan|jefatura|intendent|diputad[oa] (foral|general|delegad)|teniente)')
VARIOS=re.compile(r'\b(junta (de|local|general|rectora)( local)?( de)? (gobierno|govern|contratacion)|junta (local|rectora|general|de contratacion|de gobierno)|junta gobierno|xunta de goberno|junta de govern|consejo (de|rector|ejecutivo|social|general de)|consell (d |de |rector)|comision|comissio|comite|pleno|ple\b|plenari|mesa\b|patronato|patronat|asamblea|assemblea|consejo rector)')
def clase(o):
    """1: un cargo que ocupa una sola persona. 2: un órgano con varios miembros. None si el nombre no lo dice."""
    s=llano(o); a=UNO.search(s); b=VARIOS.search(s)
    if a and b: return 1 if a.start()<b.start() else 2
    return 1 if a else 2 if b else None
ENTE=re.compile(r'\b(ayuntamiento|ajuntament|concello|consejeria|conselleria|ministerio|instituto|institut|diputacion|cabildo|consell|universidad|universitat|gobierno|junta|xunta|generalitat|agencia|servicio|servei|secretaria|direccion|departamento|departament|consorcio|consorci|fundacion|autoridad|hospital|empresa|mancomunidad|presidencia|entidad|organismo|patronato|gerencia|sociedad|corporacion|confederacion)\b')
def depende(o,padres):
    """El organismo del que cuelga, si el nombre del órgano no lo dice ya. La fuente mezcla organismos, provincias y categorías."""
    P=[re.sub(r'\s+',' ',p).strip() for p in padres or [] if p]; W=set(llano(o).split())
    if len(P)>1 and P[1]=='Ayuntamientos':
        a,_,b=P[0].partition(', '); p='Ayuntamiento de '+(b+' '+a if b else a)
        return None if W&{'ayuntamiento','ajuntament','concello','udala'} else p
    for p in P:
        x=llano(p)
        if p.isupper() or re.match(r'(entitats|departaments i|sociedades del) ',x) or not ENTE.search(x): continue
        if not set(x.split())-W-UNEN: continue
        return p[:140]
    return None
# Documentos del expediente que ayudan a saber quién decide y por qué, con el código oficial de la Plataforma. El nombre del archivo no se guarda: puede llevar el de una persona.
TIPOS={'9':'m','2':'c','12':'a'}
OTROS=(('c',re.compile(r'(composici|designaci|nombramiento|miembros|constituci).{0,30}\bmesa\b')),('a',re.compile(r'\bactas?\b(?!.{0,25}(replanteo|recepcion))')),('m',re.compile(r'\bmemoria\b.{0,15}(justific|necesidad)')))
CONECTA=re.compile(r'^https://contrataciondelestado\.es/wps/wcm/connect/.*DocumentIdParam=([\w-]+)$')
def documentos(L):
    """[(código, nombre, enlace)] -> {m: memoria, c: composición de la mesa, a: [actas]}, con el enlace acortado."""
    D={}
    for cod,nom,u in L:
        if not str(u or '').startswith('https://'): continue
        k=TIPOS.get(cod) or (next((k for k,r in OTROS if r.search(llano(nom))),None) if cod in(None,'','ZZZ') else None)
        if not k: continue
        x=CONECTA.match(u); u='~'+x[1] if x else u
        if k=='a': D.setdefault('a',[]); u in D['a'] or D['a'].append(u)
        else: D.setdefault(k,u)
    if 'a' in D: D['a']=D['a'][-3:]
    return D or None
