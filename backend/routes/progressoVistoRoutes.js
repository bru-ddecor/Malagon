// Rotas do progresso do visto. Todas começam com /api/progresso-visto e exigem login.

import express from "express";
import { listarProgresso, salvarItem } from "../controllers/progressoVistoController.js";
import { lerUsuario, exigirLogin } from "../middleware/autenticacao.js";

const router = express.Router();

router.use(lerUsuario, exigirLogin); // sem login -> 401

router.get("/", listarProgresso); // ?pais=ES
router.put("/", salvarItem);      // { pais, item, concluido }

export default router;
