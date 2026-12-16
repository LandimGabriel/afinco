import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (status: number, corpo: unknown) => new Response(JSON.stringify(corpo), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json(405, { erro: 'Método não aceito.' });
  let d: { nome?: unknown; email?: unknown; senha?: unknown };
  try { d = await req.json(); } catch { return json(400, { erro: 'Dados inválidos.' }); }
  const nome = String(d.nome ?? '').trim().slice(0, 60), email = String(d.email ?? '').trim().toLowerCase(), senha = String(d.senha ?? '');
  if (!nome) return json(400, { erro: 'Digite o seu nome.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return json(400, { erro: 'Digite um e-mail válido.' });
  if (senha.length < 8 || senha.length > 72) return json(400, { erro: 'A senha precisa ter de 8 a 72 caracteres.' });

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  // Freio simples contra cadastro em massa, já que o e-mail não é confirmado
  const umaHora = new Date(Date.now() - 3600e3).toISOString();
  const { count, error: eCont } = await admin.from('perfis').select('id', { count: 'exact', head: true }).gt('criado_em', umaHora);
  if (eCont) return json(500, { erro: 'O cadastro falhou. Tente de novo em instantes.' });
  if ((count ?? 0) >= 20) return json(429, { erro: 'Muitos cadastros agora. Tente de novo em uma hora.' });

  const { data, error } = await admin.auth.admin.createUser({ email, password: senha, email_confirm: true, user_metadata: { nome } });
  if (error) {
    const existe = error.code === 'email_exists' || /already/i.test(error.message);
    if (existe) return json(409, { erro: 'Este e-mail já tem conta. Entre com a sua senha.' });
    if (error.code === 'weak_password') return json(400, { erro: 'Essa senha é fácil de adivinhar. Escolha outra.' });
    console.error(error.code, error.message);
    return json(500, { erro: 'O cadastro falhou. Tente de novo em instantes.' });
  }
  const { error: ePerfil } = await admin.from('perfis').insert({ id: data.user.id, nome });
  if (ePerfil) { await admin.auth.admin.deleteUser(data.user.id); console.error(ePerfil.message); return json(500, { erro: 'O cadastro falhou. Tente de novo em instantes.' }); }
  return json(200, { ok: true });
});
