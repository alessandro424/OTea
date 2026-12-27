# Contactos de empresa: solo lo que es de la empresa, nunca de una persona.
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(__file__),'..','carga'))
from contactos import generico,institucional,fijo,web,lee,reune
assert generico('Licitaciones@acme.es')=='licitaciones@acme.es' and generico('cytsa@cytsa360.com')=='cytsa@cytsa360.com'
assert generico('yolanda.lopez@acme.es') is None and generico('jperez@acme.es') is None and generico('no es un correo') is None
assert institucional('contratacion@ayto.es') and institucional('alcalde@gmail.com') is None
for m in ('registro@ayto.es','Alcaldia@ayto.es','secretario@ayto.es','secretaria.general@xunta.example','uac@ayto.es','urbanismo2@ayto.es'): assert institucional(m)==m.lower(),m
assert institucional('villanueva@villanueva.es') and institucional('emasa@aguas.example','EMASA Aguas de Málaga')
# Con nombre de persona no se publica ninguno, aunque el dominio sea del organismo o el buzón diga también el cargo.
for m in ('yolanda.lopez@ayto.es','ylopez@ayto.es','yolanda@ayto.es','yolanda.contratacion@ayto.es','contratacion_lopez@ayto.es','ana@manacor.example','jlg@ayto.es','jalcalde@ayto.es','jcamara@ayto.es',None,''): assert institucional(m) is None,m
assert fijo('+034 915781336')=='915781336' and fijo('0034 943 42 66 10')=='943426610' and fijo('+34 610513359') is None and fijo('12') is None
assert web('ana.ruiz@acme.es')=='acme.es' and web('acme@gmail.com') is None and web(None) is None
n=lambda ids,nom,mail,tel:{'publication-date':'2026-01-02Z','organisation-identifier-tenderer':ids,'organisation-name-tenderer':{'spa':nom},'organisation-email-tenderer':mail,'organisation-tel-tenderer':tel}
R=lee([n(['B-1','ESB2'],['Limpiezas Acme SL','Beta SL'],['info@acme.es'],['915781336','915781337'])])
assert [r[0] for r in R]==['B1','B2'] and R[0][3] is None and R[1][4]=='915781337','si falta un correo no se sabe de quién es el otro'
S=reune(lee([n(['B1'],['Limpiezas Acme SL'],['info@acme.es'],['915781336']),n(['B2'],['Otra Cosa SA'],['info@otra.es'],[])]),{'B1':'ACME LIMPIEZAS, S.L.','B2':'Beta SL'})
assert list(S)==['B1'] and S['B1'][:3]==[['info@acme.es'],['915781336'],'acme.es'] and S['B1'][5]=='2026-01-02'
print('contactos: OK')
