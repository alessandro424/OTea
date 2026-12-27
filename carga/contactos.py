# Contacto de las empresas que ganan contratos, según los anuncios de adjudicación del diario europeo (TED). Lo usa carga/historico.py.
# Solo se guarda lo que es de la empresa: correos genéricos y teléfonos fijos. Los correos con nombre de persona y los móviles se descartan.
import json,re,os,time,datetime as D,unicodedata,urllib.request
from collections import Counter,defaultdict
API='https://api.ted.europa.eu/v3/notices/search'; CAMPOS=['email','tel','street','city','post-code','identifier','name']
llano=lambda s:re.sub(r'[^a-z0-9]+',' ',unicodedata.normalize('NFD',str(s or '')).encode('ascii','ignore').decode().lower()).strip()
GENERICO=re.compile(r'licit|concurs|contrat|contract|comerci|admin|^info|informa|ofert|tender|^bids?$|estudi|venta|ventes|oficina|contact|general|gerencia|direccion|central|^hola$|^mail$|^correo$|empresa|publico|public|aapp|proyecto|obras?$|delegaci|secretaria|atencion|cliente|sector|servicio|servei|tecnic|sales|office|hospital|institu')
LIBRES=re.compile(r'(^|\.)(gmail|googlemail|hotmail|outlook|yahoo|live|icloud|movistar|terra|msn|ono|wanadoo|protonmail|telefonica(?=\.net)|orange(?=\.es)|euskaltel(?=\.net))\.')
CORREO=re.compile(r'^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$')
VACIAS=set('servicios servicio grupo empresa compania sociedad construcciones union temporal empresas limitada anonima espana iberica general obras sociedad'.split())
def generico(m,nombre=''):
    # «cytsa@cytsa360.com» también es de la empresa: el buzón se llama como ella o como su dominio.
    m=str(m or '').strip().lower()
    if not CORREO.match(m): return None
    u,d=m.split('@'); s=re.sub(r'[^a-z]','',u); marca=re.sub(r'[^a-z]','',d.rsplit('.',1)[0])
    return m if GENERICO.search(u) or len(s)>2 and (s in marca or s in llano(nombre).split()) else None
# Buzones de un organismo, además de los de GENERICO: cargos, oficinas y servicios. Los cortos tienen que ser la palabra entera.
ORGANISMO=re.compile(r'secretari|registr|rexistr|erregistro|idazkari|alcaldi|alkate|ajunt|ayunt|ayto|aytm|udal|concell|concej|regidor|juridic|xuridic|interven|tesorer|recauda|compras|compres|erosketa|admon|notific|gestio|xestio|gerent|director|direccio|urbanis|contabil|comptab|patrimoni|presidenc|personal|recursos|consorci|fundaci|mancomun|comarca|diputaci|cabildo|consell|perfil|tramit|expedient|factura|suministr|subministr|asesor|econom|hacienda|hisenda|cultura|turismo|deporte|esport|educacio|bibliote|museo|universi|informatic|departament|negociado|festejos|auxiliar|habilitaci|agencia|autoridad|vivienda|policia|mantenim|financ|arquitect|ingenier|comunicaci|prensa|coordina|kontrat|comunidad|proveedor|proveidor|plataforma|municip|ventanilla|(^|[^a-z])(alcalde(sa)?|sac|uac|tag|adl|aedl|sec|ayt|sede|camara|junta|mesa|bzn|buzon|dpto)(?![a-z])')
# Nombres y apellidos corrientes: si el buzón lleva uno, es de una persona aunque también diga su cargo («ana.contratacion@…»).
PERSONA=set('aitor alba alberto alejandro alfonso alicia alvaro amaia ana andrea andres angel angela angeles antonia antonio arantxa beatriz begona belen blanca carlos carles carmen carolina cesar concepcion consuelo cristina daniel david diego dolores eduardo elena emilio encarna enrique ernesto esther eva felipe fernando francisca francisco gabriel gemma gloria gonzalo guillermo gustavo ignacio inaki inmaculada inma irene isabel ivan jaime javier jesus joan joaquin jon jordi jorge jose josep juan julia julian julio laura leticia lorena lourdes lucia luis luisa manuel manuela marc marcos margarita maria mariano marina mario marta merce mercedes miguel mikel miren miriam monica montserrat natalia nerea nieves nuria olga oscar pablo paco paola patricia paula pedro pepe pere pilar rafael ramon raquel raul ricardo roberto rocio rosa ruben salvador sandra sara sebastian sergio silvia sole sonia susana teresa tomas vanesa vicente victor xavier yolanda '
 'alonso alvarez blanco cano castro delgado diaz dominguez fernandez garcia gil gimenez gomez gonzalez gutierrez hernandez herrero iglesias jimenez lopez lozano marin martin martinez medina molina moreno munoz navarro nunez ortega ortiz perez prieto ramirez ramos rodriguez romero rubio ruiz sanchez sanz serrano suarez torres vazquez'.split())
def institucional(m,nombre=''):
    # Buzón de un organismo: solo si se ve que es de una oficina, un cargo o del propio organismo. Ante la duda no se publica.
    m=str(m or '').strip().lower()
    if not CORREO.match(m) or LIBRES.search(m.split('@')[1]): return None
    u,d=m.split('@'); s=re.sub(r'[^a-z]','',u); marca=re.sub(r'[^a-z]','',d.rsplit('.',1)[0])
    if PERSONA&set(re.split(r'[^a-z]+',u)): return None
    return m if GENERICO.search(u) or ORGANISMO.search(u) or len(s)>3 and (s in marca or s in llano(nombre).split()) or s==marca else None
def fijo(t):
    n=re.sub(r'\D','',str(t or '')); n=re.sub(r'^(00)?0?34(?=\d{9}$)','',n); return n if re.fullmatch(r'[89]\d{8}',n) else None
def web(m):
    d=str(m or '').strip().lower().split('@')[-1]; return d if CORREO.match('a@'+d) and not LIBRES.search(d) else None
def mismo(a,b):
    # En algunos anuncios el NIF es el del organismo: solo vale si el nombre comparte una palabra propia.
    P=lambda s:{w for w in llano(s).split() if len(w)>2 and w not in VACIAS}; return bool(P(a)&P(b))
ULT=[0.0]
def pide(b):
    # El servicio corta a quien va deprisa: una petición por segundo y, si aun así avisa, se espera lo que diga.
    for k in range(6):
        time.sleep(max(0,ULT[0]+1-time.time())); ULT[0]=time.time()
        try: return json.load(urllib.request.urlopen(urllib.request.Request(API,json.dumps(b).encode(),{'content-type':'application/json','user-agent':'curl/8'}),timeout=60))
        except Exception as ex:
            if k==5: raise
            r=getattr(ex,'headers',None); r=r.get('Retry-After') if r else None; time.sleep(min(120,int(r)) if (r or '').isdigit() else 5*2**k)
def mes(de,a):
    b=dict(query=f'organisation-country-tenderer=ESP AND publication-date>={de} AND publication-date<{a}',fields=['publication-date','winner-size']+[f'organisation-{c}-tenderer' for c in CAMPOS],limit=250,paginationMode='ITERATION'); R=[]
    while True:
        j=pide(b); R+=lee(j.get('notices') or []); t=j.get('iterationNextToken')
        if not t or len(j.get('notices') or [])<250: return R
        b['iterationNextToken']=t
def lee(N):
    # Cada campo es una lista sin decir de quién es cada valor: solo se usa si trae uno por empresa.
    R=[]
    for n in N:
        g=lambda c:n.get(f'organisation-{c}-tenderer') or []; I=g('identifier'); M=g('name'); M=next(iter(M.values()),[]) if isinstance(M,dict) else M
        if not I or len(M)!=len(I): continue
        V={c:g(c) if len(g(c))==len(I) else [None]*len(I) for c in CAMPOS[:5]}; T=n.get('winner-size') or []; T=T if len(T)==len(I) else [None]*len(I)
        for k,i in enumerate(I): R.append([re.sub(r'^ES(?=[A-Z])','',re.sub(r'[\s.-]','',str(i)).upper()),M[k],n['publication-date'][:10]]+[V[c][k] for c in CAMPOS[:5]]+[T[k]])
    return R
def reune(R,NOM):
    """{nif: [correos, teléfonos, web, dirección, tamaño declarado, fecha del último anuncio]}"""
    E=defaultdict(list); S={}
    for r in R:
        if r[0] in NOM and mismo(r[1],NOM[r[0]]): E[r[0]].append(r)
    # Un dominio o un teléfono que sale en muchas empresas es del organismo, de un tribunal o de un proveedor, no de ellas.
    dom=lambda m:str(m or '').strip().lower().split('@')[-1]; quien=defaultdict(set)
    for nif,L in E.items():
        for r in L: quien[dom(r[3])].add(nif); quien[fijo(r[4])].add(nif)
    suyo=lambda x,nif:len(quien[x])<=8 or bool(set(llano(x).split())&set(llano(NOM[nif]).split()))
    for nif,L in E.items():
        L.sort(key=lambda r:r[2],reverse=True); L=L[:60]; f=lambda F,n:(lambda M:[x for x,k in M if k>=M[0][1]*.25 and (k>1 or M[0][1]==1)])(Counter(x for x in F if x).most_common(n))  # lo que sale una sola vez entre muchos anuncios suele ser un error
        C=sorted(f((generico(r[3],NOM[nif]) for r in L if suyo(dom(r[3]),nif)),6),key=lambda m:not re.search('licit|concurs|contrat|ofert|comerci',m))[:2]
        dire=next((', '.join(' '.join(str(x).split()) for x in (r[5],' '.join(str(y) for y in (r[7],r[6]) if y)) if x) for r in L if r[5]),None)
        x=[C,f((fijo(r[4]) for r in L if suyo(fijo(r[4]),nif)),2),next(iter(f((web(r[3]) for r in L if suyo(dom(r[3]),nif)),1)),None),dire and dire[:160],next((r[8] for r in L if r[8]),None),L[0][2]]
        if any(x[:5]): S[nif]=x
    return S
def contactos(NOM,tmp,desde=(2023,11)):
    g=os.path.join(tmp,'ted.json'); hoy=D.date.today(); F=[]; y,m=desde
    if os.path.exists(g) and time.time()-os.path.getmtime(g)<864e3: return reune(json.load(open(g,encoding='utf-8')),NOM)
    while (y,m)<=(hoy.year,hoy.month): z=(y+(m==12),m%12+1); F.append((f'{y}{m:02}01',f'{z[0]}{z[1]:02}01')); y,m=z
    R=[]; malos=0
    for f in reversed(F):  # de lo último a lo más antiguo: si el servicio falla, queda lo reciente
        try: R+=mes(*f)
        except Exception as ex:
            malos+=1; print('AVISO contactos',f[0],ex,flush=True)
            if malos>2: break
    if not malos: json.dump(R,open(g,'w',encoding='utf-8'),ensure_ascii=False)
    return reune(R,NOM)
