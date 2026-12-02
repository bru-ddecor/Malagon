import express from "express";
import { registrarFeedback } from "../controllers/feedbackController.js";
import { lerUsuario } from "../middleware/autenticacao.js";

const router = express.Router();

// POST /api/feedback -> lerUsuario só para saber QUEM avaliou (se estiver logado).
// Não exige login: visitante também pode avaliar.
router.post("/", lerUsuario, registrarFeedback);

export default router;
