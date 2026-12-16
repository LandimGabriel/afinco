// Roda com: node --test testes/*.mjs
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const P=vm.runInNewContext(fs.readFileSync(new URL('../app/plano.js',import.meta.url),'utf8')+';({gerar,remanejar,reserva,mais,de})',{Date});
let sem=7;const r=k=>(sem=(sem*16807)%2147483647)%k;
test('remanejar nunca junta aulas, perde aula, volta no tempo nem troca a ordem da matéria',()=>{let n=0;
 for(let t=0;t<3000;t++){const ids=[...Array(24)].map((_,i)=>'a'+i),mat=Object.fromEntries(ids.map(i=>[i,'M'+r(5)])),dias=[0,1,2,3,4,5,6].filter(()=>r(10)<7);if(!dias.length)continue;
  const m=P.gerar(ids,P.mais('2026-12-16',r(7)),dias);let pend=[...ids];
  for(let k=0;k<12&&pend.length;k++){pend.sort((a,b)=>m[a]<m[b]?-1:1);const a=pend[0],hoje=m[a];
   if(r(100)<45){const x=P.remanejar(Object.fromEntries(pend.map(i=>[i,m[i]])),mat,a,hoje,dias);Object.assign(m,x.mapa);assert.ok(m[a]>hoje)}else pend=pend.slice(1);
   const ds=pend.map(i=>m[i]);assert.equal(new Set(ds).size,ds.length);assert.ok(ds.every(d=>d&&dias.includes(P.de(d).getDay())));
   for(const M of new Set(pend.map(i=>mat[i]))){const l=pend.filter(i=>mat[i]===M).sort((x,y)=>+x.slice(1)-+y.slice(1)).map(i=>m[i]);assert.ok(l.every((d,i)=>!i||l[i-1]<d))}n++}}
 assert.ok(n>20000)});
test('o último dia de estudo fica livre com 3 dias ou mais',()=>{assert.ok(P.reserva('2026-12-19',[1,2,3,4,5,6]));assert.ok(!P.reserva('2026-12-18',[1,2,3,4,5,6]));assert.ok(P.reserva('2026-12-20',[0,1,3]));assert.ok(!P.reserva('2026-12-18',[3,5]))});
