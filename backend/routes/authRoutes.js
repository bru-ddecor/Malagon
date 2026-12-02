// Rotas de autenticação (Etapa 3). Todas começam com /api/auth.

import express from "express";
import { cadastrar, entrar, sair, quemSouEu, trocarSenha } from "../controllers/authController.js";
import { lerUsuario, exigirLogin } from "../middleware/autenticacao.js";
import { verificarBloqueio, limiteCadastro, contarPelaConta } from "../middleware/limiteLogin.js";

const router = express.Router();

router.post("/cadastro", limiteCadastro, cadastrar); // cria a conta e já entra
router.post("/login", verificarBloqueio, entrar); // confere bloqueio antes de testar a senha
router.post("/logout", sair);                     // apaga o cookie
router.get("/eu", lerUsuario, quemSouEu);         // quem está logado?
// Troca de senha: precisa estar logado; usa o mesmo limite de tentativas do login.
router.post("/senha", lerUsuario, exigirLogin, contarPelaConta, verificarBloqueio, trocarSenha);

export default router;
