-- Correção de redação com IA (Gemini) e foto da folha escrita à mão. Só acrescenta; nada é apagado.
-- 1) Histórico das correções: cada pessoa só vê, grava e apaga as suas.
create table if not exists public.correcoes_ia (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  aula_id text not null check (char_length(aula_id) between 1 and 80),
  criado_em timestamptz not null default now(),
  com_foto boolean not null default false,
  cac numeric(2,1) check (cac between 0 and 3),
  ot numeric(2,1) check (ot between 0 and 3),
  dlp numeric(2,1) check (dlp between 0 and 3),
  correcao text check (char_length(correcao) <= 40000)
);
create index if not exists correcoes_ia_user_aula on public.correcoes_ia (user_id, aula_id, criado_em desc);
alter table public.correcoes_ia enable row level security;
create policy "proprias correcoes ler" on public.correcoes_ia for select to authenticated using (user_id = (select auth.uid()));
create policy "proprias correcoes gravar" on public.correcoes_ia for insert to authenticated with check (user_id = (select auth.uid()));
create policy "proprias correcoes apagar" on public.correcoes_ia for delete to authenticated using (user_id = (select auth.uid()));
revoke all on public.correcoes_ia from anon;
grant select, insert, delete on public.correcoes_ia to authenticated;
-- 2) Caminho da foto da folha na redação do simulado
alter table public.redacoes add column if not exists foto text check (char_length(foto) <= 200);
-- 3) Espaço privado para as fotos: pasta com o id da pessoa; JPEG até 3 MB
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('redacoes', 'redacoes', false, 3145728, array['image/jpeg']) on conflict (id) do nothing;
create policy "fotos de redacao proprias ler" on storage.objects for select to authenticated using (bucket_id = 'redacoes' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "fotos de redacao proprias enviar" on storage.objects for insert to authenticated with check (bucket_id = 'redacoes' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "fotos de redacao proprias trocar" on storage.objects for update to authenticated using (bucket_id = 'redacoes' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "fotos de redacao proprias apagar" on storage.objects for delete to authenticated using (bucket_id = 'redacoes' and (storage.foldername(name))[1] = (select auth.uid())::text);
