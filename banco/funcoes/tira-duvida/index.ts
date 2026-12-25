// Lia, a tira-dúvidas do Afinco: responde com base nos trechos das aulas que o app envia, usando o Gemini.
// A chave fica só no secret GEMINI_API_KEY. Só quem está logado usa; limite de 40 perguntas por dia por pessoa.
// A conversa não é gravada: o banco guarda só a contagem do dia.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const resp = (o: unknown, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { ...CORS, 'Content-Type': 'application/json' } });
const LIMITE = 40;
// Modelos: lista os modelos "flash" que esta chave pode usar (cache por 1 h); os que voltam 404 saem da lista
let CACHE: { t: number; lista: string[] } | null = null; const NEGADOS = new Set<string>();
// gemini-flash-lite-latest respondeu rápido nos testes reais; gemini-flash-latest ficou sobrecarregado (503 e 40 s sem resposta), então vai por último
const PREF = ['gemini-flash-lite-latest', 'gemini-flash-latest'];
async function modelos(chave: string): Promise<string[]> {
  if (!CACHE || Date.now() - CACHE.t > 3600e3) {
    try {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000', { headers: { 'x-goog-api-key': chave } });
      const d = r.ok ? await r.json() : { models: [] };
      const nomes = (d.models || []).filter((m: any) => (m.supportedGenerationMethods || []).includes('generateContent')).map((m: any) => String(m.name).replace(/^models\//, ''))
        .filter((n: string) => /^gemini-.*flash/.test(n) && !/(image|tts|audio|live|embed|thinking|computer|robotics|native)/.test(n));
      const nota = (n: string) => { const v = parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || '0'); return (n === 'gemini-flash-lite-latest' ? 100 : n === 'gemini-flash-latest' ? 1 : v * 10) - (/lite/.test(n) ? 5 : 0) - (/(preview|exp)/.test(n) ? 3 : 0) - (/\d{2}-\d{4}|\d{3}$/.test(n) ? 1 : 0); };
      const lista = [...new Set([...PREF, ...nomes])].sort((a, b) => nota(b) - nota(a));
      console.log('modelos', r.status, lista.slice(0, 8).join(','));
      CACHE = { t: Date.now(), lista };
    } catch (e) { console.log('modelos falhou', String(e)); CACHE = { t: Date.now() - 3500e3, lista: [...PREF] }; }
  }
  return CACHE.lista.filter((m) => !NEGADOS.has(m)).slice(0, 6);
}

const instrucao = (trilha: string) => `Você é a Lia, tutora de estudos do app Afinco. Quem fala com você estuda para: ${trilha}.
Responda em português do Brasil, de forma clara, didática e direta, como uma boa professora particular.
Regras:
- Baseie a resposta nos TRECHOS DAS AULAS numerados que vêm na mensagem. Ao usar um trecho, cite o número entre colchetes, como [2].
- Se os trechos não cobrirem a pergunta, comece com: "Isso não está nas aulas do Afinco; respondo com conhecimento geral." e marque fora_das_aulas como true.
- Não invente número de lei, artigo, prazo, data ou dado. Se não tiver certeza, diga que não tem certeza e indique conferir no texto oficial.
- Itens de certo ou errado: escreva no estilo da banca (afirmações julgáveis, sem "assinale"), numerados, e depois uma seção "Gabarito" com Certo ou Errado e a justificativa de cada um.
- Use parágrafos curtos. Pode usar listas com "- " e negrito com **assim**. Até cerca de 250 palavras, salvo se pedirem mais.
- Só trate de estudos. Para outros assuntos, diga com gentileza que você ajuda só com os estudos.`;

const ESQUEMA = { type: 'OBJECT', properties: { resposta: { type: 'STRING' }, trechos_usados: { type: 'ARRAY', items: { type: 'INTEGER' } }, fora_das_aulas: { type: 'BOOLEAN' } }, required: ['resposta', 'trechos_usados', 'fora_das_aulas'] };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return resp({ erro: 'Use POST.' }, 405);
  const chave = Deno.env.get('GEMINI_API_KEY');
  if (!chave) return resp({ erro: 'A Lia ainda não foi ligada.' }, 503);
  const auth = req.headers.get('Authorization') || '';
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
  const { data: u } = await sb.auth.getUser(auth.replace(/^Bearer\s+/i, ''));
  if (!u?.user) return resp({ erro: 'Entre na sua conta para falar com a Lia.' }, 401);

  let b: any; try { b = await req.json(); } catch { return resp({ erro: 'Pedido inválido.' }, 400); }
  const pergunta = String(b.pergunta || '').trim().slice(0, 2000);
  if (!pergunta) return resp({ erro: 'Escreva a sua dúvida.' }, 400);
  const trilha = String(b.trilha || 'estudos').slice(0, 300);
  const aula = b.aula && typeof b.aula === 'object' ? String(b.aula.titulo || '').slice(0, 200) : '';
  const trechos = (Array.isArray(b.trechos) ? b.trechos : []).slice(0, 8).map((t: any, i: number) => `[${i + 1}] Aula "${String(t.aula || '').slice(0, 150)}", parte "${String(t.parte || '').slice(0, 120)}":\n${String(t.texto || '').slice(0, 2200)}`).join('\n\n');
  const hist = (Array.isArray(b.historico) ? b.historico : []).slice(-6).map((m: any) => ({ role: m.quem === 'lia' ? 'model' : 'user', parts: [{ text: String(m.texto || '').slice(0, 2500) }] }));

  const dia = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
  const { data: uso } = await sb.from('uso_assistente').select('perguntas').eq('dia', dia).maybeSingle();
  const feitas = uso?.perguntas ?? 0;
  if (feitas >= LIMITE) return resp({ erro: `Você já fez ${LIMITE} perguntas hoje. A Lia volta amanhã.` }, 429);

  const atual = `${aula ? `Ela está na aula "${aula}".\n\n` : ''}TRECHOS DAS AULAS:\n${trechos || '(nenhum trecho encontrado)'}\n\nPERGUNTA:\n${pergunta}`;
  const corpo = { system_instruction: { parts: [{ text: instrucao(trilha) }] }, contents: [...hist, { role: 'user', parts: [{ text: atual }] }], generationConfig: { temperature: 0.4, responseMimeType: 'application/json', responseSchema: ESQUEMA } };

  let j: any = null, ultimo = 0; const inicio = Date.now();
  const chama = async (m: string, pensar: boolean) => {
    const gc: any = { ...corpo.generationConfig }; if (pensar) gc.thinkingConfig = { thinkingBudget: 512 };
    const c = new AbortController(), t = setTimeout(() => c.abort(), 20000), t0 = Date.now();
    try { const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: 'POST', headers: { 'x-goog-api-key': chave, 'Content-Type': 'application/json' }, body: JSON.stringify({ ...corpo, generationConfig: gc }), signal: c.signal }); console.log('gemini', m, pensar, r.status, Date.now() - t0); return r; }
    catch (e) { console.log('gemini', m, 'sem resposta', Date.now() - t0, String(e)); return null; } finally { clearTimeout(t); }
  };
  for (const m of await modelos(chave)) {
    if (Date.now() - inicio > 60000) break;
    let r = await chama(m, true);
    if (r && r.status === 400) { console.log('gemini 400', m, (await r.text()).slice(0, 300)); r = await chama(m, false); }
    if (r && r.status === 503 && Date.now() - inicio < 60000 - 15000) { await new Promise((ok) => setTimeout(ok, 1500)); r = await chama(m, true); }
    ultimo = r ? r.status : 504;
    if (r && r.ok) { j = await r.json(); if (j.candidates?.[0]?.content?.parts?.length) break; console.log('gemini vazio', m, JSON.stringify(j).slice(0, 300)); j = null; continue; }
    if (r) { const corpoErro = (await r.text()).slice(0, 300); console.log('gemini erro', m, r.status, corpoErro); if (r.status === 404) NEGADOS.add(m); if (![404, 429, 500, 503].includes(r.status)) break; }
  }
  if (!j) return resp({ erro: ultimo === 429 ? 'O limite grátis do Google está cheio agora. Tente de novo em alguns minutos.' : 'A Lia não conseguiu responder agora. Tente de novo em instantes.' }, 502);
  const txt = j.candidates?.[0]?.content?.parts?.map((p: any) => p.text || '').join('') || '';
  let c: any; try { c = JSON.parse(txt); } catch { c = { resposta: txt.slice(0, 6000), trechos_usados: [], fora_das_aulas: false }; }
  if (!c.resposta) return resp({ erro: 'A Lia não conseguiu responder agora. Tente de novo.' }, 502);
  const { error } = await sb.from('uso_assistente').upsert({ user_id: u.user.id, dia, perguntas: feitas + 1 }, { onConflict: 'user_id,dia' });
  if (error) console.error('contar uso', error.message);
  return resp({ resposta: String(c.resposta).slice(0, 8000), trechos_usados: (c.trechos_usados || []).filter((n: any) => Number.isInteger(n)).slice(0, 8), fora_das_aulas: !!c.fora_das_aulas, restantes: Math.max(0, LIMITE - feitas - 1) });
});
