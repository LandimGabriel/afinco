-- Afinco: o banco guarda só usuário, trilha, plano, progresso e respostas. O conteúdo fica no repositório.
create table public.perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 60),
  trilha text check (trilha in ('enem','pmdf')),
  criado_em timestamptz not null default now());
create table public.planos (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  trilha text not null check (trilha in ('enem','pmdf')),
  dias int[] not null check (cardinality(dias) between 1 and 7 and dias <@ array[0,1,2,3,4,5,6]),
  minutos int not null check (minutos between 15 and 480),
  primary key (user_id, trilha));
create table public.plano_aulas (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  aula_id text not null constraint aula_id_valido check (aula_id ~ '^[a-z0-9-]{1,80}$'),
  data date not null, feita_em date,
  primary key (user_id, aula_id));
create table public.revisoes (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  aula_id text not null constraint aula_id_valido check (aula_id ~ '^[a-z0-9-]{1,80}$'),
  data date not null, feita_em date, acertos int, total int,
  primary key (user_id, aula_id, data));
create table public.respostas (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  aula_id text not null constraint aula_id_valido check (aula_id ~ '^[a-z0-9-]{1,80}$'),
  questao text not null check (char_length(questao) <= 20),
  escolha int not null check (escolha between 0 and 4), certa boolean not null,
  respondida_em timestamptz not null default now(),
  primary key (user_id, aula_id, questao));
create table public.topicos_vistos (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  topico text not null check (char_length(topico) <= 160),
  visto_em timestamptz not null default now(),
  primary key (user_id, topico));

-- Cada pessoa só lê e grava as próprias linhas
do $$ declare t text; begin
  foreach t in array array['perfis','planos','plano_aulas','revisoes','respostas','topicos_vistos'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('grant select, insert, update%s on public.%I to authenticated', case when t='perfis' then '' else ', delete' end, t);
    execute format('create policy "so o dono" on public.%I for all to authenticated using (%2$s = (select auth.uid())) with check (%2$s = (select auth.uid()))', t, case when t='perfis' then 'id' else 'user_id' end);
  end loop; end $$;
