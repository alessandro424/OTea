# Actualiza los datos del radar. Uso: python actualiza.py [--ensayo]
# Deja los cuatro JSON listos en ../app. Termina en 0 si se pueden subir, y su última línea es un resumen en JSON.
import json,os,subprocess,sys,time
from concurrent.futures import ThreadPoolExecutor
sys.stdout.reconfigure(encoding='utf-8')
AQ=os.path.dirname(os.path.abspath(__file__)); DA=os.path.join(AQ,'..','datos'); APP=os.path.join(AQ,'..','app'); os.makedirs(DA,exist_ok=True); os.chdir(DA)
import shutil
for f in('irontec_det.json','calibra.json','ccaa.json'):
    if not os.path.exists(f): shutil.copy(os.path.join(AQ,'..','semilla',f),f)
J=lambda f:json.load(open(f,encoding='utf-8'))
AVISOS=[]
def fin(ok,**k):
    # GitHub enseña estas líneas como avisos en la página de la carga; el trabajo «aviso» de datos.yml las cuenta.
    for a in AVISOS: print('::warning title=Datos de Euskadi::'+a)
    print(json.dumps(dict(ok=ok,**k),ensure_ascii=False)); sys.exit(0 if ok else 1)
C='actualiza.lock'
if os.path.exists(C) and time.time()-os.path.getmtime(C)<7200: fin(False,motivo='Ya hay una actualización en marcha')
open(C,'w').write(str(os.getpid()))
import atexit; atexit.register(lambda:os.path.exists(C) and os.remove(C))
def corre(c,seg):
    t=time.time()
    try: r=subprocess.run(c,capture_output=True,text=True,encoding='utf-8',errors='replace',timeout=seg,env=ENV); s,k=(r.stdout+r.stderr).strip(),r.returncode
    except subprocess.TimeoutExpired: s,k='tiempo agotado',9
    print(f'[{time.time()-t:.0f}s] {" ".join(map(os.path.basename,c))} -> {k}: {s[-300:]}',flush=True); return k,s
ENV=dict(os.environ,PYTHONDONTWRITEBYTECODE='1')
HOY,HORA=subprocess.run(['node','-e',"console.log(new Date().toLocaleString('sv',{timeZone:'Europe/Madrid'}).slice(0,16))"],capture_output=True,text=True).stdout.split()
ENV.update(RADAR_HOY=HOY,RADAR_HORA=HORA)
if '--ensayo' in sys.argv: ENV['RADAR_ENSAYO']='1'
E=J('estado.json') if os.path.exists('estado.json') else dict(licit='',fuentes={})
from com import req
sal=req('https://api.licit.es/salud') or {}; sync=(sal.get('ultima_sync') or '')[:10]
if (sync and sync!=E['licit']) or not os.path.exists('mercado.json'): ENV['RADAR_LICIT_NUEVO']='1'
py=lambda f,*a:[sys.executable,os.path.join(AQ,f),*a]
def fuente(k,f,sale,seg=900):
    r,s=corre(py(f),seg); n=sale+'.nuevo'
    if k=='eus':
        AVISOS.extend(l[6:] for l in s.splitlines() if l.startswith('AVISO '))
        for l in s.splitlines():
            if l.startswith('NOTA '): print('::notice title=Datos de Euskadi::'+l[5:],flush=True)
    try:
        a=len(J(sale)) if os.path.exists(sale) else 0; b=len(J(n)) if r==0 else 0
    except Exception: b=0
    if b and b>=a*.4: os.replace(n,sale); E['fuentes'][k]=HOY; return True
    if k=='eus': AVISOS.append(f"Hoy no se han podido actualizar. La web sigue con los anuncios del {E['fuentes'].get('eus') or 'último día bueno'}.")
    print('Se conservan los datos anteriores de',k,a,b); return False
def placsp(f): return corre(py('placsp.py',f),2400)[0]==0
T=[lambda:fuente('ted','ted.py','ted_all.json'),lambda:fuente('eus','eus.py','eus_all.json'),lambda:placsp('643'),lambda:placsp('1044')]
def licit():
    ok=fuente('lic','lic.py','lic_vivas.json')
    if 'RADAR_LICIT_NUEVO' in ENV and fuente('ven','ven.py','mercado.json',1800) and ok and sync: E['licit']=sync
    return ok
with ThreadPoolExecutor(5) as p: R=list(p.map(lambda g:g(),T+[licit]))
ted,eus,p1,p2,li=R
if p1 and p2: E['fuentes']['placsp']=HOY
E['fuentes'].pop('ven',None)
E['placsp']='' if all(os.path.exists(f'fondo_{f}.json.hecho') for f in('643','1044')) else 'Faltan contratos por debajo del umbral europeo fuera de Euskadi publicados entre el 16 nov y el 21 dic.'
json.dump(E,open('estado.json','w',encoding='utf-8'),ensure_ascii=False)
if not any(R): fin(False,motivo='No ha respondido ninguna fuente')
nod=lambda f,*a:['node',os.path.join(AQ,f),*a]; sale=''
# La web pública va primero y no depende de lo que viene después. Solo se sube desde GitHub Actions. En un ordenador, la carga termina aquí.
web='no'; amp={}
k,o=corre(py('norm.py','amplio'),300)
if k==0: k,o=corre(nod('amplio.js',os.path.join('..','web','salida')+'.nuevo'),300)
if k==0:
    # La web pública: todos los sectores. Si sale mucho menos que ayer, se queda con lo anterior.
    N,V=os.path.join('..','web','salida.nuevo'),os.path.join('..','web','salida'); L='licitaciones.json'; amp=json.loads(o.splitlines()[-1])
    a=len(J(os.path.join(V,L))) if os.path.exists(os.path.join(V,L)) else 0
    if amp['licitaciones']>=a*.5: shutil.rmtree(V,ignore_errors=True); os.replace(N,V)
    else: k=1; print('Web: solo',amp['licitaciones'],'frente a',a)
if k: web='fallo'
if not k and ENV.get('ACTIONS_ID_TOKEN_REQUEST_URL') and '--ensayo' not in sys.argv: web='subida' if corre(['node',os.path.join(AQ,'..','web','sube.js')],300)[0]==0 else 'fallo'
LP=os.path.join(APP,'licitaciones.json'); antes=len(J(LP)) if os.path.exists(LP) else 0
os.makedirs('salida',exist_ok=True)
for c,s in((py('norm.py'),300),(nod('sel.js'),120),(py('intel.py'),900),(nod('venc.js'),120),(nod('build.js','salida'),120)):
    n=os.path.basename(c[1])
    if n=='intel.py' and not li: print('Licit no responde: se conserva la competencia de la última carga'); continue
    k,o=corre(c,s)
    if k and n!='intel.py': fin(False,web=web,web_datos=amp,motivo='Falló '+n+': '+o[-200:])
res=json.loads(o.splitlines()[-1])
F=['licitaciones.json','competencia.json','vencimientos.json','meta.json']
for f in F: J('salida/'+f)
if res['licitaciones']<antes*.5: fin(False,motivo=f"Solo {res['licitaciones']} licitaciones frente a {antes}: no se sube",web=web,**res)
for f in F: os.replace('salida/'+f,os.path.join(APP,f))
fin(True,web=web,web_datos=amp,hora=HOY+' '+HORA,sin_respuesta=[n for n,r in zip(['TED','Euskadi','PLACSP Estado','PLACSP autonómicas','Licit'],R) if not r],**res)
