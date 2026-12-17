-- Aviso da aula do dia (Web Push). Só acrescenta: duas tabelas, uma extensão e uma tarefa agendada. Não altera nem apaga nada do que já existe.

-- Um registro por aparelho em que a pessoa ligou o aviso
create table public.avisos (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  endpoint text not null check (endpoint ~ '^https://' and char_length(endpoint) <= 1000),
  p256dh text not null check (char_length(p256dh) between 80 and 100),
  auth text not null check (char_length(auth) between 16 and 40),
  hora time not null default '08:00',
  fuso text not null default 'America/Sao_Paulo' check (char_length(fuso) <= 60 and timezone(fuso, timestamptz '2026-01-01 00:00+00') is not null),
  conferido_em date,  -- último dia já resolvido sem envio (sem aula, ou horário já passado quando ligou)
  enviado_em date,    -- último dia em que o aviso saiu
  criado_em timestamptz not null default now(),
  primary key (user_id, endpoint));
alter table public.avisos enable row level security;
revoke all on public.avisos from anon, authenticated;
grant select, insert, update, delete on public.avisos to authenticated;
grant all on public.avisos to service_role;
create policy "so o dono" on public.avisos for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Chaves do serviço. A função "avisos" cria o par sozinha na primeira vez. Ninguém pelo app lê esta tabela: RLS ligado, sem regra e sem permissão
create table public.avisos_chave (
  unica boolean primary key default true check (unica),
  publica text, privada jsonb,
  segredo text not null default encode(extensions.gen_random_bytes(32), 'hex'));
alter table public.avisos_chave enable row level security;
revoke all on public.avisos_chave from anon, authenticated;
grant select, update on public.avisos_chave to service_role;
insert into public.avisos_chave default values;

-- A cada 5 minutos, chama a função só se houver aviso vencendo agora (do horário escolhido até 2 horas depois)
create extension if not exists pg_cron;
select cron.schedule('aviso-da-aula-do-dia', '*/5 * * * *', $$
  select net.http_post(
    url := 'https://cwuqkikxgbrgyguwqkvc.supabase.co/functions/v1/avisos',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-segredo', k.segredo),
    body := '{"acao":"varre"}'::jsonb, timeout_milliseconds := 60000)
  from public.avisos_chave k
  where exists (select 1 from public.avisos a, lateral (select timezone(a.fuso, now()) as l) t
    where a.enviado_em is distinct from t.l::date and a.conferido_em is distinct from t.l::date
      and t.l >= t.l::date + a.hora and t.l < t.l::date + a.hora + interval '2 hours') $$);
