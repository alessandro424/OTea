from com import *
import datetime as D,sys
A='https://api.licit.es/v1'
from concurrent.futures import ThreadPoolExecutor
def bus(j):
    q,f=j; out=[];c=None
    for _ in range(3):
        r=req(A+'/buscar',{'q':q,'filtros':f,'limit':100,'cursor':c})
        if not r: break
        out+=[dict(x,seg=q or f.get('cpv_prefijo')) for x in r['resultados']]; c=r['cursor_siguiente']
        if not c: break
    return out
qs=['telefonía IP','centralita','centralita virtual','contact center','call center','IVOZ','VoIP','comunicaciones unificadas','mantenimiento telefonía','atención ciudadana telefónica','Proxmox','virtualización servidores','SOC ciberseguridad','centro de operaciones de seguridad','ciberseguridad gestionada','adecuación ENS','esquema nacional de seguridad','Nextcloud','software libre','mantenimiento infraestructura CPD','mantenimiento web','mantenimiento sede electrónica']
js=[(q,{'estado':['Adjudicada','Resuelta'],'fecha_publicacion_desde':'2022-01-01','importe_min':12000}) for q in qs]
S={}
for r in pmap(bus,js,5):
    for x in r: S.setdefault(x['id'],x)
print('contratos mercado',len(S),flush=True)
def det(x):
    d=req(A+'/licitacion/'+x['id'],None,3)
    if d: d['seg']=x['seg']
    return d
ds=[d for d in pmap(det,list(S.values()),10) if d]; save('mercado.json.nuevo',ds)
U={'ANN':365.25,'MON':30.44,'DAY':1}
n=0
for d in ds:
    if d.get('duracion') and d.get('duracion_unidad') in U: n+=1
print('con duracion',n, set(d.get('duracion_unidad') for d in ds))
