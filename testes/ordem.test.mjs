// Ordem didática das duas trilhas. O montar.mjs confere pré-requisitos e ordem dentro da matéria; aqui ficam as regras de ritmo
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const le=t=>JSON.parse(fs.readFileSync(new URL(`../conteudo/${t}/indice.json`,import.meta.url),'utf8')),E=le('enem'),M=le('pmdf'),P=vm.runInNewContext(fs.readFileSync(new URL('../app/plano.js',import.meta.url),'utf8')+';({config,distribui})',{Date});
const dir=k=>k.startsWith('conhecimentos-especificos/'),grupo=k=>M.materias.find(m=>m.id===k.split('/')[0]).topicos.find(t=>t.id===k.split('/')[1]).grupo,i=(x,k)=>x.sequencia.indexOf(k);
test('PMDF: dois Direitos nunca ficam seguidos nem caem no mesmo dia, com 1h, 2h, 2h30 ou 4h por dia',()=>{
 M.sequencia.forEach((k,n)=>n&&assert.ok(!(dir(k)&&dir(M.sequencia[n-1])),k));const mins=Object.fromEntries(M.sequencia.map(k=>[k,60]));
 for(const m of [60,120,150,180]){const o=P.distribui(M.sequencia,mins,'2026-12-17',P.config({tempos:[0,m,m,m,m,m,60]})),d={};for(const k of M.sequencia)for(const p of o[k])(d[p.d]??=[]).push(k);assert.equal(Object.keys(o).length,M.sequencia.length);for(const x in d)assert.ok(d[x].filter(dir).length<=1,`${m} min, ${x}: ${d[x]}`)}});
test('PMDF: duas primeiras semanas são base e Penal só vem da terceira em diante, depois de Constitucional e Administrativo',()=>{
 const base=M.sequencia.slice(0,10);assert.ok(base.filter(dir).every(k=>grupo(k)==='Direito Constitucional e Direitos Humanos'));for(const k of ['portugues/compreensao-de-textos','matematica-e-logica/logica-proposicional','matematica-e-logica/conjuntos','informatica/hardware-software-e-sistema-operacional'])assert.ok(base.includes(k),k);
 const pen=M.sequencia.findIndex(k=>dir(k)&&/Penal/.test(grupo(k)));assert.ok(pen>=10);assert.ok(M.sequencia.every((k,n)=>grupo(k)!=='Direito Constitucional e Direitos Humanos'||n<pen));assert.ok(i(M,'conhecimentos-especificos/direito-administrativo')<pen)});
test('Enem: troca de área a cada aula e uma de redação por semana a partir da segunda',()=>{
 const area=k=>E.materias.find(m=>m.id===k.split('/')[0]).area,a=E.sequencia.map(area);let iguais=0;a.forEach((x,n)=>{if(n&&x===a[n-1])iguais++});assert.equal(iguais,0);
 const r=a.flatMap((x,n)=>x==='Redação'?[Math.floor(n/5)+1]:[]);assert.deepEqual(r,[2,3,4,5,6]);for(let s=0;s<20;s++)assert.ok(new Set(a.slice(s*5,s*5+5)).size>=3,`semana ${s+1}`)});
test('Enem: aulas prontas também saem na ordem, sem duas seguidas da mesma matéria',()=>{const p=E.sequencia.filter(k=>E.materias.find(m=>m.id===k.split('/')[0]).topicos.find(t=>t.id===k.split('/')[1]).estado==='publicada');p.forEach((k,n)=>n&&assert.notEqual(k.split('/')[0],p[n-1].split('/')[0]));assert.equal(p[0],'matematica/fracoes')});
test('Enem: fases seguidas, sem buraco entre as datas',()=>{E.fases.forEach((f,n)=>{if(n){const d=new Date(E.fases[n-1].fim+'T12:00Z');d.setUTCDate(d.getUTCDate()+1);assert.equal(f.ini,d.toISOString().slice(0,10))}})});
test('PMDF: Informática é apoio e fica no fim de cada fase, depois do que estava no edital de 2023',()=>{
 const m=M.materias.find(x=>x.id==='informatica');assert.equal(m.apoio,true);assert.equal(m.questoes,0);assert.ok(/fora do edital de Soldado de 2023/.test(m.nota));
 let a=-1;for(const f of M.fases.filter(f=>f.ate)){const z=M.sequencia.indexOf(f.ate),b=M.sequencia.slice(a+1,z+1),inf=b.map(k=>k.startsWith('informatica/'));const p=inf.indexOf(true);assert.ok(p>0);assert.ok(inf.slice(p).every(Boolean),f.nome);a=z}});
test('Aulas novas respeitam o que vem antes e o que depende delas',()=>{
 const antes=(x,l)=>l.forEach((k,n)=>{assert.ok(i(x,k)>=0,k);if(n)assert.ok(i(x,l[n-1])<i(x,k),`${l[n-1]} antes de ${k}`)}),C='conhecimentos-especificos/';
 antes(M,['portugues/compreensao-de-textos','portugues/tipologia-textual','portugues/classes-de-palavras','portugues/sintaxe','portugues/concordancia','portugues/regencia','portugues/crase']);
 antes(M,[C+'direito-constitucional-e-direitos-humanos',C+'direitos-sociais-nacionalidade-e-politicos',C+'organizacao-do-estado',C+'organizacao-administrativa',C+'organizacao-dos-poderes']);
 antes(E,['historia/brasil-colonia','historia/brasil-imperio','historia/primeira-republica']);antes(E,['matematica/razao-e-proporcao','geografia/cartografia','geografia/clima-e-relevo','geografia/populacao-e-migracao']);antes(E,['matematica/razao-e-proporcao','fisica/velocidade-media','fisica/leis-de-newton','fisica/energia-trabalho-e-potencia'])});
test('PMDF: banca, edital e origem das questões estão escritos sem promessa',()=>{
 assert.ok(/Cebraspe/.test(M.edital.banca)&&/53\/2025/.test(M.edital.banca)&&/Instituto AOCP/.test(M.edital.banca));assert.ok(/Ainda não há edital novo/.test(M.edital.aviso));
 for(const m of M.materias)for(const t of m.topicos)if(t.estado==='publicada'){const a=JSON.parse(fs.readFileSync(new URL(`../conteudo/pmdf/${m.id}/${t.id}/aula.json`,import.meta.url),'utf8'));for(const s of a.secoes)for(const q of [...(s.questoes||[]),...(s.questao?[s.questao]:[])])if(q.origem.tipo==='oficial')assert.ok(q.origem.exame&&q.origem.ano&&q.origem.numero,`${t.id}: questão oficial sem banca, concurso, ano ou número`)}});
