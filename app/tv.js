'use strict';
/* Modo TV: tela grande, para ver de longe e andar com as setas do teclado ou do controle.
   Preferência só deste aparelho: "sim", "nao" ou nada (automático: televisão ou tela de 1800 px ou mais) */
const TV=(()=>{
 const raiz=document.documentElement,ehTV=/SMART-?TV|SmartTV|Tizen|Web0S|webOS|BRAVIA|GoogleTV|Android TV|\bAFT\w|CrKey|HbbTV|Roku/i.test(navigator.userAgent);
 let memoria=null;
 const pref=()=>{try{return localStorage.getItem('afinco.tv')}catch{return memoria}};
 const guarda=v=>{memoria=v;try{v?localStorage.setItem('afinco.tv',v):localStorage.removeItem('afinco.tv')}catch{}};
 /* Tela estreita nunca entra no modo TV: no celular a tela normal é melhor */
 const ligado=()=>innerWidth>=760&&(pref()?pref()==='sim':ehTV||(innerWidth>=1800&&innerHeight>=700));
 const aplica=()=>{const on=ligado();raiz.classList.toggle('tv',on);document.querySelectorAll('[data-tv=troca]').forEach(b=>b.setAttribute('aria-pressed',on));document.querySelectorAll('[data-tv=sim],[data-tv=nao],[data-tv=auto]').forEach(b=>b.setAttribute('aria-pressed',(pref()||'auto')===b.dataset.tv));
  const c=!!document.fullscreenElement;document.querySelectorAll('[data-cheia]').forEach(b=>{b.textContent=c?'Sair da tela cheia':'Tela cheia';b.hidden=!document.fullscreenEnabled})};
 const cheia=el=>document.fullscreenElement?document.exitFullscreen():el.requestFullscreen?.({navigationUI:'hide'});

 /* Palco: vídeo ou PDF ocupando a tela toda, sem sair do Afinco */
 let palco=null,volta=null;
 const fecha=deVolta=>{if(!palco)return;if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});palco.remove();palco=null;document.getElementById('raiz').inert=false;if(!deVolta&&history.state?.palco)history.back();volta?.focus()};
 const abre=(url,titulo,link)=>{volta=document.activeElement;palco=document.createElement('div');palco.className='palco';palco.setAttribute('role','dialog');palco.setAttribute('aria-modal','true');palco.setAttribute('aria-label',titulo);
  palco.innerHTML='<div class="pbarra"><b></b><button type="button" class="sec" data-cheia>Tela cheia</button><a class="bt sec" target="_blank" rel="noopener">Abrir em outra aba</a><button type="button" data-fecha>Fechar</button></div><iframe allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>';
  palco.querySelector('b').textContent=titulo;palco.querySelector('a').href=link;const f=palco.querySelector('iframe');f.title=titulo;f.src=url;document.body.append(palco);document.getElementById('raiz').inert=true;history.pushState({palco:1},'');
  const p=palco.requestFullscreen?.({navigationUI:'hide'});p?.catch?.(()=>{});palco.querySelector('[data-fecha]').focus();aplica()};
 addEventListener('popstate',()=>fecha(true));

 /* Setas: em pé, anda entre botões da mesma área e, sem botão por perto, rola o texto. De lado, troca de área */
 const FOCO='a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),summary',AREAS='nav.menu,.indice,.topo,.passa,.pbarra,dialog,#corpo';
 const area=e=>e.closest(AREAS);
 const anda=dir=>{const em=dir==='ArrowUp'||dir==='ArrowDown',s=dir==='ArrowUp'||dir==='ArrowLeft'?-1:1,at=document.activeElement,solto=!at||at===document.body,dono=palco||document.querySelector('dialog[open]')||document;
  const vis=[...dono.querySelectorAll(FOCO)].filter(e=>{if(e===at||e.closest('[inert],[hidden]'))return false;const r=e.getBoundingClientRect();return r.width>1&&r.height>1&&r.bottom>0&&r.top<innerHeight&&getComputedStyle(e).visibility!=='hidden'});
  const corpo=document.getElementById('corpo')||document.body,za=solto?corpo:area(at)||corpo;let R=at.getBoundingClientRect();const fora=solto||R.bottom<=0||R.top>=innerHeight;
  if(fora)R=em?{left:0,right:innerWidth,top:s>0?0:innerHeight,bottom:s>0?0:innerHeight}:{left:innerWidth/2,right:innerWidth/2,top:0,bottom:innerHeight};
  const nota=e=>{const r=e.getBoundingClientRect(),p=em?(s>0?r.top-R.bottom:R.top-r.bottom):(s>0?r.left-R.right:R.left-r.right),q=em?Math.max(0,r.left-R.right,R.left-r.right):Math.max(0,r.top-R.bottom,R.top-r.bottom);return p<-4?null:Math.max(0,p)+q*2};
  const melhor=l=>{let m=null,n=1/0;for(const e of l){const k=nota(e);if(k!==null&&k<n){m=e;n=k}}return m};
  const mesma=vis.filter(e=>(area(e)||corpo)===za);let alvo=melhor(mesma);
  if(em&&za===corpo&&dono===document){if(!alvo){const y=scrollY;scrollBy({top:s*innerHeight*.6,behavior:'instant'});if(Math.abs(scrollY-y)>2)return true;alvo=melhor(vis)}}
  else if(!alvo&&!em)alvo=melhor(vis);
  if(!alvo)return false;alvo.focus({preventScroll:true});const r=alvo.getBoundingClientRect();if(r.top<innerHeight*.12||r.bottom>innerHeight*.85)alvo.scrollIntoView({block:'center',behavior:'instant'});return true};
 addEventListener('keydown',e=>{if(palco&&e.key==='Escape'&&!document.fullscreenElement){e.preventDefault();return fecha()}
  if(!raiz.classList.contains('tv')||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||!/^Arrow(Up|Down|Left|Right)$/.test(e.key))return;const t=e.target,em=/Up|Down/.test(e.key);
  if(t.matches?.('select')&&em||t.matches?.('input:not([type=checkbox])')&&!em)return;if(anda(e.key))e.preventDefault()});

 addEventListener('click',e=>{const b=e.target.closest?.('[data-tv],[data-cheia],[data-fecha],[data-palco]');if(!b)return;const d=b.dataset;
  if(d.tv){guarda(d.tv==='troca'?(ligado()?'nao':'sim'):d.tv==='auto'?null:d.tv);return aplica()}
  if('cheia'in d)return cheia(palco||raiz)?.catch?.(()=>{});
  if('fecha'in d)return fecha();
  if(d.palco==='yt')return abre(`https://www.youtube-nocookie.com/embed/${d.id}?autoplay=1&rel=0&hl=pt-BR`,d.titulo,`https://www.youtube.com/watch?v=${d.id}`);
  /* Navegador de algumas TVs e do Android não mostra PDF dentro da página: nesse caso, abre como sempre */
  if(d.palco==='pdf'){if(navigator.pdfViewerEnabled===false)return void open(d.url,'_blank','noopener');abre(d.url+'#view=FitH',d.titulo,d.url)}});
 addEventListener('fullscreenchange',aplica);addEventListener('resize',aplica);aplica();
 return{aplica,ligado,ehTV}})();
