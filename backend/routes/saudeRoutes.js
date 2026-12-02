// GET /saude -> "health-check": a hospedagem (Render) chama esta rota de tempos em tempos
// para saber se o site está vivo. Também serve para o dono conferir depois do deploy.
// Segurança: não mostra versão, variáveis, caminhos nem erros internos.

import express from "express";
import { sequelize } from "../models/index.js";

const router = express.Router();

router.get("/", async (req, res) => {
    let banco = "ok";
    try {
        await sequelize.authenticate(); // testa se o banco responde
    } catch {
        banco = "erro";
    }
    // 200 = tudo certo; 503 = servidor de pé, mas sem banco (a hospedagem entende como problema)
    res.status(banco === "ok" ? 200 : 503).json({
        status: banco === "ok" ? "ok" : "com problema",
        banco,
        ia: process.env.ANTHROPIC_API_KEY ? "configurada" : "sem chave", // só diz SE existe, nunca a chave
        horario: new Date().toISOString()
    });
});

export default router;
