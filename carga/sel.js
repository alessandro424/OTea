const fs=require('fs'),M=require('../app/motor.js');const J=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const ir=J('irontec_det.json').filter(x=>x.nifIr!=='B55189880'),cli={};ir.forEach(x=>{if(x.organo_nif)(cli[x.organo_nif]??={n:0}).n++});
const ctx={hoy:M.fecha(process.env.RADAR_HOY),cliente:l=>cli[l.nif]};
fs.writeFileSync('sel.json',JSON.stringify(J('cand.json').map(l=>{const r=M.puntuar(l,null,ctx);return{id:l.id,ver:r.ver,k:r.linea,nif:l.nif,o:l.o,cpv:(l.cpv||[])[0]||null,imp:l.imp||null}}).filter(x=>x.ver!=='gris')));
