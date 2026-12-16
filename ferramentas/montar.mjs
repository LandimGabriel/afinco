// Confere o conteúdo e monta a pasta publicado/. É o comando de build do Netlify.
// Uso: node ferramentas/montar.mjs            confere, atualiza conteudo/INDICE.md e monta
//      node ferramentas/montar.mjs --conferir só confere
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const R=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),C=path.join(R,'conteudo'),S=path.join(R,'publicado');
const erros=[],avisos=[],le=p=>JSON.parse(fs.readFileSync(p,'utf8')),SLUG=/^[a-z0-9]+(-[a-z0-9]+)*$/,ESTADOS=['publicada','em-preparo','planejada'],TIPOS=['aquecimento','texto','video','escrita','oficial','treino','resumo'];
const vazio=v=>typeof v!=='string'||!v.trim();
function questao(q,onde,trilha){const e=m=>erros.push(`${onde}: ${m}`);if(vazio(q.enunciado))e('sem enunciado');const n=q.alternativas?.length;if(!(n===5||(trilha==='pmdf'&&n===2)))e('número de alternativas inesperado');if(new Set(q.alternativas).size!==n)e('alternativas repetidas');
 if(!('ABCDE'.slice(0,n).includes(q.certa)&&q.certa?.length===1))e('letra certa inválida');if(vazio(q.resolucao))e('sem resolução');const o=q.origem;if(o?.tipo==='autoral')return;if(o?.tipo!=='oficial')return e('origem precisa ser "oficial" ou "autoral"');
 for(const k of ['exame','ano','caderno','numero','prova','gabarito'])if(!o[k])e(`questão oficial sem "${k}"`);for(const k of ['prova','gabarito'])if(o[k]&&!/^https:\/\//.test(o[k]))e(`"${k}" precisa ser link https`);
 if(trilha==='enem')for(const k of ['prova','gabarito'])if(o[k]&&!/^https:\/\/(download\.inep|www\.gov)\.(gov\.)?br\//.test(o[k]))e(`"${k}" precisa apontar para o Inep`)}
function aula(dir,trilha,mat,top,titulo){const onde=`${trilha}/${mat}/${top}`,e=m=>erros.push(`${onde}: ${m}`),p=path.join(dir,'aula.json');if(!fs.existsSync(p)){e('publicada, mas falta aula.json');return null}let a;try{a=le(p)}catch(x){e('aula.json com erro de escrita: '+x.message);return null}
 if(a.trilha!==trilha||a.materia!==mat||a.topico!==top)e('trilha, materia ou topico não batem com a pasta');if(a.titulo!==titulo)e('título diferente do índice');for(const k of ['resumo','objetivo','habilidade','nota'])if(vazio(a[k]))e(`falta "${k}"`);if(!(a.minutos>0))e('falta "minutos"');
 const ids=a.secoes.map(s=>s.id);if(new Set(ids).size!==ids.length)e('seções com id repetido');for(const s of a.secoes)if(!SLUG.test(s.id)||!TIPOS.includes(s.tipo)||vazio(s.titulo)||vazio(s.aba))e(`seção "${s.id}" incompleta ou de tipo desconhecido`);
 for(const t of TIPOS)if(!a.secoes.some(s=>s.tipo===t))e(`falta uma seção do tipo "${t}"`);
 for(const s of a.secoes){if(s.tipo==='oficial'){questao(s.questao,onde+' oficial',trilha);if(s.questao.origem?.tipo!=='oficial')e('a questão comentada precisa ser oficial');if(vazio(s.passos)||vazio(s.erradas))e('questão oficial sem passo a passo ou sem explicar as erradas')}if(s.tipo==='treino'){if(s.questoes.length<5)e('treino com menos de 5 questões');s.questoes.forEach((q,i)=>questao(q,`${onde} treino ${i+1}`,trilha))}if(s.tipo==='video'&&!/^https:\/\/(www\.)?youtube\.com\/watch\?v=[\w-]{11}$/.test(s.video?.url))e('link de vídeo inválido')}
 if(!(a.fontes?.length>=3)||a.fontes.some(f=>vazio(f.rotulo)||vazio(f.texto)||!/^https?:\/\//.test(f.url)))e('precisa de pelo menos 3 fontes com link');
 const c=a.conferencia||{};for(const k of ['enunciado_igual_ao_original','gabarito_oficial_conferido','contas_refeitas','fontes_abertas'])if(c[k]!==true)e(`conferência pendente: ${k}`);if(c.video_assistido!==true)avisos.push(`${onde}: vídeo ainda não assistido`);if(vazio(c.data)||vazio(c.por))e('conferência sem data ou responsável');
 const pdf=path.join(dir,'aula.pdf');if(!fs.existsSync(pdf))e('falta aula.pdf (rode ferramentas/gerar_pdf.py)');else if(fs.readFileSync(pdf).subarray(0,5).toString()!=='%PDF-')e('aula.pdf inválido');return a}
const enem=le(path.join(C,'enem/indice.json')),pmdf=le(path.join(C,'pmdf/indice.json')),lista=[],vistos=new Set(),md=['# Índice do conteúdo','','Gerado por `node ferramentas/montar.mjs`. Não edite à mão: mude o `indice.json` da trilha.',''];
const NOME={publicada:'Publicada','em-preparo':'Em preparo',planejada:'Falta'};
for(const m of enem.materias){if(!SLUG.test(m.id)||!enem.areas[m.area])erros.push(`enem/${m.id}: id ou área inválidos`);for(const t of m.topicos){const k=`${m.id}/${t.id}`,id=`${m.id}-${t.id}`;if(!SLUG.test(t.id))erros.push(`enem/${k}: id inválido`);if(vistos.has(id))erros.push(`enem/${k}: id repetido`);vistos.add(id);if(!ESTADOS.includes(t.estado))erros.push(`enem/${k}: estado inválido`);if(t.estado==='planejada')continue;if(!enem.sequencia.includes(k))erros.push(`enem/${k}: falta em "sequencia"`);
 const a=t.estado==='publicada'?aula(path.join(C,'enem',m.id,t.id),'enem',m.id,t.id,t.titulo):null;lista.push({id,k,area:m.area,materia:m.nome,titulo:t.titulo,pronta:!!a,...(a?{resumo:a.resumo,minutos:a.minutos,caminho:`/conteudo/enem/${k}`}:{})})}}
for(const k of enem.sequencia)if(!lista.some(a=>a.k===k))erros.push(`enem: "${k}" está na sequencia, mas não é aula publicada nem em preparo`);
lista.sort((a,b)=>enem.sequencia.indexOf(a.k)-enem.sequencia.indexOf(b.k));
const resumo=(ms)=>{const t=ms.flatMap(m=>m.topicos),n=e=>t.filter(x=>x.estado===e).length;return `${n('publicada')} publicadas, ${n('em-preparo')} em preparo, ${n('planejada')} faltam.`};
for(const [n,tr] of [['Enem',enem],['PMDF',pmdf]]){md.push(`## ${n}`,'',resumo(tr.materias),'');for(const m of tr.materias){md.push(`### ${m.nome}`,'','| Tópico | Situação |','|---|---|',...m.topicos.map(t=>`| ${t.titulo} | ${NOME[t.estado]} |`),'')}}
for(const m of pmdf.materias){if(!SLUG.test(m.id)||!(m.questoes>0))erros.push(`pmdf/${m.id}: id ou número de questões inválido`);for(const t of m.topicos)if(t.estado!=='planejada')erros.push(`pmdf/${m.id}/${t.titulo}: o app ainda não mostra aulas da PMDF; veja o README`)}
avisos.forEach(a=>console.log('aviso:',a));if(erros.length){console.error(`\n${erros.length} problema(s), nada foi montado:\n- `+erros.join('\n- '));process.exit(1)}
console.log(`Enem: ${resumo(enem.materias)} PMDF: ${resumo(pmdf.materias)}`);if(process.argv.includes('--conferir'))process.exit(0);
fs.writeFileSync(path.join(C,'INDICE.md'),md.join('\n'));fs.rmSync(S,{recursive:true,force:true});fs.cpSync(path.join(R,'app'),S,{recursive:true});fs.mkdirSync(path.join(S,'conteudo'),{recursive:true});
fs.writeFileSync(path.join(S,'conteudo/enem.json'),JSON.stringify({areas:enem.areas,aulas:lista.map(({k,...a})=>a)}));fs.writeFileSync(path.join(S,'conteudo/pmdf.json'),JSON.stringify(pmdf));
for(const a of lista.filter(a=>a.pronta)){const d=path.join(S,a.caminho);fs.mkdirSync(d,{recursive:true});for(const f of ['aula.json','aula.pdf'])fs.copyFileSync(path.join(C,'enem',a.k,f),path.join(d,f))}
console.log('Montado em publicado/');
