# Afinco

Plano de estudos com aulas do zero. Três trilhas: **Enem**, **PMDF (soldado)** e **Concursos** (por enquanto: SEDF, Analista em PPGE, Apoio Administrativo, cargo 73). Site: https://afinco.pages.dev

**Este repositório é público.** Qualquer pessoa lê o código, as aulas, os gabaritos e o histórico. Nunca coloque aqui senha, chave `service_role`, senha de app, e-mail de usuário nem dado de aluno.

O que já saiu e o que falta está em [`conteudo/INDICE.md`](conteudo/INDICE.md).

## Onde fica cada coisa

| Pasta | O que tem |
|---|---|
| `conteudo/enem/indice.json` | Matérias, tópicos, situação de cada um e a ordem das aulas no plano |
| `conteudo/enem/<materia>/<topico>/` | Uma aula: `aula.json` (texto e questões), `img/` (imagens) e `aula.pdf` (impressão) |
| `conteudo/pmdf/indice.json` | Matérias, tópicos e roteiro de cada missão, banca e avisos |
| `conteudo/pmdf/<materia>/<topico>/` | Aula completa de uma missão, quando já existe |
| `app/` | O aplicativo. `plano.js` tem as regras do calendário, `avisos.js` e `sw.js` cuidam da notificação |
| `ferramentas/` | `montar.mjs` confere e monta o site. `gerar_pdf.py` gera o PDF |
| `banco/` | Estrutura do Supabase e as funções de cadastro e de avisos |
| `testes/` | Testes do calendário, da ordem das aulas e dos avisos |

O banco guarda **só** usuário, trilha, plano, progresso, respostas e os aparelhos que pediram notificação. Cada pessoa só acessa as próprias linhas.

## Como uma mudança vai ao ar

1. Mude os arquivos e rode `node --test testes/*.mjs && node ferramentas/montar.mjs`.
2. Faça o commit e o push na `main`.
3. O Cloudflare Pages roda os mesmos testes e publica sozinho. Se algo estiver errado, ele **não publica** e o site continua na versão anterior.

Configuração do projeto no Cloudflare Pages: branch `main`, comando `node --test testes/*.mjs && node ferramentas/montar.mjs`, pasta de saída `publicado`. Os cabeçalhos de segurança e cache ficam em `app/_headers`. Os endereços `/enem` e `/pmdf` vêm de `enem.html` e `pmdf.html`, sem regra extra.

Para ver antes de publicar, abra um pull request: o Cloudflare cria um endereço de teste.

## Plano e revisões

As regras ficam em `app/plano.js`, sem tela nem banco, e são cobertas por `testes/plano.test.mjs`.

**Tempo por dia.** A pessoa escolhe quanto tempo tem em cada dia da semana, de folga a 4 horas. Uma aula só entra em dia em que cabe. Dia de 2 horas ou mais guarda 30 minutos para revisão e questões. Se for maior que o dia, é dividida em partes de no mínimo 20 minutos. Duas aulas no mesmo dia, só se as duas couberem inteiras. Até 20 minutos de revisão cabem no aquecimento. O que passa disso sai do tempo de aula, até metade do dia.

**Dia para repor.** Com três dias de estudo ou mais, o último da semana pode ficar guardado para atrasos. Dá para desligar. Trocar dias ou tempo com plano em andamento mostra o antes e o depois, pede confirmação e pode ser desfeito.

**Dia perdido.** O que não foi feito vai para o próximo espaço livre em até 8 dias, contando o dia de repor. Se não houver, as aulas seguintes andam, e a ordem dentro de cada matéria é mantida. As revisões não saem da fila.

**Revisão adaptativa.** Cada assunto tem uma revisão marcada por vez. A próxima depende dos acertos e da dificuldade que a pessoa marcou:

Intervalos: 1, 3, 7, 15, 30, 60 e 120 dias.

| Como foi | Próxima revisão |
|---|---|
| Ao concluir a aula | 1 dia, ou 3 se foi fácil e com 80% ou mais |
| Menos de 60% de acerto | Amanhã |
| Difícil | Em até 7 dias |
| De 60% a 79% | Repete o intervalo |
| 80% ou mais, médio | Sobe um intervalo |
| 80% ou mais, fácil | Sobe dois intervalos |

A fila do dia mostra primeiro as vencidas e, entre elas, as que foram mal na última vez. Cada revisão tem 4 questões, com as erradas antes. Ela fica registrada com data, acertos e dificuldade.

**Planos antigos.** Plano salvo com um tempo só vira o mesmo tempo em cada dia escolhido. Das quatro datas de revisão antigas (1, 7, 16 e 35 dias), vale a mais próxima. Ao fazer essa, as outras dão lugar à regra nova.

## Ordem didática

A ordem é dado, não tela. Fica no `indice.json` de cada trilha:

| Campo | O que é |
|---|---|
| `sequencia` | Todos os tópicos da trilha, do primeiro ao último |
| `antes` | O que precisa vir antes de cada tópico |
| `fases` | As etapas do estudo, com a explicação que aparece no Plano |
| `grupo` (no tópico da PMDF) | Separa Conhecimentos Específicos em ramos: Constitucional, Administrativo, Penal... |

Critérios: pré-requisito primeiro, matérias intercaladas, peso na prova e espaço para revisar. O `montar.mjs` barra tópico fora da lista, repetido ou colocado antes do que ele exige.

**Quem já tem plano.** Quando sai uma aula que vem antes de outras ainda não feitas, o app reorganiza só o que está pendente, avisa e oferece Desfazer. O que foi concluído, as revisões e os minutos já feitos não mudam. A aula começada vem primeiro. Se a pessoa desfizer, o botão "Pôr na ordem didática" fica no Plano. Tudo usa o `id` do tópico, então não há migração de banco.

**Mudou a sequência?** Na próxima vez que a pessoa abrir o app, o plano entra na sequência nova uma vez, com aviso e Desfazer. Se ela desfizer, o app não insiste naquele aparelho.

**Matéria de apoio:** `"apoio": true` na matéria põe a etiqueta "Apoio, fora do edital de 2023" no app. Informática usa isso e fica no fim de cada fase, depois das matérias do edital de 2023.

## Modo TV

`app/tv.js` e o fim do `app/app.css`. Liga sozinho em televisão e em tela de 1800 px ou mais, ou pelo botão no topo e na Conta. A escolha fica só no aparelho. Abaixo de 760 px nunca liga.

- Todos os tamanhos saem de `--k`, o corpo do texto: 20 px em 1366, 25 px em 1920. Elemento novo com letra em `px` precisa de regra no bloco "Modo TV".
- Setas do teclado ou do controle andam pelos botões e rolam o texto. Enter abre.
- Vídeo e PDF abrem por cima, em tela cheia. Por isso o `_headers` usa `SAMEORIGIN`. Navegador que não mostra PDF dentro da página abre em outra aba.

## Publicar uma aula nova

1. Escolha o tópico em `conteudo/enem/indice.json`. Ele já tem lugar na `sequencia`. Se for começar agora, mude `estado` para `em-preparo`. O aquecimento só pode cobrar assunto que vem antes na sequência.
2. Crie a pasta `conteudo/enem/<materia>/<topico>/` e copie o `aula.json` de `matematica/mmc-e-mdc` como modelo.
3. Escreva a aula no padrão abaixo e confira as fontes (seção "Conferir antes de publicar").
4. Gere o PDF: `python3 ferramentas/gerar_pdf.py enem/<materia>/<topico>`. Olhe todas as páginas.
5. Mude `estado` para `publicada`, rode o `montar.mjs` e faça o commit: `aula: biologia, cadeia alimentar`.

A aula entra sozinha no plano de cada pessoa, na posição didática dela. Progresso antigo não muda.

### Situações de um tópico

| `estado` | No app |
|---|---|
| `planejada` | Não aparece. É o que falta |
| `em-preparo` | Aparece como "Em preparo", sem data |
| `publicada` | Aula aberta, com PDF, e entra no plano |

**Nunca mude o `id` de matéria ou tópico já publicado.** O progresso é ligado a `<materia>-<topico>`. O título pode mudar.

Uma aula pode ter mais de um vídeo: use seções com `id` `video` e `video2`. Se o canal não permite assistir fora do YouTube, ponha `"so_youtube": true` no vídeo: o botão de tela cheia some e fica só o link. Para saber, abra `https://www.youtube.com/oembed?format=json&url=` mais o link do vídeo: resposta 401 quer dizer que o canal não permite.

## Padrão de aula

Toda aula é escrita para quem está começando do zero e cabe em cerca de 60 minutos. O conferidor exige todas as partes:

| `tipo` | O que é |
|---|---|
| `aquecimento` | Perguntas curtas para responder sem consultar |
| `texto` | Explicação, quantas seções precisar. Sempre com exemplo resolvido |
| `video` | Um vídeo do tópico exato, com link direto, título e canal. Sem `busca`, não aparece o botão "Ver outros vídeos" |
| `escrita` | Perguntas para responder no papel, com a aula fechada |
| `oficial` | Uma questão oficial, com `passos` e `erradas` (por que cada outra letra não serve) |
| `treino` | Pelo menos 5 questões, oficiais ou autorais. É o que volta nas revisões |
| `resumo` | O essencial em poucas linhas |

Também são obrigatórios: `resumo`, `objetivo`, `habilidade`, `minutos`, pelo menos 3 `fontes` com link, `nota` e `conferencia`.

- Explicação escrita com palavras próprias. Não copie texto de apostila nem de site.
- Frases curtas. Um conceito por vez. Só use termo técnico depois de explicar.
- Questão criada por nós leva `"origem": {"tipo": "autoral"}` e aparece identificada no app e no PDF. Na de Certo ou Errado, o rótulo é "Treino autoral estilo Cebraspe. Não é questão oficial".
- Questão antiga sempre traz banca, concurso, ano e número. Nunca apareça como se fosse da banca atual ou do próximo edital.
- **Imagem é obrigatória:** no mínimo duas por aula, entre fotos com licença livre e desenhos próprios em SVG, onde ajudam a entender. Veja "Imagens" abaixo.
- O campo `pdf` diz o que entra em cada página: id das seções ou `capa`, `comentario`, `respostas`, `revisoes`, `fontes`, `notas:8` (linhas), `notas:auto` (linhas até o pé da página), `rascunho:60` (milímetros), `escrita:3` (linhas por pergunta) e `treino:1-4` (só as questões 1 a 4, para dividir em duas páginas).
- Fração: `<span class="fr" role="img" aria-label="1 sobre 2"><i>1</i><i>2</i></span>`.
- Desenho próprio: `<figure class="foto des">` com um SVG de `aria-label` descritivo e legenda. Use `currentColor` para funcionar no claro e no escuro. Largura de até 400 no `viewBox`. Mais largo que isso, a letra fica pequena demais no celular.

## Imagens

Use foto, mapa, esquema ou gráfico que mostre o que o texto explica. Foto só para enfeitar não entra.

1. **Busque** em repositório público. O [Wikimedia Commons](https://commons.wikimedia.org) mostra autor e licença na página de cada arquivo. Também servem Nasa, IBGE e bancos de universidades, se a licença estiver escrita.
2. **Confira a licença na página do arquivo.** Só entram domínio público, CC0, CC BY e CC BY-SA. Não use NC, ND nem imagem sem licença clara. "Achei no Google" não é fonte.
3. **Salve** em `img/` dentro da pasta da aula, com nome simples (`funil.jpg`) e até 300 KB. Cerca de 900 px de largura basta.
4. **Registre** em `imagens`, no `aula.json`:

```json
{ "arquivo": "funil.jpg", "titulo": "Nome do arquivo original.jpg", "autor": "Quem fez", "licenca": "CC BY-SA 3.0",
  "licenca_url": "https://creativecommons.org/licenses/by-sa/3.0/", "fonte": "https://commons.wikimedia.org/wiki/File:...",
  "alteracao": "Recortada e reduzida." }
```

5. **Coloque na aula**, dentro do `html` da seção:

```html
<figure class="foto p" style="--h:44mm"><img src="img/funil.jpg" alt="Descrição para quem não vê" width="444" height="715" loading="lazy"><figcaption><b>O que é.</b> O que reparar nela.<small>Imagem: autor. Licença.</small></figcaption></figure>
```

`--h` é a altura no PDF. Classes: `p` põe a legenda ao lado, `m` deixa menor no celular, `f` dá borda a fundo branco. Várias fotos juntas vão dentro de `<div class="fotos">`.

O conferidor barra imagem sem registro, sem texto alternativo, pesada ou com licença fora da lista. Os créditos aparecem na aula, no PDF e na tabela de `conteudo/INDICE.md`. Imagem CC BY-SA continua CC BY-SA depois de recortada.

## Conferir antes de publicar

Marque `true` em `conferencia` só depois de fazer de verdade.

1. **Enunciado** (`enunciado_igual_ao_original`): abra o PDF da prova no site do Inep e compare palavra por palavra, com as alternativas na mesma ordem. Não adapte nem corte. O site do Inep usa licença Creative Commons BY-ND, que pede crédito e não permite alteração.
2. **Textos de terceiros:** poema, reportagem, charge e letra de música dentro da prova têm dono, e a licença do Inep pode não cobrir. Prefira questão sem esse material, ou ponha só o link da prova.
3. **Gabarito** (`gabarito_oficial_conferido`): confira a letra no gabarito oficial do **mesmo ano, dia e cor de caderno**. O número da questão muda de uma cor para outra.
4. **Contas e resolução** (`contas_refeitas`): refaça do zero, de preferência por código. A resolução tem que chegar na letra oficial.
5. **Fontes** (`fontes_abertas`): abra cada link e veja se ele sustenta o que a aula diz. Prefira fonte oficial ou universidade.
6. **Vídeo** (`video_assistido`): dê play e veja se fala do tópico. Enquanto estiver `false`, o conferidor avisa, mas publica.

Se não conseguiu conferir algo, deixe `false` e escreva o motivo em `pendencia`.

**Material conferido por outra pessoa.** Quando a questão, o gabarito ou a fonte vem de um pacote pronto, registre em `conferencia.pacote` quem conferiu e o quê, deixe `false` no que você não abriu e preencha `pendencia`. Na questão, ponha também em `origem` o `"conferido_por"` e, se não houver link da prova, a `"fonte"` onde o gabarito foi visto: os dois aparecem no app. Com eles, `caderno` e `numero` podem faltar. Ressalva sobre a questão (alternativas escritas por nós, por exemplo) vai em `"aviso"`, que também aparece no app e no PDF. Se a questão oficial tiver dúvida, use uma autoral na seção `oficial` e explique em `conferencia.questao_oficial_pendente`: ela sai rotulada como autoral. O conferidor publica, mas lista tudo em aviso.

## Adicionar matéria ou tópico

**Enem:** em `conteudo/enem/indice.json`, acrescente em `materias`:

```json
{ "id": "espanhol", "nome": "Espanhol", "area": "Linguagens",
  "topicos": [ { "id": "leitura-em-espanhol", "titulo": "Leitura", "estado": "planejada" } ] }
```

Coloque também o tópico na `sequencia`, no lugar certo, e os pré-requisitos em `antes`.

`id` só com letras minúsculas sem acento, números e hífen. `area` precisa existir em `areas`, que define a cor.

**PMDF:** em `conteudo/pmdf/indice.json`. Cada tópico é uma missão, com plano, revisões e progresso iguais aos do Enem:

```json
{ "id": "crase", "titulo": "Crase", "estado": "roteiro",
  "foco": ["O que dominar, 3 itens ou mais"], "perguntas": ["Para responder sem olhar, 3 ou mais"],
  "link": { "texto": "Lei no Planalto", "url": "https://www.planalto.gov.br/..." } }
```

`link` é opcional e só aceita Planalto ou Sinj. O `id` não pode mudar depois de publicado.

Quando o novo edital sair: troque `edital`, as matérias e o número de questões, e confira tudo no PDF oficial. O formato da prova só é definido pelo edital, então não escreva questões em um formato fixo antes disso. O campo `edital.pendencia` registra o que falta conferir e não aparece no app.

**Aula completa na PMDF:** crie `conteudo/pmdf/<materia>/<topico>/` com `aula.json`, `img/` e `aula.pdf`, no mesmo padrão do Enem, e mude `estado` para `publicada`. Mantenha `foco` e `perguntas` no índice. O progresso de quem já fez a missão continua, porque o `id` não muda. Enquanto o estado for `roteiro`, a missão é um roteiro de estudo (aquecer, estudar, lembrar, questões).

**Questão oficial de outra banca:** prova do Cebraspe, do Instituto AOCP e de outras bancas tem direitos autorais. Não copie o enunciado. Escreva a ideia com palavras próprias, ponha `"reescrita": true` em `origem`, com o link da prova e do gabarito, e marque `reescrita_conferida` em `conferencia` depois de comparar a estrutura e a resposta com o original. O app e o PDF avisam que a questão foi reescrita.

**Lei muda.** Antes de escrever aula de Direito, abra o texto em vigor no Planalto ou no Sinj. Em 17/12/2026, o `caput` do art. 144 da Constituição já estava com redação dada pela Emenda 142/2026.

## Marca e ícone do atalho

| Onde | Arquivo em `app/icones/` |
|---|---|
| Entrada sem trilha escolhida | `marca.svg`, copiada dentro do `index.html` para não piscar |
| Topo, marca-d'água, escolha de prova e Conta do Enem | `enem-simbolo.svg`: "A" com capelo, batimento e coração |
| Os mesmos lugares na PMDF | `pmdf-escudo.svg`: escudo azul-escuro e dourado, estrela, divisas e "PMDF" pequeno |
| Atalho criado em `/enem` | `enem-v3-*.png` |
| Atalho criado em `/pmdf` | `pmdf-v3-*.png` |
| Atalho criado antes de escolher a trilha | `afinco-v3-*.png` |

Os arquivos `-recorte-512` são para o Android, que corta a borda. Ao trocar o desenho, mude o número da versão no nome do arquivo, porque celular e navegador guardam o ícone antigo.

O `montar.mjs` gera `enem.html` e `pmdf.html`, cada um com o próprio ícone e manifesto, porque o iPhone lê o ícone da página que está aberta na hora de adicionar. Atalho já criado não troca de ícone: apague e adicione de novo.

Na PMDF: grafite, azul-marinho profundo e dourado fosco. O escudo é desenho próprio, e não uma insígnia oficial. Sem viatura nem sirene, e sem a letra "A" dentro do escudo. As fontes ficam em `app/fontes/`, com a licença.

## Banco

Projeto Supabase `Afinco` (`cwuqkikxgbrgyguwqkvc`). O push **não** muda o banco. Para alterar, crie o próximo arquivo em `banco/migracoes/`, aplique no Supabase e faça o commit junto. Um projeto novo precisa da `001`, da `004`, da `005` e das funções `cadastro` e `avisos`.

A migração `003` foi cancelada: não rode, porque o aviso da aula do dia usa a `pg_net`. A `005` foi aplicada em 17/12/2026 e só acrescenta. A `004` foi aplicada em 16/12/2026 e só acrescenta colunas. A tabela `topicos_vistos` não é mais usada pelo app. A `009` foi aplicada em 24/12/2026 e só acrescenta a tabela `redacoes` (texto da redação dos simulados, um por pessoa e simulado; o aparelho guarda uma cópia).

A chave que está em `app/app.js` é a pública, feita para ficar no navegador: quem protege os dados são as regras de acesso (RLS) de cada tabela. Nunca coloque a `service_role` no repositório.

O cadastro não confirma o e-mail. Por isso alguém pode criar conta com e-mail de outra pessoa. Antes de divulgar o app, ligue a confirmação.

### Notificação da aula do dia

Um aviso por dia de estudo, no horário que a pessoa escolhe em Conta ou em Hoje. Vale por aparelho. Tudo no plano gratuito.

1. `app/avisos.js` pede a permissão, inscreve o aparelho e grava na tabela `avisos`. Cada pessoa só vê as próprias linhas.
2. A cada 5 minutos, a tarefa `aviso-da-aula-do-dia` (pg_cron) olha se algum horário venceu. Só então chama a função `avisos`, pela pg_net.
3. A função monta o texto com a aula e as revisões do dia, cifra e entrega ao serviço do navegador (Google, Apple, Mozilla ou Microsoft). Sem aula no dia, não envia.
4. `app/sw.js` mostra a notificação, mesmo com o app fechado. Ele não guarda páginas.

A conta do plano é a mesma do app: `banco/funcoes/avisos/plano.js` é cópia de `app/plano.js`, e um teste confere. Mudou `app/plano.js`? Copie e publique a função de novo. A função publicada no Supabase só importa o `index.ts` de um commit deste repositório, pelo endereço com o número do commit.

As chaves nascem dentro do banco, na tabela `avisos_chave`, que ninguém lê pelo app. Nunca copie a chave privada para cá.

Limites: o aviso sai até 5 minutos depois do horário. Se passar de 2 horas, espera o dia seguinte. O projeto gratuito do Supabase pausa depois de um tempo sem uso, e aí o aviso e o app param até alguém religar no painel. No iPhone, só funciona com o app na tela inicial e iOS 16.4 ou mais novo.

### Esqueci a senha

A pessoa pede um código na tela de entrada, recebe por e-mail, digita o código e a senha nova. As sessões abertas nos outros aparelhos caem. Se o e-mail trouxer link em vez de código, o app também aceita.

O envio depende de três ajustes no painel do Supabase, em Authentication. Eles não ficam no repositório:

1. **SMTP:** sem um serviço próprio, o Supabase só entrega para e-mails da equipe do projeto. Com Gmail: servidor `smtp.gmail.com`, porta `465`, usuário é o e-mail, senha é uma "senha de app" criada na conta Google. Nunca escreva essa senha aqui.
2. **Modelo do e-mail** "Reset password": cole `banco/emails/recuperar-senha.html`. Ele manda só o código.
3. **Site URL:** `https://afinco.pages.dev`, já configurado. Em Redirect URLs: `https://afinco.pages.dev/**`.

## Avisos

O Afinco é independente, sem vínculo com o Inep nem com a PMDF. As logos das provas servem só para identificar a trilha.


## Trilha Concursos

- Endereço `/concursos`. A pessoa escolhe o concurso e o cargo (`perfis.concurso`). A lista está em `conteudo/concursos/indice.json`; cada concurso tem a sua pasta, com `indice.json` no formato do Enem, mais `prova`, `edital` e `simulados`.
- Itens sempre de certo ou errado (`alternativas: ["Certo","Errado"]`), com a opção de deixar em branco. Nota como no edital da SEDF: acerto +1, erro −1, branco 0.
- Revisões em 1, 7, 16 e 35 dias (`ESCADA_C` em `plano.js`). Errou mais de 40%: volta no dia seguinte.
- Simulados cronometrados em `conteudo/concursos/<id>/simulados/`. As respostas ficam em `respostas`, com `aula_id` igual ao id do simulado e a linha `fim` marcando a entrega.
- Novidades da prova (adiamento, data nova): uma linha na tabela `novidades` (trilha e, se for o caso, concurso). Aparece em Hoje e sai como notificação para quem estuda aquela trilha, uma vez.
- Gerador das aulas e do PDF compacto: pasta `/home/claude/sedf` do ambiente de trabalho (não faz parte do app).
