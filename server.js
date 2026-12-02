import path from "path";
import { fileURLToPath } from "url";
import express from "express"; //Aqui importamos o Express, que utilizamos para criar o servidor e a API

// Carrega o arquivo .env (chave da IA etc.) sem precisar de biblioteca extra.
try { process.loadEnvFile(); } catch { /* sem .env: usa variáveis do ambiente (ex.: Render) */ }

import universidadeRoutes from "./backend/routes/universidadeRoutes.js"; //Aqui importamos as rotas de universidade.
import chatRoutes from "./backend/routes/chatRoutes.js"; //Rotas da IA

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express(); //Aqui criamos nossa aplicação Express

app.set("trust proxy", 1); //Necessário em hospedagens (Render etc.) para o IP real do usuário
app.use(express.json({ limit: "20kb" })); //Esse comando permite que o Express interprete dados JSON enviados nas requisições

app.use("/universidades", universidadeRoutes); //Aqui informamos ao Express que as requisições que começarem com /universidades serão encaminhadas para as rotas de universidade.
app.use("/api/chat", chatRoutes); //Requisições para /api/chat vão para a IA

// Entrega o site (HTML/CSS/JS/imagens) pelo próprio servidor.
// Só as pastas públicas: backend, .env e package.json NÃO ficam acessíveis.
for (const pasta of ["home", "login", "financeiro", "academico", "visto", "local", "shared", "img"]) {
  app.use("/" + pasta, express.static(path.join(__dirname, pasta)));
}
app.get("/", (req, res) => res.redirect("/home/home.html"));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
}); //iniciamos o servidor na porta definida (3000 por padrão)
