import json,sys,urllib.request
from com import HOY
sys.stdout.reconfigure(encoding='utf-8')
F=["publication-number","publication-date","notice-title","buyer-name","classification-cpv","main-classification-proc","deadline-receipt-tender-date-lot","deadline-receipt-tender-time-lot","estimated-value-lot","estimated-value-proc","place-of-performance-subdiv-proc","place-of-performance-subdiv-lot","place-of-performance-city-proc","notice-type","links","title-proc","title-lot","description-proc","description-lot","contract-duration-period-lot","contract-duration-start-date-lot","award-criterion-name-lot","award-criterion-description-lot","award-criterion-number-lot","award-criterion-type-lot","document-url-lot","procedure-type","buyer-city","buyer-identifier","contract-nature-main-proc","internal-identifier-proc","selection-criterion-description-lot","submission-url-lot","framework-agreement-lot","buyer-internet-address"]
def q(b):
    r=urllib.request.Request('https://api.ted.europa.eu/v3/notices/search',data=json.dumps(b).encode(),headers={'content-type':'application/json','user-agent':'curl/8'})
    try: return json.load(urllib.request.urlopen(r,timeout=60))
    except urllib.error.HTTPError as e: print(e.read().decode()[:1500]); raise
cp='72* 48* 642* 325* 324* 3232* 3235* 3223* 3512* 302* 503* 5061* 513* 516* 7131* 7135* 794* 7951* 7999* 805* 804* 73* 7131*'
out=[];p=1
while True:
    r=q({"query":f"buyer-country=ESP AND classification-cpv IN ({cp}) AND deadline-receipt-tender-date-lot>={HOY.replace('-','')} SORT BY publication-date DESC","fields":F,"limit":100,"page":p,"scope":"ALL"})
    out+=r['notices']; print(p,len(r['notices']),r.get('totalNoticeCount'))
    if len(out)>=r.get('totalNoticeCount',0) or not r['notices']: break
    p+=1
json.dump(out,open('ted_all.json.nuevo','w',encoding='utf-8'),ensure_ascii=False)
print('anuncios',len(out))
