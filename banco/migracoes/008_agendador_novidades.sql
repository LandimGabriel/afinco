-- 24/12/2026. A tarefa agendada também chama a função quando há novidade da prova ainda não enviada.
-- Só muda a condição do "where"; o resto do comando é o mesmo da migração 005.
select cron.alter_job(1, command := $c$
  select net.http_post(
    url := 'https://cwuqkikxgbrgyguwqkvc.supabase.co/functions/v1/avisos',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-segredo', k.segredo),
    body := '{"acao":"varre"}'::jsonb, timeout_milliseconds := 60000)
  from public.avisos_chave k
  where exists (select 1 from public.avisos a, lateral (select timezone(a.fuso, now()) as l) t
    where a.enviado_em is distinct from t.l::date and a.conferido_em is distinct from t.l::date
      and t.l >= t.l::date + a.hora and t.l < t.l::date + a.hora + interval '2 hours')
     or exists (select 1 from public.novidades n where n.enviada_em is null) $c$);
