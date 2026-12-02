// Rotas de administrador. Todas começam com /api/admin
// e exigem login de um e-mail da lista ADMIN_EMAILS (401 sem login, 403 se não for admin).

import express from "express";
import { mudarPlano } from "../controllers/adminController.js";
import { lerUsuario, exigirAdmin } from "../middleware/autenticacao.js";

const router = express.Router();

router.use(lerUsuario, exigirAdmin); // vale para todas as rotas abaixo

router.patch("/usuarios/plano", mudarPlano);

export default router;
