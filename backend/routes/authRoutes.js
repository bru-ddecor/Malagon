// Rotas de autenticação (Etapa 3). Todas começam com /api/auth.

import express from "express";
import { cadastrar, entrar, sair, quemSouEu } from "../controllers/authController.js";
import { lerUsuario } from "../middleware/autenticacao.js";
import { verificarBloqueio, limiteCadastro } from "../middleware/limiteLogin.js";

const router = express.Router();

router.post("/cadastro", limiteCadastro, cadastrar); // cria a conta e já entra
router.post("/login", verificarBloqueio, entrar); // confere bloqueio antes de testar a senha
router.post("/logout", sair);                     // apaga o cookie
router.get("/eu", lerUsuario, quemSouEu);         // quem está logado?

export default router;
