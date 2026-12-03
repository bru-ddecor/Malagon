// Rotas de planos. Começam com /api/planos.

import express from "express";
import { limitesDosPlanos, registrarInteresse, limiteInteresse } from "../controllers/planosController.js";
import { lerUsuario } from "../middleware/autenticacao.js";

const router = express.Router();

router.get("/limites", limitesDosPlanos);

// "Quero ser Premium": visitante ou logado; no máximo 20 registros válidos por hora por rede.
router.post("/interesse", limiteInteresse.verificar, lerUsuario, registrarInteresse);

export default router;
