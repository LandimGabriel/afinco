-- Novidades da prova (24/12/2026). Tabela nova, só acrescenta.
-- Uma linha por novidade (adiamento, data nova, retificação). Quem estuda a trilha (e o concurso) vê no app e recebe notificação.
-- Só o painel do Supabase ou a função com service_role escreve. Pessoas logadas só leem.
create table if not exists public.novidades (
  id bigint generated always as identity primary key,
  trilha text not null check (trilha = any (array['enem','pmdf','concursos'])),
  concurso text check (concurso is null or concurso ~ '^[a-z0-9-]{2,40}$'),
  titulo text not null check (char_length(titulo) between 3 and 80),
  texto text not null check (char_length(texto) between 3 and 400),
  link text check (link is null or link ~ '^https://'),
  publicada_em timestamptz not null default now(),
  enviada_em timestamptz
);
alter table public.novidades enable row level security;
grant select on public.novidades to authenticated;
grant all on public.novidades to service_role;
create policy "quem esta logado le" on public.novidades for select to authenticated using (true);
