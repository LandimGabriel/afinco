// Corrige a redação de um treino ou simulado da trilha Concursos com o Gemini (nível gratuito da API do Google).
// A chave fica só no secret GEMINI_API_KEY do Supabase. Só quem está logado usa, com limite por dia.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const resp = (o: unknown, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { ...CORS, 'Content-Type': 'application/json' } });
const LIMITE_DIA = 8;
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

const INSTRUCAO = `Você é um corretor experiente de provas discursivas do Instituto Quadrix. Corrija com rigor e justiça, em português do Brasil, a redação de um candidato ao concurso da Secretaria de Educação do Distrito Federal (SEEDF), usando só os critérios da banca que vêm na mensagem.
Regras:
- Cada critério (CAC, OT, DLP) vai de 0 a 3 e pode ter uma casa decimal.
- CAC pesa muito: se um aspecto obrigatório (a, b ou c) não foi tratado, a nota de CAC cai bastante, mesmo que o texto seja bem escrito.
- Verifique os motivos de nota zero do edital (fuga total ao tema, texto não dissertativo, menos de 20 linhas, letra ilegível, identificação, etc.).
- Se vier uma foto da folha manuscrita: transcreva mentalmente, conte as linhas escritas, avalie a legibilidade da letra, margens, rasuras e organização visual, e liste as palavras que não conseguiu ler. Se não conseguir ler a maior parte, diga isso e não invente o texto.
- Não reescreva a redação inteira. Cite trechos curtos do texto do candidato quando apontar problemas.
- Seja direto, sem elogios genéricos.`;

const ESQUEMA = {
  type: 'OBJECT',
  properties: {
    cac: { type: 'NUMBER', description: 'Nota de 0 a 3, uma casa decimal' },
    ot: { type: 'NUMBER', description: 'Nota de 0 a 3, uma casa decimal' },
    dlp: { type: 'NUMBER', description: 'Nota de 0 a 3, uma casa decimal' },
    motivo_cac: { type: 'STRING' }, motivo_ot: { type: 'STRING' }, motivo_dlp: { type: 'STRING' },
    nota_zero: { type: 'BOOLEAN' }, motivo_nota_zero: { type: 'STRING' },
    linhas: { type: 'INTEGER', description: 'Linhas escritas, contadas na foto ou estimadas no texto' },
    aspectos: { type: 'ARRAY', items: { type: 'OBJECT', properties: { aspecto: { type: 'STRING' }, atendido: { type: 'STRING', enum: ['sim', 'parcial', 'não'] }, comentario: { type: 'STRING' } }, required: ['aspecto', 'atendido', 'comentario'] } },
    problemas: { type: 'ARRAY', items: { type: 'OBJECT', properties: { trecho: { type: 'STRING' }, problema: { type: 'STRING' }, como_corrigir: { type: 'STRING' } }, required: ['problema', 'como_corrigir'] } },
    letra: { type: 'STRING', description: 'Só com foto: legibilidade, margens, rasuras e organização visual' },
    palavras_ilegiveis: { type: 'ARRAY', items: { type: 'STRING' } },
    reescrita: { type: 'STRING', description: 'Como reescrever o parágrafo mais fraco (só o parágrafo)' },
    resumo: { type: 'STRING', description: 'Duas ou três frases com o que mais importa melhorar' },
  },
  required: ['cac', 'ot', 'dlp', 'motivo_cac', 'motivo_ot', 'motivo_dlp', 'nota_zero', 'aspectos', 'problemas', 'reescrita', 'resumo'],
};

const um = (v: unknown) => { const n = Number(v); return Number.isFinite(n) ? Math.min(3, Math.max(0, Math.round(n * 10) / 10)) : 0; };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return resp({ erro: 'Use POST.' }, 405);
  const chave = Deno.env.get('GEMINI_API_KEY');
  if (!chave) return resp({ erro: 'A correção com IA ainda não foi ligada.' }, 503);
  const auth = req.headers.get('Authorization') || '';
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
  const { data: u } = await sb.auth.getUser(auth.replace(/^Bearer\s+/i, ''));
  if (!u?.user) return resp({ erro: 'Entre na sua conta para corrigir.' }, 401);

  let b: any; try { b = await req.json(); } catch { return resp({ erro: 'Pedido inválido.' }, 400); }
  const aula = String(b.aula_id || '').slice(0, 80), texto = String(b.texto || '').trim(), foto = String(b.foto || '');
  const proposta = String(b.proposta || '').slice(0, 12000), criterios = String(b.criterios || '').slice(0, 12000), padrao = String(b.padrao || '').slice(0, 8000);
  if (!aula || !proposta) return resp({ erro: 'Falta a proposta da redação.' }, 400);
  if (!texto && !foto) return resp({ erro: 'Escreva o texto ou anexe a foto da folha.' }, 400);
  if (texto.length > 20000 || foto.length > 4_500_000) return resp({ erro: 'A redação ou a foto passou do tamanho aceito.' }, 413);

  const desde = new Date(Date.now() - 864e5).toISOString();
  const { count } = await sb.from('correcoes_ia').select('id', { count: 'exact', head: true }).gte('criado_em', desde);
  if ((count ?? 0) >= LIMITE_DIA) return resp({ erro: `Você já fez ${LIMITE_DIA} correções nas últimas 24 horas. Tente de novo amanhã.` }, 429);

  const partes: any[] = [{ text: `=== PROPOSTA ===\n${proposta}\n\n=== CRITÉRIOS DA BANCA ===\n${criterios}\n\n=== O QUE SE ESPERA (padrão de resposta) ===\n${padrao}\n\n` + (texto ? `=== REDAÇÃO DIGITADA PELO CANDIDATO ===\n${texto}\n` : '') + (foto ? `=== A FOTO ANEXADA É A FOLHA DE REDAÇÃO ESCRITA À MÃO${texto ? ' (o texto digitado acima é uma cópia; a foto vale para avaliar letra e linhas)' : ''} ===` : '') }];
  if (foto) partes.push({ inline_data: { mime_type: 'image/jpeg', data: foto.replace(/^data:image\/\w+;base64,/, '') } });
  const corpo = { system_instruction: { parts: [{ text: INSTRUCAO }] }, contents: [{ role: 'user', parts: partes }], generationConfig: { temperature: 0.2, responseMimeType: 'application/json', responseSchema: ESQUEMA } };

  // Cada modelo tem até 45 s; o pensamento da IA é limitado para a resposta sair em menos de um minuto
  let j: any = null, ultimo = 0;
  const chama = async (m: string, pensar: boolean) => {
    const gc: any = { ...corpo.generationConfig }; if (pensar) gc.thinkingConfig = { thinkingBudget: 2048 };
    const c = new AbortController(), t = setTimeout(() => c.abort(), 45000), t0 = Date.now();
    try { const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: 'POST', headers: { 'x-goog-api-key': chave, 'Content-Type': 'application/json' }, body: JSON.stringify({ ...corpo, generationConfig: gc }), signal: c.signal }); console.log('gemini', m, pensar, r.status, Date.now() - t0); return r; }
    catch (e) { console.log('gemini', m, 'sem resposta', Date.now() - t0, String(e)); return null; } finally { clearTimeout(t); }
  };
  const inicio = Date.now();
  for (const m of await modelos(chave)) {
    if (Date.now() - inicio > 70000) break;
    let r = await chama(m, true);
    if (r && r.status === 400) { console.log('gemini 400', m, (await r.text()).slice(0, 300)); r = await chama(m, false); }
    if (r && r.status === 503 && Date.now() - inicio < 70000 - 15000) { await new Promise((ok) => setTimeout(ok, 1500)); r = await chama(m, true); }
    ultimo = r ? r.status : 504;
    if (r && r.ok) { j = await r.json(); if (j.candidates?.[0]?.content?.parts?.length) break; console.log('gemini vazio', m, JSON.stringify(j).slice(0, 300)); j = null; continue; }
    if (r) { const corpoErro = (await r.text()).slice(0, 300); console.log('gemini erro', m, r.status, corpoErro); if (r.status === 404) NEGADOS.add(m); if (![404, 429, 500, 503].includes(r.status)) break; }
  }
  if (!j) return resp({ erro: ultimo === 429 ? 'O limite grátis do Google está cheio agora. Tente de novo em alguns minutos.' : 'A IA não respondeu agora. Tente de novo em instantes.' }, 502);
  const txt = j.candidates?.[0]?.content?.parts?.map((p: any) => p.text || '').join('') || '';
  let c: any; try { c = JSON.parse(txt); } catch { return resp({ erro: 'A IA respondeu num formato inesperado. Tente de novo.' }, 502); }
  c.cac = um(c.cac); c.ot = um(c.ot); c.dlp = um(c.dlp);
  c.nota = c.nota_zero ? 0 : Math.round(((c.cac * 7.5 + c.ot * 1.5 + c.dlp) / 0.75) * 100) / 100;
  const { error } = await sb.from('correcoes_ia').insert({ user_id: u.user.id, aula_id: aula, com_foto: !!foto, cac: c.cac, ot: c.ot, dlp: c.dlp, correcao: JSON.stringify(c).slice(0, 40000) });
  if (error) console.error('gravar correção', error.message);
  return resp({ correcao: c, restantes: Math.max(0, LIMITE_DIA - (count ?? 0) - 1) });
});
