import { Router } from "express";
import { resumoDoSite } from "../controllers/resumoController.js";

const router = Router();

// GET /api/resumo -> números do site para a tela Início (público, sem dados pessoais)
router.get("/", resumoDoSite);

export default router;
