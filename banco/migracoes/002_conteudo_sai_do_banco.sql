-- PENDENTE no banco atual em 16/12/2026: o Supabase pede confirmação do dono para apagar tabelas.
-- A primeira versão do banco tinha tabelas de conteúdo. Nada do app lê mais delas.
-- Até rodar isto, cada aula nova precisa de uma linha em public.aulas, por causa da ligação antiga.
alter table public.plano_aulas drop constraint if exists plano_aulas_aula_id_fkey;
alter table public.revisoes drop constraint if exists revisoes_aula_id_fkey;
alter table public.respostas drop constraint if exists respostas_aula_id_fkey;
drop table if exists public.aula_pdf;
drop table if exists public.aulas;
drop table if exists public.trilha_info;
drop extension if exists pg_net;
