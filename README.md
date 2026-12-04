# Flappy Bird — Projeto APS e DW2

Aplicação web do jogo Flappy Bird desenvolvida em React, com navegação por rotas, autenticação Supabase e ranking global persistido no banco de dados. O jogo mantém a mecânica, os controles, a identidade visual, os temas e as dificuldades definidos pela equipe.

As histórias de usuário e seus critérios de aceitação estão documentados em [`HISTORIAS_DE_USUARIO.md`](HISTORIAS_DE_USUARIO.md).

## Tecnologias

- React e Vite
- React Router
- Supabase Auth e PostgreSQL
- Supabase Row Level Security (RLS) e função RPC para gravação atômica do recorde
- Context API para sessão e pontuação pendente
- Zod para validação dos formulários

## Estrutura

```text
/
├── README.md
├── HISTORIAS_DE_USUARIO.md
├── canva/                         # Protótipos de tela, incluindo login/cadastro/conta
├── diagrama/                      # Diagrama de casos de uso atualizado e fonte DOT
└── game/
    ├── .env.example
    ├── src/
    │   ├── context/                # Contextos de autenticação e áudio
    │   ├── lib/                    # Cliente Supabase
    │   ├── pages/                  # Menu, jogo, ranking, login e conta
    │   └── services/               # Operações do ranking no Supabase
    └── supabase/setup.sql          # Tabelas, políticas, view e RPC
```

## Requisitos

- Node.js 20.19+ ou 22.12+ (compatível com a versão atual do Vite)
- npm
- Projeto Supabase

## Configuração e execução local

1. Clone o repositório e entre na pasta da aplicação:

   ```bash
   git clone https://github.com/mfuchslopes/flappy-bird.git
   cd flappy-bird/game
   ```

2. Instale as dependências:

   ```bash
   npm install
   ```

3. Crie o arquivo `.env` a partir do exemplo:

   ```bash
   cp .env.example .env
   ```

4. Configure as variáveis no arquivo `.env`:

   ```env
   VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=SUA_CHAVE_PUBLISHABLE_DO_SUPABASE
   ```

   Use a URL do projeto e a chave publishable (ou a chave anon legada) disponibilizadas pelo Supabase. Nunca coloque `service_role`, senha do banco ou qualquer segredo administrativo em variáveis `VITE_*`, pois elas são incluídas no bundle do navegador.

5. Prepare o banco conforme a seção seguinte.

6. Inicie a aplicação:

   ```bash
   npm run dev
   ```

   O Vite exibirá o endereço local, normalmente `http://localhost:5173`.

7. Para verificar o código e gerar a versão de produção:

   ```bash
   npm run lint
   npm run build
   npm run preview
   ```

## Configuração do Supabase

1. Crie um projeto no [Supabase](https://supabase.com/).
2. Abra **SQL Editor** no painel do projeto.
3. Execute o conteúdo integral de [`game/supabase/setup.sql`](game/supabase/setup.sql). O script cria/atualiza `profiles` e `scores`, migra o histórico anterior para um recorde por usuário, ativa RLS, cria as políticas, a view pública `leaderboard` e a função `save_score`.
4. Em **Authentication → URL Configuration**, configure:
   - Site URL: URL de produção da aplicação;
   - Redirect URLs: `http://localhost:5173/**` e a URL de produção com `/**`.
5. Em **Authentication → Providers → Email**, mantenha o provedor de e-mail habilitado. Se a confirmação de e-mail estiver ativa, o usuário deverá confirmar o endereço antes do primeiro login.
6. Copie a Project URL e a publishable key para o `.env` local e para as variáveis de ambiente do serviço de hospedagem.

### Modelo de dados e segurança

- `profiles`: perfil associado a `auth.users`, com nome público, tema e dificuldade.
- `scores`: um registro por `user_id`; contém o recorde individual.
- `leaderboard`: view pública que disponibiliza somente nome de exibição, pontuação e data. O e-mail não é exposto.
- `save_score(p_score)`: função RPC que identifica o usuário por `auth.uid()` e atualiza o registro somente quando a nova pontuação é maior. A operação é atômica, evitando que duas partidas concorrentes sobrescrevam um recorde superior.
- RLS restringe o acesso ao perfil e as operações de pontuação. A gravação ocorre pela função RPC, liberada somente para usuários autenticados. A chave administrativa não é utilizada no frontend.

O script `setup.sql` é a referência única para preparar uma instalação nova ou atualizar a estrutura anterior. Não é necessário executar manualmente o arquivo de migração antigo.

## Rotas

| Rota | Acesso | Finalidade |
|---|---|---|
| `/` | Público | Menu e instruções |
| `/game` | Público | Gameplay |
| `/ranking` | Público | Ranking global |
| `/login` | Público | Login |
| `/cadastro` | Público | Cadastro com nome de exibição |
| `/conta` | Autenticado | Demonstração da sessão e logout |
| Qualquer outra | Público | Página 404 |

Visitantes podem jogar e consultar o ranking. Ao terminar uma partida sem sessão, a pontuação fica somente na memória da aplicação até que a pessoa faça login ou cadastro. Depois da autenticação, o sistema envia a pontuação ao Supabase. Nenhuma pontuação é armazenada em `localStorage` ou `sessionStorage`.

## Publicação

A aplicação pode ser publicada em Vercel, Netlify ou serviço equivalente, configurando `game/` como diretório raiz do projeto, os comandos `npm install` e `npm run build`, e o diretório de saída `dist`. Configure as duas variáveis de ambiente do Supabase também no painel da hospedagem. O arquivo `game/vercel.json` contém a regra de fallback para que o React Router funcione ao acessar diretamente uma rota interna.

**Endereço da aplicação publicada:** preencher após a publicação. A URL ainda precisa ser fornecida/confirmada pela equipe; não é possível afirmar que a aplicação está publicada apenas a partir dos arquivos do repositório.

## Demonstração sugerida

1. Acessar `/`, iniciar uma partida sem login e finalizar o jogo.
2. Verificar que a pontuação pendente é indicada e que o fluxo oferece login/cadastro.
3. Autenticar-se e verificar a confirmação do registro em `/conta`.
4. Abrir `/ranking` sem autenticação e confirmar que os nomes públicos e recordes são exibidos.
5. Jogar novamente com pontuação inferior e confirmar que o recorde não muda.
6. Jogar novamente com pontuação superior e confirmar a atualização do recorde.
7. Atualizar a página e repetir a consulta em outro navegador para demonstrar a persistência remota.
8. Testar logout, acesso à rota protegida e um endereço inexistente.

## Gestão do projeto e entrega

- Repositório GitHub: https://github.com/mfuchslopes/flappy-bird
- O histórico de versões permanece no Git do projeto; registre as alterações finais com commits descritivos e envie-as para a branch de trabalho antes da entrega.
- Quadro Trello: inserir o link compartilhável do quadro utilizado pela equipe. O quadro e seu histórico de atividades são externos ao código-fonte e não podem ser comprovados por este repositório.
