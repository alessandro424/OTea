from com import *
B='https://api.euskadi.eus/procurements/contracting-notices'
ps=[]
for p in range(1,60):
    r=req(f'{B}?contract-procedure-status-id=3&itemsOfPage=50&currentPage={p}')
    if not r: sys.exit('No responde la página %d'%p)
    ps.append(r)
    if len(r['items'])<50: break
it=[x for p in ps if p for x in p['items']]; print('items',len(it))
det=pmap(lambda x:req(f"{B}/{x['id']}"),it); det=[d for d in det if d]; save('eus_all.json.nuevo',det)
print(len(det))
