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
- Padrão: SQLite no arquivo `malagon.sqlite` (fora do Git). MySQL: `DB_DIALECT=mysql` + dados de acesso.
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
| GET | `/api/auth/eu` | não | `{ logado, usuario }` |
| POST | `/api/chat` | não | IA (visitante 3/dia, grátis 10/dia, premium/admin ilimitado, teto global/dia) |
| POST | `/api/feedback` | não | `{ pergunta, resposta, util, token }` avalia uma resposta da IA |

## Segurança do login
- Senha com bcrypt (custo 12); só o hash vai para o banco e ele nunca sai na API.
- Sessão: JWT (validade 7 dias) em cookie `httpOnly`, `SameSite=Lax`, `Secure` em produção. Segredo em `JWT_SECRET` (em produção o servidor recusa segredo vazio, curto ou de exemplo).
- Validação de nome, e-mail e senha (8 a 72 caracteres).
- 5 senhas erradas (mesmo e-mail + IP) bloqueiam o login por 15 minutos; limite extra por IP e de 10 cadastros/hora por IP.
- Mesma mensagem para "e-mail não existe" e "senha errada" (e mesmo tempo de resposta).
- Logs sem senha, hash, token ou e-mail.
