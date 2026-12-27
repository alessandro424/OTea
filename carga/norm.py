from com import *
import re,unicodedata,datetime as D,sys
from organismos import correo,telefono,unidad,recurso,clase,depende
# Con «amplio» prepara todos los sectores para la web pública; sin él, solo lo tecnológico, para la versión de Irontec.
AMPLIO='amplio' in sys.argv
TEC=re.compile(r'^(72|48|642|325|324|3232|3235|3223|3512|302|503|5061|513|516|7131|7135|794|7951|7999|805|804|73)')
NUTS={'ES11':'Galicia','ES12':'Asturias','ES13':'Cantabria','ES21':'País Vasco','ES22':'Navarra','ES23':'La Rioja','ES24':'Aragón','ES30':'Madrid','ES41':'Castilla y León','ES42':'Castilla-La Mancha','ES43':'Extremadura','ES51':'Cataluña','ES52':'Comunitat Valenciana','ES53':'Illes Balears','ES61':'Andalucía','ES62':'Murcia','ES63':'Ceuta','ES64':'Melilla','ES70':'Canarias'}
PR={'País Vasco':'araba|alava|álava|bizkaia|vizcaya|gipuzkoa|guipúzcoa|país vasco|pais vasco|euskadi','Navarra':'navarra','La Rioja':'rioja','Cantabria':'cantabria','Asturias':'asturias','Galicia':'galicia|coruña|coruna|lugo|ourense|orense|pontevedra','Madrid':'madrid','Aragón':'arag|zaragoza|huesca|teruel','Castilla y León':'castilla y le|burgos|valladolid|león|leon|salamanca|zamora|palencia|segovia|soria|ávila|avila','Castilla-La Mancha':'mancha|toledo|albacete|cuenca|guadalajara|ciudad real','Extremadura':'extremadura|badajoz|cáceres|caceres','Cataluña':'catal|barcelona|girona|lleida|tarragona|lérida','Comunitat Valenciana':'valencia|alicante|alacant|castell','Illes Balears':'balear|mallorca|menorca|ibiza|eivissa','Andalucía':'andaluc|sevilla|málaga|malaga|granada|córdoba|cordoba|almería|almeria|jaén|jaen|cádiz|cadiz|huelva','Murcia':'murcia','Canarias':'canarias|tenerife|palmas','Ceuta':'ceuta','Melilla':'melilla'}
def ccaa(n,txt):
    if n and n[:4] in NUTS: return NUTS[n[:4]]
    t=(txt or '').lower()
    return next((k for k,r in PR.items() if re.search(r,t)),'Estatal' if n in('ES','ESP') or 'españa' in t else None)
cl=lambda s:re.sub(r'\s+',' ',s or '').strip()
TI={'1':'Suministros','2':'Servicios','3':'Obras','21':'Gestión de servicios','22':'Concesión de servicios','7':'Administrativo especial','8':'Privado','31':'Concesión de obras','50':'Patrimonial'}
PC={'1':'Abierto','2':'Restringido','3':'Negociado sin publicidad','4':'Negociado con publicidad','5':'Diálogo competitivo','6':'Contrato menor','7':'Derivado de acuerdo marco','8':'Concurso de proyectos','9':'Abierto simplificado','12':'Basado en un sistema dinámico de adquisición','13':'Licitación con negociación','100':'Normas internas','999':'Otros'}
TP={'open':'Abierto','restricted':'Restringido','neg-w-call':'Negociado con publicidad','neg-wo-call':'Negociado sin publicidad','comp-dial':'Diálogo competitivo','innovation':'Asociación para la innovación','oth-single':'Otros','oth-mult':'Otros'}
out=[]
def add(**k): out.append({a:b for a,b in k.items() if b not in(None,[],'')})
for f in ('643','1044'):
    P={}
    for g in (f'fondo_{f}.json',f'placsp_{f}.json')+((f'amplio_{f}.json',) if AMPLIO else ()):
        try: Q=json.load(open(g,encoding='utf-8'))
        except FileNotFoundError: continue
        for x in (Q if isinstance(Q,list) else Q['items'].values()):
            if x['id'] not in P or P[x['id']]['act']<=x['act']: P[x['id']]=x
    P=P.values()
    for x in P:
        if x['estado'] not in('PUB','PRE') or (x['estado']=='PUB' and (x['limite'] or '9')<HOY): continue
        add(id='P'+x['id'],src='PLACSP',t=cl(x['titulo']),o=cl(x['organo']),tel=x.get('tel'),mail=x.get('mail'),docs=x.get('docs'),dep=depende(cl(x['organo']),x['padres']),pad=x['padres'][:3],nif=x['nif'],exp=x['exp'],ccaa=ccaa(x['nuts'],x['lugar']),prov=x['lugar'],tipo=TI.get(x['tipo'],x['tipo']),imp=x['pbl'] or x['valor'],ve=x['valor'],cpv=[c for c in x['cpv']],lim=x['limite'],hora=(x['hora'] or '')[:5],pub=x['pub'],url=x['url'],pcap=x['pcap'],ppt=x['ppt'],dur=x['dur'],proc=PC.get(x['proc'],None),est='Abierta' if x['estado']=='PUB' else 'Anuncio previo',crit=[[c[0],c[1]] for c in x['crit'] if c[0]],solv=[cl(s)[:260] for s in x['solv']][:4],clasif=x['clasif'],lotes=x['lotes'],nl=x['nlotes'],ue=1 if x['ue'] and x['ue']!='NO-EU' else None,act=x['act'][:10])
for x in json.load(open('eus_all.json',encoding='utf-8')) if os.path.exists('eus_all.json') else []:
    if (x.get('deadlineDate') or '')<HOY or x['minorContract']: continue
    # Euskadi dice qué cargo u órgano decide dentro del organismo («Alcalde», «Junta de Gobierno Local»).
    dec=unidad((x['entity'].get('org') or {}).get('name'),x['contractingAuthority']['name'])
    add(id='E'+str(x['id']),src='Euskadi',t=cl(x['object']),o=cl(x['contractingAuthority']['name']),dec=dec if clase(dec) else None,pad=[cl(x['entity']['name'])],nif=x['contractingAuthority'].get('identificationNumber'),exp=x['code'],ccaa='País Vasco',tipo=x['contractType']['name'],imp=x.get('budgetWithoutVAT'),lim=x['deadlineDate'],pub=x.get('firstPublicationDate') or x.get('lastPublicationDate'),url=x.get('mainEntityOfPage'),proc=x['contractProcedureType']['name'],est='Abierta')
for x in json.load(open('lic_vivas.json',encoding='utf-8')):
    add(id='L'+x['id'],lid=x['id'],src='Licit',t=cl(x['titulo']),o=cl(x['organo']),nif=x.get('organo_nif'),exp=x['expediente'],ccaa=ccaa(None,(x.get('lugar_nuts') or '')+' '+(x.get('lugar') or '')),prov=x.get('lugar_subentidad') or x.get('lugar'),tipo=x['tipo_contrato'],imp=x['presupuesto_sin_iva'] or x.get('valor_estimado'),ve=x.get('valor_estimado'),cpv=[x['cpv_principal']] if x['cpv_principal'] else [],lim=x['fecha_limite'],hora=(x.get('hora_limite') or '')[:5],pub=x['fecha_publicacion'][:10],url=x['url_place'],dur=[x['duracion'],x['duracion_unidad']] if x.get('duracion') else None,proc=x.get('procedimiento'),est='Abierta' if x['estado']=='EN PLAZO' else 'Anuncio previo',nl=x.get('num_lotes'))
one=lambda v:(v.get('spa') or v.get('cat') or v.get('eng') or next(iter(v.values()),None)) if isinstance(v,dict) else v
fst=lambda v:v[0] if isinstance(v,list) and v else v
UN={'YEAR':'ANN','MONTH':'MON','DAY':'DAY'}
CN={'services':'Servicios','supplies':'Suministros','works':'Obras'}
for x in json.load(open('ted_all.json',encoding='utf-8')):
    if not AMPLIO and not any(TEC.match(c) for c in x.get('main-classification-proc',[])+x.get('classification-cpv',[])): continue
    t=cl(fst(one(x.get('title-proc') or {})) or fst(one(x.get('title-lot') or {})))
    if re.match(r'^(lot|lote)\W*\d',t.lower()) or len(t)<12: t=cl(fst(one(x.get('description-proc') or {})) or '')[:220] or t
    n=(x.get('place-of-performance-subdiv-proc') or x.get('place-of-performance-subdiv-lot') or [None]); n=fst(n)
    lim=max(d[:10] for d in x['deadline-receipt-tender-date-lot']); imp=None
    for k in('estimated-value-proc',):
        v=x.get(k); v=fst(v); 
        try: imp=float(v)
        except: pass
    if imp is None and x.get('estimated-value-lot'):
        try: imp=sum(float(v) for v in x['estimated-value-lot'])
        except: pass
    du=fst(x.get('contract-duration-period-lot')); 
    dn=x.get('award-criterion-name-lot'); dn=one(dn) if dn else []
    nums=x.get('award-criterion-number-lot') or []
    names=dn if isinstance(dn,list) else [dn]
    crit=[]; 
    if len(names)==len(nums):
        for a,b in zip(names,nums):
            try: crit.append([cl(a)[:120],float(b)])
            except: pass
    crit=[list(z) for z in dict.fromkeys(map(tuple,crit))][:12]
    if sum(c[1] or 0 for c in crit)>101: crit=[]
    sel=one(x.get('selection-criterion-description-lot') or {}) or []; sel=sel if isinstance(sel,list) else [sel]
    ds=one(x.get('description-proc') or {}); ds=cl(fst(ds)) if ds else ''
    lts=one(x.get('title-lot') or {}) or []; lts=[cl(l) for l in (lts if isinstance(lts,list) else [lts])]
    num=x['publication-number']; doc=fst(x.get('document-url-lot'))
    by=cl(fst(one(x.get('buyer-name') or {}))); city=fst(one(x.get('buyer-city') or {}) or None) 
    # Los datos de contacto son listas: solo se usan si se sabe que son del comprador que se enseña.
    nb=one(x.get('organisation-name-buyer') or {}) or []; k0=next((i for i,z in enumerate(nb) if cl(z)==by),None)
    pri=lambda k:(lambda v:v[k0] if k0 is not None and isinstance(v,list) and len(v)==len(nb) else None)(one(x.get(k) or {}) or None)
    preg=[(a[:10]+' '+b[:5]).strip() for a,b in zip(x.get('deadline-date-lot') or [],(x.get('deadline-time-lot') or [])+['']*99) if x['publication-date'][:10]<=a[:10]<=lim]
    ex=x.get('internal-identifier-proc'); ex=fst(one(ex)) if ex else None
    add(id='T'+num,src='TED',t=t,o=by,tel=telefono(pri('organisation-tel-buyer')),mail=correo(pri('organisation-email-buyer'),by),uni=unidad(pri('organisation-partname-buyer'),by) or unidad(pri('organisation-contact-point-buyer'),by),rec=recurso(fst(one(x.get('organisation-name-revieworg-lot') or x.get('touchpoint-name-revieworg-lot') or {}) or None)),preg=min(preg) if preg else None,nif=fst(x.get('buyer-identifier')),exp=ex,ccaa=ccaa(n if n and n!='ES' else None,f'{by} {city}') or ('Estatal' if n in(None,'ES') else None),tipo=CN.get(fst(x.get('contract-nature-main-proc'))),imp=imp,cpv=list(dict.fromkeys(x.get('main-classification-proc',[])+x.get('classification-cpv',[])))[:8],lim=lim,hora=(fst(x.get('deadline-receipt-tender-time-lot')) or '')[:5],pub=x['publication-date'][:10],url=doc if doc and doc.startswith('http') else f'https://ted.europa.eu/es/notice/-/detail/{num}',ted=f'https://ted.europa.eu/es/notice/-/detail/{num}',dur=[float(du['value']),UN.get(du['unit'],du['unit'])] if du and du.get('value') else None,proc=TP.get(x.get('procedure-type')),est='Abierta',crit=crit,solv=[cl(s)[:260] for s in sel][:4],lotes=lts[:20] if len(lts)>1 else None,nl=len(lts),desc=ds[:420] if ds and ds.lower()!=t.lower() else None,ue=None)
# dedupe entre fuentes
def nk(s): s=unicodedata.normalize('NFD',(s or '').lower()); return re.sub(r'[^a-z0-9]','',''.join(c for c in s if not unicodedata.combining(c)))
RK={'PLACSP':0,'Euskadi':1,'Licit':2,'TED':3}; out.sort(key=lambda x:RK[x['src']]); I={};fin=[];dup=0
for x in out:
    ks=[('t',nk(x['t'])[:70],x.get('lim'))]+([('e',nk(x['exp']),nk(x['o'])[:12])] if x.get('exp') and len(nk(x['exp']))>4 else [])+([('i',round(x['imp']),x.get('lim'),nk(x['t'])[:18])] if x.get('imp') else [])
    h=next((I[k] for k in ks if k in I),None)
    if h:
        dup+=1; h.setdefault('ids',[]).append(x['id']); h.setdefault('otras',[]).append(x['src']) if x['src']!=h['src'] and x['src'] not in h.get('otras',[]) else None
        for a,b in x.items():
            if a not in h: h[a]=b
    else: fin.append(x); h=x
    for k in ks: I[k]=h
# ¿Decide una persona con un cargo (1) o un órgano con varios miembros (2)?
for x in fin:
    c=clase(x.get('dec') or x['o'])
    if c: x['cl']=c
save('cand_amplio.json' if AMPLIO else 'cand.json',fin); import collections as C
print('normalizadas',len(out),'duplicadas',dup,'únicas',len(fin),C.Counter(x['src'] for x in fin),C.Counter(x['est'] for x in fin)); print(C.Counter(x.get('ccaa') for x in fin)); 
