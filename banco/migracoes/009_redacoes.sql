-- 009: texto da redação dos simulados salvo na conta (aplicada em 24/12/2026).
-- Só acrescenta: tabela nova, nada existente muda. Cada pessoa lê e grava só o próprio texto.
create table if not exists public.redacoes (
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  aula_id text not null check (char_length(aula_id) between 1 and 80),
  texto text not null check (char_length(texto) <= 20000),
  atualizado_em timestamptz not null default now(),
  primary key (user_id, aula_id)
);
alter table public.redacoes enable row level security;
create policy "proprias redacoes" on public.redacoes for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.redacoes from anon;
grant select, insert, update, delete on public.redacoes to authenticated;
