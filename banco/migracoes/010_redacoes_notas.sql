-- Notas da autoavaliação da redação com uma casa decimal (0,0 a 3,0), como a banca pode dar.
-- Só acrescenta: três colunas opcionais e um valor padrão para o texto (permite salvar a nota antes do texto).
alter table public.redacoes add column if not exists cac numeric(2,1) check (cac between 0 and 3);
alter table public.redacoes add column if not exists ot numeric(2,1) check (ot between 0 and 3);
alter table public.redacoes add column if not exists dlp numeric(2,1) check (dlp between 0 and 3);
alter table public.redacoes alter column texto set default '';
