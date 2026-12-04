# Histórias de usuário — Flappy Bird

Documento complementar ao diagrama de casos de uso atualizado. As histórias descrevem as funcionalidades existentes no projeto e os critérios mínimos para demonstrá-las.

## HU01 — Conhecer o jogo

**Como** visitante, **quero** visualizar o menu e as instruções, **para** entender a proposta e os controles antes de jogar.

**Critérios de aceitação**
- O menu apresenta o nome do jogo e as opções de iniciar e consultar o ranking.
- As instruções explicam os controles disponíveis.
- A navegação não exige autenticação.

## HU02 — Jogar sem cadastro

**Como** visitante, **quero** iniciar e concluir uma partida sem criar uma conta, **para** experimentar o jogo livremente.

**Critérios de aceitação**
- A partida pode ser iniciada sem sessão autenticada.
- A mecânica, a pontuação, os estados de jogo e as opções de reinício são mantidos.
- Ao terminar a partida, o resultado é apresentado.

## HU03 — Consultar o ranking

**Como** visitante ou jogador autenticado, **quero** consultar o ranking global, **para** comparar os recordes registrados.

**Critérios de aceitação**
- O ranking pode ser acessado sem login.
- Os registros são consultados no Supabase e ordenados por pontuação decrescente.
- Cada jogador aparece com o nome de exibição, nunca com o e-mail.
- O ranking apresenta somente o recorde atual de cada jogador.

## HU04 — Criar uma conta

**Como** visitante, **quero** cadastrar e-mail, senha e nome de exibição, **para** ter uma identidade própria no ranking.

**Critérios de aceitação**
- Os campos são controlados e validados com Zod antes do envio.
- O nome de exibição possui entre 2 e 24 caracteres após remoção de espaços externos.
- O cadastro é realizado pelo Supabase Auth.
- O perfil é associado ao identificador da conta autenticada.

## HU05 — Fazer login e manter a sessão

**Como** jogador cadastrado, **quero** entrar com e-mail e senha e manter minha sessão ao atualizar a página, **para** continuar utilizando minha conta.

**Critérios de aceitação**
- O formulário valida e-mail e senha com Zod.
- Mensagens de validação são exibidas junto aos campos.
- A sessão é recuperada pelo cliente Supabase ao recarregar a aplicação.

## HU06 — Registrar pontuação após autenticação

**Como** visitante que terminou uma partida, **quero** acessar login ou cadastro para registrar minha pontuação, **para** não perder o resultado ao concluir a autenticação.

**Critérios de aceitação**
- A pontuação pendente permanece somente na memória da aplicação durante o fluxo.
- A aplicação não grava pontuação pendente em `localStorage` ou `sessionStorage`.
- Após a autenticação, a aplicação envia a pontuação ao Supabase.
- Se o visitante jogar mais de uma partida antes de autenticar, a maior pontuação pendente é preservada.

## HU07 — Atualizar o próprio recorde

**Como** jogador autenticado, **quero** registrar meu resultado e manter meu maior recorde, **para** que uma partida inferior não apague meu melhor desempenho.

**Critérios de aceitação**
- A gravação associa o registro ao usuário identificado por `auth.uid()`.
- Existe no máximo um registro de recorde por jogador.
- Uma pontuação superior atualiza o recorde.
- Uma pontuação inferior ou igual não substitui o recorde.
- A operação é realizada pela função RPC `save_score` e protegida por RLS.

## HU08 — Gerenciar preferências e sessão

**Como** jogador autenticado, **quero** selecionar tema e dificuldade e encerrar minha sessão, **para** controlar minhas preferências e o acesso à conta.

**Critérios de aceitação**
- Tema e dificuldade são mantidos no perfil autenticado.
- A área `/conta` demonstra a sessão ativa.
- O botão de logout encerra a sessão pelo Supabase Auth.
- A rota protegida não fica disponível após o logout.

## HU09 — Tratar endereços inexistentes

**Como** visitante, **quero** receber uma mensagem ao acessar uma rota inválida, **para** entender que a página não existe.

**Critérios de aceitação**
- Rotas desconhecidas apresentam uma mensagem 404.
- A navegação entre as rotas válidas não recarrega toda a aplicação.
