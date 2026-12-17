# Afinco

Plano de estudos com aulas do zero. Duas trilhas: **Enem** e **PMDF (soldado)**. Site: https://afinco.netlify.app

**Este repositório é público.** Qualquer pessoa lê o código, as aulas, os gabaritos e o histórico. Nunca coloque aqui senha, chave `service_role`, senha de app, e-mail de usuário nem dado de aluno.

O que já saiu e o que falta está em [`conteudo/INDICE.md`](conteudo/INDICE.md).

## Onde fica cada coisa

| Pasta | O que tem |
|---|---|
| `conteudo/enem/indice.json` | Matérias, tópicos, situação de cada um e a ordem das aulas no plano |
| `conteudo/enem/<materia>/<topico>/` | Uma aula: `aula.json` (texto e questões), `img/` (imagens) e `aula.pdf` (impressão) |
| `conteudo/pmdf/indice.json` | Matérias, tópicos e roteiro de cada missão, banca e avisos |
| `app/` | O aplicativo. `plano.js` tem as regras do calendário |
| `ferramentas/` | `montar.mjs` confere e monta o site. `gerar_pdf.py` gera o PDF |
| `banco/` | Estrutura do Supabase e a função de cadastro |
| `testes/` | Testes das regras do calendário |

O banco guarda **só** usuário, trilha, plano, progresso e respostas. Cada pessoa só acessa as próprias linhas.

## Como uma mudança vai ao ar

1. Mude os arquivos e rode `node --test testes/*.mjs && node ferramentas/montar.mjs`.
2. Faça o commit e o push na `main`.
3. O Netlify roda os mesmos testes e publica. Se algo estiver errado, ele **não publica** e o site continua na versão anterior.

O plano grátis do Netlify tem um limite mensal de créditos, e cada publicação gasta uma parte. Junte as mudanças e faça **um push só**.

Para ver antes de publicar, abra um pull request: o Netlify cria um endereço de teste.

## Publicar uma aula nova

1. Escolha o tópico em `conteudo/enem/indice.json`. Se for começar agora, mude `estado` para `em-preparo` e coloque `materia/topico` na lista `sequencia`.
2. Crie a pasta `conteudo/enem/<materia>/<topico>/` e copie o `aula.json` de `matematica/mmc-e-mdc` como modelo.
3. Escreva a aula no padrão abaixo e confira as fontes (seção "Conferir antes de publicar").
4. Gere o PDF: `python3 ferramentas/gerar_pdf.py enem/<materia>/<topico>`. Olhe todas as páginas.
5. Mude `estado` para `publicada`, rode o `montar.mjs` e faça o commit: `aula: biologia, cadeia alimentar`.

A aula entra sozinha no plano de cada pessoa, no próximo dia livre. Progresso antigo não muda.

### Situações de um tópico

| `estado` | No app |
|---|---|
| `planejada` | Não aparece. É o que falta |
| `em-preparo` | Aparece como "Em preparo", sem data |
| `publicada` | Aula aberta, com PDF, e entra no plano |

**Nunca mude o `id` de matéria ou tópico já publicado.** O progresso é ligado a `<materia>-<topico>`. O título pode mudar.

## Padrão de aula

Toda aula é escrita para quem está começando do zero e cabe em cerca de 60 minutos. O conferidor exige todas as partes:

| `tipo` | O que é |
|---|---|
| `aquecimento` | Perguntas curtas para responder sem consultar |
| `texto` | Explicação, quantas seções precisar. Sempre com exemplo resolvido |
| `video` | Um vídeo do tópico exato, com canal e duração |
| `escrita` | Perguntas para responder no papel, com a aula fechada |
| `oficial` | Uma questão oficial, com `passos` e `erradas` (por que cada outra letra não serve) |
| `treino` | Pelo menos 5 questões, oficiais ou autorais. É o que volta nas revisões |
| `resumo` | O essencial em poucas linhas |

Também são obrigatórios: `resumo`, `objetivo`, `habilidade`, `minutos`, pelo menos 3 `fontes` com link, `nota` e `conferencia`.

- Explicação escrita com palavras próprias. Não copie texto de apostila nem de site.
- Frases curtas. Um conceito por vez. Só use termo técnico depois de explicar.
- Questão criada por nós leva `"origem": {"tipo": "autoral"}` e aparece identificada no app e no PDF.
- **Imagem é obrigatória:** no mínimo duas por aula, onde ajudam a entender. Veja "Imagens" abaixo.
- O campo `pdf` diz o que entra em cada página: id das seções ou `capa`, `comentario`, `respostas`, `revisoes`, `fontes`, `notas:8` (linhas), `rascunho:60` (milímetros), `escrita:3` (linhas por pergunta) e `treino:1-4` (só as questões 1 a 4, para dividir em duas páginas).
- Desenho: SVG dentro do `html`, com largura de até 360 no `viewBox`. Mais largo que isso, a letra fica pequena demais no celular.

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

## Adicionar matéria ou tópico

**Enem:** em `conteudo/enem/indice.json`, acrescente em `materias`:

```json
{ "id": "espanhol", "nome": "Espanhol", "area": "Linguagens",
  "topicos": [ { "id": "leitura-em-espanhol", "titulo": "Leitura", "estado": "planejada" } ] }
```

`id` só com letras minúsculas sem acento, números e hífen. `area` precisa existir em `areas`, que define a cor.

**PMDF:** em `conteudo/pmdf/indice.json`. Cada tópico é uma missão, com plano, revisões e progresso iguais aos do Enem:

```json
{ "id": "crase", "titulo": "Crase", "estado": "roteiro",
  "foco": ["O que dominar, 3 itens ou mais"], "perguntas": ["Para responder sem olhar, 3 ou mais"],
  "link": { "texto": "Lei no Planalto", "url": "https://www.planalto.gov.br/..." } }
```

`link` é opcional e só aceita Planalto ou Sinj. O `id` não pode mudar depois de publicado.

Quando o novo edital sair: troque `edital`, as matérias e o número de questões, e confira tudo no PDF oficial. O formato da prova só é definido pelo edital, então não escreva questões em um formato fixo antes disso. O campo `edital.pendencia` registra o que falta conferir e não aparece no app.

**Limite atual:** a missão é um roteiro de estudo (aquecer, estudar, lembrar, questões). Aula completa com PDF, como no Enem, ainda não existe nesta trilha.

## Marca e ícone do atalho

| Onde | Arquivo em `app/icones/` |
|---|---|
| Login e cabeçalho | `marca.svg`, copiada dentro do `index.html` para não piscar |
| Cabeçalho e missão da PMDF | `escudo.svg`, também dentro do `index.html` |
| Atalho criado em `/enem` | `enem-*.png` (medicina) |
| Atalho criado em `/pmdf` | `pmdf-*.png` (escudo em linha) |
| Atalho criado antes de escolher a trilha | `afinco-*.png` |

O `montar.mjs` gera `enem.html` e `pmdf.html`, cada um com o próprio ícone e manifesto, porque o iPhone lê o ícone da página que está aberta na hora de adicionar. Atalho já criado não troca de ícone: apague e adicione de novo.

Na PMDF: grafite, azul-marinho profundo e dourado fosco. Sem viatura, sirene, divisa ou insígnia. As fontes ficam em `app/fontes/`, com a licença.

## Selo do Netlify

No plano grátis o site mostra o selo "Powered by Netlify". O botão para desligar fica em Project configuration, General, e depende do plano. O app não esconde o selo por código, porque isso contornaria um limite do plano. Ele reserva uma faixa no rodapé (`--selo`, em `app.css`, calculada em `selo()`), então o selo não cobre menu, texto nem botão. Para ficar sem selo: plano pago do Netlify ou outra hospedagem.

## Banco

Projeto Supabase `Afinco` (`cwuqkikxgbrgyguwqkvc`). O push **não** muda o banco. Para alterar, crie o próximo arquivo em `banco/migracoes/`, aplique no Supabase e faça o commit junto. Um projeto novo precisa só da `001` e da função `cadastro`.

A migração `003` espera a confirmação do dono. A tabela `topicos_vistos` não é mais usada pelo app.

A chave que está em `app/app.js` é a pública, feita para ficar no navegador: quem protege os dados são as regras de acesso (RLS) de cada tabela. Nunca coloque a `service_role` no repositório.

O cadastro não confirma o e-mail. Por isso alguém pode criar conta com e-mail de outra pessoa. Antes de divulgar o app, ligue a confirmação.

### Esqueci a senha

A pessoa pede um código na tela de entrada, recebe por e-mail, digita o código e a senha nova. As sessões abertas nos outros aparelhos caem. Se o e-mail trouxer link em vez de código, o app também aceita.

O envio depende de três ajustes no painel do Supabase, em Authentication. Eles não ficam no repositório:

1. **SMTP:** sem um serviço próprio, o Supabase só entrega para e-mails da equipe do projeto. Com Gmail: servidor `smtp.gmail.com`, porta `465`, usuário é o e-mail, senha é uma "senha de app" criada na conta Google. Nunca escreva essa senha aqui.
2. **Modelo do e-mail** "Reset password": cole `banco/emails/recuperar-senha.html`. Ele manda só o código.
3. **Site URL:** `https://afinco.netlify.app`. Em 16/12/2026 ainda estava `http://localhost:3000`.

## Avisos

O Afinco é independente, sem vínculo com o Inep nem com a PMDF. As logos das provas servem só para identificar a trilha.
