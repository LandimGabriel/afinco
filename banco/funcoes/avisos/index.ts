import { createClient } from 'npm:@supabase/supabase-js@2';
import { envia, geraChaves } from './push.js';
import { monta, vence } from './texto.js';

// Aviso da aula do dia. Três ações: "chave" (pública, para o aparelho se inscrever), "teste" (manda um aviso para o próprio aparelho) e "varre" (só a tarefa agendada do banco chama)
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (status: number, corpo: unknown) => new Response(JSON.stringify(corpo), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const SITE = 'https://afinco.pages.dev';
// deno-lint-ignore no-explicit-any
const pega = async (q: any) => { const { data, error } = await q; if (error) throw new Error(error.message); return data; };

// O par de chaves nasce aqui, na primeira chamada, e fica só no banco. Se duas chamadas chegarem juntas, vale a primeira
async function chaves() {
  const le = () => pega(admin.from('avisos_chave').select('publica,privada,segredo').single());
  let k = await le();
  if (!k.privada) { await pega(admin.from('avisos_chave').update(await geraChaves()).is('privada', null).select('unica')); k = await le(); }
  return k;
}
const apaga = (a: { user_id: string; endpoint: string }) => pega(admin.from('avisos').delete().eq('user_id', a.user_id).eq('endpoint', a.endpoint));

async function varre(k: Awaited<ReturnType<typeof chaves>>) {
  const conta = { enviados: 0, sem_aula: 0, vencidos: 0, falhas: 0, novidades: 0 }, aulas: Record<string, unknown[]> = {};
  for (const a of await pega(admin.from('avisos').select('*').limit(1000))) {
    const dia = vence(a); if (!dia) continue;
    const linha = (campos: unknown) => admin.from('avisos').update(campos).eq('user_id', a.user_id).eq('endpoint', a.endpoint);
    try {
      const [perfil] = await pega(admin.from('perfis').select('trilha,concurso').eq('id', a.user_id));
      let msg = null;
      if (perfil?.trilha && (perfil.trilha !== 'concursos' || perfil.concurso)) {
        const t = perfil.trilha, meu = (tab: string, c: string) => pega(admin.from(tab).select(c).eq('user_id', a.user_id));
        const arq = t === 'concursos' ? `concursos/${perfil.concurso}` : t;
        if (!aulas[arq]) { const r = await fetch(`${SITE}/conteudo/${arq}.json`); if (!r.ok) throw new Error('conteúdo ' + r.status); aulas[arq] = (await r.json()).aulas; }
        const [planos, itens, revisoes] = await Promise.all([meu('planos', 'trilha,dias,minutos,tempos,repor'), meu('plano_aulas', 'aula_id,data,feita_em,partes,feito_min'), meu('revisoes', 'aula_id,data,feita_em')]);
        const plano = planos.find((p: { trilha: string }) => p.trilha === t);
        if (plano) msg = monta({ dia, trilha: t, plano, itens, revisoes, aulas: aulas[arq] });
      }
      if (!msg) { await pega(linha({ conferido_em: dia })); conta.sem_aula++; continue; }
      // Marca antes de enviar: duas varridas ao mesmo tempo nunca mandam dois avisos
      const meuTurno = await pega(linha({ enviado_em: dia }).or(`enviado_em.is.null,enviado_em.neq.${dia}`).select('endpoint'));
      if (!meuTurno.length) continue;
      let st = 0; try { st = await envia(a, JSON.stringify(msg), k); } catch (e) { console.error(String(e)); }
      if (st >= 200 && st < 300) conta.enviados++;
      else if (st === 404 || st === 410) { await apaga(a); conta.vencidos++; } // o aparelho cancelou a inscrição
      else { await pega(linha({ enviado_em: a.enviado_em })); conta.falhas++; console.error('entrega', st); }
    } catch (e) { conta.falhas++; console.error(String(e)); }
  }
  // Novidades da prova: cada uma sai uma vez só, para todos os aparelhos de quem estuda aquela trilha (e aquele concurso)
  for (const n of await pega(admin.from('novidades').select('*').is('enviada_em', null).limit(20))) {
    try {
      const minha = await pega(admin.from('novidades').update({ enviada_em: new Date().toISOString() }).eq('id', n.id).is('enviada_em', null).select('id'));
      if (!minha.length) continue;
      let q = admin.from('perfis').select('id').eq('trilha', n.trilha); if (n.concurso) q = q.eq('concurso', n.concurso);
      const ids = (await pega(q)).map((p: { id: string }) => p.id); if (!ids.length) continue;
      const corpo = JSON.stringify({ t: 'Novidade: ' + n.titulo, c: n.texto, u: `/${n.trilha}#novidades`, i: `/icones/${n.trilha}-v3-192.png`, g: 'novidade-' + n.id });
      for (const a of await pega(admin.from('avisos').select('*').in('user_id', ids))) {
        let st = 0; try { st = await envia(a, corpo, k); } catch (e) { console.error(String(e)); }
        if (st >= 200 && st < 300) conta.novidades++; else if (st === 404 || st === 410) await apaga(a); else conta.falhas++;
      }
    } catch (e) { conta.falhas++; console.error(String(e)); }
  }
  return conta;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json(405, { erro: 'Método não aceito.' });
  let d: { acao?: string; endpoint?: unknown }; try { d = await req.json(); } catch { return json(400, { erro: 'Dados inválidos.' }); }
  try {
    const k = await chaves();
    if (d.acao === 'chave') return json(200, { chave: k.publica });
    if (d.acao === 'varre') return req.headers.get('x-segredo') === k.segredo ? json(200, await varre(k)) : json(401, { erro: 'Não autorizado.' });
    if (d.acao === 'teste') {
      const { data: { user } } = await admin.auth.getUser((req.headers.get('authorization') ?? '').replace(/^Bearer /i, ''));
      if (!user) return json(401, { erro: 'Entre para continuar.' });
      const [a] = await pega(admin.from('avisos').select('user_id,endpoint,p256dh,auth').eq('user_id', user.id).eq('endpoint', String(d.endpoint ?? '')));
      if (!a) return json(404, { erro: 'O aviso não está ligado neste aparelho.' });
      const [p] = await pega(admin.from('perfis').select('trilha').eq('id', user.id)), t = p?.trilha ?? 'enem';
      const st = await envia(a, JSON.stringify({ t: 'O aviso está funcionando', c: 'É assim que a aula do dia vai chegar.', u: `/${t}#hoje`, i: `/icones/${t}-v3-192.png` }), k);
      if (st === 404 || st === 410) { await apaga(a); return json(410, { erro: 'Este aparelho cancelou o aviso. Ligue de novo.' }); }
      return st < 300 ? json(200, { ok: true }) : (console.error('entrega', st), json(502, { erro: 'O serviço de avisos não respondeu. Tente de novo em instantes.' }));
    }
    return json(400, { erro: 'Ação desconhecida.' });
  } catch (e) { console.error(String(e)); return json(500, { erro: 'Algo falhou. Tente de novo.' }); }
});
