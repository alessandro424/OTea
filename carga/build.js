const fs=require('fs'),out=process.argv[2];const J=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const {une,limpia,marcaNuevas}=require('./comun.js'),HOY=process.env.RADAR_HOY;
const c=une(J('cand.json'));limpia(c,{desc:1800,crit:14,lotes:20});
const w=(f,a)=>fs.writeFileSync(out+'/'+f,'[\n'+a.map(x=>JSON.stringify(x)).join(',\n')+'\n]\n');
const nuevas=marcaNuevas(c,'vistas.json',HOY);
w('licitaciones.json',c);
if(fs.existsSync('intel.json')){const it=J('intel.json');w('competencia.json',Object.entries(it).map(([id,x])=>({id,n:x.n,lic:x.lic,baja:x.baja,top:x.top,org:x.org?1:0,pko:x.pko||undefined,prev:(x.prev||[]).slice(0,25).map(p=>p.slice(0,7))})))}
const v=J('venc.json');v.mio.forEach(x=>{if(!/irontec/i.test(x.adj||'')){x.adj='Varios adjudicatarios, entre ellos Irontec';x.imp=null}});w('vencimientos.json',v.mio.concat(v.mer).map(({base,ver,en,est,...x})=>x));
const n={};c.forEach(x=>n[x.src]=(n[x.src]||0)+1);
const E=J('estado.json'),MES=['ene','feb','mar','abr','may','jun','jul','ago','sept','oct','nov','dic'],f=x=>{if(!x)return 'sin fecha';const[a,b,d]=x.slice(0,10).split('-');return +d+' '+MES[b-1]+' '+a};
const viejo=k=>E.fuentes[k]&&E.fuentes[k]<HOY?` No respondió en la última carga: datos del ${f(E.fuentes[k])}.`:'';
w('meta.json',[{fecha:HOY,hora:process.env.RADAR_HORA,licit:E.licit,nuevas,calibra:J('calibra.json').t,fuentes:[
['Licit',`${n.Licit||0} licitaciones y todo el histórico de adjudicaciones, competencia y vencimientos. Última sincronización de Licit: ${f(E.licit)}.${viejo('lic')}`],
['TED',`${n.TED||0} anuncios españoles de contratos sobre umbral europeo.${viejo('ted')}`],
['Contratación pública de Euskadi',`${n.Euskadi||0} licitaciones abiertas, de cualquier importe.${viejo('eus')}`],
['PLACSP',`${n.PLACSP||0} anuncios vivos de la Plataforma de Contratación del Sector Público. ${E.placsp}${viejo('placsp')}`]]}]);
console.log(JSON.stringify({licitaciones:c.length,nuevas,fuentes:n,vencimientos:v.mio.length+v.mer.length}));
