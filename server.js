import path from "path";
import { fileURLToPath } from "url";
import express from "express"; //Aqui importamos o Express, que utilizamos para criar o servidor e a API
import cookieParser from "cookie-parser"; //Lê os cookies da requisição (usado no login)

// Carrega o arquivo .env (chave da IA etc.) sem precisar de biblioteca extra.
try { process.loadEnvFile(); } catch { /* sem .env: usa variáveis do ambiente (ex.: Render) */ }

import universidadeRoutes from "./backend/routes/universidadeRoutes.js"; //Aqui importamos as rotas de universidade.
import chatRoutes from "./backend/routes/chatRoutes.js"; //Rotas da IA
import authRoutes from "./backend/routes/authRoutes.js"; //Rotas de cadastro e login
import feedbackRoutes from "./backend/routes/feedbackRoutes.js"; //Avaliação das respostas da IA
import adminRoutes from "./backend/routes/adminRoutes.js"; //Ações de administrador (ex.: ativar Premium)
import saudeRoutes from "./backend/routes/saudeRoutes.js"; //Health-check para a hospedagem
import progressoVistoRoutes from "./backend/routes/progressoVistoRoutes.js"; //Checklist de visto salvo na conta
import planosRoutes from "./backend/routes/planosRoutes.js"; //Planos e "Quero ser Premium"
import resumoRoutes from "./backend/routes/resumoRoutes.js"; //Números reais para os cartões da tela Início
import { iniciarBanco } from "./backend/models/index.js"; //Conexão com o banco (Sequelize)

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express(); //Aqui criamos nossa aplicação Express

// Em hospedagens (Render etc.) há um "proxy" na frente do servidor; com TRUST_PROXY=1
// o Express usa o IP real do usuário. Sem proxy (rodando local), fica DESLIGADO:
// senão qualquer um mandaria um cabeçalho X-Forwarded-For falso e "trocaria de IP"
// para burlar o limite da IA e o bloqueio de login.
if (process.env.TRUST_PROXY) app.set("trust proxy", Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);
app.use(express.json({ limit: "20kb" })); //Esse comando permite que o Express interprete dados JSON enviados nas requisições
app.use(cookieParser()); //Permite ler o cookie da sessão em req.cookies

app.use("/universidades", universidadeRoutes); //Aqui informamos ao Express que as requisições que começarem com /universidades serão encaminhadas para as rotas de universidade.
app.use("/api/chat", chatRoutes); //Requisições para /api/chat vão para a IA
app.use("/api/auth", authRoutes); //Cadastro, login, logout e "quem sou eu"
app.use("/api/feedback", feedbackRoutes); //Botão "útil / não útil" do chat
app.use("/api/admin", adminRoutes); //Só administradores (ADMIN_EMAILS)
app.use("/saude", saudeRoutes); //GET /saude -> o site está no ar?
app.use("/api/progresso-visto", progressoVistoRoutes); //Progresso do visto (exige login)
app.use("/api/planos", planosRoutes); //Limites dos planos e registro de interesse
app.use("/api/resumo", resumoRoutes); //Resumo público do site (tela Início)

// Entrega o site (HTML/CSS/JS/imagens) pelo próprio servidor.
// Só as pastas públicas: backend, .env e package.json NÃO ficam acessíveis.
for (const pasta of ["home", "login", "financeiro", "academico", "visto", "local", "conta", "planos", "legal", "shared", "img"]) {
  app.use("/" + pasta, express.static(path.join(__dirname, pasta)));
}
app.get("/", (req, res) => res.redirect("/home/home.html"));
app.get(["/planos", "/planos/"], (req, res) => res.redirect("/planos/planos.html")); //endereço curto: /planos

// Tratamento de erros (ex.: JSON mal formado ou grande demais).
// Responde uma mensagem simples, sem mostrar detalhes internos do servidor.
app.use((erro, req, res, next) => {
  const status = erro.status || erro.statusCode || 500;
  if (status >= 500) console.error("Erro no servidor:", erro.name);
  res.status(status).json({ mensagem: status >= 500 ? "Erro inesperado no servidor." : "Requisição inválida." });
});

//Conecta no banco e cria as tabelas antes de aceitar requisições.
//Se o banco não responder, o servidor para (a mensagem curta já saiu no log, sem senha).
try {
  await iniciarBanco();
} catch {
  process.exit(1);
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
}); //iniciamos o servidor na porta definida (3000 por padrão)
