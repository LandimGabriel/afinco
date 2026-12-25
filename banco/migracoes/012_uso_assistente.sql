-- Assistente de dúvidas (Lia): conta só quantas perguntas cada pessoa fez por dia, para o limite de 40.
-- A conversa não é guardada no banco; fica só no aparelho. Só acrescenta; nada é apagado.
create table if not exists public.uso_assistente (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  dia date not null default ((now() at time zone 'America/Sao_Paulo')::date),
  perguntas integer not null default 0 check (perguntas between 0 and 1000),
  primary key (user_id, dia)
);
alter table public.uso_assistente enable row level security;
create policy "proprio uso ler" on public.uso_assistente for select to authenticated using (user_id = (select auth.uid()));
create policy "proprio uso gravar" on public.uso_assistente for insert to authenticated with check (user_id = (select auth.uid()));
create policy "proprio uso atualizar" on public.uso_assistente for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.uso_assistente from anon;
grant select, insert, update on public.uso_assistente to authenticated;
