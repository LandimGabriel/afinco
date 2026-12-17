/* Regras do plano: uma aula por dia; o último dia de estudo da semana fica livre para reposição */
const iso=d=>{const x=new Date(d);return new Date(x-x.getTimezoneOffset()*6e4).toISOString().slice(0,10)},de=s=>new Date(s+'T12:00'),mais=(s,n)=>iso(+de(s)+n*864e5),hojeISO=()=>iso(new Date());
const ultimoDia=dias=>Math.max(...dias.map(d=>d||7))%7,reserva=(s,dias)=>dias.length>=3&&de(s).getDay()===ultimoDia(dias);
function gerar(ids,inicio,dias){const m={};let s=inicio;for(const a of ids){while(!dias.includes(de(s).getDay())||reserva(s,dias))s=mais(s,1);m[a]=s;s=mais(s,1)}return m}
function remanejar(mapa,mat,id,hoje,dias){const m={...mapa},mudou=[],ocup=s=>Object.keys(m).find(k=>m[k]===s);let cur=id,apos=m[id]>hoje?m[id]:hoje;m[id]=null;
 if(dias.length<3){let s=apos;while(cur){do s=mais(s,1);while(!dias.includes(de(s).getDay()));const o=ocup(s);m[cur]=s;mudou.push(cur);cur=o}return{mapa:m,mudou}}
 while(cur){let b=mais(apos,1);while(!(reserva(b,dias)&&!ocup(b)))b=mais(b,1);
  const prox=Object.keys(m).filter(k=>k!==cur&&m[k]&&mat[k]===mat[cur]&&m[k]>apos&&m[k]<b).sort((x,y)=>m[x]<m[y]?-1:1)[0];
  if(prox){const s=m[prox];m[cur]=s;mudou.push(cur);m[prox]=null;cur=prox;apos=s}else{m[cur]=b;mudou.push(cur);cur=null}}
 return{mapa:m,mudou}}
