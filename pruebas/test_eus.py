# python pruebas/test_eus.py          Comprueba, con un servidor local, la carga de Euskadi con y sin credencial.
# python pruebas/test_eus.py --real   Además descarga de verdad los anuncios abiertos con la API actual (medio minuto).
import base64,http.server,json,os,re,subprocess,sys,tempfile,threading,unittest
from concurrent.futures import ThreadPoolExecutor
AQ=os.path.dirname(os.path.abspath(__file__)); EUS=os.path.join(AQ,'..','carga','eus.py'); REAL='--real' in sys.argv; sys.argv=[a for a in sys.argv if a!='--real']
class Falso(http.server.BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_GET(self):
        s=self.server; v1='/v1/' in self.path; auth=self.headers.get('Authorization'); s.visto.append((v1,auth))
        def di(c,o): self.send_response(c); self.end_headers(); self.wfile.write(json.dumps(o).encode())
        if s.caida or v1 and (not auth or s.rechaza): return di(403,{'code':'NULL_JWT_BEARER'})
        p=re.search(r'currentPage=(\d+)',self.path)
        if not p: return di(200,{'id':int(self.path.rsplit('/',1)[-1])})
        # Como la de verdad: pedir una página que no existe es un error, también cuando la última va llena.
        p=int(p[1]); n=s.total; t=-(-n//50)
        if p>t: return di(400,{'detail':'The request is out of range'})
        di(200,{'totalItems':n,'totalPages':t,'items':[{'id':i} for i in range((p-1)*50,min(n,p*50))]})
def corre(total=100,rechaza=False,caida=False,**env):
    s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Falso); s.total,s.rechaza,s.caida,s.visto=total,rechaza,caida,[]
    threading.Thread(target=s.serve_forever,daemon=True).start()
    limpio={k:v for k,v in os.environ.items() if not k.startswith(('EUSKADI_','RADAR_'))}
    with tempfile.TemporaryDirectory() as d:
        r=subprocess.run([sys.executable,EUS],cwd=d,env=dict(limpio,RADAR_EUSKADI=f'http://127.0.0.1:{s.server_port}',RADAR_HOY='2026-12-27',NO_PROXY='*',**env),capture_output=True,text=True,encoding='utf-8',timeout=90)
        s.shutdown(); s.server_close(); f=os.path.join(d,'eus_all.json.nuevo')
        return r,(json.load(open(f,encoding='utf-8')) if os.path.exists(f) else None),s.visto
def clave(): return subprocess.run(['node','-e',"process.stdout.write(require('crypto').generateKeyPairSync('rsa',{modulusLength:2048,publicKeyEncoding:{type:'spki',format:'pem'},privateKeyEncoding:{type:'pkcs8',format:'pem'}}).privateKey)"],capture_output=True,text=True).stdout
CLAVE=clave()
# Todos los casos a la vez: los que fallan a propósito esperan entre reintentos.
MAL='-----BEGIN PRIVATE KEY-----\nxx\n-----END PRIVATE KEY-----'
CASOS=dict(sin=lambda:corre(100),medias=lambda:corre(73),token=lambda:corre(60,EUSKADI_CREDENCIAL='aaa.bbb.ccc'),clave=lambda:corre(10,EUSKADI_CREDENCIAL=CLAVE,EUSKADI_CORREO='prueba@example.com'),
 rechaza=lambda:corre(10,rechaza=True,EUSKADI_CREDENCIAL='aaa.bbb.ccc'),mal1=lambda:corre(10,EUSKADI_CREDENCIAL='hola\nmundo'),mal2=lambda:corre(10,EUSKADI_CREDENCIAL=MAL,EUSKADI_CORREO='a@example.com'),caida=lambda:corre(caida=True))
class T(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with ThreadPoolExecutor(4) as p: cls.R={k:f.result() for k,f in {k:p.submit(g) for k,g in CASOS.items()}.items()}
    def test_sin_credencial_usa_la_actual(self):
        # 100 anuncios son dos páginas justas: antes se pedía una tercera y fallaba la carga entera.
        r,d,v=self.R['sin']; self.assertEqual(r.returncode,0,r.stdout+r.stderr); self.assertEqual(len(d),100); self.assertFalse(any(x for x,_ in v)); self.assertIn('NOTA Falta',r.stdout); self.assertNotIn('AVISO',r.stdout)
    def test_ultima_pagina_a_medias(self): self.assertEqual(len(self.R['medias'][1]),73)
    def test_token_ya_hecho(self):
        r,d,v=self.R['token']; self.assertEqual((r.returncode,len(d)),(0,60),r.stdout+r.stderr); self.assertEqual(set(v),{(True,'Bearer aaa.bbb.ccc')}); self.assertNotIn('aaa.bbb',r.stdout+r.stderr)
    def test_clave_privada_firma_el_token(self):
        r,d,v=self.R['clave']; self.assertEqual((r.returncode,len(d)),(0,10),r.stdout+r.stderr)
        c,p,f=v[0][1][7:].split('.'); de=lambda x:json.loads(base64.urlsafe_b64decode(x+'='*(-len(x)%4)))
        self.assertEqual(de(c)['alg'],'RS256'); self.assertEqual(de(p)['email'],'prueba@example.com'); self.assertGreater(de(p)['exp'],de(p)['iat'])
        ok=subprocess.run(['node','-e',"const [k,d,f]=JSON.parse(require('fs').readFileSync(0,'utf8')),c=require('crypto');process.stdout.write(String(c.verify('RSA-SHA256',Buffer.from(d),c.createPublicKey(k),Buffer.from(f,'base64url'))))"],input=json.dumps([CLAVE,c+'.'+p,f]),capture_output=True,text=True).stdout
        self.assertEqual(ok,'true'); self.assertNotIn(f,r.stdout+r.stderr); self.assertNotIn('prueba@',r.stdout+r.stderr)
    def test_si_la_rechaza_sigue_con_la_actual_y_avisa(self):
        r,d,_=self.R['rechaza']; self.assertEqual((r.returncode,len(d)),(0,10),r.stdout+r.stderr); self.assertIn('AVISO La credencial',r.stdout); self.assertNotIn('aaa.bbb',r.stdout+r.stderr)
    def test_credencial_mal_copiada(self):
        for c in ('mal1','mal2'):
            r,d,_=self.R[c]; self.assertEqual((r.returncode,len(d)),(0,10),r.stdout+r.stderr); self.assertIn('AVISO La credencial',r.stdout); self.assertNotIn('mundo',r.stdout+r.stderr)
    def test_caida_no_deja_archivo(self):
        r,d,_=self.R['caida']; self.assertNotEqual(r.returncode,0); self.assertIsNone(d)
    @unittest.skipUnless(REAL,'solo con --real')
    def test_real(self):
        with tempfile.TemporaryDirectory() as d:
            r=subprocess.run([sys.executable,EUS],cwd=d,env={k:v for k,v in os.environ.items() if not k.startswith(('EUSKADI_','RADAR_'))},capture_output=True,text=True,encoding='utf-8',timeout=600); print(r.stdout)
            self.assertEqual(r.returncode,0,r.stdout+r.stderr); L=json.load(open(os.path.join(d,'eus_all.json.nuevo'),encoding='utf-8'))
            self.assertGreater(len(L),100); self.assertTrue(all({'id','object','contractingAuthority','deadlineDate','minorContract','contractProcedureType','contractType','code','entity'}<=set(x) for x in L))
if __name__=='__main__': unittest.main(warnings='ignore')
