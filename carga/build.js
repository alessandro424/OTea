const fs=require('fs'),out=process.argv[2];const J=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const s=x=>(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''),pal=t=>new Set(s(t).split(/[^a-z0-9]+/).filter(w=>w.length>3));
let c=J('cand.json');const ab=c.filter(x=>x.est==='Abierta');let q=0;
c=c.filter(l=>{if(l.est!=='Anuncio previo')return true;const a=pal(l.t);const d=ab.find(m=>(m.nif&&m.nif===l.nif||s(m.o).slice(0,22)===s(l.o).slice(0,22))&&(()=>{const b=pal(m.t);let n=0;a.forEach(w=>b.has(w)&&n++);return n/Math.max(1,Math.min(a.size,b.size))>=.8&&Math.min(a.size,b.size)>=3})());if(d){q++;(d.ids??=[]).push(l.id)}return !d});
c.forEach(l=>{l.desc=(l.desc||'').slice(0,1800);l.crit=(l.crit||[]).slice(0,14);l.lotes=(l.lotes||[]).slice(0,20);for(const k in l)if(l[k]==null||l[k]===''||Array.isArray(l[k])&&!l[k].length)delete l[k]});
const w=(f,a)=>fs.writeFileSync(out+'/'+f,'[\n'+a.map(x=>JSON.stringify(x)).join(',\n')+'\n]\n');
// primera vez que se ve cada licitación, para marcar las nuevas
const VF='vistas.json',ini=!fs.existsSync(VF),V=ini?{}:J(VF),HOY=process.env.RADAR_HOY;let nuevas=0;
c.forEach(l=>{const ks=[l.id,...(l.ids||[])],k=ks.find(x=>x in V),a=k===undefined?(ini||l.pub&&(new Date(HOY)-new Date(l.pub.slice(0,10)))/864e5>15?'':HOY):V[k];ks.forEach(x=>V[x]??=a);if(a){l.alta=a;if(a===HOY)nuevas++}});
if(!process.env.RADAR_ENSAYO)fs.writeFileSync(VF,JSON.stringify(V));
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
