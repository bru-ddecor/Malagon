import express from "express";
import { conversar } from "../controllers/chatController.js";
import { limiteDiario } from "../middleware/limiteDiario.js";

const router = express.Router();

// POST /api/chat  ->  { mensagens: [{ role, content }, ...] }
router.post("/", limiteDiario, conversar);

export default router;
