# CLAUDE.md — Plano de trabalho do projeto Malagon

> Leia este arquivo inteiro antes de mexer em qualquer coisa. Ele é o contrato de trabalho entre o dono do projeto e a IA.

## 1. Contexto
- **Malagon**: plataforma web de planejamento de intercâmbio (custos, universidades, visto, localização) com IA de ajuda ao estudante.
- É o **TCC** de um grupo da Etec Antonio Furlan (Técnico em Desenvolvimento de Sistemas). **Apresentação final: 08/12/2026.**
- O dono do projeto também quer **ganhar dinheiro** com ele: freemium (IA + análise de documentos como visto) e B2B (divulgação de cursos de idiomas/parceiros para os usuários). Meta pessoal: R$ 10 mil até 31/12/2026 (muito ambiciosa; o foco realista é ter o produto funcionando de verdade e iniciar parcerias).
- A parte do dono na documentação do TCC é **API e segurança**: toda mudança deve ser fácil de explicar nessas duas frentes.
- O grupo **não pode apresentar algo que não funcione**. Qualidade e confiabilidade vêm antes de funcionalidade nova.

## 2. Regras de trabalho (obrigatórias)
1. **Responder e comentar o código em português do Brasil**, em linguagem simples. O grupo precisa explicar o código na banca.
2. **Stack atual, não trocar:** HTML/CSS/JS puro no front, Node.js + Express 5 (ES modules) no back, Sequelize como ORM. Não migrar para React nem adicionar frameworks sem pedido.
3. **Mexer o mínimo possível no que já funciona** (as 6 telas). Não refatorar o front por gosto.
4. **Entregar por etapas** (seção 5). Ao fim de cada etapa: resumo do que mudou, arquivos tocados, como testar, e o que ainda falta. Não começar a etapa seguinte sem o dono revisar, exceto se ele pedir.
5. **Testar antes de entregar** (rodar o servidor, chamar as rotas, abrir as páginas num navegador). Dizer claramente o que foi testado e o que não foi.
6. **Segredos nunca vão para o código nem para o Git.** Chaves ficam em `.env` (já no `.gitignore`); manter `.env.example` atualizado.
7. **Não inventar dados.** Valores de visto, custos e regras só entram na IA/site com fonte; quando não houver certeza, dizer isso.
8. Ser honesto sobre limites (prazo, custo, risco). Não prometer lucro; não dizer que algo foi testado se não foi.
9. Não apagar nem sobrescrever o trabalho do grupo; alterações grandes em arquivos existentes são explicadas antes.

## 3. Estado atual do repositório (o que existe) — atualizado em 02/12/2026 (ajustes de front + Supabase)
- **Front:** as 6 telas (`home` — no menu **"Início"**, `login`, `financeiro`, `academico` — no menu **"Universidades"**, `visto`, `local`) + `shared/navbar.*` (tema claro/escuro, mostra "Minha conta" e "Sair" quando logado) + `conta/` (Minha conta) + `planos/` (Grátis x Premium) + `legal/` (Privacidade e Termos, **rascunhos**).
- **Câmbio:** `shared/cotacao.js` (`buscarCotacaoDoDia`) é a única busca de cotação, usada pela Início e pelo Financeiro: `api.frankfurter.dev/v1` primeiro (o que responde em produção), `api.frankfurter.app` como reserva, motivo da falha no console (`[Câmbio]`). No Financeiro, sem API, usa os valores fixos `CAMBIO_FALLBACK` com aviso laranja em destaque.
- `home`: hero logo abaixo do menu (cabe em 1366x768 sem rolar); conversor de moedas compacto (sem cotação, fica desativado com "Cotação indisponível agora"); cartões enxutos Simulador de custo de vida (nº de destinos de `GET /api/resumo`) e Documentos do visto (análise de documentos "em breve"), universidades em `home/universidadesDestaque.js` (7 no arquivo, uma por país do simulador; a Início mostra só as 3 primeiras — Coimbra, TUM, Waterloo — via `QUANTIDADE_NA_INICIO` em `home/home.js`, com fotos locais `img/uni-*.jpg` e crédito em `fotoAutor`/`fotoFonte`; Wikipédia só como reserva para quem não tem foto local; iniciais se falhar) e botão "Ver mais universidades →" para a página Universidades; custo/taxa só aparecem com fonte. Seção de depoimentos removida (era inventada).
- `financeiro`: simulador de custo de vida, câmbio (Frankfurter), comparação de países, PDF; cartões de resultado com verde/laranja/vermelho fortes nos dois temas e ícone ✓/!/✕ que combina com a cor. `academico`: lista Hipo (CDN) + Wikipedia; busca só após filtro (estado inicial explicado). `local`: mapa Leaflet 1.9.4 com tiles do OpenStreetMap (sem chave; filtro CSS no tema escuro; desenho da rota em `local/mapaRota.js`) + Nominatim.
- `visto`: checklist por país; **logado salva na conta** (`/api/progresso-visto`, arquivo `visto/vistoConta.js`), visitante continua no `localStorage`; no primeiro login o progresso do aparelho é juntado à conta.
- **Servidor** (`server.js`, Express 5 ESM): entrega só as pastas públicas, `PORT`, `TRUST_PROXY`, `GET /saude`.
- **Banco (Sequelize):** `DATABASE_URL` → PostgreSQL; **produção: Postgres do Supabase** (só como banco, Session pooler porta 5432, SSL automático com certificado em `DB_SSL_CA`, pool máx. 5; projeto grátis pausa após 7 dias sem uso). O Postgres do Render (`malagon-db`, expira) ficou comentado no `render.yaml` como plano B. Sem `DATABASE_URL`, SQLite local (`DB_STORAGE`); MySQL possível via `DB_DIALECT`. Tabelas criadas no início (`sync` sem apagar). Modelos: `Universidade`, `Usuario`, `ProgressoVisto`, `FeedbackIA`, `InteressePremium`.
- **Login real:** cadastro/login/logout/eu, bcrypt (custo 12), JWT em cookie `httpOnly`, bloqueio após 5 erros, senhas comuns recusadas, **troca de senha** que encerra as outras sessões.
- **Admin** por `ADMIN_EMAILS`: CRUD de universidades, `PATCH /api/admin/usuarios/plano` (liberar Premium à mão), `GET /api/admin/interesse` (lista de interessados no Premium).
- **IA** (`POST /api/chat`, Claude via `ANTHROPIC_MODEL`): limites visitante 3/dia por IP, grátis 10/dia, premium/admin sem limite por pessoa, teto global diário; ancorada nos dados do site (`backend/dados/`); feedback útil/não útil (`/api/feedback`); ao bater o limite, link para `/planos`. **A IA real ainda não foi testada (sem chave/crédito).**
- **Planos:** página com preço de lançamento (R$ 24,90/mês), sem cobrança; botão "Quero ser Premium" só registra interesse.
- **Deploy:** `render.yaml` + passo a passo no `README.md` (inclui "Banco no Supabase"); site no ar no Render. **A conexão com o Supabase real ainda não foi testada** (só simulada localmente).
- **Textos revisados (ajustes-front-4):** Início sem promessas absolutas nem números sem fonte (FAQ, topo, "Simulador de custos", calculadora marcada como "valores de exemplo"); rodapé com status real via `GET /saude` e links para `legal/`; Localização em português, sem o cartão decorativo "Status da rota". O botão do menu agora é "Entrar" (a URL continua /login/login.html); "Checklist" e "Premium" ficam como nomes do site.
- **Ainda falta:** preencher o crédito das fotos `img/uni-*.jpg` (`fotoAutor`/`fotoFonte`; hoje aparece "Foto: ver fonte") e confirmar que podem ser usadas; (opcional) propina/taxa das universidades com fonte oficial; o Financeiro abrir já com o país vindo do link ("Ver custo de vida"); trocar a `DATABASE_URL` do Render para o Supabase e recriar as contas (as do banco do Render não são migradas), cobrança real (gateway, termos revisados, LGPD, MEI), revisão jurídica das páginas `legal/` e e-mail de contato, recuperar senha ("Esqueceu a senha?" está como "em breve"), excluir conta pelo site, recursos "em breve" do Premium (análise de documentos, relatórios), limites guardados só na memória (zeram ao reiniciar), Etapa 8 de negócio (proposta B2B, documentação de API/segurança, roteiro da apresentação).

## 4. Decisões em aberto (perguntar ao dono, não assumir)
- Provedor e modelo da IA do site (hoje Claude via `ANTHROPIC_MODEL`; Haiku barato, Sonnet mais preciso). Trocar provedor exige reescrever só `iaService.js`.
- Banco de produção: o grupo planejava **MySQL**. SQLite serve para desenvolvimento, mas em hospedagem gratuita pode perder dados. Pedir o esquema `.sql` do grupo, se existir.
- Hospedagem (Render, Railway ou outra) e plano (gratuito "dorme"; para vender, preferir um que não durma).
- Preço do Premium (sugestão inicial: R$ 24,90/mês) e gateway de pagamento (Mercado Pago, Stripe ou Pix).

## 5. Etapas (cada uma termina com entrega + revisão do dono)

### Etapa 1 — Base limpa e rodando
- Reaplicar na `main` a versão de trabalho (servidor, IA, chat) caso o repositório esteja no estado antigo.
- Garantir `npm install` + `npm start` funcionando do zero; conferir `package.json` (dependências reais: express, sequelize, banco, bcrypt, jsonwebtoken, cookie-parser, etc.).
- **Aceite:** abrir `http://localhost:3000` e navegar pelas 6 telas sem erro no console (exceto serviços externos fora do ar).

### Etapa 2 — Sequelize de verdade + modelos
- `backend/config/database.js`: Sequelize lendo `DB_DIALECT`, `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` do `.env`; SQLite local por padrão, MySQL em produção.
- Modelos: `Universidade`, `Usuario` (nome, email único, senhaHash, plano `gratis|premium`, criadoEm), `ProgressoVisto` (usuário, país, item, concluído), `FeedbackIA` (usuário opcional, pergunta, resposta, útil sim/não).
- Reescrever `universidadeModel/Controller/Routes` com CRUD real e validação.
- **Aceite:** criar/listar/editar/apagar universidade via API; tabelas criadas automaticamente.

### Etapa 3 — Login e cadastro reais (foco em segurança)
- `POST /api/auth/cadastro`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/eu`.
- Senha com **bcrypt** (nunca em texto); sessão com **JWT em cookie `httpOnly`, `SameSite=Lax`, `Secure` em produção**; segredo em `JWT_SECRET`.
- Validação de entrada (e-mail, tamanho de senha), **limite de tentativas** de login, mensagens de erro que não revelam se o e-mail existe, nada sensível em log.
- Ligar `login/login.js` à API (cadastro e login); navbar mostra "Sair" quando logado; páginas de uso pessoal redirecionam se não logado (decidir com o dono quais).
- **Aceite:** criar conta, entrar, sair, tentar senha errada várias vezes e ver o bloqueio.

### Etapa 4 — IA ancorada, útil e confiável
- Trocar a identificação do limite diário de IP para **usuário logado** (visitante continua por IP, com limite menor, se o dono quiser).
- Injetar no contexto da IA os dados do próprio site (checklist de visto e custos por país), para as respostas baterem com as telas. A IA deve **citar a fonte oficial** e dizer quando não tem certeza.
- Botão "útil / não útil" em cada resposta, salvando em `FeedbackIA`.
- **Aceite:** perguntas reais sobre visto e custo respondem de forma coerente com o site; feedback gravado; erro da IA não consome a pergunta.

### Etapa 5 — Progresso do visto na conta
- Salvar o checklist por usuário/país no banco (`ProgressoVisto`) e manter o `localStorage` só como visitante.
- **Aceite:** marcar itens, sair, entrar em outro navegador e ver o progresso.

### Etapa 6 — Plano grátis x Premium
- Tela de planos (grátis x premium), limites ligados ao campo `plano` do usuário.
- Cobrança real **fora do escopo até** haver gateway, termos de uso e política de privacidade (LGPD) prontos. Para a banca: demonstrar o fluxo com ativação manual do Premium (flag no banco), deixando claro que ainda não cobra.
- **Aceite:** usuário grátis bloqueado após o limite; Premium sem limite.

### Etapa 7 — Deploy
- Preparar para hospedagem: variáveis de ambiente, banco persistente, `trust proxy`, HTTPS, health-check, checklist passo a passo para o dono executar (criar conta, conectar repositório, variáveis).
- **Aceite:** site acessível por URL pública, login e IA funcionando em produção.

### Etapa 8 — Negócio e apresentação
- Proposta B2B de 1 página (dados da pesquisa: 23 respostas, 87% usariam, 91,3% sentem falta de um lugar que centralize essas informações) + lista de empresas-alvo e texto de abordagem (agências de intercâmbio, escolas de idiomas, câmbio, seguro viagem), com oferta de piloto gratuito e comissão por lead.
- Documentação da parte do dono: **APIs usadas** (externas e internas) e **medidas de segurança** implementadas.
- Roteiro de apresentação para 08/12 com plano B caso a internet ou a IA falhem (ex.: prints e vídeo curto da demonstração).

## 6. APIs a documentar (parte "API e segurança")
- **Externas:** Frankfurter (câmbio), Wikipedia REST (resumo de universidade), lista Hipo de universidades via jsDelivr (CDN), Nominatim/OpenStreetMap (busca de cidades; verificar a política de uso antes de produção), biblioteca de mapa do `local` (CDN) e a API da IA escolhida.
- **Internas:** `/universidades`, `/api/auth/*`, `/api/chat`, `/api/progresso-visto`, `/api/feedback`.
- **Segurança a registrar:** hash de senha, cookie httpOnly, validação e limite de tamanho de entrada, limite diário e de tentativas, chave de API só no servidor, só pastas públicas servidas, `.env` fora do Git, tratamento de erro sem vazar detalhes internos.

## 7. Riscos conhecidos
- Prazo de 8 dias: se apertar, a ordem de prioridade é **3 (login) > 4 (IA) > 7 (deploy) > 5 > 6 > 8**.
- Dependência de serviços externos gratuitos (podem cair ou limitar). Ter plano B visual para a banca.
- Respostas de IA sobre visto podem errar: sempre com aviso e fonte oficial.
- Lucro até 31/12 é improvável; não prometer. Cobrar de verdade exige gateway, termos e provavelmente MEI.

## 8. Definição de pronto (dia 08/12)
Site no ar por URL pública; criar conta e entrar; usar a IA com limite do plano grátis; checklist de visto salvo na conta; tela de planos; documentação de API e segurança; proposta B2B enviada a pelo menos algumas empresas; roteiro de apresentação ensaiado.
