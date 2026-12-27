# Lee los feeds ATOM oficiales de PLACSP. Uso: placsp.py <643|1044> [fondo AAAA-MM-DD]
# Con «amplio» en vez de «fondo» rellena amplio_<feed>.json, que guarda todos los sectores para la web pública.
# Normal: solo lo nuevo desde la última vez, en los dos ficheros. Fondo: recorre hacia atrás hasta la fecha; se puede cortar y reanudar.
import subprocess,sys,re,json,threading,urllib.request,xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
sys.stdout.reconfigure(encoding='utf-8')
FEEDS={'643':'https://contrataciondelestado.es/sindicacion/sindicacion_643/licitacionesPerfilesContratanteCompleto3.atom',
       '1044':'https://contrataciondelestado.es/sindicacion/sindicacion_1044/PlataformasAgregadasSinMenores.atom'}
feed=sys.argv[1]; modo=sys.argv[2] if len(sys.argv)>3 else None; fondo=sys.argv[3] if len(sys.argv)>3 else None
import os,datetime as D
from organismos import correo,telefono,documentos
BASE=os.environ.get('RADAR_DATOS') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','datos')
if os.environ.get('RADAR_PLACSP'): FEEDS={k:u.replace('https://contrataciondelestado.es',os.environ['RADAR_PLACSP']) for k,u in FEEDS.items()}
F=os.path.join(BASE,f'fondo_{feed}.json' if fondo else f'placsp_{feed}.json')
INI={'643':'2026-12-21T13:44:48','1044':'2026-12-18T21:08:48'}
CPV=re.compile(r'^(72|48|642|3255|3252|3241|3242|3243|3250|3258|3232|3235|3223|3512|3022|3023|3021|3020|3021|5031|5032|5033|5034|5061|5130|5131|5160|5161|7131|7135|7141|7951|7999|7941|7942|8053|8042|7971|7340|7330|7310|7320|7300)')
KW=re.compile(r'telefon|centralit|voz ip|voip|contact center|call center|asterisk|ivoz|omnicanal|ciberseg|cibers|seguridad de la informaci|\bens\b|esquema nacional|\bsoc\b|pentest|nube|cloud|proxmox|vmware|virtualiz|kubernetes|contenedor(es)? de aplic|hiperconverg|servidor|backup|copias de seguridad|software|aplicaci[oó]n (web|m[oó]vil|inform)|desarrollo web|p[aá]gina web|portal|sede electr|inteligencia artificial|chatbot|asistente virtual|big data|anal[ií]tica|dato|videovigil|cctv|c[aá]maras|control de acceso|intrusi|megafon|interfon|wifi|red corporativa|electr[oó]nica de red|012|010|112|inform[aá]tic|open source|c[oó]digo abierto|nextcloud|zimbra|moodle|suitecrm|solr|digital',re.I)
ACTA=re.compile(r'\bactas?\b|informe.{0,20}valoraci|apertura.{0,25}(oferta|sobre|proposici)|valoraci[oó]n.{0,20}oferta',re.I)
L=lambda t:t.rsplit('}',1)[-1]
def f(e,*path):
    for p in path:
        if e is None: return None
        e=next((c for c in e if L(c.tag)==p),None)
    return e
def tx(e,*path):
    e=f(e,*path); return e.text.strip() if e is not None and e.text else None
def alld(e,n): return [c for c in e.iter() if L(c.tag)==n] if e is not None else []
def num(s):
    try: return float(s)
    except: return None
def parent(e):
    out=[]; p=f(e,'ParentLocatedParty')
    while p is not None: out.append(tx(p,'PartyName','Name')); p=f(p,'ParentLocatedParty')
    return [x for x in out if x][:4]
def entry(e):
    cfs=f(e,'ContractFolderStatus')
    if cfs is None: return None
    st=tx(cfs,'ContractFolderStatusCode'); pp=f(cfs,'ProcurementProject'); lcp=f(cfs,'LocatedContractingParty'); tp=f(cfs,'TenderingProcess'); tt=f(cfs,'TenderingTerms')
    cp=[c.text for c in alld(cfs,'ItemClassificationCode') if c.text]
    cp=list(dict.fromkeys(cp))
    lots=[tx(l,'ProcurementProject','Name') for l in cfs if L(l.tag)=='ProcurementProjectLot']
    title=(tx(e,'title') or '').strip()
    link=next((c.get('href') for c in e if L(c.tag)=='link'),None)
    crit=[]
    for aw in ([c for c in tt if L(c.tag)=='AwardingTerms'] if tt is not None else []):
        for c in aw:
            if L(c.tag)=='AwardingCriteria': crit.append([(tx(c,'Description') or '')[:160],num(tx(c,'WeightNumeric')),tx(c,'AwardingCriteriaTypeCode')])
    sol=[]
    for q in alld(tt,'TechnicalEvaluationCriteria')+alld(tt,'FinancialEvaluationCriteria'):
        d=tx(q,'Description'); 
        if d: sol.append(d[:400])
    clas=[tx(c,'RequiredBusinessProfileCode') or c.text for c in alld(tt,'RequiredBusinessClassificationScheme')]
    dates=[x.text for x in alld(cfs,'IssueDate') if x.text]
    dur=f(pp,'PlannedPeriod','DurationMeasure') if pp is not None else None
    dl=f(tp,'TenderSubmissionDeadlinePeriod') if tp is not None else None
    res=f(cfs,'TenderResult')
    # Contacto de la oficina, ya filtrado: lo que es de una persona no llega a guardarse. El nombre de contacto repite siempre el del órgano.
    con=f(lcp,'Party','Contact') if lcp is not None else None; org=tx(lcp,'Party','PartyName','Name') if lcp is not None else None
    ref=lambda x:(tx(x,'DocumentTypeCode'),tx(x,'Attachment','ExternalReference','FileName') or tx(x,'ID'),tx(x,'Attachment','ExternalReference','URI'))
    d=dict(id=tx(e,'id').rsplit('/',1)[-1],feed=feed,url=link,titulo=title,exp=tx(cfs,'ContractFolderID'),estado=st,act=tx(e,'updated'),
      organo=org,tel=telefono(tx(con,'Telephone')),mail=correo(tx(con,'ElectronicMail'),org),docs=documentos(ref(x) for x in alld(cfs,'GeneralDocumentDocumentReference')+alld(cfs,'AdditionalDocumentReference')),
      nif=next((tx(p,'ID') for p in alld(lcp,'PartyIdentification') if f(p,'ID') is not None and f(p,'ID').get('schemeName')=='NIF'),None),
      padres=parent(lcp) if lcp is not None else [],
      tipo=tx(pp,'TypeCode'),valor=num(tx(pp,'BudgetAmount','EstimatedOverallContractAmount')),pbl=num(tx(pp,'BudgetAmount','TaxExclusiveAmount')),
      cpv=cp[:12],lotes=[l[:140] for l in lots if l][:25],nlotes=len(lots),
      lugar=tx(pp,'RealizedLocation','CountrySubentity'),nuts=tx(pp,'RealizedLocation','CountrySubentityCode'),
      ciudad=tx(lcp,'Party','PostalAddress','CityName') if lcp is not None else None,cp=tx(lcp,'Party','PostalAddress','PostalZone') if lcp is not None else None,
      dur=[num(dur.text),dur.get('unitCode')] if dur is not None else None,
      limite=tx(dl,'EndDate') if dl is not None else None,hora=tx(dl,'EndTime') if dl is not None else None,
      proc=tx(tp,'ProcedureCode') if tp is not None else None,urg=tx(tp,'UrgencyCode') if tp is not None else None,sist=tx(tp,'ContractingSystemCode') if tp is not None else None,
      ue=tx(tt,'FundingProgramCode') if tt is not None else None,
      pcap=tx(cfs,'LegalDocumentReference','Attachment','ExternalReference','URI'),ppt=tx(cfs,'TechnicalDocumentReference','Attachment','ExternalReference','URI'),
      crit=crit[:14],solv=sol[:5],clasif=[c for c in clas if c][:4],pub=min(dates) if dates else None)
    if res is not None:
        d['gana']=tx(res,'WinningParty','PartyName','Name'); g={}
        for r in (c for c in cfs if L(c.tag)=='TenderResult'):
            n=tx(r,'WinningParty','PartyName','Name')
            if not n: continue
            i=num(tx(r,'AwardedTenderedProject','LegalMonetaryTotal','TaxExclusiveAmount')); a=g.setdefault(n,[n[:120],0,tx(r,'AwardDate'),num(tx(r,'ReceivedTenderQuantity')),tx(r,'WinningParty','PartyIdentification','ID'),num(tx(r,'LowerTenderAmount')),num(tx(r,'HigherTenderAmount'))]); a[1]+=i or 0
        d['adj']=list(g.values())[:6]
        # Actas e informes de valoración: son los documentos que dicen quién se presentó y no ganó.
        d['actas']=[[(tx(x,'FileName') or '')[:90],tx(x,'URI')] for x in alld(cfs,'ExternalReference') if ACTA.search(tx(x,'FileName') or '') and tx(x,'URI')][:4]
    return d
def rel(d): return any(CPV.match(c) for c in d['cpv']) or bool(KW.search(d['titulo'] or ''))
# Todos los sectores: anuncios vivos, y quién ganó los ya adjudicados.
FA=os.path.join(BASE,f'amplio_{feed}.json')
VER=2 # al cambiar lo que se guarda de cada anuncio, se sube para volver a leer los que ya estaban
def leeA():
    try: a=json.load(open(FA,encoding='utf-8'))
    except FileNotFoundError: a={}
    for k in('items','gana','act'): a.setdefault(k,{})
    return a
def meteA(A,d):
    i=d['id']
    if A['act'].get(i,'')>d['act']: return
    A['act'][i]=d['act']; A['items'].pop(i,None)
    if d['estado'] in('PUB','PRE'): A['items'][i]=d
    elif d.get('adj'): A['gana'][i]=dict(t=(d['titulo'] or '')[:220],o=d['organo'],nif=d['nif'],nuts=d['nuts'],lugar=d['lugar'],cpv=d['cpv'][:3],imp=d['pbl'] or d['valor'],dur=d['dur'],url=d['url'],act=d['act'][:10],adj=d['adj'],**({'actas':d['actas']} if d.get('actas') else {}))
def guardaA(A):
    h=D.date.today(); v=str(h-D.timedelta(1)); a=str(h-D.timedelta(120)); g=str(h-D.timedelta(400))
    A['items']={k:x for k,x in A['items'].items() if (x['limite'] or '9')>=v or x['estado']=='PRE' and x['act'][:10]>=str(h-D.timedelta(240))}
    A['gana']={k:x for k,x in A['gana'].items() if x['act']>=g}; A['act']={k:x for k,x in A['act'].items() if x[:10]>=a}
    json.dump(A,open(FA+'.tmp','w',encoding='utf-8'),ensure_ascii=False); os.replace(FA+'.tmp',FA)
def lee():
    try: d=json.load(open(F,encoding='utf-8'))
    except FileNotFoundError: d={}
    if not d: d={'visto':(D.date.today()-D.timedelta(3)).isoformat()}
    if isinstance(d,list): d={'visto':INI[feed],'items':{x['id']:x for x in d}}
    d.setdefault('items',{}); return d
def guarda(d):
    json.dump(d,open(F+'.tmp','w',encoding='utf-8'),ensure_ascii=False); os.replace(F+'.tmp',F)
# El servidor limita cada conexión a unos 100 KB/s: se bajan cuatro páginas a la vez y se leen en orden.
VIVOS=set(); PARA=threading.Event()
def curl(url,seg):
    p=subprocess.Popen(['curl','-sSN','--compressed','-A','curl/8','-f','-m',str(seg),url],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL); VIVOS.add(p); return p
def pagina(url):
    for k in range(6):
        if PARA.is_set(): return None
        p=curl(url,600)
        try:
            raw=p.communicate()[0]
            if PARA.is_set(): return None
            if p.returncode: raise OSError(f'curl {p.returncode}')
            return ET.fromstring(raw)
        except Exception as ex: print('reintento',k,str(ex)[-120:],flush=True); PARA.wait(5*(k+1))
        finally: VIVOS.discard(p)
    return None
def cabeza(url):
    # La página siguiente viene al principio del fichero: basta con leer hasta el primer anuncio.
    p=curl(url,60); b=b''; m=None
    try:
        while not m and b'<entry' not in b and len(b)<200000:
            t=p.stdout.read1(4096)
            if not t: break
            b+=t; m=next((x for x in re.findall(rb'<link[^>]*>',b.split(b'<entry')[0]) if b'rel="next"' in x),None)
    finally: p.kill(); p.stdout.close(); p.wait(); VIVOS.discard(p)
    h=re.search(rb'href="([^"]+)"',m or b'')
    return h[1].decode().replace('&amp;','&') if h else None
def cadena(url,w=4):
    ex=ThreadPoolExecutor(w); cola=[]
    try:
        while url or cola:
            while url and len(cola)<w:
                cola.append((url,ex.submit(pagina,url))); url=cabeza(url) if len(cola)<w else None
            u,fu=cola.pop(0); r=fu.result(); yield u,r
            if r is None: return
            # Si el canal ha cambiado entre medias, manda lo que dice la página ya leída.
            s=sig(r)
            if cola and cola[0][0]!=s: cola=[]
            if not cola: url=s
            elif s: url=cabeza(cola[-1][0])
    finally:
        PARA.set()
        for p in list(VIVOS): p.kill()
        ex.shutdown(wait=True,cancel_futures=True)
def pon(I,d):
    a=I.get(d['id'])
    if a is None or a['act']<=d['act']: I[d['id']]=d
def recorre(root,I,A=None):
    last=None; n=0
    for e in root:
        if L(e.tag)=='deleted-entry':
            i=(e.get('ref') or '').rsplit('/',1)[-1]; w=e.get('when') or ''
            if I and i in I and I[i]['act']<=w: I[i]=dict(I[i],estado='ANUL',act=w)
            if A and A['act'].get(i,'')<=w: A['act'][i]=w; A['items'].pop(i,None)
            continue
        if L(e.tag)!='entry': continue
        n+=1; d=entry(e)
        if d is None: continue
        last=d['act']
        if A: meteA(A,d)
        if I is not None and (rel(d) or d['id'] in I): pon(I,d)
    return last,n
sig=lambda r:next((c.get('href') for c in r if L(c.tag)=='link' and c.get('rel')=='next'),None)
if modo=='amplio':
    # Si ya estaba completo con una versión anterior, se relee sin perder nada: lo de antes sigue sirviendo mientras tanto.
    A=leeA(); S='resig' if A.get('fin') else 'sig'
    if A.get('fin') and A.get('v')==VER: print('FIN ya completo'); sys.exit()
    pag=0; listo=False
    for url,r in cadena(A.get(S) or FEEDS[feed]):
        if r is None: print('CORTE',url); sys.exit(2)
        last,n=recorre(r,None,A); A[S]=sig(r); pag+=1
        if (last or '9')[:10]<fondo or not A[S]: listo=A['fin']=True; A['v']=VER; A.pop('resig',None)
        guardaA(A); print(pag,last,n,len(A['items']),len(A['gana']),flush=True)
        if listo: break
    print('FIN'); sys.exit()
S=lee(); I=S['items']
if fondo:
    if S.get('fin'): print('FIN ya completo'); sys.exit()
    url=S.get('sig') or FEEDS[feed]; pag=0
    for url,r in cadena(url):
        if r is None: print('CORTE',url); sys.exit(2)
        last,n=recorre(r,I); url=sig(r); pag+=1; S['sig']=url; S['hasta']=last or S.get('hasta')
        if (last or '9')[:10]<fondo or not url: S['fin']=True
        guarda(S); print(pag,last,n,len(I),flush=True)
        if S.get('fin'): break
    print('FIN')
else:
    G=os.path.join(BASE,f'fondo_{feed}.json')
    if os.path.exists(G):
        z=json.load(open(G,encoding='utf-8'))
        if z.get('fin'):
            for x in z['items'].values(): pon(I,x) if x['id'] not in I or I[x['id']]['act']<x['act'] else None
            os.replace(G,G+'.hecho')
    A=leeA(); url=FEEDS[feed]; pag=0; tope=None; visto=S['visto']; MAX=int(os.environ.get('MAXPAG','40'))
    for url,r in cadena(url):
        if r is None: break
        act=max([tx(e,'updated') for e in r if L(e.tag)=='entry'] or [''])
        tope=tope or act; last,n=recorre(r,I,A); pag+=1; print(pag,last,n,len(I),flush=True)
        if (last or '9')<visto: S['visto']=tope; S['ok']=D.datetime.now().isoformat(timespec='minutes'); break
        if pag>=MAX: break
    if S['visto']!=tope or not tope: print('AVISO no se ha llegado a',visto)
    hoy=D.date.today(); v=str(hoy-D.timedelta(1)); a=str(hoy-D.timedelta(60))
    S['items']={k:x for k,x in I.items() if (x['estado'] in('PUB','PRE') and (x['limite'] or '9')>=v) or x['act'][:10]>=a}
    guardaA(A); guarda(S); print('FIN',pag,len(S['items'])); sys.exit(0 if S['visto']==tope else 2)
