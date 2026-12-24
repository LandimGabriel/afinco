/* O que o aviso diz e quando ele vence. Sem rede nem banco, para dar para testar.
   plano.js é cópia exata de app/plano.js mais a linha de export (um teste confere): o aviso precisa dizer o mesmo que a tela */
import {config,mais,remaneja,distribui,pendentes} from './plano.js';
export const local=(fuso,agora=new Date())=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:fuso,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(agora).map(x=>[x.type,x.value]));return{dia:`${p.year}-${p.month}-${p.day}`,min:+p.hour*60+ +p.minute}};
export const JANELA=120;
/* Uma frase curta antes da lista do dia, para lembrar do foco. Muda conforme o dia do mês */
export const FRASES=['Bom estudo!','Foco no estudo de hoje.','Um passo por dia leva longe.','Constância vence pressa.','Celular no silencioso e vamos lá.','Hoje é dia de avançar.','Revisar é o que fixa.'];
/* Vence do horário escolhido até 2 horas depois. Passou disso, só amanhã */
export function vence(a,agora=new Date()){let l;try{l=local(a.fuso,agora)}catch{l=local('America/Sao_Paulo',agora)}const [h,m]=a.hora.split(':').map(Number),atraso=l.min-(h*60+m);return a.enviado_em!==l.dia&&a.conferido_em!==l.dia&&atraso>=0&&atraso<JANELA?l.dia:null}
const lista=l=>l.length<2?l.join(''):l.length>3?`${l.slice(0,2).join(', ')} e mais ${l.length-2}`:`${l.slice(0,-1).join(', ')} e ${l.at(-1)}`;
/* O app ajusta o plano quando é aberto. Aqui a mesma conta é feita sem gravar, para o aviso bater com o que a pessoa vai ver */
export function partesHoje({dia,plano,itens,revisoes,aulas}){const T=Object.fromEntries(aulas.map(a=>[a.id,a])),ordem=Object.fromEntries(aulas.map((a,i)=>[a.id,i])),I=Object.fromEntries(itens.filter(i=>T[i.aula_id]).map(i=>[i.aula_id,i])),custo=k=>Math.max(1,(T[k].minutos||60)-(I[k]?.feito_min||0));
 const pend=Object.keys(I).filter(k=>!I[k].feita_em),partes=Object.fromEntries(pend.map(k=>[k,I[k].partes?.length?I[k].partes:[{d:I[k].data,m:custo(k)}]]));if(!plano)return partes;
 const c=config(plano),rev={};for(const r of pendentes(revisoes.filter(r=>T[r.aula_id]&&I[r.aula_id]?.feita_em))){const d=r.data<dia?dia:r.data;rev[d]=(rev[d]||0)+(T[r.aula_id].foco?6:8)}
 const novas=aulas.filter(a=>a.pronta&&!I[a.id]).map(a=>a.id),todas=[...pend,...novas],mins=Object.fromEntries(todas.map(k=>[k,custo(k)])),atras=pend.filter(k=>partes[k][0].d<dia);let P=partes;
 if(atras.length){const r=remaneja({partes,mins,mat:Object.fromEntries(aulas.map(a=>[a.id,a.materia])),ordem,c,rev,ids:atras,hoje:mais(dia,-1)}).partes;P=Object.fromEntries(pend.map(k=>[k,r[k]?.[0].m?r[k]:partes[k]]))}
 if(novas.length&&(!pend.length||novas.some(k=>ordem[k]<Math.max(...pend.map(x=>ordem[x]))))){const ids=todas.sort((a,b)=>(I[b]?.feito_min>0)-(I[a]?.feito_min>0)||ordem[a]-ordem[b]),ini=Object.values(I).some(i=>i.feita_em===dia)?mais(dia,1):dia;P=distribui(ids,mins,ini,c,{},rev)}
 return P}
/* Uma mensagem só, com a aula e as revisões do dia. Sem aula no dia, devolve null e nada é enviado */
export function monta({dia,trilha,plano,itens,revisoes,aulas}){const T=Object.fromEntries(aulas.map(a=>[a.id,a])),pos=Object.fromEntries(aulas.map((a,i)=>[a.id,i])),P=partesHoje({dia,plano,itens,revisoes,aulas}),hoje=[];
 for(const k in P){const p=P[k].find(x=>x.d===dia);if(p)hoje.push({a:T[k],m:p.m})}
 if(!hoje.length)return null;hoje.sort((x,y)=>pos[x.a.id]-pos[y.a.id]);
 const feitas=new Set(itens.filter(i=>i.feita_em).map(i=>i.aula_id)),rv=pendentes(revisoes).filter(r=>r.data<=dia&&T[r.aula_id]&&feitas.has(r.aula_id)).map(r=>T[r.aula_id].titulo),tot=hoje.reduce((s,x)=>s+x.m,0),pm=trilha==='pmdf',tempo=tot<60?`${tot} min`:`${Math.floor(tot/60)}h${tot%60?String(tot%60).padStart(2,'0'):''}`;
 return{t:`${pm?(hoje.length>1?'Missões':'Missão'):(hoje.length>1?'Aulas':'Aula')} de hoje: ${lista(hoje.map(x=>x.a.titulo))}`,c:`${FRASES[+dia.slice(8)%FRASES.length]} ${lista([...new Set(hoje.map(x=>x.a.materia))])}, ${tempo}.${rv.length?` ${rv.length>1?`${rv.length} revisões`:'1 revisão'} para hoje: ${lista(rv)}.`:''}`,u:`/${trilha}#hoje`,i:`/icones/${trilha}-v3-192.png`}}
