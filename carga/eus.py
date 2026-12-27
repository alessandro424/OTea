# Licitaciones abiertas de Euskadi. La API sin credencial se retira el 1 de abril de 2027; la nueva da los mismos datos y pide un token (JWT).
# La credencial se lee de variables de entorno, que en GitHub son secretos: nunca se escribe en el repositorio ni en el registro de la carga.
#   EUSKADI_CREDENCIAL  la clave privada que da el portal (-----BEGIN…) o un token ya hecho
#   EUSKADI_CORREO      el correo con el que se pidió; solo hace falta con la clave privada
#   EUSKADI_AUD         destinatario del token, si el portal da uno distinto del que lleva puesto abajo
# Sin credencial, o si la nueva la rechaza, se usa la actual mientras exista. Las líneas «AVISO» las enseña carga/actualiza.py.
from com import *
import base64,re,subprocess
HOST=os.environ.get('RADAR_EUSKADI') or 'https://api.euskadi.eus'; ACTUAL=HOST+'/procurements/contracting-notices'; NUEVA=HOST+'/procurements/v1/contracting-notices'; AVISA='2027-03-15'
V=lambda k:(os.environ.get(k) or '').strip()
def token():
    c=V('EUSKADI_CREDENCIAL').replace('\\n','\n')
    if not c.startswith('-----BEGIN'):
        if re.fullmatch(r'[\w-]+\.[\w-]+\.[\w-]+',c): return c
        raise ValueError('no es una clave privada ni un token')
    if not V('EUSKADI_CORREO'): raise ValueError('falta el secreto EUSKADI_CORREO')
    # Formato que publica Open Data Euskadi para las claves de su portal (guía de la API de Euskalmet): firma RS256 y estos campos.
    b=lambda x:base64.urlsafe_b64encode(json.dumps(x).encode()).decode().rstrip('='); t=int(time.time())
    d=b({'alg':'RS256','typ':'JWT'})+'.'+b({'aud':V('EUSKADI_AUD') or 'met01.apikey','iss':'adjudio','iat':t-60,'exp':t+3600,'version':'1.0.0','email':V('EUSKADI_CORREO')})
    r=subprocess.run(['node','-e',"const {d,c}=JSON.parse(require('fs').readFileSync(0,'utf8'));process.stdout.write(require('crypto').sign('RSA-SHA256',Buffer.from(d),c).toString('base64url'))"],input=json.dumps({'d':d,'c':c}),capture_output=True,text=True)
    if r.returncode or not r.stdout: raise ValueError('la clave privada no es válida o está mal copiada')
    return d+'.'+r.stdout
def abiertas(B,k=None):
    ps=[]
    for p in range(1,60):
        r=req(f'{B}?contract-procedure-status-id=3&itemsOfPage=50&currentPage={p}',clave=k)
        if not r: print('No responde la página %d'%p); return None
        ps+=r['items']
        if p>=(r.get('totalPages') or 0): return ps  # pedir una página de más da error
    return ps
B,k,it=ACTUAL,None,None
if V('EUSKADI_CREDENCIAL'):
    try:
        k=token(); it=abiertas(NUEVA,k)
        if it is None: raise ValueError('la API nueva no responde o la rechaza')
        B=NUEVA
    except ValueError as ex: k=None; print(f'AVISO La credencial de Euskadi no funciona: {ex}. Se prueba con la API actual, que se retira el 1 de abril de 2027.')
else: print(('AVISO' if HOY>=AVISA else 'NOTA'),'Falta la credencial de Euskadi (secreto EUSKADI_CREDENCIAL). Sin ella dejarán de llegar sus anuncios el 1 de abril de 2027.')
if it is None: it=abiertas(ACTUAL)
if it is None: sys.exit('Euskadi no responde')
print('items',len(it),'con la API','nueva' if k else 'actual')
det=pmap(lambda x:req(f"{B}/{x['id']}",clave=k),it); det=[d for d in det if d]; save('eus_all.json.nuevo',det)
print(len(det))
