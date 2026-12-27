import json,os,sys,time,urllib.request,urllib.parse
from concurrent.futures import ThreadPoolExecutor
sys.stdout.reconfigure(encoding='utf-8')
import datetime as _D
HOY=os.environ.get('RADAR_HOY') or _D.date.today().isoformat()
def hace(n): return (_D.date.fromisoformat(HOY)-_D.timedelta(n)).isoformat()
def req(u,b=None,n=4,clave=None):
    for k in range(n):
        try:
            r=urllib.request.Request(u,data=json.dumps(b).encode() if b is not None else None,headers={'content-type':'application/json','accept':'application/json','user-agent':'curl/8'})
            if clave: r.add_unredirected_header('Authorization','Bearer '+clave)  # si redirige a otro sitio, la clave no viaja
            return json.load(urllib.request.urlopen(r,timeout=40))
        except Exception as e:
            err=e; time.sleep(1.5*(k+1))
    print('FALLO',u,b,err); return None
def save(n,o): json.dump(o,open(n,'w',encoding='utf-8'),ensure_ascii=False)
def pmap(f,xs,w=6):
    with ThreadPoolExecutor(w) as p: return list(p.map(f,xs))
