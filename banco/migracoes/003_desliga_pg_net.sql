-- PENDENTE: espera a confirmação do dono. Não roda sozinha no push.
-- Desliga a extensão pg_net, ligada só para testar o site de dentro do banco. O app não usa.
-- Sai junto o que é da própria extensão: o esquema "net", com a fila e o registro dos pedidos de teste.
-- Não mexe em contas, planos, progresso, revisões nem respostas.
drop extension if exists pg_net;
