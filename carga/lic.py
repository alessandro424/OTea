from com import *
A='https://api.licit.es/v1'
def todo(f,q=None,mx=8):
    out=[];c=None
    for _ in range(mx):
        r=req(A+'/buscar',{'q':q,'filtros':f,'limit':100,'cursor':c})
        if not r: break
        out+=r['resultados']; c=r['cursor_siguiente']
        if not c: break
    return out
cp=['72','48','642','325','324','323','3512','302','503','513','516','794','805','713','795','799','73']
S={}
def a(j):
    return todo(j[0],j[1])
js=[({'cpv_prefijo':c,'estado':['EN PLAZO'],'fecha_publicacion_desde':hace(115)},None) for c in cp]+[({'cpv_prefijo':c,'estado':['Anuncio Previo'],'fecha_publicacion_desde':hace(240)},None) for c in ['72','48','642','325','503','324']]
js+=[({'estado':['EN PLAZO'],'fecha_publicacion_desde':hace(115)},q) for q in ['telefonía','ciberseguridad','software','plataforma digital','videovigilancia','contact center','virtualización','inteligencia artificial','página web','aplicación móvil','cloud']]
for r in pmap(a,js,4):
    for x in r: S[x['id']]=x
v=[x for x in S.values() if (x['estado']=='Anuncio Previo') or (x['fecha_limite'] and x['fecha_limite']>=HOY)]
print('leidas',len(S),'vivas/previos',len(v)); d=pmap(lambda x:req(A+'/licitacion/'+x['id']),v); save('lic_vivas.json.nuevo',[x for x in d if x])
