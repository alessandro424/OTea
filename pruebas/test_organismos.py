# python pruebas/test_organismos.py   Contacto de los organismos: solo la oficina, nunca una persona. Los nombres de aquí son inventados.
import os,sys,unittest
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','carga'))
from organismos import correo,telefono,unidad,recurso,clase,depende,documentos
AY='Alcaldía del Ayuntamiento de Villaprueba'
class T(unittest.TestCase):
    def test_correos_de_la_oficina(self):
        for m in('contratacion@villaprueba.es','secretaria.general@villaprueba.es','contractacio@prova.cat','kontratazioa@proba.eus','mesa.contratacion@x.es','servicio_contratacion@x.es','villaprueba@dip.es','ayuntamiento@gmail.com','contratacion.sms@x.es','perfil.contratante@x.es'):
            self.assertEqual(correo(' '+m.upper()+' ',AY),m)
    def test_correos_con_nombre_o_apellidos(self):
        for m in('maria.perez@villaprueba.es','mperez@villaprueba.es','perezm@villaprueba.es','m.perez.contratacion@villaprueba.es','maria.contratacion@villaprueba.es','contratacion.lopez@x.es','secretariagarcia@x.es','garcia@x.es','lucia@x.es','jperurena@x.es','jokin.contratacion@x.es','mariagarcia@x.es','ana_ruiz@x.es','villaprueba@gmail.com','abc@x.es','no es un correo','a@b',None,''):
            self.assertIsNone(correo(m,AY),m)
    def test_un_apellido_que_es_el_del_organismo(self):
        self.assertIsNone(correo('contratacion.medina@x.es','Ayuntamiento de Medina de Prueba')); self.assertIsNone(correo('contratacion.medina@x.es',AY))
    def test_telefonos(self):
        for t in('912345678','+34 912 34 56 78','0034-912345678','912345678 / 912345679','91 234 56 78 ext. 123','(+34) 912.345.678'): self.assertEqual(telefono(t),'912345678',t)
        for t in('612345678','+34 712345678','600 11 22 33','912','999999999','+33 123456789','12345678Z','34612345678',None,''): self.assertIsNone(telefono(t),t)
    def test_unidades(self):
        for u in('Servicio de Contratación','Junta de Gobierno Local','Secretaría General Técnica','Unitat de Contractació','Área de Villaprueba'): self.assertEqual(unidad(u,AY),u)
        for u in('María Pérez','Servicio de Contratación - María Pérez','Servicio de Contratación (J. Perurena)','D. Jokin Perurena, Alcalde','Contratación 612345678','contratacion@x.es','https://x.es/servicio','Alcaldía del Ayuntamiento de Villaprueba','Jokin','',None): self.assertIsNone(unidad(u,AY),u)
    def test_recurso(self):
        t='Tribunal Administrativo Central de Recursos Contractuales'; self.assertEqual(recurso('  '+t+' '),t); self.assertEqual(recurso(t.upper()+' (TACRC)'),t)
        for x in('María Pérez López','Órgano de recurso: Dña. María Pérez López','recursos@x.es','UTE Prueba SLU',None): self.assertIsNone(recurso(x),x)
    def test_cargo_u_organo_colegiado(self):
        for o in(AY,'Presidencia del Consejo de Administración de Prueba','Rectorado de la Universidad de Prueba','Dirección General de Prueba','Alcalde','Consejera Delegada de Prueba, S.A.'): self.assertEqual(clase(o),1,o)
        for o in('Junta de Gobierno Local del Ayuntamiento de Villaprueba','Pleno del Ayuntamiento','Consejo de Administración de Prueba','Mesa del Parlamento','Ayuntamiento de Prueba-Junta Local Gobierno'): self.assertEqual(clase(o),2,o)
        for o in('Ayuntamiento de Villaprueba','Metro de Prueba, S.A.','Junta de Andalucía',None): self.assertIsNone(clase(o),o)
    def test_de_quien_depende(self):
        self.assertIsNone(depende(AY,['Villaprueba','Ayuntamientos','Cádiz']))
        self.assertEqual(depende('Patronato de Deportes',['Molar, El','Ayuntamientos','Madrid']),'Ayuntamiento de El Molar')
        self.assertEqual(depende('Centro de Investigación',['Centro de Investigación','Instituto de Salud','Ministerio de Ciencia']),'Instituto de Salud')
        self.assertIsNone(depende('Ajuntament de Prova',["Entitats de l'administració local"])); self.assertIsNone(depende('Empresa Prueba',['Palma','Baleares','SOCIEDADES Y CONSORCIOS'])); self.assertIsNone(depende('Agència de Prova',['Departaments i sector públic de la Generalitat de Catalunya'])); self.assertIsNone(depende('X',None))
    def test_documentos(self):
        C='https://contrataciondelestado.es/wps/wcm/connect/PLACE_es/Site/area/docAccCmpnt?srv=cmpnt&DocumentIdParam='
        D=documentos([('9','Memoria justificativa',C+'aa-1'),('2','Composición de la mesa',C+'bb-2'),('12','x',C+'a1'),('12','x',C+'a2'),('ZZZ','ACTA MESA 3 María Pérez.pdf',C+'a3'),('ZZZ','Acta 4',C+'a4'),('ZZZ','Acta de replanteo previo',C+'z'),('ZZZ','Proyecto',C+'z'),('8','Acta de inicio',C+'z'),('9','x','http://x.es')])
        self.assertEqual(D,{'m':'~aa-1','c':'~bb-2','a':['~a2','~a3','~a4']}); self.assertIsNone(documentos([]))
if __name__=='__main__': unittest.main()
