# Para o Claude

Leia o `README.md` antes de mexer. O fluxo de aula nova está em "Publicar uma aula nova".

- Conteúdo fica só em `conteudo/`. O banco guarda só usuário, trilha, plano, progresso e respostas.
- Nunca mude o `id` de matéria ou tópico já publicado: o progresso das pessoas usa esse id.
- Aula nova entra na posição didática: confira `sequencia` e `antes` no `indice.json`.
- Só marque `true` em `conferencia` o que foi realmente conferido.
- Antes do commit: `node --test testes/*.mjs && node ferramentas/montar.mjs`.
- Um push na `main` publica o app. Mudança de banco não sobe sozinha: veja "Banco".
