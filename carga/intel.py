from com import *
import re,json,statistics as S,collections as C
A='https://api.licit.es/v1'; sel0=json.load(open('sel.json',encoding='utf-8'))
try: ant=json.load(open('intel.json',encoding='utf-8'))
except FileNotFoundError: ant={}
bien=lambda v:not v.get('pko') and not v.get('ko')
sel=sel0 if os.environ.get('RADAR_LICIT_NUEVO') else [x for x in sel0 if x['id'] not in ant or not bien(ant[x['id']])]
if not sel:
    save('intel.json',{x['id']:ant[x['id']] for x in sel0}); print('FIN sin nuevas'); sys.exit()
 
DF={'com':'64214','cloud':'7225','ciber':'48730','soft':'7226','data':'7231','seg':'32323'}
nifs=sorted({x['nif'] for x in sel if x.get('nif')}); print(len(sel),'sel',len(nifs),'organos',flush=True)
org=dict(zip(nifs,pmap(lambda n:req(A+'/organos',{'q':n,'limite':8},3) or [],nifs,4)))
SI={'com':['642','325','503','324','7231','795'],'cloud':['72','48','302','503'],'ciber':['72','48','797'],'soft':['72','48'],'data':['72','48','79'],'seg':['323','3512','506','797','322']}
cx={}
norm=lambda t:re.split(r'\s*-\s*|,',t or '')[0].strip()
def orgs(x):
    r=org.get(x.get('nif')) or []
    if not r and x.get('o'):
        n=norm(x['o'])
        c=req(A+'/organos',{'q':n,'limite':8},3) or []
        r=[o for o in c if n.lower() in json.dumps(o,ensure_ascii=False).lower()]
    return r
def contr(i):
    out=[];cur=None
    for _ in range(4):
        b={'filtros':{'organo_id':i},'limit':100}
        if cur: b['cursor']=cur
        r=req(A+'/buscar',b,4)
        if r is None: return None
        out+=r.get('resultados',[]); cur=r.get('cursor_siguiente')
        if not cur: break
    return out
def fila(l): return [l['titulo'],l['adjudicatario'],l['importe_adjudicacion'],l['presupuesto_sin_iva'],(l['fecha_adjudicacion'] or l['fecha_publicacion'] or '')[:10],l['num_licitadores'],l['url_place'],l['cpv_principal']]
def prev(x):
    out={}; mal=False
    for i in oid[x['id']]:
        R=cx.get(i)
        if R is None: mal=True; continue
        for l in R:
            c=l.get('cpv_principal') or ''
            if l.get('adjudicatario') and (c[:2] in ('72','48','64') or c[:3] in ('302','325','324','503','323','351','506','797','516','322','795')): out[l['id']]=fila(l)
    return sorted(out.values(),key=lambda z:z[4],reverse=True)[:40], mal, bool(oid[x['id']])
def simi(j):
    c,b=j; f={'cpv_prefijo':c,'fecha_publicacion_desde':'2024-01-01'}
    if b: f['importe_min'],f['importe_max']=b/2,b*2
    R=[];cur=None
    for _ in range(3):
        q={'filtros':f,'limit':100}
        if cur: q['cursor']=cur
        r=req(A+'/buscar',q,4)
        if r is None: 
            if not R: return dict(ko=1)
            break
        R+=r.get('resultados',[]); cur=r.get('cursor_siguiente')
        if not cur: break
    R=[l for l in R if l.get('adjudicatario')]
    li=[l['num_licitadores'] for l in R if l['num_licitadores']]
    ba=[(1-l['importe_adjudicacion']/l['presupuesto_sin_iva'])*100 for l in R if l['importe_adjudicacion'] and l['presupuesto_sin_iva'] and .2<l['importe_adjudicacion']/l['presupuesto_sin_iva']<=1]
    w=C.Counter(l['adjudicatario'] for l in R)
    return dict(cpv=c,n=len(R),lic=round(S.mean(li),1) if len(li)>=5 else None,nl=len(li),baja=round(S.median(ba),1) if len(ba)>=5 else None,top=[[a,b] for a,b in w.most_common(6) if b>=2])
def bk(x):
    c=(x['cpv'] or DF[x['k']]).ljust(8,'0'); c=c[:5].rstrip('0') if c[2:5]!='000' else c[:4]; c=max(c,c[:3].ljust(3,'0'),key=len)
    b=x['imp']; 
    if b:
        import math; b=round(10**(round(math.log10(max(b,1))*5)/5))
    return (c,b)
ks=sorted({bk(x) for x in sel},key=str); print('grupos',len(ks),flush=True)
sm=dict(zip(ks,pmap(simi,ks,4))); print('similares ok',flush=True)
oid=dict(zip([x['id'] for x in sel],[[o['id'] for o in r][:5] for r in pmap(orgs,sel,4)]))
ids=sorted({i for v in oid.values() for i in v}); print('organos id',len(ids),flush=True)
cx=dict(zip(ids,pmap(contr,ids,4)))
pv=[prev(x) for x in sel]
nue={x['id']:dict(sm[bk(x)],prev=p[0],pko=1 if p[1] else 0,org=p[2]) for x,p in zip(sel,pv)}
for k,v in nue.items():
    if not bien(v) and k in ant and bien(ant[k]): nue[k]=ant[k]
save('intel.json',{x['id']:nue.get(x['id']) or ant[x['id']] for x in sel0})
print('FIN',len(sel),'nuevas; fallidas',sum(1 for v in nue.values() if not bien(v)))
