# GATUNO • O roubo da Lua

Um gato, nove telhados e uma viagem no tempo. Cada pata colorida grava os passos da sua versão anterior. Os ecos voltam ao início com você e repetem os caminhos gravados. Cada um mantém uma trava aberta ao alcançar a sua pata. O desafio é chegar à Lua com o peixe.

## Jogue

Use as setas ou WASD, deslize o dedo ou toque nos pisos em linha reta. A barra de espaço ou um toque no gato avança um turno. Z desfaz e R reinicia. No modo história, H mostra uma dica. No desafio diário, o mesmo comando abre o ranking.

## Desafio e duelos

O mesmo tabuleiro fica disponível para todos até a meia-noite em São Paulo. A sequência de 512 tabuleiros se repete ao fim do ciclo. O servidor verifica a rota completa. Contam as jogadas da rota final, inclusive as esperas, sem contar movimentos desfeitos. Para pontuar, colete o peixe, pegue a Lua e termine em até 256 movimentos.

O placar diário considera a melhor marca de cada navegador. Menos passos vence e os empates dividem a posição. A liga de sete dias soma até 100 pontos por dia, com desconto de 3 pontos por passo além da meta e piso de 10. A sequência registra os dias seguidos em que o jogador entrou no ranking.

O botão do WhatsApp prepara um convite. A pessoa escolhe o destinatário e confirma o envio. Um convite enviado depois de registrar a marca guarda o alvo original, mesmo que o jogador melhore o recorde. O duelo pode ser reaberto por mais 30 dias, sem alterar o placar encerrado. O botão de cartão cria um PNG vertical com QR Code no dispositivo.

## Execução local

Use Node.js 24 e npm. A simulação do banco local requer o ambiente Workers do Wrangler, incluído nas dependências. Execute na raiz do projeto.

```sh
npm ci
node --test tests/*.test.mjs
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0001_runs.sql
npm run dev
```

Aplique a migração somente uma vez em um banco local novo. Use o endereço exibido no terminal. O Worker precisa de um banco Cloudflare D1 vinculado como DB. O diretório drizzle contém o esquema. Guarde as configurações de produção separadamente. O acesso à publicação é administrado no serviço de hospedagem.

## Organização

- `game/core.mjs` contém as regras e a busca da menor rota.
- `game/generate.mjs` cria a sequência de tabuleiros. Alterar o baralho publicado muda os duelos anteriores.
- `game/art.mjs`, `game/board.html`, `game/play.mjs` e `public/` controlam a apresentação, o áudio e o jogo.
- `game/league.mjs` e `game/card.mjs` cuidam da classificação e dos convites.
- `game/server.mjs` e `app/api/daily/route.ts` validam os movimentos e carregam os placares.
- `tests/gatuno.test.mjs` usa o SQLite em memória e dispensa conexão com o banco de produção.

## Privacidade e limites

O ingresso no placar é opcional. O jogo gera um identificador aleatório por navegador. O banco armazena um resumo desse identificador, o apelido selecionado entre combinações predefinidas, a data, a quantidade de passos, a pontuação, o momento do registro e um identificador do duelo. O histórico de movimentos é usado para validação e não é gravado no banco. Nenhum telefone ou contato é solicitado pelo jogo.

Limpar os dados do navegador ou trocar de dispositivo cria um novo jogador. O placar é recreativo. A validação de rotas impede números inventados, mas não comprova autoria humana ou identidade única. Antes de uma competição com premiação, implemente autenticação e controles de abuso adequados.

## Créditos

Arte e sons originais produzidos para GATUNO. As licenças das fontes estão em `public/fontes.txt`. O gerador de QR Code de Kazuhiko Arase está em `vendor/qrcode.mjs`, com licença MIT em `vendor/qrcode.LICENSE`.

## Edição clássica

A primeira versão, com as nove fases originais, permanece em `classico/`. Abra `classico/index.html` em um navegador moderno. A edição competitiva fica na raiz e requer o servidor para o ranking.
