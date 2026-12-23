# Envía por SMTP el correo que prepara alertas.js. Uso: python enviar.py correo.json [--marcar]
# Solo envía a direcciones que estén en datos/envio.json: {"autorizados": ["persona@empresa.com"]}.
# La cuenta se lee del entorno: PUJANZA_SMTP_HOST, PUJANZA_SMTP_PORT, PUJANZA_SMTP_USER, PUJANZA_SMTP_CLAVE, PUJANZA_SMTP_DE.
# --marcar: no envía, solo apunta los avisos como enviados (cuando el correo ha salido por otra vía).
import json,os,smtplib,ssl,sys
from email.message import EmailMessage
sys.stdout.reconfigure(encoding='utf-8')
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','datos'); P=lambda f:os.path.join(D,f)
def lee(f,d):
    try: return json.load(open(P(f),encoding='utf-8'))
    except FileNotFoundError: return d
def permitidos(para,aut): return [x for x in para if x.lower() in {a.lower() for a in aut}]
def marca(ids):
    e=lee('enviadas.json',{})
    for k,v in ids.items(): e[k]=(e.get(k,[])+[x for x in v if x not in e.get(k,[])])[-5000:]
    json.dump(e,open(P('enviadas.json'),'w',encoding='utf-8'),ensure_ascii=False)
def main():
    c=json.load(open(sys.argv[1],encoding='utf-8'))
    if not c.get('enviar'): print('Nada que enviar:',c.get('motivo')); return 0
    if '--marcar' in sys.argv: marca(c['ids']); print('Marcadas'); return 0
    para=permitidos(c['para'],lee('envio.json',{}).get('autorizados',[])); fuera=[x for x in c['para'] if x not in para]
    if fuera: print('Sin autorizar, no se les envía:',len(fuera))
    if not para: print('Ningún destinatario autorizado en datos/envio.json'); return 1
    E=os.environ; falta=[k for k in('HOST','USER','CLAVE') if not E.get('PUJANZA_SMTP_'+k)]
    if falta: print('Falta configurar',', '.join('PUJANZA_SMTP_'+k for k in falta)); return 1
    m=EmailMessage(); m['Subject']=c['asunto']; m['From']=E.get('PUJANZA_SMTP_DE') or E['PUJANZA_SMTP_USER']; m['To']=', '.join(para)
    m.set_content(c['texto']); m.add_alternative(c['html'],subtype='html')
    with smtplib.SMTP(E['PUJANZA_SMTP_HOST'],int(E.get('PUJANZA_SMTP_PORT') or 587),timeout=60) as s:
        s.starttls(context=ssl.create_default_context()); s.login(E['PUJANZA_SMTP_USER'],E['PUJANZA_SMTP_CLAVE']); s.send_message(m)
    marca(c['ids']); print('Enviado a',len(para)); return 0
if __name__=='__main__': sys.exit(main())
