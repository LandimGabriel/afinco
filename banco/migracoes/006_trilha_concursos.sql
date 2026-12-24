-- Trilha Concursos (24/12/2026). Só acrescenta: nenhuma linha é apagada nem alterada.
-- 1. Coluna nova em perfis: qual concurso e cargo a pessoa escolheu dentro da trilha Concursos. Vazia para Enem e PMDF.
alter table public.perfis add column if not exists concurso text
  check (concurso is null or concurso ~ '^[a-z0-9-]{2,40}$');
-- 2. O valor 'concursos' passa a ser aceito em perfis.trilha e planos.trilha.
--    A regra antiga aceitava só 'enem' e 'pmdf'; a nova aceita os mesmos dois e mais 'concursos'.
alter table public.perfis drop constraint if exists perfis_trilha_check;
alter table public.perfis add constraint perfis_trilha_check check (trilha = any (array['enem','pmdf','concursos']));
alter table public.planos drop constraint if exists planos_trilha_check;
alter table public.planos add constraint planos_trilha_check check (trilha = any (array['enem','pmdf','concursos']));
