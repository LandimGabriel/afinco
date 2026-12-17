'use strict';
/* Aviso da aula do dia. O servidor manda (função "avisos" no Supabase), o sw.js mostra. Vale por aparelho. Usa $, rede, grava e outros do app.js */
const AVISO=(()=>{
 const HORA='08:00',nome=()=>tx().um==='missão'?'missão':'aula';let est=null,hora=HORA,erro='',vendo=null;
 const ehIOS=()=>iOS,tem=()=>'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window;
 const marca=()=>lembra('aviso.'+sessao.id),guardaH=()=>lembra('aviso.'+sessao.id,{on:est==='on',hora});
 const inscricao=async()=>(await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription();
 const agora=()=>new Date().toTimeString().slice(0,5),linha=s=>'endpoint=eq.'+encodeURIComponent(s.endpoint);
 const horaTx=h=>{const [a,b]=h.split(':');return `${+a}h${b==='00'?'':b}`};
 /* Antes de perguntar ao servidor já dá para saber quase tudo */
 const palpite=()=>!tem()?(ehIOS()&&!instalado()?'instalar':'sem'):Notification.permission==='denied'?'negado':marca()?.on?'on':'off';
 /* Confere com o navegador e com o banco. Se o aparelho perdeu a inscrição sozinho, refaz sem incomodar */
 async function confere(){const q=marca();if(q?.hora)hora=q.hora;est=palpite();if(est!=='on'&&est!=='off')return pinta();
  try{const s=await inscricao(),[l]=s?await le('avisos','select=hora&'+linha(s)):[];
   if(l){hora=l.hora.slice(0,5);est='on'}else if(q?.on&&Notification.permission==='granted')await inscreve();else est='off';guardaH()}catch{}pinta()}
 const de64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
 const salva=s=>{const j=s.toJSON(),l=f=>({user_id:sessao.id,endpoint:j.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth,hora,fuso:f,conferido_em:hora<=agora()?hojeISO():null}),P='America/Sao_Paulo',f=Intl.DateTimeFormat().resolvedOptions().timeZone||P;
  return grava('avisos',l(f),'user_id,endpoint').catch(e=>{if(f===P||e.st!==400)throw e;return grava('avisos',l(P),'user_id,endpoint')})};
 async function inscreve(){const [{chave},reg]=await Promise.all([rede('/functions/v1/avisos',{met:'POST',corpo:{acao:'chave'}}),navigator.serviceWorker.register('/sw.js',{scope:'/'}).then(()=>navigator.serviceWorker.ready)]);
  await (await reg.pushManager.getSubscription())?.unsubscribe();const s=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:de64(chave)});await salva(s);est='on';guardaH()}
 async function liga(){erro='';const p=await Notification.requestPermission();if(p==='denied'){est='negado';return pinta()}if(p!=='granted'){erro='Para ligar, toque em Permitir quando o aparelho perguntar.';return pinta()}
  try{await inscreve()}catch(e){erro=e instanceof Falha?e.message:'Este navegador não aceitou o aviso agora. Confira a internet e tente de novo.'}pinta()}
 async function desliga(){erro='';const s=await inscricao();if(s){await apaga('avisos',linha(s));await s.unsubscribe().catch(()=>{})}est='off';guardaH();pinta()}
 async function mudaHora(v){if(!/^\d\d:\d\d$/.test(v))return;const ant=hora;hora=v;erro='';try{const s=est==='on'&&await inscricao();if(s)await salva(s);guardaH()}catch(e){hora=ant;erro=e.message}pinta()}
 const negado=()=>`<p><b>As notificações do Afinco estão bloqueadas neste aparelho.</b> O resto do app funciona normal. Para liberar:</p><ul>${ehIOS()?'<li>Abra Ajustes, Notificações, Afinco e ligue Permitir Notificações.</li>':/Android/.test(navigator.userAgent)?'<li><b>Com o app na tela inicial:</b> segure o ícone do Afinco, toque em Informações do app, depois em Notificações, e ligue.</li><li><b>No Chrome:</b> toque no ícone ao lado do endereço, depois em Permissões e em Notificações, e escolha Permitir.</li>':'<li>Clique no ícone ao lado do endereço do site, procure Notificações e escolha Permitir.</li>'}</ul><div class="acoes"><button type="button" class="sec" data-ac="avisovolta">Já liberei</button></div>`;
 const botao=()=>`<button type="button" class="${est==='on'?'sec':''}" data-ac="aviso" aria-pressed="${est==='on'}">${est==='on'?'Desativar':'Ativar'} notificação da ${nome()} do dia</button>`;
 const campo=()=>`<label class="hora">Horário<input type="time" data-hora value="${hora}" required></label>`;
 const sit=()=>`<p role="status">${est==='on'?`<b class="feito">Ligada.</b> Chega às ${horaTx(hora)}, só nos dias com ${nome()}.`:`<b>Desligada.</b> Um aviso por dia de estudo, com a ${nome()} e as revisões juntas.`}</p>`;
 function pinta(){const c=document.querySelectorAll('[data-aviso]');if(!c.length||!sessao||!E.perfil?.trilha)return;est??=palpite();const e=erro?`<p class="erro" role="alert">${esc(erro)}</p>`:'';
  c.forEach(d=>{if(d.contains(document.activeElement)&&document.activeElement.matches('[data-hora]'))document.activeElement.blur();const conta=d.dataset.aviso==='conta';let h;
   if(!conta&&est==='sem'){d.hidden=true;return}d.hidden=false;const T=`<h2>Notificação da ${nome()} do dia</h2>`;
   if(est==='sem')h=T+'<p>Este navegador não recebe notificações. Abra o Afinco no Chrome do celular ou do computador. No iPhone, abra no Safari.</p>';
   else if(est==='instalar')h=T+`<p>No iPhone e no iPad, a notificação só funciona com o Afinco na tela inicial.</p>${conta?'<p>Siga o passo a passo em Atalho na tela inicial, nesta página. Depois abra pelo ícone novo e volte aqui. Precisa do iOS 16.4 ou mais novo.</p>':'<p><a class="txt" href="#conta">Ver como pôr na tela inicial</a></p>'}`;
   else if(est==='negado')h=T+negado();
   else h=T+sit()+`<div class="acoes">${campo()}${botao()}${conta&&est==='on'?'<button type="button" class="txt" data-ac="avisoteste">Enviar um aviso de teste</button>':''}</div>${e}`+(conta?`<ul class="miudo"><li>Chega mesmo com o Afinco fechado, até 5 minutos depois do horário. Sem internet ou com economia de bateria, pode demorar mais ou falhar. O plano continua aqui de qualquer jeito.</li><li>Em dia sem ${nome()}, ou se você já concluiu a do dia, não chega nada.</li><li>Vale só neste aparelho. ${ehIOS()?'No iPhone, precisa abrir pelo ícone da tela inicial.':'No iPhone, é preciso pôr o Afinco na tela inicial antes. No Android, é melhor fazer isso também.'} O passo a passo está em Atalho na tela inicial, nesta página.</li></ul>`:'');
   d.innerHTML=h})}
 document.addEventListener('change',e=>{if(e.target.matches?.('[data-hora]'))mudaHora(e.target.value)});
 /* Voltou das configurações do aparelho: a permissão pode ter mudado */
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&sessao&&E.perfil?.trilha&&(est==='negado')!==(palpite()==='negado'))confere()});
 return{monta(){if(!document.querySelector('[data-aviso]'))return;pinta();if(vendo!==sessao.id){vendo=sessao.id;est=null;hora=HORA;erro='';confere()}},
  async sai(){try{if(est==='on'&&tem())await desliga()}catch{}est=null;vendo=null},
  acoes:{aviso:()=>est==='on'?desliga():liga(),avisovolta:()=>confere().then(()=>{if(est==='negado')throw new Falha('Ainda está bloqueada. Confira os passos e tente de novo.',0)}),
   async avisoteste(){const s=await inscricao();if(!s)return confere();await eu('/functions/v1/avisos',{met:'POST',corpo:{acao:'teste',endpoint:s.endpoint}});avisa({message:'Aviso de teste enviado. Deve aparecer em alguns segundos.',bom:true})}}}})();
