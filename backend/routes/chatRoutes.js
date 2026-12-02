import express from "express";
import { conversar } from "../controllers/chatController.js";
import { limiteDiario } from "../middleware/limiteDiario.js";
import { lerUsuario } from "../middleware/autenticacao.js";

const router = express.Router();

// POST /api/chat  ->  { mensagens: [{ role, content }, ...] }
// lerUsuario vem antes para o limite saber se é visitante, grátis ou premium.
router.post("/", lerUsuario, limiteDiario, conversar);

export default router;
