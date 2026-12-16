-- Aplicada em 16/12/2026, com autorização do dono para apagar as três tabelas abaixo.
-- A primeira versão do banco tinha tabelas de conteúdo. O app lê as aulas dos arquivos, e nada usa mais estas tabelas.
alter table public.plano_aulas drop constraint if exists plano_aulas_aula_id_fkey;
alter table public.revisoes drop constraint if exists revisoes_aula_id_fkey;
alter table public.respostas drop constraint if exists respostas_aula_id_fkey;
drop table if exists public.aula_pdf;
drop table if exists public.aulas;
drop table if exists public.trilha_info;
