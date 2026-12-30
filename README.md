# GATUNO

**[Jogar as três edições e votar](https://gatuno-lua-9.ifba-5457.chatgpt.site/edicoes)**  ·  [GitHub Pages](https://onecio.github.io/gatuno/)  ·  [Estado da publicação](https://github.com/onecio/gatuno/actions/workflows/gatuno-pages.yml)

| Jogue agora | GitHub Pages | O que testar |
| --- | --- | --- |
| [1.0 · O roubo da Lua](https://gatuno-lua-9.ifba-5457.chatgpt.site/classico) | [gatuni_1.0](https://onecio.github.io/gatuno/gatuni_1.0/) | Nove quebra-cabeças solo com ecos de tempo |
| [2.0 · A liga dos telhados](https://gatuno-lua-9.ifba-5457.chatgpt.site/liga) | [gatuni_2.0](https://onecio.github.io/gatuno/gatuni_2.0/) | Desafio diário, liga semanal e convites com a marca a superar |
| [3.0 · Corrida do eclipse](https://gatuno-lua-9.ifba-5457.chatgpt.site/eclipse) | [gatuni_3.0](https://onecio.github.io/gatuno/gatuni_3.0/) | Duelo ao vivo, 18 fases, cinco personagens e as modalidades da 2.0 |

Enquanto o GitHub prepara a publicação, os links da primeira coluna abrem as mesmas edições pelo servidor do jogo. Os dois endereços compartilham as salas, a classificação e a contagem de votos. O progresso da campanha e a identificação do navegador ficam separados por domínio.

![Gatuno e Neve disputam a Lua](public/eclipse.webp)

## Jogue a 3.0 com um amigo

1. Abra **Duelo ao vivo** e use **Criar sala**. Compartilhe o convite pelo WhatsApp, copie o link ou mostre o QR Code.
2. A outra pessoa abre o convite e toca em **Entrar**. Também é possível digitar o código de seis caracteres. Para testar sem outro aparelho, abra a 3.0 em uma segunda aba independente e informe o código.
3. Os dois confirmam **Pronto!**. A largada tem quatro segundos de contagem. Pise nas patas para criar ecos, salte nas setas turquesa, colete o peixe e alcance a Lua em até dois minutos. O aro rosa mostra onde está o rival.
4. A primeira rota válida recebida e confirmada pelo servidor vence. A revanche exige o aceite da dupla, preserva os pontos e muda a fase. Abandonar a sala encerra a disputa.

O capítulo **Eclipse** começa no telhado 10 e pode ser jogado de imediato. A seleção **Fases** também dá acesso ao capítulo original. Conquiste 1, 3, 6 e 9 luas distintas em qualquer capítulo da história para liberar Neve, Faísca, Cosmo e Majestade. A escolha do gato muda o visual e mantém as regras iguais para todos.

## O roubo da Lua

Um gato, nove telhados e uma viagem no tempo. Cada pata colorida grava os passos da sua versão anterior. Os ecos voltam ao início com você e repetem os caminhos gravados. Cada um mantém uma trava aberta ao alcançar a sua pata. O desafio é chegar à Lua com o peixe.

## Jogue

Use as setas ou WASD, deslize o dedo ou toque nos pisos em linha reta. A barra de espaço ou um toque no gato avança um turno. Z desfaz e R reinicia. No modo história, H mostra uma dica. No desafio diário, o mesmo comando abre o ranking.

## Desafio diário e disputas por marca

O mesmo tabuleiro fica disponível para todos até a meia-noite em São Paulo. A sequência de 512 tabuleiros se repete ao fim do ciclo. O servidor verifica a rota completa. Contam as jogadas da rota final, inclusive as esperas, sem contar movimentos desfeitos. Para pontuar, colete o peixe, pegue a Lua e termine em até 256 movimentos.

O placar diário considera a melhor marca de cada navegador. Menos passos vence e os empates dividem a posição. A liga de sete dias soma até 100 pontos por dia, com desconto de 3 pontos por passo além da meta e piso de 10. A sequência registra os dias seguidos em que o jogador entrou no ranking.

O botão do WhatsApp prepara um convite. A pessoa escolhe o destinatário e confirma o envio. Um convite enviado depois de registrar a marca guarda o alvo original, mesmo que o jogador melhore o recorde. O duelo pode ser reaberto por mais 30 dias, sem alterar o placar encerrado. O botão de cartão cria um PNG vertical com QR Code no dispositivo.

## Execução local

Use Node.js 24 e npm. A simulação do banco local requer o ambiente Workers do Wrangler, incluído nas dependências. Execute na raiz do projeto.

```sh
npm ci
node scripts/pages.mjs
node scripts/pages.mjs --site
node --test tests/*.test.mjs
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0001_runs.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0002_arena.sql
npm run dev
```

Aplique as duas migrações em ordem, uma vez por banco novo. A rota local / abre a edição competitiva e /arena.html abre a 3.0. Use o endereço exibido no terminal. O Worker precisa de um banco Cloudflare D1 vinculado como DB. O diretório drizzle contém o esquema. Guarde as configurações de produção separadamente. O acesso à publicação é administrado no serviço de hospedagem.

## Publicação

O GitHub Pages serve `docs/` na branch `main`. O fluxo `gatuno-pages.yml` verifica as três entradas e publica somente essa pasta quando o conteúdo muda. O comando `node scripts/pages.mjs` gera os arquivos estáticos a partir de `classico/`, `game/`, `arena/`, `vendor/` e `public/`. Faça as mudanças nas fontes e gere as páginas novamente. O comando com `--site` gera também uma cópia da 3.0 para a hospedagem do servidor. O pacote usa o Rolldown incluído na árvore de dependências do Vite.

O Pages serve a interface. As rotas com banco de dados ficam no Worker do jogo em https://gatuno-lua-9.ifba-5457.chatgpt.site. A API de sala faz leituras curtas periódicas e envia alterações a cada jogada, com atualizações condicionais por revisão para resolver chegadas simultâneas. O tempo de rede pode influenciar o resultado. Ao publicar uma cópia em outro domínio, atualize os endereços em `arena/client.mjs`, `arena/server.mjs`, `game/league.mjs`, `game/play.mjs`, no gerador e na página de comparação.

## Organização

- `arena/chapter.mjs`, `arena/main.mjs`, `arena/duel.mjs` e `arena/server.mjs` implementam o capítulo, os personagens, a sala e a validação.
- `game/core.mjs` contém as regras e a busca da menor rota.
- `game/generate.mjs` cria a sequência de tabuleiros. Alterar o baralho publicado muda os duelos anteriores.
- `game/art.mjs`, `game/board.html`, `game/play.mjs` e `public/` controlam a apresentação, o áudio e o jogo.
- `game/league.mjs` e `game/card.mjs` cuidam da classificação e dos convites.
- `game/server.mjs` e `app/api/daily/route.ts` validam os movimentos e carregam os placares.
- `tests/gatuno.test.mjs` usa o SQLite em memória e dispensa conexão com o banco de produção.

## Privacidade e limites

No desafio diário, o ingresso no placar é opcional. O jogo gera um identificador aleatório por navegador. O banco armazena um resumo desse identificador, o apelido selecionado entre combinações predefinidas, a data, a quantidade de passos, a pontuação, o momento do registro e um identificador do duelo. O histórico de movimentos é usado para validação e não é gravado no banco. Nenhum telefone ou contato é solicitado pelo jogo.

Nas salas ao vivo, uma chave aleatória identifica cada participante na aba. Ela fica fora do link. O banco guarda seu resumo, o personagem, o progresso, a rota atual e o placar. As salas expiram após 20 minutos sem alterações e a criação de novas salas limpa as expiradas. A votação grava o resumo de um identificador aleatório e a versão escolhida. Um novo voto do mesmo navegador substitui o anterior. O progresso de cada história é local e separado por edição.

Limpar os dados do navegador ou trocar de dispositivo cria um novo jogador. O placar é recreativo. A validação de rotas impede números inventados, mas não comprova autoria humana ou identidade única. Antes de uma competição com premiação, implemente autenticação e controles de abuso adequados.

## Créditos

Arte e sons originais produzidos para GATUNO. As licenças das fontes estão em `public/fontes.txt`. O gerador de QR Code de Kazuhiko Arase está em `vendor/qrcode.mjs`, com licença MIT em `vendor/qrcode.LICENSE`.
