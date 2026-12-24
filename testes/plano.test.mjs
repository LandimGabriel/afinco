// Roda com: node --test testes/*.mjs
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const P=vm.runInNewContext(fs.readFileSync(new URL('../app/plano.js',import.meta.url),'utf8')+';({config,temposDe,encaixa,distribui,remaneja,reserva,cabeDia,mais,de,entre,primeira,proximo,pendentes,fila,escolhe,ultimaFeita,ESCADA_C})',{Date});
const J=x=>JSON.parse(JSON.stringify(x));
let sem=7;const r=k=>(sem=(sem*16807)%2147483647)%k;
const HOJE='2026-12-16'; // quarta
const usoDe=ps=>{const u={};for(const p of Object.values(ps))for(const x of p)u[x.d]=(u[x.d]||0)+x.m;return u};
const respeita=(ps,c,mins)=>{const u=usoDe(ps);for(const d in u){assert.ok(u[d]<=P.cabeDia(d,c),`${d}: ${u[d]} min em um dia de ${P.cabeDia(d,c)}`)}for(const k in ps){assert.equal(ps[k].reduce((s,x)=>s+x.m,0),mins[k],k+' perdeu tempo');assert.ok(ps[k].every((x,i)=>x.m>=20&&(!i||ps[k][i-1].d<x.d)),k+' com parte pequena ou fora de ordem')}};

test('plano antigo, com um tempo só, vira tempo igual nos dias escolhidos',()=>{
 const c=P.config({dias:[1,2,3,4,5,6],minutos:90});assert.deepEqual(J(c),{t:[0,90,90,90,90,90,90],rep:6});
 assert.deepEqual(J(P.config({dias:[1,3],minutos:60})),{t:[0,60,0,60,0,0,0],rep:null});
 assert.deepEqual(J(P.config({dias:[1],minutos:60,tempos:[0,120,60,0,30,0,0]})),{t:[0,120,60,0,30,0,0],rep:4});
 assert.equal(P.config({tempos:[0,120,60,0,30,0,0],repor:false}).rep,null)});
test('com 60 min por dia, o plano antigo e o novo dão uma aula por dia e sábado livre',()=>{
 const ids=['a','b','c','d'],mins=Object.fromEntries(ids.map(k=>[k,60]));const o=P.distribui(ids,mins,HOJE,P.config({dias:[1,2,3,4,5,6],minutos:60}));
 assert.deepEqual(ids.map(k=>J(o[k])),[[{d:'2026-12-16',m:60}],[{d:'2026-12-17',m:60}],[{d:'2026-12-18',m:60}],[{d:'2026-12-21',m:60}]])});
test('segunda 2h30, terça 1h, quarta folga: duas aulas só na segunda',()=>{
 const c=P.config({tempos:[0,150,60,0,0,0,0]}),o=P.distribui(['a','b','c','d'],{a:60,b:60,c:60,d:60},HOJE,c);
 assert.deepEqual(['a','b','c','d'].map(k=>o[k][0].d),['2026-12-21','2026-12-21','2026-12-22','2026-12-28'])});
test('dia de 2h guarda 30 min para revisão e questões: uma aula, e revisão não empurra a aula',()=>{
 const c=P.config({tempos:[0,120,120,120,120,120,0],repor:false}),o=P.distribui(['a','b'],{a:60,b:60},HOJE,c);assert.deepEqual(['a','b'].map(k=>o[k][0].d),['2026-12-16','2026-12-17']);
 assert.deepEqual(J(P.encaixa(90,HOJE,{},c,false,{[HOJE]:50})),[{d:HOJE,m:90}])});
test('aula que não cabe é dividida, com partes de 20 min ou mais',()=>{
 const c=P.config({tempos:[0,30,30,30,30,30,0],repor:false}),o=P.distribui(['a','b'],{a:60,b:60},HOJE,c);
 assert.deepEqual(J(o.a),[{d:'2026-12-16',m:30},{d:'2026-12-17',m:30}]);assert.equal(o.b[0].d,'2026-12-18');
 assert.deepEqual(J(P.encaixa(60,HOJE,{},P.config({tempos:[0,45,45,45,45,45,0],repor:false}),false)),[{d:'2026-12-16',m:40},{d:'2026-12-17',m:20}])});
test('muita revisão no dia tira tempo da aula, mas nunca mais que a metade',()=>{
 const c=P.config({tempos:[0,60,60,60,60,60,0],repor:false}),p=P.encaixa(60,HOJE,{},c,false,{[HOJE]:200});
 assert.ok(p[0].d===HOJE&&p[0].m<60&&p[0].m>=30);assert.deepEqual(J(P.encaixa(60,HOJE,{},c,false,{[HOJE]:16})),[{d:HOJE,m:60}])});
test('aula perdida vai para o dia de repor e o resto não muda',()=>{
 const c=P.config({dias:[1,2,3,4,5,6],minutos:60}),ids=['a','b','c','d'],mins=Object.fromEntries(ids.map(k=>[k,60])),o=P.distribui(ids,mins,HOJE,c);
 const x=P.remaneja({partes:o,mins,mat:{a:'M',b:'B',c:'P',d:'Q'},ordem:{a:0,b:1,c:2,d:3},ids:['a'],hoje:HOJE,c});assert.deepEqual(J(x.mudou),['a']);assert.equal(x.partes.a[0].d,'2026-12-19')});
test('sem dia de repor, as aulas seguintes andam',()=>{
 const c=P.config({tempos:[0,60,60,60,60,60,0],repor:false}),ids=['a','b','c'],mins={a:60,b:60,c:60},o=P.distribui(ids,mins,HOJE,c),x=P.remaneja({partes:o,mins,mat:{a:'M',b:'B',c:'P'},ordem:{a:0,b:1,c:2},ids:['a'],hoje:HOJE,c});
 assert.deepEqual(ids.map(k=>x.partes[k][0].d),['2026-12-17','2026-12-18','2026-12-21'])});
test('remanejar em milhares de planos: cabe no dia, não perde, não repete, não volta no tempo, mantém a ordem da matéria',()=>{let n=0;
 for(let t=0;t<1500;t++){const ids=[...Array(18)].map((_,i)=>'a'+i),mat=Object.fromEntries(ids.map(i=>[i,'M'+r(5)])),ordem=Object.fromEntries(ids.map((k,i)=>[k,i])),iguais=r(2),mins=Object.fromEntries(ids.map(k=>[k,iguais?60:[45,60,90][r(3)]]));
  const tempos=[0,1,2,3,4,5,6].map(()=>[0,30,45,60,60,90,120,180][r(8)]);if(!tempos.some(Boolean))continue;const c=P.config({tempos,repor:r(4)>0}),ini=P.mais(HOJE,r(7)),ps=J(P.distribui(ids,mins,ini,c));assert.equal(Object.keys(ps).length,18);respeita(ps,c,mins);
  for(const p of Object.values(ps))for(const x of p)assert.ok(!P.reserva(x.d,c),'aula nova no dia de repor');
  let cur=ps;for(let k=0;k<8&&Object.keys(cur).length;k++){const hoje=Object.values(cur).map(p=>p[0].d).sort()[0],a=Object.keys(cur).filter(x=>cur[x][0].d===hoje);
   if(r(100)<55){const x=P.remaneja({partes:cur,mins,mat,ordem,ids:a,hoje,c});const q=J(x.partes);assert.deepEqual(Object.keys(q).sort(),Object.keys(cur).sort());assert.ok(a.every(y=>q[y][0].d>hoje));respeita(q,c,mins);cur=q}else a.forEach(y=>delete cur[y])
   for(const M of new Set(Object.keys(cur).map(i=>mat[i]))){const l=Object.keys(cur).filter(i=>mat[i]===M).sort((x,y)=>ordem[x]-ordem[y]);assert.ok(l.every((i,j)=>!j||cur[l[j-1]][0].d<=cur[i][0].d),'ordem da matéria')}n++}}
 assert.ok(n>5000)});

test('revisão em 1, 3, 7, 15, 30 dias, ajustada pelo desempenho',()=>{
 let d=P.primeira(.9,2);const l=[d];for(let i=0;i<6;i++)l.push(d=P.proximo(d,.9,2));assert.deepEqual(l,[1,3,7,15,30,60,120]);
 assert.equal(P.proximo(15,.5,1),1);assert.equal(P.proximo(15,.7,2),15);assert.equal(P.proximo(30,1,3),7);assert.equal(P.proximo(1,1,3),3);assert.equal(P.proximo(7,1,1),30);assert.equal(P.proximo(1,.7,2),3);assert.equal(P.proximo(9,1,2),15);
 for(let a=1;a<150;a++)for(const n of [0,.5,.7,.8,1]){const [f,m,d]=[1,2,3].map(x=>P.proximo(a,n,x));assert.ok(d<=m&&m<=f,`${a} ${n}`);assert.ok(f>=1&&f<=120)}
 for(const d of [1,2,3])assert.ok(P.proximo(10,.5,d)<=P.proximo(10,.7,d)&&P.proximo(10,.7,d)<=P.proximo(10,1,d))});
test('primeira revisão: no dia seguinte, ou em 3 dias se foi fácil',()=>{assert.equal(P.primeira(.4,1),1);assert.equal(P.primeira(1,3),1);assert.equal(P.primeira(1,2),1);assert.equal(P.primeira(1,1),3);assert.equal(P.primeira(null,1),3);assert.equal(P.primeira(.7,1),1)});
test('progresso antigo com quatro datas vira uma revisão por assunto, sem perder o que foi feito',()=>{
 const rev=['2026-12-17','2026-12-23','2027-01-01','2027-01-20'].map(d=>({aula_ids:['a'],data:d,feita_em:null}));assert.deepEqual(J(P.pendentes(rev)).map(x=>x.data),['2026-12-17']);
 rev[0].feita_em='2026-12-17';assert.deepEqual(J(P.pendentes(rev)).map(x=>x.data),['2026-12-23'])});
test('fila do dia: vencidas primeiro, erros na frente, sem repetir assunto e sem perder nenhuma',()=>{
 const h='2026-12-20',p=(a,d)=>({aula_id:a,data:d,feita_em:null}),f=(a,d,ac,dif)=>({aula_id:a,data:d,feita_em:d,acertos:ac,total:4,dificuldade:dif});
 const x=P.fila([p('hoje',h),p('velha','2026-12-10'),p('velha','2026-12-15'),p('errou','2026-12-18'),f('errou','2026-12-17',1,2),p('hojeerro',h),f('hojeerro','2026-12-18',4,3),p('futura','2026-12-25')],h);
 assert.deepEqual(J(x.map(r=>r.aula_id)),['errou','velha','hojeerro','hoje']);assert.equal(x[1].atraso,10)});
test('revisão curta escolhe as erradas primeiro',()=>{assert.deepEqual(J(P.escolhe(6,{0:{certa:true,em:'2'},1:{certa:false,em:'2'},2:{certa:true,em:'1'},3:{certa:true,em:'3'},4:{certa:false,em:'1'}})),[1,2,4,5]);assert.equal(P.escolhe(3,{}).length,3)});
test('Concursos: revisão em 1, 7, 16 e 35 dias; errou volta amanhã; difícil em até 7',()=>{const C=P.ESCADA_C;
 assert.equal(P.primeira(1,1,C),1);assert.equal(P.primeira(null,2,C),1);
 assert.equal(P.proximo(1,1,2,C),7);assert.equal(P.proximo(7,1,2,C),16);assert.equal(P.proximo(16,.9,2,C),35);assert.equal(P.proximo(35,1,2,C),70);
 assert.equal(P.proximo(16,.4,2,C),1);assert.equal(P.proximo(35,1,3,C),7);assert.equal(P.proximo(7,.7,2,C),7);assert.equal(P.proximo(1,1,1,C),16);
 assert.equal(P.proximo(1,1,2),3)});

test('feriados: fixos, do DF e os que dependem da Páscoa',()=>{
 const A=fs.readFileSync(new URL('../app/app.js',import.meta.url),'utf8'),F=vm.runInNewContext(fs.readFileSync(new URL('../app/plano.js',import.meta.url),'utf8')+A.slice(A.indexOf('/* Feriados'),A.indexOf('/* fim feriados */'))+';feriado',{Date});
 assert.equal(F('2026-12-25'),'Natal');assert.equal(F('2027-01-01'),'Confraternização Universal');
 assert.equal(F('2027-03-26'),'Sexta-feira Santa');assert.match(F('2027-02-09'),/Carnaval/);assert.match(F('2027-05-27'),/Corpus Christi/);
 assert.match(F('2027-11-30'),/Evangélico/);assert.equal(F('2027-06-06'),'');assert.equal(F('2026-04-03'),'Sexta-feira Santa');
});
