# python pruebas/test_enviar.py
import os,sys,unittest
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','alertas'))
import enviar
class T(unittest.TestCase):
    def test_solo_autorizados(self):
        self.assertEqual(enviar.permitidos(['ana@x.com','otro@y.com'],['Ana@x.com']),['ana@x.com'])
        self.assertEqual(enviar.permitidos(['ana@x.com'],[]),[])
if __name__=='__main__': unittest.main()
