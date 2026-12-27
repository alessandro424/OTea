import json,sys,time,urllib.request,urllib.error
from com import HOY
sys.stdout.reconfigure(encoding='utf-8')
F=["publication-number","publication-date","notice-title","buyer-name","classification-cpv","main-classification-proc","deadline-receipt-tender-date-lot","deadline-receipt-tender-time-lot","estimated-value-lot","estimated-value-proc","place-of-performance-subdiv-proc","place-of-performance-subdiv-lot","place-of-performance-city-proc","notice-type","links","title-proc","title-lot","description-proc","description-lot","contract-duration-period-lot","contract-duration-start-date-lot","award-criterion-name-lot","award-criterion-description-lot","award-criterion-number-lot","award-criterion-type-lot","document-url-lot","procedure-type","buyer-city","buyer-identifier","contract-nature-main-proc","internal-identifier-proc","selection-criterion-description-lot","submission-url-lot","framework-agreement-lot","buyer-internet-address",
   # A quién preguntar, hasta cuándo (BT-13) y dónde se recurre. norm.py filtra todo lo que sea de una persona.
   "organisation-name-buyer","organisation-partname-buyer","organisation-contact-point-buyer","organisation-email-buyer","organisation-tel-buyer","organisation-name-revieworg-lot","touchpoint-name-revieworg-lot","deadline-date-lot","deadline-time-lot"]
def q(b):
    r=urllib.request.Request('https://api.ted.europa.eu/v3/notices/search',data=json.dumps(b).encode(),headers={'content-type':'application/json','user-agent':'curl/8'})
    for k in range(7):
        try: return json.load(urllib.request.urlopen(r,timeout=90))
        except urllib.error.HTTPError as e:
            # TED limita el ritmo: se espera lo que pida, o cada vez un poco más.
            if e.code not in(429,500,502,503,504) or k==6: print(e.code,e.read().decode()[:1500]); raise
            h=e.headers.get('Retry-After') or ''; time.sleep(min(120,int(h) if h.isdigit() else 10*(k+1)))
        except OSError:
            if k==6: raise
            time.sleep(5*(k+1))
# Se traen todos los sectores. norm.py se queda con lo tecnológico cuando prepara la versión de Irontec.
out=[];p=1
while True:
    r=q({"query":f"buyer-country=ESP AND deadline-receipt-tender-date-lot>={HOY.replace('-','')} SORT BY publication-date DESC","fields":F,"limit":100,"page":p,"scope":"ALL"})
    out+=r['notices']; print(p,len(r['notices']),r.get('totalNoticeCount'))
    if len(out)>=r.get('totalNoticeCount',0) or not r['notices']: break
    p+=1; time.sleep(1)
json.dump(out,open('ted_all.json.nuevo','w',encoding='utf-8'),ensure_ascii=False)
print('anuncios',len(out))
