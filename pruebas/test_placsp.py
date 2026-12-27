# python pruebas/test_placsp.py   Comprueba, con un servidor local, que se leen todas las páginas, en orden y sin saltos.
import http.server,json,os,subprocess,sys,tempfile,threading,time,unittest
PLACSP=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','carga','placsp.py'); RUTA='/sindicacion/sindicacion_643/'; BASE='licitacionesPerfilesContratanteCompleto3'
class Falso(http.server.BaseHTTPRequestHandler):
    protocol_version='HTTP/1.0'; pedidas=0; cambia=False; lento=0
    def log_message(self,*a): pass
    def do_GET(self):
        n=self.path.rsplit('/',1)[-1][:-5].replace(BASE,'').strip('_'); i=int(n) if n else 0; C=type(self)
        if i==0: C.pedidas+=1
        # Con «cambia», la portada apunta a otra página entre la primera lectura y la descarga.
        sig=i+1
        if C.cambia and i==0 and C.pedidas==2: sig=2
        dia=20-i; cab=f'<feed xmlns="http://www.w3.org/2005/Atom" xmlns:c="urn:c"><link href="x" rel="self"/>'+(f'<link href="http://127.0.0.1:{self.server.server_port}{RUTA}{BASE}_{sig}.atom" rel="next"/>' if i<9 else '')
        ent=f'<entry><id>https://x/{i}</id><link href="https://x/{i}"/><title>Software {i}</title><updated>2026-12-{dia:02d}T10:00:00.000+01:00</updated><c:ContractFolderStatus><c:ContractFolderStatusCode>PUB</c:ContractFolderStatusCode><c:LocatedContractingParty><c:Party><c:PartyName><c:Name>Alcaldía de Prueba</c:Name></c:PartyName><c:Contact><c:Name>Lucía Pérez</c:Name><c:Telephone>{"612345678" if i%2 else "912345678"}</c:Telephone><c:ElectronicMail>{"lucia.perez" if i%2 else "contratacion"}@prueba.es</c:ElectronicMail></c:Contact></c:Party></c:LocatedContractingParty><c:ProcurementProject/></c:ContractFolderStatus></entry>'
        self.send_response(200); self.end_headers()
        try: self.wfile.write(cab.encode()); self.wfile.flush(); time.sleep(C.lento); self.wfile.write((ent+'<!--'+'x'*300000+'--></feed>').encode())
        except OSError: pass
def corre(*a,**k):
    Falso.pedidas=0; Falso.cambia=k.get('cambia',False); Falso.lento=k.get('lento',0)
    s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Falso); threading.Thread(target=s.serve_forever,daemon=True).start()
    with tempfile.TemporaryDirectory() as d:
        if 'visto' in k: json.dump({'visto':k['visto'],'items':{}},open(os.path.join(d,'placsp_643.json'),'w'))
        if 'antes' in k: json.dump(k['antes'],open(os.path.join(d,'amplio_643.json'),'w',encoding='utf-8'))
        t=time.time(); r=subprocess.run([sys.executable,PLACSP,'643',*a],env=dict(os.environ,RADAR_DATOS=d,RADAR_PLACSP=f'http://127.0.0.1:{s.server_port}',NO_PROXY='*'),capture_output=True,text=True,encoding='utf-8',timeout=50); t=time.time()-t
        s.shutdown(); s.server_close(); f=os.path.join(d,('amplio' if 'amplio' in a else 'fondo')+'_643.json' if a else 'placsp_643.json')
        return r,(json.load(open(f,encoding='utf-8')) if os.path.exists(f) else None),t
class T(unittest.TestCase):
    def test_fondo_entero_y_en_paralelo(self):
        r,d,t=corre('fondo','2026-12-13',lento=1)
        self.assertEqual(r.returncode,0,r.stdout+r.stderr); self.assertTrue(d['fin'])
        self.assertEqual(sorted(d['items'],key=int),[str(i) for i in range(9)]); self.assertLess(t,8)
        self.assertEqual([l.split()[1][:10] for l in r.stdout.splitlines() if l[0].isdigit()],[f'2026-12-{20-i:02d}' for i in range(9)])
    def test_hasta_la_ultima_pagina(self):
        r,d,_=corre('fondo','2026-01-01'); self.assertEqual((r.returncode,len(d['items']),d['fin']),(0,10,True),r.stdout+r.stderr)
    def test_si_el_canal_cambia_manda_la_pagina_leida(self):
        r,d,_=corre('fondo','2026-12-13',cambia=True); ids=set(d['items']); self.assertEqual(r.returncode,0,r.stdout+r.stderr); self.assertTrue({'0','2','3','8'}<=ids,ids)
    def test_carga_normal_para_en_lo_ya_visto(self):
        r,d,_=corre(visto='2026-12-17T12:00:00'); self.assertEqual(r.returncode,0,r.stdout+r.stderr); self.assertEqual(d['visto'][:10],'2026-12-20'); self.assertEqual(len(d['items']),4)
    def test_todos_los_sectores(self):
        r,d,_=corre('amplio','2026-12-13'); self.assertEqual(r.returncode,0,r.stdout+r.stderr); self.assertTrue(d['fin']); self.assertEqual(len(d['items']),9)
        self.assertEqual(d['act']['0'][:10],'2026-12-20')
    def test_el_contacto_se_filtra_antes_de_guardarlo(self):
        r,d,_=corre('amplio','2026-12-13'); self.assertEqual((d['items']['0']['tel'],d['items']['0']['mail']),('912345678','contratacion@prueba.es')); self.assertEqual((d['items']['1']['tel'],d['items']['1']['mail']),(None,None))
        self.assertNotIn('Lucía',json.dumps(d,ensure_ascii=False)); self.assertNotIn('lucia',json.dumps(d)); self.assertNotIn('612345678',json.dumps(d))
    def test_relee_lo_que_se_guardo_con_una_version_anterior(self):
        viejo={'items':{'0':{'id':'0','act':'2026-12-20T10:00:00.000+01:00','estado':'PUB','limite':None,'titulo':'viejo'}},'gana':{},'act':{'0':'2026-12-20T10:00:00.000+01:00'},'sig':'http://127.0.0.1:1/no','fin':True}
        r,d,_=corre('amplio','2026-12-13',antes=viejo); self.assertEqual(r.returncode,0,r.stdout+r.stderr); self.assertEqual(len(d['items']),9); self.assertEqual(d['items']['0']['tel'],'912345678'); self.assertEqual((d['fin'],d['v'],'resig' in d),(True,2,False))
        r,_,_=corre('amplio','2026-12-13',antes=d); self.assertIn('ya completo',r.stdout)
if __name__=='__main__': unittest.main(warnings='ignore')
