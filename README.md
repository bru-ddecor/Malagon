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
- Configuração: backend/config/database.js (lê `DB_DIALECT`, `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` do .env)
- **SQLite (padrão):** um arquivo só, no caminho de `DB_STORAGE` (padrão `malagon.sqlite`, fora do Git). A pasta é criada se não existir.
  - ⚠️ **SQLite sem disco persistente PERDE OS DADOS quando o servidor reinicia.** No Render grátis isso acontece a cada deploy e sempre que o site "dorme" (cerca de 15 min sem acesso): contas, feedbacks e universidades cadastradas somem. Para guardar dados de verdade, use um disco persistente (plano pago do Render, `DB_STORAGE=/var/data/malagon.sqlite`) ou MySQL.
- **MySQL:** `DB_DIALECT=mysql` + `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` (e `DB_SSL=true` se o provedor exigir conexão criptografada). O Render não oferece MySQL; seria um serviço externo. *O MySQL ainda não foi testado neste projeto.*
- Modelos: backend/models (Universidade, Usuario, ProgressoVisto, FeedbackIA). As tabelas são criadas ao iniciar o servidor.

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
| POST | `/api/chat` | não | IA (visitante 3/dia, grátis 10/dia, premium/admin ilimitado, teto global/dia) |
| POST | `/api/feedback` | não | `{ pergunta, resposta, util, token }` avalia uma resposta da IA |
| PATCH | `/api/admin/usuarios/plano` | admin | `{ email, plano }` muda o plano (`gratis` ou `premium`) |
| GET | `/saude` | não | health-check: `{ status, banco, ia, horario }` (sem dados sensíveis) |

## Segurança do login
- Senha com bcrypt (custo 12); só o hash vai para o banco e ele nunca sai na API.
- Sessão: JWT (validade 7 dias) em cookie `httpOnly`, `SameSite=Lax`, `Secure` em produção. Segredo em `JWT_SECRET` (em produção o servidor recusa segredo vazio, curto ou de exemplo).
- Validação de nome, e-mail e senha (8 a 72 caracteres).
- 5 senhas erradas (mesmo e-mail + IP) bloqueiam o login por 15 minutos; limite extra por IP e de 10 cadastros/hora por IP.
- Mesma mensagem para "e-mail não existe" e "senha errada" (e mesmo tempo de resposta).
- Logs sem senha, hash, token ou e-mail.

---

# Colocar o site no ar (Render) — passo a passo para iniciantes

> Você **não precisa instalar nada** no computador. Tudo é feito pelo navegador.
> Os nomes dos botões do Render podem mudar um pouco com o tempo; procure pelo texto mais parecido.

## Antes de começar: entenda o plano grátis
- **Ele "dorme":** depois de uns 15 minutos sem ninguém acessar, o site desliga. O próximo acesso demora perto de 1 minuto para acordar. **No dia da banca, abra o site uns minutos antes.**
- **Ele não guarda arquivos:** o banco SQLite fica num arquivo, e esse arquivo **é apagado** quando o site dorme, reinicia ou recebe deploy novo. Ou seja: **contas criadas somem**. Para a demonstração, crie as contas logo antes de apresentar. Para usar de verdade (vender), é preciso um plano pago com disco persistente ou um banco MySQL externo.

## Passo 0 — O código precisa estar na `main`
O Render vai usar a branch `main` do repositório `lucasfreirecardozo-ops/malagon-app`. Junte as branches das etapas na `main` (pelos Pull Requests no GitHub) antes de criar o serviço. Como cada etapa foi criada em cima da anterior, a `etapa-7-deploy` já contém todas.

## Passo 1 — Criar a conta e o serviço
1. Entre em **render.com** e crie uma conta usando **"GitHub"** (é o mais fácil).
2. Quando o Render pedir, autorize o acesso ao repositório **`malagon-app`**.
3. No painel, clique em **New +** → **Blueprint**.
4. Escolha o repositório **`lucasfreirecardozo-ops/malagon-app`**. O Render vai ler o arquivo `render.yaml` e mostrar o serviço **malagon** (plano Free).
5. Ele vai pedir as variáveis marcadas para preencher:
   - **`ADMIN_EMAILS`**: o seu e-mail (e de quem mais for admin), separados por vírgula. Ex.: `voce@gmail.com,colega@gmail.com`
   - **`ANTHROPIC_API_KEY`**: **deixe em branco** enquanto não tiver chave. Se o Render não deixar em branco, coloque qualquer coisa e depois **apague essa variável** em *Environment* (com valor falso, a IA mostra "indisponível" em vez de "ainda não configurada").
6. Clique em **Apply** (ou *Create*). O primeiro deploy leva alguns minutos. Acompanhe em **Logs**; quando aparecer `Servidor rodando`, está no ar.

As outras variáveis já vêm prontas do `render.yaml`:
| Variável | Valor | Para quê |
|---|---|---|
| `NODE_ENV` | `production` | cookie seguro (HTTPS) e checagem forte do segredo |
| `TRUST_PROXY` | `1` | pegar o IP real do usuário atrás do proxy do Render |
| `JWT_SECRET` | gerado pelo Render | segredo do login; ninguém precisa digitar |
| `IA_LIMITE_VISITANTE` | `3` | perguntas/dia de quem não tem conta |
| `IA_LIMITE_GLOBAL_DIA` | `300` | teto de perguntas/dia no site todo (custo) |
| `DB_STORAGE` | `malagon.sqlite` | arquivo do banco (no plano grátis, temporário) |

Para mudar qualquer uma depois: serviço **malagon** → **Environment** → editar → **Save** (o site reinicia sozinho).

**Plano B (sem Blueprint):** *New +* → *Web Service* → escolha o repositório → Branch `main`, Runtime `Node`, Build Command `npm ci`, Start Command `npm start`, Instance Type `Free` → em *Environment Variables* adicione as variáveis da tabela acima (para `JWT_SECRET` use o botão *Generate*, se aparecer) → em *Advanced*, Health Check Path `/saude` → *Create Web Service*.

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
3. ⚠️ **No plano grátis o banco é apagado quando o site reinicia/dorme**: refaça a conta de admin depois de cada reinício, antes de passar o link para alguém.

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

## Checklist de testes depois do deploy
Faça na ordem, de preferência numa janela anônima. Marque cada item:

- [ ] **Saúde:** `/saude` mostra `"status":"ok"` e `"banco":"ok"`.
- [ ] **Telas:** abra Home, Login, Financeiro, Acadêmico, Visto e Localização. Todas carregam; o cadeado do navegador aparece (HTTPS).
- [ ] **Cadastro:** em Login → *Cadastrar-se Agora*, crie uma conta de teste. Você deve ir para a Home e ver **Sair** no menu.
- [ ] **Logout:** clique em **Sair**. O menu volta a mostrar **Login**.
- [ ] **Login:** entre com a conta de teste. O menu mostra **Sair**.
- [ ] **Senha errada:** saia e erre a senha 6 vezes. Na 6ª deve aparecer *"Muitas tentativas de login..."*.
- [ ] **Chat sem chave:** abra *Pergunte à IA* e envie uma pergunta. Deve aparecer a mensagem *"A IA ainda não está configurada no servidor."* numa caixinha, sem tela de erro nem travamento.
- [ ] **Universidades:** abra `https://SEU-SITE.onrender.com/universidades`. Deve aparecer uma lista em texto (JSON) com a Universidade de Málaga. A tela **Acadêmico** usa outra fonte (lista Hipo) e deve buscar normalmente.
- [ ] **Premium:** com a conta admin, ative o Premium da conta de teste (trecho acima) e confira em `/api/auth/eu` (logado com a conta de teste) que `"plano":"premium"`.
- [ ] **Feedback (rota no ar):** no console, rode `fetch("/api/feedback",{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"}).then(r=>r.json()).then(console.log)`. Deve responder *"Envie pergunta, resposta e util (true ou false)."* (a rota está viva e validando).

**Só quando houver chave da IA** (sem chave o chat não responde, então não dá para testar):
- [ ] **Chat:** a IA responde e cita o órgão oficial nas perguntas de visto.
- [ ] **Feedback:** clique em 👍 ou 👎 numa resposta; aparece *"Obrigado pela avaliação!"*.
- [ ] **Limite de visitante:** sem login, faça 4 perguntas; a 4ª deve ser bloqueada. Depois teste de **outra rede** (ex.: 4G do celular): ela deve ter as próprias 3 perguntas. Se a outra rede já vier bloqueada, avise o desenvolvedor (seria o `TRUST_PROXY`).
- [ ] **Limite logado:** com a conta grátis, o rodapé do chat mostra quantas perguntas restam (10 por dia).
