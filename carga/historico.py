# Histórico de cada empresa adjudicataria, para el radar de competidores de la web pública.
# Uso: historico.py <carpeta de salida> [carpeta donde guardar lo descargado] [--fuerza]. Necesita «pip install duckdb»; no forma parte de la carga diaria.
# Lee solo las columnas necesarias de los ficheros abiertos de Licit (datos de PLACSP) y deja:
#   indice.json.gz      una fila por empresa y los valores habituales de cada sector
#   a0.bin, a1.bin…     una ficha comprimida por empresa, una detrás de otra; el índice dice dónde empieza cada una
import sys,os,json,gzip,time,urllib.request
from concurrent.futures import ThreadPoolExecutor
import duckdb
sys.stdout.reconfigure(encoding='utf-8')
SAL=sys.argv[1]; TMP=sys.argv[2] if len(sys.argv)>2 else os.path.join(SAL,'tmp'); TOPE=40_000_000; t0=time.time()
os.makedirs(SAL,exist_ok=True); os.makedirs(TMP,exist_ok=True)
# Si la fuente no ha cambiado desde la última vez, no hay nada que hacer. La serie alterna entre a y b: la página nunca lee fichas a medio cambiar.
MARCA=os.path.join(os.environ.get('RADAR_DATOS') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','datos'),'historico.json')
try: antes=json.load(open(MARCA,encoding='utf-8'))
except FileNotFoundError: antes={}
FUENTE=json.load(urllib.request.urlopen(urllib.request.Request('https://licit.es/data/parquet/modelo/manifest.json',headers={'user-agent':'curl/8'}),timeout=60))['generado'][:10]
if antes.get('fuente')==FUENTE and '--fuerza' not in sys.argv: print('El histórico ya está al día:',FUENTE); raise SystemExit(0)
SERIE='b' if antes.get('serie')=='a' else 'a'
for f in os.listdir(SAL):
    if f[:1] in 'ab' and f.endswith('.bin'): os.remove(os.path.join(SAL,f))
B='https://licit.es/data/parquet/modelo/'; c=duckdb.connect()
c.execute(f"set enable_progress_bar=false; set threads={min(6,os.cpu_count() or 2)}; set memory_limit='5GB'; set temp_directory='{os.path.join(TMP,'d').replace(os.sep,'/')}'")
di=lambda *a:print(*a,round(time.time()-t0),'s',flush=True)
def baja(n,cols):
    f=os.path.join(TMP,f'h_{n}.parquet').replace(os.sep,'/')
    if not os.path.exists(f): c.execute('install httpfs; load httpfs'); c.execute(f"copy (select {cols} from '{B}{n}.parquet') to '{f}.t' (format parquet, compression zstd)"); os.replace(f+'.t',f)
    c.execute(f"create view {n} as select * from '{f}'"); di('leído',n)
baja('resumen_empresa','empresa_key k,adjudicatario_nif nif,adjudicatario n,contratos')
baja('organo','organo_key k,nombre n')
baja('cpv','cpv_key k,codigo,clase_codigo clase,clase nombre')
baja('lugar','lugar_key k,coalesce(nuts3_codigo,nuts2_codigo,codigo) nuts')
baja('adjudicacion','licitacion_key l,empresa_key e,organo_key o,cpv_key cpv,lugar_key lug,fecha_publicacion fp,fecha_adjudicacion fa,fecha_formalizacion ff,fecha_inicio fi,importe_sin_iva imp,presupuesto_sin_iva pre,oferta_minima mi,oferta_maxima ma,num_ofertas nof')
baja('ciclo_licitacion','licitacion_key l,fecha_publicacion::date fp,fecha_limite fl,fecha_inicio_prevista fi,fecha_fin_prevista ff,duracion_dias d,num_lotes nl,num_adjudicatarios na')
baja('licitacion',"licitacion_key l,regexp_replace(trim(titulo),'\\s+',' ','g') t,url_place u,tipo_contrato tc,procedimiento pr,sistema_contratacion sc")
# Solo empresas: ni autónomos ni «adjudicatarios» sin NIF. Las variantes con el mismo NIF se juntan.
c.execute(r"""create table emp as select k,upper(regexp_replace(nif,'[\s.-]','','g')) nif,trim(n) n,contratos from resumen_empresa
 where regexp_matches(upper(regexp_replace(nif,'[\s.-]','','g')),'^([ABCDEFGHJNPQRSUVW][0-9]{7}[0-9A-J]|(AT|BE|DE|DK|EL|FI|FR|GB|IE|IT|LU|NL|NO|PL|PT|SE|CH|US)[A-Z0-9]{7,13})$')""")
c.execute("create table nom as select nif,arg_max(n,contratos) n from emp group by 1")
MARCO="(coalesce(l.sc,'') like 'Establecimiento%' or (regexp_matches(l.t,'acuerdo marco|acord marc','i') and not regexp_matches(l.t,'basad|basat|derivad','i') and coalesce(l.sc,'') not like 'Contrato basado%'))"
RARO="((a.pre>0 and a.imp>a.pre*1.5 and a.imp-a.pre>20000) or (coalesce(a.pre,0)=0 and a.imp>50000000))"
BIEN="(a.pre>0 and a.imp/a.pre between .3 and 1)"
c.execute(f"""create table base as select e.nif,a.l,min(coalesce(a.fa,a.fp)) fa,any_value(a.o) o,any_value(a.cpv) cpv,any_value(a.lug) lug,sum(a.imp) imp,
 round(100*(1-sum(a.imp) filter({BIEN})/sum(a.pre) filter({BIEN})),1) baja,sum(a.pre) pre,max(a.nof) nof,min(a.mi) filter(a.mi>0) mi,max(a.ma) filter(a.ma>0) ma,count(*) lotes,max(a.fi) fi,max(a.ff) ff,
 case when bool_or({MARCO}) then 1 when bool_or({RARO}) then 2 else 0 end marca
 from adjudicacion a join emp e on e.k=a.e join licitacion l on l.l=a.l where a.e<>-1 and coalesce(a.fa,a.fp) between date '2010-01-01' and current_date group by 1,2""")
di('contratos por empresa',c.execute('select count(*) from base').fetchone()[0])
# Fin estimado: el publicado o, si falta, inicio más duración. Sin contar prórrogas.
c.execute("""create table filas as select b.*,x.fp,x.fl,l.t,l.tc,l.pr,o.n org,v.codigo,v.clase,g.nuts,
 case when starts_with(l.u,'https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=') then '~'||substr(l.u,81) else l.u end u,
 case when x.ff>b.fa then x.ff when x.d between 1 and 4000 then (greatest(coalesce(b.fi,x.fi,b.ff,b.fa),b.fa)+x.d::int)::date end fin
 from base b join ciclo_licitacion x on x.l=b.l join licitacion l on l.l=b.l left join organo o on o.k=b.o left join cpv v on v.k=b.cpv left join lugar g on g.k=b.lug""")
# Contratos que cambian de manos: mismo organismo, tipo y sector, y las palabras de un título contenidas en las del otro. Las obras no se renuevan.
VACIAS="'para','servicio','servicios','servei','serveis','contrato','contratacion','contracte','suministro','suministros','subministrament','mediante','procedimiento','abierto','simplificado','sumario','expediente','anos','cion','objeto','presente','pliego','sobre','desde','hasta','durante','enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'"
c.execute(f"""create table solo as select f.nif,f.l,f.o,f.clase k,f.tc,f.fa,f.imp,list_distinct(list_filter(regexp_split_to_array(strip_accents(lower(f.t)),'[^a-z]+'),lambda w: length(w)>3 and w not in ({VACIAS}))) w
 from filas f join ciclo_licitacion x on x.l=f.l where x.na=1 and coalesce(x.nl,0)<=1 and f.lotes=1 and f.marca=0 and f.imp>0 and f.clase is not null and f.tc is distinct from 'Obras' and coalesce(f.pr,'') not ilike '%sin publicidad%' and not regexp_matches(strip_accents(lower(f.t)),'prorrog|modificad|basado en')""")
# Para no comparar todos con todos, cada contrato se busca solo entre los que llevan su palabra menos común.
c.execute("create table pal as select l,o,k,tc,unnest(w) p from solo where len(w)>=3")
c.execute("create table ancla as with n as (select p,count(*) c from pal group by 1) select l,arg_min(p,(n.c,p)) p from pal join n using(p) group by 1")
c.execute("""create table cand as select distinct least(x.l,y.l) l1,greatest(x.l,y.l) l2 from ancla x join solo q on q.l=x.l join pal y on y.p=x.p and y.o=q.o and y.k=q.k and y.tc=q.tc where y.l<>x.l""")
di('parejas',c.execute('select count(*) from cand').fetchone()[0])
c.execute("""create table cambio as with d as (select l1 la,l2 lb from cand union all select l2,l1 from cand),
 p as (select a.l la,b.l lb,a.nif na,b.nif nb,a.fa fa,b.fa fb,a.imp ia,b.imp ib,least(len(a.w),len(b.w))/greatest(len(a.w),len(b.w)) s
  from d join solo a on a.l=d.la join solo b on b.l=d.lb where b.fa between a.fa+240 and a.fa+2200 and least(len(a.w),len(b.w))>=.7*greatest(len(a.w),len(b.w)) and a.imp/b.imp between .25 and 4 and (list_has_all(a.w,b.w) or list_has_all(b.w,a.w)))
 select * from (select *,row_number() over(partition by la order by s desc,fb) r from p) where r=1 qualify row_number() over(partition by lb order by s desc,fa desc)=1""")
di('renovaciones y cambios de manos',c.execute('select count(*),count(*) filter(na<>nb) from cambio').fetchone())
# Con quién se cruza: empresas que ganan en los mismos organismos y sectores. Fuera las parejas organismo-sector con decenas de ganadores.
c.execute("create table celda as select nif,o,clase,count(*) n from filas where clase is not null and fa>=current_date-1500 group by 1,2,3")
c.execute("create table cel as select * from celda qualify count(*) over(partition by o,clase) between 2 and 25")
c.execute("""create table cruce as select a.nif,b.nif otro,count(*) n from cel a join cel b on a.o=b.o and a.clase=b.clase and a.nif<>b.nif group by 1,2 having count(*)>=2 qualify row_number() over(partition by a.nif order by count(*) desc,b.nif)<=8""")
di('cruces')
D="strftime({},'%Y-%m-%d')".format
c.execute(f"""create table f1 as select nif,string_agg(json_array({D('fa')},{D('fp')},{D('fl')},left(t,160),org,codigo,nuts,tc,pr,round(imp),round(pre),baja,nof,round(mi),round(ma),lotes,{D('fin')},marca,u)::varchar,',' order by fa desc,l) j from filas group by 1""")
def lado(n,yo,el): c.execute(f"""create table {n} as select z.{yo} nif,string_agg(json_array({D('z.fb')},left(f.t,160),f.org,f.codigo,f.nuts,round(z.ia),{D('z.fa')},z.{el},m.n,round(z.ib),f.nof,f.u)::varchar,',' order by z.fb desc) j from cambio z join filas f on f.l=z.lb and f.nif=z.nb left join nom m on m.nif=z.{el} where z.na<>z.nb group by 1""")
lado('f2','na','nb'); lado('f3','nb','na')
c.execute("create table f4 as select z.nif,string_agg(json_array(z.otro,m.n,z.n)::varchar,',' order by z.n desc) j from cruce z join nom m on m.nif=z.otro group by 1")
ren="(select na nif,count(*) filter(na=nb) si,count(*) no from cambio group by 1)"
hasta=str(c.execute('select max(fa) from filas').fetchone()[0])
c.execute(f"""create table res as select f.nif,any_value(m.n) n,count(*) k,round(coalesce(sum(imp) filter(marca=0),0)) tot,max(fa) u,round(coalesce(sum(imp) filter(marca=0 and fa>date '{hasta}'-365),0)) a12,count(*) filter(fa>date '{hasta}'-365) k12,mode(left(codigo,2)) div,mode(left(nuts,4)) zona from filas f join nom m on m.nif=f.nif group by 1""")
cur=c.execute(f"""select r.nif,r.n,r.k,r.tot,{D('r.u')},r.a12,r.k12,r.div,r.zona,'{{"v":['||f1.j||'],"p":['||coalesce(f2.j,'')||'],"g":['||coalesce(f3.j,'')||'],"c":['||coalesce(f4.j,'')||'],"r":['||coalesce(w.si,0)||','||coalesce(w.no,0)||']}}'
 from res r join f1 on f1.nif=r.nif left join f2 on f2.nif=r.nif left join f3 on f3.nif=r.nif left join f4 on f4.nif=r.nif left join {ren} w on w.nif=r.nif order by r.tot desc,r.nif""")
I=[]; nb=0; pos=0; sale=open(os.path.join(SAL,f'{SERIE}0.bin'),'wb'); di('fichas listas')
z=lambda r:gzip.compress(r[9].encode(),6,mtime=0)
with ThreadPoolExecutor(min(6,os.cpu_count() or 2)) as ex:
    while (R:=cur.fetchmany(4000)):
        for r,b in zip(R,ex.map(z,R)):
            if pos and pos+len(b)>TOPE: sale.close(); nb+=1; pos=0; sale=open(os.path.join(SAL,f'{SERIE}{nb}.bin'),'wb')
            sale.write(b); I.append([r[0],r[1],r[2],round(r[3]/1000),r[4],round(r[5]/1000),r[6],r[7] if (r[7] or '').isdigit() else '',r[8] or '',nb,len(b)]); pos+=len(b)  # importes en miles; dentro de cada trozo van seguidas
sale.close()
# Valores habituales de cada sector en los tres últimos años: nombre, contratos, rebaja mediana, ofertas de media y % con una sola oferta.
c.execute("create table val as select left(clase,4) c,count(*) k,round(median(baja) filter(nof>1),1) b,round(avg(nof),1) o,round(100*avg((nof=1)::int)) u from filas where marca=0 and nof between 1 and 200 and clase is not null and fa>=current_date-1100 group by 1 having count(*)>=30")
sec={k:[(n or k).rstrip('.'),*([] if q is None else [q,b,o,u])] for k,n,q,b,o,u in c.execute("select s.c,s.n,val.k,val.b,val.o,val.u from (select left(clase,4) c,any_value(nombre) n from cpv where clase in (select clase from filas) group by 1) s left join val on val.c=s.c").fetchall()}
if len(I)<50000: raise SystemExit(f'solo salen {len(I)} empresas: no se da por bueno')
with gzip.open(os.path.join(SAL,'indice.json.gz'),'wt',encoding='utf-8',compresslevel=9) as f: json.dump({'fuente':FUENTE,'serie':SERIE,'hasta':hasta,'trozos':nb+1,'sec':sec,'e':I},f,ensure_ascii=False,separators=(',',':'))
di(json.dumps({'empresas':len(I),'trozos':nb+1,'fuente':FUENTE,'hasta':hasta}))
open(os.path.join(SAL,'marca.json'),'w',encoding='utf-8').write(json.dumps({'fuente':FUENTE,'serie':SERIE}))  # pasa a datos/historico.json cuando se ha subido
