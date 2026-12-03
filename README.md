# Malagon

Plataforma de planejamento de intercâmbio com IA (TCC - Etec Antonio Furlan).

## Rodar
```
npm install
cp .env.example .env     # coloque sua ANTHROPIC_API_KEY
npm start                # http://localhost:3000
```

## IA
- Rota: `POST /api/chat` (backend/routes/chatRoutes.js)
- Prompt e limites: backend/config/ia.js
- Limite por dia: visitante 3 (por IP), logado grátis 10 (por conta), premium e admin sem limite (`IA_LIMITE_VISITANTE`, `IA_LIMITE_GRATIS`)
- Limite global: 300 perguntas/dia somando o site todo (`IA_LIMITE_GLOBAL_DIA`), para proteger o custo da API; admin não conta
- A IA recebe os dados do próprio site (backend/dados/, cópia de visto.js e financeiro.js) e cita o órgão oficial. Depois de mudar os dados das telas, rode `npm run conferir-dados`.
- Botão "útil / não útil": `POST /api/feedback` (grava em FeedbackIA; só aceita respostas assinadas pelo servidor)
- A chave fica só no servidor (.env, nunca no GitHub).

## Banco de dados (Sequelize)
Configuração: `backend/config/database.js`. O mesmo código funciona em 3 bancos; ele escolhe assim:

1. **PostgreSQL** — se a variável `DATABASE_URL` existir. Em produção usamos o **Postgres do Supabase** (só como banco; o login continua sendo o nosso, com bcrypt + JWT). Passo a passo: seção **"Banco no Supabase"**, mais abaixo.
   - **SSL automático:** liga quando o banco é remoto (endereço com ponto, como `...pooler.supabase.com`) e desliga em `localhost` e na URL interna do Render. `DB_SSL=true`/`false` força.
   - O certificado do servidor é **conferido** por padrão. Para o Supabase, coloque o certificado dele em `DB_SSL_CA`; plano B menos seguro: `DB_SSL_VERIFICAR=false`.
   - Pool de no máximo **5 conexões** (`DB_POOL_MAX`), porque o plano grátis do Supabase limita conexões.
   - Os dados ficam no servidor de banco, **não** no site: as contas sobrevivem quando o site dorme, reinicia ou recebe deploy novo.
2. **SQLite** — padrão quando não há `DATABASE_URL` (desenvolvimento e testes). Um arquivo só, em `DB_STORAGE` (padrão `malagon.sqlite`, fora do Git).
   - ⚠️ Só para quem **não** usar Postgres: numa hospedagem sem disco persistente (como o Render grátis), o arquivo é **apagado** a cada reinício, deploy ou sono do site, e as contas somem.
3. **MySQL** — opcional: `DB_DIALECT=mysql` + `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` (e `DB_SSL=true` se o provedor exigir). *Ainda não testado neste projeto.*

Tabelas (modelos em `backend/models`): `usuarios`, `universidades`, `progresso_visto`, `feedback_ia`, `interesse_premium`. Elas são criadas sozinhas quando o servidor liga. Isso é **idempotente**: ligar o servidor de novo só cria o que falta; nunca apaga tabela nem dados. (Se a tabela de universidades estiver vazia, ele coloca a Universidade de Málaga como exemplo.)

## API
| Método | Rota | Login? | O que faz |
|---|---|---|---|
| GET | `/universidades` (`?busca=`) | não | lista universidades |
| GET | `/universidades/:id` | não | uma universidade |
| POST / PUT / DELETE | `/universidades[/:id]` | admin (`ADMIN_EMAILS`) | cria, edita, apaga (401 sem login, 403 se não for admin) |
| POST | `/api/auth/cadastro` | não | `{ nome, email, senha, perfil? }` cria conta e entra |
| POST | `/api/auth/login` | não | `{ email, senha }` |
| POST | `/api/auth/logout` | não | apaga o cookie da sessão |
| GET | `/api/auth/eu` | não | `{ logado, usuario }` (`usuario.admin` diz se é administrador) |
| POST | `/api/auth/senha` | sim | `{ senhaAtual, senhaNova }` troca a senha; mantém esta sessão e encerra as outras |
| POST | `/api/chat` | não | IA (visitante 3/dia, grátis 10/dia, premium/admin ilimitado, teto global/dia) |
| POST | `/api/feedback` | não | `{ pergunta, resposta, util, token }` avalia uma resposta da IA |
| PATCH | `/api/admin/usuarios/plano` | admin | `{ email, plano }` muda o plano (`gratis` ou `premium`) |
| GET | `/api/admin/interesse` | admin | `{ total, interessados }` lista quem clicou em "Quero ser Premium" |
| GET | `/api/progresso-visto?pais=XX` | sim | `{ pais, concluidos: [ids] }` itens marcados no checklist do país |
| PUT | `/api/progresso-visto` | sim | `{ pais, item, concluido }` marca/desmarca um item (país e item validados com `backend/dados/vistoDados.js`) |
| GET | `/api/planos/limites` | não | `{ iaVisitantePorDia, iaGratisPorDia }` (números mostrados na página Planos) |
| POST | `/api/planos/interesse` | não | `{ email }` registra interesse no Premium (logado usa o e-mail da conta); 20 registros/hora por rede; e-mail repetido não duplica |
| GET | `/api/resumo` | não | `{ paisesNoSimulador, itensVistoComuns, itensVistoExtrasMax }` números reais para os cartões da tela Início (contados de `backend/dados/`) |
| GET | `/saude` | não | health-check: `{ status, banco, ia, horario }` (sem dados sensíveis) |

## Segurança do login
- Senha com bcrypt (custo 12); só o hash vai para o banco e ele nunca sai na API.
- Sessão: JWT (validade 7 dias) em cookie `httpOnly`, `SameSite=Lax`, `Secure` em produção. Segredo em `JWT_SECRET` (em produção o servidor recusa segredo vazio, curto ou de exemplo).
- Validação de nome, e-mail e senha (8 a 72 caracteres).
- **Senhas fracas recusadas** no cadastro e na troca: lista curta de senhas muito comuns (`backend/dados/senhasComuns.js`, ex.: `12345678`, `password`, `qwerty123`, `senha123`), um caractere repetido (`aaaaaaaa`) e senha igual ao e-mail. A lista é curta de propósito: barra as piores, não todas as fracas.
- 5 senhas erradas (mesmo e-mail + IP) bloqueiam o login por 15 minutos; limite extra por IP. Cadastro: 10 tentativas válidas por hora por rede (senha fraca ou e-mail mal digitado não gastam o limite).
- Mesma mensagem para "e-mail não existe" e "senha errada" (e mesmo tempo de resposta).
- **Troca de senha** (página **Minha conta**, no menu quando logado):
  - exige estar logado e confirmar a senha atual com bcrypt;
  - a senha atual errada conta no mesmo limite do login (5 erros → 15 minutos de bloqueio), com mensagem genérica;
  - **encerra as outras sessões**: o token leva uma "marca" calculada a partir do hash da senha (HMAC); quando a senha muda, todos os tokens antigos deixam de valer (útil se a senha vazou e alguém já tinha entrado). A sessão de quem trocou recebe um token novo e continua logada.
- Logs sem senha, hash, token ou e-mail.
- Progresso do visto: só a própria conta lê e grava o seu progresso (o id vem do cookie, nunca do corpo do pedido); país e item são conferidos com a lista oficial do site.
- Interesse no Premium: e-mail validado, limite por rede (só pedidos válidos contam), mesma resposta para e-mail novo ou repetido (não revela quem já se registrou).
- Páginas `legal/` (Privacidade e Termos) são **rascunhos**: revisar e preencher o contato antes de cobrar.
- ℹ️ Ao publicar a versão com troca de senha, quem já estava logado precisa **entrar de novo uma vez** (os tokens antigos não têm a "marca da senha"). É esperado.

---

# Colocar o site no ar (Render) — passo a passo para iniciantes

> Você **não precisa instalar nada** no computador. Tudo é feito pelo navegador.
> Os nomes dos botões do Render podem mudar um pouco com o tempo; procure pelo texto mais parecido.

## Antes de começar: entenda o plano grátis
- **Ele "dorme":** depois de uns 15 minutos sem ninguém acessar, o site desliga. O próximo acesso demora perto de 1 minuto para acordar. **No dia da banca, abra o site uns minutos antes.**
- **O banco agora é o Postgres do Supabase** (seção **"Banco no Supabase"**, abaixo): as contas ficam guardadas nele e **sobrevivem** quando o site dorme, reinicia ou recebe deploy novo.
- ℹ️ Os trechos abaixo sobre o banco **malagon-db** do Render valem só como **plano B** (o bloco dele está comentado no `render.yaml`).
- ⚠️ **O Postgres grátis EXPIRA 30 dias depois de criado.** Depois disso há 14 dias de carência; se nada for feito, o banco (com todas as contas) é perdido. **Anote a data de criação e a de expiração** (aparecem na página do banco no Render):
  - Criado em: ____/____/______ · Expira em: ____/____/______ · Fim da carência: ____/____/______
  - Exemplo: criado em 03/12/2026 → expira por volta de 02/01/2027 → carência até por volta de 16/01/2027. **Dá folga para a banca de 08/12.** Confira as datas reais no painel.

### O que fazer antes de o Postgres grátis expirar
- **Opção 1 — pagar (mais simples, mantém tudo):** na página do banco **malagon-db** no Render, mude para um plano pago (*Upgrade*/*Change plan*). Nada precisa mudar no site. Confira o preço no Render antes.
- **Opção 2 — começar de novo, grátis:** crie um novo Postgres grátis no Render e troque a variável `DATABASE_URL` do site pela *Internal Database URL* dele. As tabelas são criadas sozinhas, mas **o banco começa vazio** (contas antigas não vêm junto; refaça as contas de admin).
- **Opção 3 — levar os dados para outro banco:** exige exportar e importar o banco (ferramentas como `pg_dump`). Peça ajuda ao desenvolvedor do grupo; não dá para fazer só pelo navegador.

## Passo 0 — O código precisa estar na `main`
O Render vai usar a branch `main` do repositório `lucasfreirecardozo-ops/malagon-app`. Junte as branches das etapas na `main` (pelos Pull Requests no GitHub) antes de criar o serviço. Como cada etapa foi criada em cima da anterior, a `etapa-7-deploy` já contém todas.

## Passo 1 — Criar a conta e o serviço
1. Entre em **render.com** e crie uma conta usando **"GitHub"** (é o mais fácil).
2. Quando o Render pedir, autorize o acesso ao repositório **`malagon-app`**.
3. No painel, clique em **New +** → **Blueprint**.
4. Escolha o repositório **`lucasfreirecardozo-ops/malagon-app`**. O Render vai ler o arquivo `render.yaml` e mostrar o site **malagon** (Web Service, Free). O banco fica no Supabase (seção **"Banco no Supabase"**).
5. Ele vai pedir as variáveis marcadas para preencher:
   - **`ADMIN_EMAILS`**: o seu e-mail (e de quem mais for admin), separados por vírgula. Ex.: `voce@gmail.com,colega@gmail.com`
   - **`DATABASE_URL`** e **`DB_SSL_CA`**: a string e o certificado do Supabase (seção **"Banco no Supabase"**).
   - **`ANTHROPIC_API_KEY`**: **deixe em branco** enquanto não tiver chave. Se o Render não deixar em branco, coloque qualquer coisa e depois **apague essa variável** em *Environment* (com valor falso, a IA mostra "indisponível" em vez de "ainda não configurada").
6. Clique em **Apply** (ou *Create*). O primeiro deploy leva alguns minutos. Acompanhe em **Logs**; devem aparecer `Banco conectado: PostgreSQL (Supabase) com SSL ...` e depois `Servidor rodando`.
7. **Anote as datas do banco** (página do **malagon-db**) no espaço da seção "Antes de começar", lá em cima.

As outras variáveis já vêm prontas do `render.yaml`:
| Variável | Valor | Para quê |
|---|---|---|
| `NODE_ENV` | `production` | cookie seguro (HTTPS) e checagem forte do segredo |
| `TRUST_PROXY` | `1` | pegar o IP real do usuário atrás do proxy do Render |
| `JWT_SECRET` | gerado pelo Render | segredo do login; ninguém precisa digitar |
| `IA_LIMITE_VISITANTE` | `3` | perguntas/dia de quem não tem conta |
| `IA_LIMITE_GLOBAL_DIA` | `300` | teto de perguntas/dia no site todo (custo) |
| `DATABASE_URL` | colada à mão (Supabase) | endereço do Postgres (tem senha: nunca compartilhe) |
| `DB_SSL_CA` | colado à mão (Supabase) | certificado para conferir que o banco é mesmo o Supabase (não é segredo, mas não precisa divulgar) |

Para mudar qualquer uma depois: serviço **malagon** → **Environment** → editar → **Save** (o site reinicia sozinho).

### Plano B (sem Blueprint, tudo à mão)
Use se o Blueprint der erro (o `render.yaml` foi escrito seguindo o formato do Render, mas não pôde ser testado no Render de verdade).
> Com o banco no Supabase, **pule os itens 1 e 2** e, no item 4, cole em `DATABASE_URL` a string do Supabase (e `DB_SSL_CA`), em vez da *Internal Database URL*.
1. **Criar o banco:** *New +* → **Postgres** → Name `malagon-db`, Database `malagon`, User `malagon`, Region **Oregon** (anote: o site precisa ficar na mesma região), Plan **Free** → *Create Database*.
2. Espere ficar *Available*. Na página do banco, em *Connections*, copie a **Internal Database URL** (começa com `postgresql://`). ⚠️ Ela contém a senha do banco: não mande para ninguém nem coloque no GitHub.
3. **Criar o site:** *New +* → **Web Service** → escolha o repositório → Branch `main`, Region **Oregon** (a mesma do banco), Runtime `Node`, Build Command `npm ci`, Start Command `npm start`, Instance Type `Free`.
4. Em *Environment Variables*, adicione as variáveis da tabela acima. Em `DATABASE_URL`, **cole a Internal Database URL**. Em `JWT_SECRET`, use o botão *Generate* (se não houver, peça ao desenvolvedor um texto aleatório de 44+ caracteres). Não coloque `DB_SSL` (a URL interna não precisa).
5. Em *Advanced*, Health Check Path `/saude` → *Create Web Service*.

## Passo 2 — Conferir se está vivo
Abra `https://SEU-SITE.onrender.com/saude` (o endereço aparece no topo da página do serviço). Deve aparecer algo como:
```
{"status":"ok","banco":"ok","ia":"sem chave","horario":"..."}
```
- `"status":"ok"` e `"banco":"ok"`: site e banco funcionando.
- `"ia":"sem chave"`: normal enquanto não houver chave da IA.

## Passo 3 — Criar as contas de admin ANTES de divulgar o link
O site ainda não confirma e-mail. Se um e-mail da lista `ADMIN_EMAILS` ainda não tiver conta, **qualquer pessoa** poderia se cadastrar com ele e virar admin. Por isso:
1. Abra `https://SEU-SITE.onrender.com/login/login.html` → **Cadastrar-se Agora** → crie a conta com o e-mail que está em `ADMIN_EMAILS`.
2. Confira: abra `https://SEU-SITE.onrender.com/api/auth/eu` e veja `"admin":true`.
   - Use uma senha forte e só sua. **Se desconfiar que a senha de admin vazou**, troque na hora em **Minha conta** (menu do site): isso também desconecta quem tiver entrado com a senha antiga.
3. Com o Postgres, a conta de admin **continua existindo** quando o site dorme ou reinicia. Só refaça se trocar de banco (por exemplo, quando o Postgres grátis expirar e você criar outro).

## Banco no Supabase (substitui o Postgres do Render)
O Postgres grátis do Render **expira** (por volta de 01/01/2027). Por isso o banco passa a ser o **Postgres do Supabase**. Usamos o Supabase **só como banco**: nada de "Supabase Auth" nem biblioteca do Supabase. O login continua o nosso (bcrypt + JWT) e o código continua com Sequelize.

> ⚠️ Não consegui abrir o site do Supabase deste ambiente de desenvolvimento para conferir os nomes exatos dos botões. Os passos abaixo seguem o painel como ele costuma ser; se algum nome estiver diferente, procure o mais parecido.

> ⚠️ **As contas e o progresso atuais NÃO são levados junto.** O banco novo começa **vazio**. Depois da troca, todo mundo precisa se cadastrar de novo, **inclusive os admins** (refaça o **Passo 3**: cadastre o e-mail que está em `ADMIN_EMAILS` antes de divulgar o link).

### 1. Criar o projeto
1. Entre em **supabase.com** → **Start your project** → entre com o **GitHub**.
2. **New project**:
   - **Name:** `malagon`.
   - **Database Password:** use o botão de gerar senha e **anote-a** num lugar seguro (gerenciador de senhas). Dica: uma senha só com **letras e números** evita o problema de codificação do item 3.
   - **Region:** **South America (São Paulo)** (`sa-east-1`).
   - **Plano:** Free.
3. Clique em **Create new project** e espere alguns minutos até o projeto ficar pronto.

### 2. Copiar a string de conexão (Session pooler)
1. No topo do projeto, clique em **Connect**.
2. Em *Connection string*, escolha o método **Session pooler** (pode aparecer como "Session mode" / "Supavisor session").
3. Copie a string. Ela tem este formato (exemplo falso):
   ```
   postgresql://postgres.abcdefghijklmnop:[YOUR-PASSWORD]@aws-0-sa-east-1.pooler.supabase.com:5432/postgres
   ```
   - O **usuário** é `postgres.` + o código do projeto (não é só `postgres`).
   - A **porta tem que ser 5432**. ❌ Não use a do *Transaction pooler* (**6543**): ela troca de conexão a cada operação e não combina com o Sequelize.
   - ❌ Não use a *Direct connection* (`db.<código>.supabase.co`): ela usa **IPv6**, e o Render grátis não alcança (erro `ENETUNREACH`).
   - O começo do endereço pode ser `aws-0-` ou `aws-1-`: use exatamente o que o painel mostrar.
   - Não acrescente `?sslmode=...` no fim: o SSL é ligado pelo nosso código.

### 3. Colocar a senha na string
Troque `[YOUR-PASSWORD]` pela senha do item 1, **sem os colchetes**.
Se a senha tiver caracteres especiais, eles precisam ser **codificados**, senão o endereço quebra:

| Caractere | Escreva |
|---|---|
| `@` | `%40` |
| `#` | `%23` |
| `/` | `%2F` |
| `:` | `%3A` |
| `?` | `%3F` |
| `%` | `%25` |
| espaço | `%20` |

Exemplo: a senha `Ab@12#cd` vira `Ab%4012%23cd`.

### 4. Baixar o certificado (recomendado)
Com o certificado, o site confere que está falando com o Supabase de verdade, e não com alguém no meio do caminho.
1. No Supabase, vá em **Project Settings** → **Database** → **SSL Configuration** → **Download certificate**.
2. Abra o arquivo baixado no **Bloco de Notas**. Copie **tudo**, de `-----BEGIN CERTIFICATE-----` até `-----END CERTIFICATE-----`.
- Se não achar o certificado: use o plano B `DB_SSL_VERIFICAR=false` (passo 5). A conexão continua criptografada, mas sem conferir a identidade do servidor. É menos seguro; troque pelo certificado quando puder.

### 5. Colar no Render
1. No Render: serviço **malagon** → **Environment**.
2. Em **`DATABASE_URL`**, apague o valor antigo e cole a string do item 3.
3. Adicione **`DB_SSL_CA`** com o texto do certificado (item 4). Ou, no plano B, adicione `DB_SSL_VERIFICAR` = `false`.
4. Clique em **Save** (se aparecer, *Save, rebuild and deploy*).

### 6. O que acontece ao reiniciar
- O site reinicia sozinho e conecta no Supabase.
- As tabelas são **criadas sozinhas** no banco vazio. Não é preciso rodar SQL nem mexer em permissões: o usuário `postgres.<código>` pode criar tabelas.
- Nos **Logs** do Render deve aparecer:
  ```
  Banco conectado: PostgreSQL (Supabase) com SSL (certificado conferido com DB_SSL_CA)
  Servidor rodando em ...
  ```

### 7. Conferir
1. Abra `https://SEU-SITE.onrender.com/saude`. Deve mostrar `"banco":"ok"`.
2. Crie uma conta pelo site.
3. No Supabase, abra **Table Editor** → tabela **`usuarios`**: a conta aparece. A senha aparece só como hash (`$2b$12$...`), nunca a senha de verdade.
4. Refaça as contas de admin (**Passo 3**) e confira `"admin":true` em `/api/auth/eu`.

### ⚠️ O projeto grátis PAUSA sem uso
No plano grátis, o Supabase **pausa** o projeto depois de **7 dias sem atividade** (confira a regra atual no painel/site do Supabase).
- Com o projeto pausado, o site não conecta: o log mostra `ENOTFOUND`, `ETIMEDOUT` ou `ECONNREFUSED`, e `/saude` dá `"banco":"erro"`.
- **Como evitar:** pelo menos a cada **5 dias**, abra o site e **entre numa conta**; isso faz consultas ao banco. Faça isso também na véspera da banca (08/12).
  - Só abrir o site às vezes não basta, porque o Render grátis dorme e não fica "acessando" o banco sozinho.
- **Se pausou:** no painel do Supabase, abra o projeto e clique em **Restore**/**Resume**. Pode levar alguns minutos. Os dados não se perdem com a pausa.

### Se der erro: o que procurar nos Logs do Render
O servidor escreve uma dica em português, **sem mostrar a senha**:

| Aparece no log | O que é | O que fazer |
|---|---|---|
| `DATABASE_URL inválida` | caractere especial da senha sem codificar | refaça o item 3 (`@` → `%40` etc.) |
| `28P01: senha ou usuário errados` | senha errada, ou usuário sem o `.código` | confira a senha (codificada) e o usuário `postgres.<código>` |
| `SELF_SIGNED_CERT_IN_CHAIN` / `UNABLE_TO_VERIFY...` / "certificado do banco não pôde ser conferido" | falta o certificado | cole o certificado em `DB_SSL_CA` (item 4), ou o plano B `DB_SSL_VERIFICAR=false` |
| "problema de SSL" | SSL desligado | apague `DB_SSL=false`, se existir (o Supabase exige SSL) |
| `ENETUNREACH` / `EAFNOSUPPORT` | usou a conexão direta (IPv6) | use a string do **Session pooler** |
| `ENOTFOUND` | endereço errado, ou projeto pausado | confira o host e se o projeto está ativo |
| `ECONNREFUSED` / `ETIMEDOUT` | porta errada (6543?) ou projeto pausado | use a porta **5432**; restaure o projeto |
| "conexões demais" / `too many connections` / `53300` | conexões esgotadas no pooler | diminua `DB_POOL_MAX` (ex.: 3) e confira se outro serviço usa o mesmo banco |
| "não conseguiu criar/conferir as tabelas (42501)" | usuário sem permissão de criar tabela | use o usuário `postgres.<código>` da string do painel |

### E o banco antigo do Render (malagon-db)?
- No `render.yaml`, o bloco do `malagon-db` foi **comentado, não apagado** (plano B), e a `DATABASE_URL` passou a ser `sync: false` (colada à mão).
- Até onde sei, um *Blueprint sync* **não apaga** um recurso só porque ele saiu do `render.yaml`: o `malagon-db` continua existindo e deixa de ser gerenciado pelo Blueprint. Ele **continua com a data de expiração dele**, e o Render o apaga sozinho no fim da carência. Não consegui conferir isso na documentação do Render deste ambiente, então siga a ordem segura abaixo.
- **Ordem segura:**
  1. **Antes** de juntar esta branch na `main`, cole a string do Supabase em `DATABASE_URL` pelo painel (passo 5) e confirme que `/saude` está ok.
  2. Junte a branch. Se o Blueprint estiver com sincronização automática, o Render aplica o `render.yaml` novo sozinho. Senão, a página do Blueprint mostra as mudanças antes de você clicar em **Apply**.
  3. Depois, confira em **Environment** se `DATABASE_URL` continua com a string do Supabase e se a página do **malagon-db** ainda existe. Se a variável tiver voltado ao valor antigo, cole de novo.
- Para **apagar** o `malagon-db` de verdade: página do banco → *Settings* → *Delete*. Faça isso só quando tiver certeza de que não vai voltar ao plano B.

## Ativar o Premium de um usuário (sem mexer no banco)
Ainda não há cobrança: o admin libera o Premium manualmente.
1. Entre no site com a sua conta de **admin**.
2. Em qualquer página do site, abra o **console do navegador**: tecla **F12** (ou botão direito → *Inspecionar*) → aba **Console**.
3. Se o Chrome avisar para não colar código, digite `allow pasting` e Enter (só faça isso com código em que você confia, como este).
4. Cole o trecho abaixo, troque o e-mail e aperte **Enter**:
```js
fetch("/api/admin/usuarios/plano", {
  method: "PATCH",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email: "aluno@exemplo.com", plano: "premium" })
}).then(r => r.json()).then(console.log);
```
- Resposta esperada: `{ mensagem: 'Plano de aluno@exemplo.com agora é "premium".', ... }`
- Para voltar ao grátis, use `plano: "gratis"`.
- `Você precisa entrar na sua conta.` = você não está logado. `Apenas administradores podem fazer isso.` = seu e-mail não está em `ADMIN_EMAILS`. `Nenhum usuário com esse e-mail.` = a pessoa ainda não se cadastrou.

## Ver quem tem interesse no Premium
Logado como admin, no console:
```js
fetch("/api/admin/interesse").then(r => r.json()).then(console.log);
```
Resposta: `{ total: 3, interessados: [ { email, usuarioId, criadoEm }, ... ] }` (`usuarioId` é `null` para visitantes).

## Checklist de testes depois do deploy
Faça na ordem, de preferência numa janela anônima. Marque cada item:

- [ ] **Saúde:** `/saude` mostra `"status":"ok"` e `"banco":"ok"`.
- [ ] **Telas:** abra Início, Login, Financeiro, Universidades, Visto e Localização. Todas carregam; o cadeado do navegador aparece (HTTPS).
- [ ] **Cartões do Início:** o *Conversor de moedas* mostra `€ 1,00 = R$ ...` e "Cotação do dia dd/mm/aaaa · Banco Central Europeu via Frankfurter". Digite `100,50` e troque as moedas (botão ⇄). Se aparecer *"Cotação indisponível agora"*, abra o console (F12): as linhas `[Câmbio] ...` dizem o motivo (HTTP xxx ou erro de rede). O cartão *Simulador de custo de vida* mostra "17 destinos, câmbio e relatório em PDF" e o *Documentos do visto* mostra o selo *"EM BREVE · análise de documentos enviados por você"*. Em 1366x768 o título e os 3 cartões aparecem sem rolar.
- [ ] **Rodapé da Início:** mostra "● Status do sistema: Online" em verde (vem de `/saude`); se o servidor ou o banco falharem, fica cinza "Indisponível". *Privacidade* e *Termos* abrem as páginas `legal/`. O botão *Começar Simulação* abre o Financeiro.
- [ ] **Câmbio do Financeiro:** o quadro *CÂMBIO BRL/EUR* mostra o mesmo valor do conversor da Início, com "cotação do dia dd/mm/aaaa · BCE via Frankfurter". Se aparecer o quadro laranja *"⚠ Cotação estimada, valor fixo de referência; API indisponível"*, a API falhou: veja as linhas `[Câmbio]` no console.
- [ ] **Universidades em destaque (Início):** 3 cartões (Coimbra, TUM, Waterloo) com as fotos de `img/uni-coimbra.jpg`, `img/uni-tum.jpg` e `img/uni-waterloo.jpg` (sem o arquivo, aparecem as iniciais num degradê) e o crédito abaixo da foto. O botão *Ver mais universidades →* abre a página Universidades. Nenhum `undefined`. Os dados ficam em `home/universidadesDestaque.js` (as 3 primeiras aparecem; crédito da foto em `fotoAutor`/`fotoFonte`).
- [ ] **Mapa (Localização):** aparece o mapa do OpenStreetMap (sem a marca "API KEY REQUIRED"), com "© OpenStreetMap contributors" no canto, rótulos *Origem · ...* e *Destino · ...*, linha tracejada e "≈ X km em linha reta". Troque o tema: o mapa escurece e não fica cinza.
- [ ] **Cores do Financeiro:** com orçamento alto, os cartões ficam verdes com ✓; com orçamento baixo, vermelhos com ✕ (*Orçamento insuficiente*). Confira nos temas claro e escuro.
- [ ] **Cadastro:** em Login → *Cadastrar-se Agora*, crie uma conta de teste. Você deve ir para a tela Início e ver **Sair** no menu.
- [ ] **Logout:** clique em **Sair**. O menu volta a mostrar **Entrar**.
- [ ] **Login:** entre com a conta de teste. O menu mostra **Sair**.
- [ ] **Senha fraca:** tente se cadastrar com a senha `12345678`. Deve aparecer *"Essa senha é muito comum..."*.
- [ ] **Trocar senha:** logado, abra **Minha conta** no menu e troque a senha. Deve aparecer *"Senha alterada!..."* e você continua logado. Saia e entre com a senha **nova** (a antiga não deve funcionar).
- [ ] **Outras sessões encerradas:** entre na mesma conta em dois navegadores (ou um normal e um anônimo). Troque a senha em um deles; no outro, recarregue a página: ele deve voltar a mostrar **Entrar**.
- [ ] **Senha errada:** saia e erre a senha 6 vezes. Na 6ª deve aparecer *"Muitas tentativas de login..."*.
- [ ] **Chat sem chave:** abra *Pergunte à IA* e envie uma pergunta. Deve aparecer a mensagem *"A IA ainda não está configurada no servidor."* numa caixinha, sem tela de erro nem travamento.
- [ ] **Universidades:** abra `https://SEU-SITE.onrender.com/universidades`. Deve aparecer uma lista em texto (JSON) com a Universidade de Málaga. A tela **Universidades** (pasta `academico`) usa outra fonte (lista Hipo) e deve buscar normalmente: escolha Portugal e clique em *Aplicar Filtros*.
- [ ] **Premium:** com a conta admin, ative o Premium da conta de teste (trecho acima) e confira em `/api/auth/eu` (logado com a conta de teste) que `"plano":"premium"`.
- [ ] **Banco guarda os dados (Supabase):** crie uma conta de teste e anote o e-mail. Depois **force um reinício**: na página do serviço **malagon**, use a opção *Restart service* (se não achar, *Manual Deploy* → *Deploy latest commit* também reinicia) (ou espere uns 20 minutos sem acessar para o site dormir). Quando voltar, entre com a mesma conta: **ela tem que continuar existindo**. Se a conta sumiu, o site está usando SQLite: confira nos *Logs* se aparece `Banco conectado: PostgreSQL (Supabase)` e se a variável `DATABASE_URL` existe.
- [ ] **Feedback (rota no ar):** no console, rode `fetch("/api/feedback",{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"}).then(r=>r.json()).then(console.log)`. Deve responder *"Envie pergunta, resposta e util (true ou false)."* (a rota está viva e validando).

- [ ] **Progresso do visto na conta:** logado, abra **Visto**, marque 3 itens de um país. Saia, abra outro navegador (ou janela anônima), entre com a mesma conta: os 3 itens aparecem marcados.
- [ ] **Visitante no visto:** sem login, aparece o aviso *"Entre na sua conta para salvar seu progresso..."* e as marcações continuam funcionando (ficam no navegador).
- [ ] **Juntar ao entrar:** sem login, marque 2 itens de um país; depois entre na conta: os 2 itens passam a aparecer também na conta.
- [ ] **Planos:** abra **Planos** no menu, nos temas claro e escuro. Mostra 3 e 10 perguntas por dia e o aviso *"Ainda não estamos cobrando..."*.
- [ ] **Interesse:** clique em *Quero ser Premium* (visitante: digite um e-mail). Aparece *"Obrigado!..."*. Com a conta admin, veja a lista (trecho acima).
- [ ] **Termos e Privacidade:** os links no cadastro e na página Planos abrem as páginas com o aviso *Rascunho*.

**Só quando houver chave da IA** (sem chave o chat não responde, então não dá para testar):
- [ ] **Chat:** a IA responde e cita o órgão oficial nas perguntas de visto.
- [ ] **Feedback:** clique em 👍 ou 👎 numa resposta; aparece *"Obrigado pela avaliação!"*.
- [ ] **Limite de visitante:** sem login, faça 4 perguntas; a 4ª deve ser bloqueada, com o link *Ver planos →*. Depois teste de **outra rede** (ex.: 4G do celular): ela deve ter as próprias 3 perguntas. Se a outra rede já vier bloqueada, avise o desenvolvedor (seria o `TRUST_PROXY`).
- [ ] **Limite logado:** com a conta grátis, o rodapé do chat mostra quantas perguntas restam (10 por dia).
