-- Aplicada em 16/12/2026. Só acrescenta colunas: nada é apagado e os planos antigos continuam valendo.
-- tempos: minutos de domingo a sábado. Vazio = plano antigo, com "minutos" igual em todos os "dias".
alter table public.planos add column tempos int[] check (tempos is null or (cardinality(tempos) = 7 and 0 <= all(tempos) and 480 >= all(tempos)));
alter table public.planos add column repor boolean not null default true;
-- partes: [{"d":"2026-12-17","m":30}], o que falta da aula. Vazio = aula inteira em "data".
alter table public.plano_aulas add column partes jsonb check (partes is null or jsonb_typeof(partes) = 'array');
alter table public.plano_aulas add column feito_min int not null default 0 check (feito_min between 0 and 1000);
-- dificuldade percebida na revisão: 1 fácil, 2 médio, 3 difícil.
alter table public.revisoes add column dificuldade int check (dificuldade between 1 and 3);
