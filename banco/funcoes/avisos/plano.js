/* Regras do calendário e das revisões. Só contas: nada aqui mexe na tela nem no banco. Testes em testes/plano.test.mjs */
const iso=d=>{const x=new Date(d);return new Date(x-x.getTimezoneOffset()*6e4).toISOString().slice(0,10)},de=s=>new Date(s+'T12:00'),mais=(s,n)=>iso(+de(s)+n*864e5),hojeISO=()=>iso(new Date()),entre=(a,b)=>Math.round((de(b)-de(a))/864e5);

/* cfg = {t: minutos de domingo a sábado, rep: dia guardado para repor ou null} */
const PARTE=25,RESTO=20,NA_AULA=20,REV_MIN=8;
const temposDe=p=>p.tempos?.length===7?p.tempos:[0,1,2,3,4,5,6].map(d=>p.dias.includes(d)?p.minutos:0);
const ultimoDia=t=>[0,6,5,4,3,2,1].find(d=>t[d]>0)??null;
const config=p=>{const t=temposDe(p);return{t,rep:p.repor!==false&&t.filter(Boolean).length>=3?ultimoDia(t):null}};
const cabeDia=(s,c)=>c.t[de(s).getDay()],reserva=(s,c)=>c.rep!==null&&de(s).getDay()===c.rep;
/* Dia de 2h ou mais guarda 30 min para revisão e questões: uma aula bem feita vale mais que duas corridas */
const GUARDA=30,guarda30=t=>t>=120?GUARDA:0,paraAula=t=>t-guarda30(t);
/* Até 20 min de revisão cabem no aquecimento da aula, mais o tempo guardado. O que passa disso, até metade do dia, sai do tempo de aula */
const sobra=(s,uso,c,rev)=>{const t=cabeDia(s,c);return paraAula(t)-(uso[s]||0)-Math.max(0,Math.min(rev[s]||0,t/2)-NA_AULA-guarda30(t))};
/* Acha lugar para uma aula. Inteira se couber; se não, divide em partes, nunca menores que 20 min, e só em dia sem outra aula */
function encaixa(min,ini,uso,c,comRepor,rev={}){const p=[];let r=min,s=ini;
 for(let n=0;n<900&&r>0;n++,s=mais(s,1)){if(!cabeDia(s,c)||(reserva(s,c)&&!comRepor))continue;const l=Math.floor(sobra(s,uso,c,rev));
  if(l>=r){p.push({d:s,m:r});r=0}else if(!uso[s]&&l>=PARTE){const m=Math.min(l,r-RESTO);if(m>=RESTO){p.push({d:s,m});r-=m}}}
 return r>0?null:p}
const soma=(uso,p,k=1)=>p.forEach(x=>uso[x.d]=(uso[x.d]||0)+k*x.m),fim=p=>p[p.length-1].d;
/* Distribui aulas na ordem, a partir de um dia. Não usa o dia de repor */
function distribui(ids,mins,ini,c,uso={},rev={}){const o={};let s=ini;for(const k of ids){const p=encaixa(mins[k],s,uso,c,false,rev);if(!p)break;o[k]=p;soma(uso,p);s=fim(p)}return o}
/* Aula perdida: vai para o próximo espaço livre em até 8 dias (o dia de repor existe para isso). Sem espaço, as seguintes andam.
   Aulas da mesma matéria continuam na ordem */
function recoloca({partes,mins,mat,ordem,id,hoje,c,rev}){const P={...partes},am=mais(hoje,1),uso={};for(const k in P)soma(uso,P[k]);P[id]=[{d:hoje,m:0}];
 const anda=()=>{const seg=Object.keys(P).filter(k=>k===id||P[k][0].d>hoje).sort((a,b)=>a===id?-1:b===id?1:P[a][0].d<P[b][0].d?-1:P[a][0].d>P[b][0].d?1:ordem[a]-ordem[b]),u={};for(const k in P)if(!seg.includes(k))soma(u,P[k]);
   /* a perdida vem primeiro, mas nunca passa na frente de uma anterior da mesma matéria */
   const lug=seg.map((k,i)=>[k,i]).filter(([k])=>mat[k]===mat[id]),ord=lug.map(([k])=>k).sort((a,b)=>ordem[a]-ordem[b]);lug.forEach(([,i],n)=>seg[i]=ord[n]);return Object.assign(P,distribui(seg,mins,am,c,u,rev))};
 const novo=encaixa(mins[id],am,uso,c,true,rev);
 if(c.rep===null||!novo||entre(hoje,fim(novo))>8)anda();
 else{P[id]=novo;const m=Object.keys(P).filter(k=>mat[k]===mat[id]&&(k===id||P[k][0].d>hoje)),lug=m.map(k=>P[k]).sort((a,b)=>a[0].d<b[0].d?-1:a[0].d>b[0].d?1:0),ord=m.sort((a,b)=>ordem[a]-ordem[b]);
  if(ord.every(k=>mins[k]===mins[id]))ord.forEach((k,i)=>P[k]=lug[i]);else if(ord.some((k,i)=>P[k]!==lug[i]))anda()}
 return P}
/* ids: tudo o que ficou para trás. Saem todas antes de recolocar, para uma não ocupar o lugar da outra */
function remaneja({partes,ids,ordem,...o}){let P={...partes};ids.forEach(k=>delete P[k]);for(const id of [...ids].sort((a,b)=>ordem[a]-ordem[b]))P=recoloca({partes:P,ordem,id,rev:{},...o});
 return{partes:P,mudou:Object.keys(P).filter(k=>JSON.stringify(P[k])!==JSON.stringify(partes[k]))}}

/* Revisão adaptativa. dif: 1 fácil, 2 médio, 3 difícil. ant: dias desde a última vez que viu o assunto */
/* Concursos usa a escada 1, 7, 16, 35: o primeiro retorno é sempre no dia seguinte */
const ERRO=.6,ESCADA=[1,3,7,15,30,60,120],ESCADA_C=[1,7,16,35,70,140],degrau=(d,E=ESCADA)=>{let i=0;while(i<E.length-1&&E[i+1]<=d)i++;return i},sobe=(i,E=ESCADA)=>E[Math.min(i,E.length-1)];
const primeira=(nota,dif,E=ESCADA)=>E===ESCADA&&dif===1&&(nota==null||nota>=.8)?3:1;
/* D+1, D+3, D+7, D+15, D+30... Foi bem sobe um degrau, fácil sobe dois, mais ou menos repete, difícil volta para no máximo 7, errou volta para amanhã */
function proximo(ant,nota,dif,E=ESCADA){const i=degrau(Math.max(1,ant),E);if(nota<ERRO)return 1;if(dif===3)return Math.min(7,sobe(Math.max(1,i),E));if(nota<.8)return sobe(Math.max(1,i),E);return sobe(i+(dif===1?2:1),E)}
/* Uma revisão pendente por assunto. Planos antigos tinham quatro datas prontas: vale a mais próxima */
const pendentes=rev=>{const v={};for(const r of rev)if(!r.feita_em&&!(v[r.aula_id]?.data<=r.data))v[r.aula_id]=r;return Object.values(v)};
const ultimaFeita=(rev,id)=>rev.filter(r=>r.aula_id===id&&r.feita_em).sort((a,b)=>a.feita_em<b.feita_em?1:a.feita_em>b.feita_em?-1:a.data<b.data?1:-1)[0];
const foiMal=r=>!!r&&(r.dificuldade===3||(r.total>0&&r.acertos/r.total<ERRO));
/* Fila do dia: primeiro o que está vencido e, entre eles, o que foi mal. Depois as de hoje, também com os erros antes */
const fila=(rev,hoje)=>pendentes(rev).filter(r=>r.data<=hoje).map(r=>({...r,atraso:entre(r.data,hoje),erro:foiMal(ultimaFeita(rev,r.aula_id))})).sort((a,b)=>(b.atraso>0)-(a.atraso>0)||b.erro-a.erro||b.atraso-a.atraso||(a.aula_id<b.aula_id?-1:1));
/* Perguntas da revisão curta: as erradas antes, depois as que faz mais tempo que não aparecem */
const escolhe=(n,ultimas,quantas=4)=>[...Array(n).keys()].sort((a,b)=>{const p=k=>{const u=ultimas[k];return !u?1:u.certa?2:0};return p(a)-p(b)||((ultimas[a]?.em||'')<(ultimas[b]?.em||'')?-1:(ultimas[a]?.em||'')>(ultimas[b]?.em||'')?1:a-b)}).slice(0,quantas).sort((a,b)=>a-b);

export{config,mais,remaneja,distribui,pendentes};
