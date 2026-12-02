// POST /api/feedback  { pergunta, resposta, util, token }
// Salva se a resposta da IA foi útil (true) ou não (false) na tabela FeedbackIA.
// Funciona para visitante (usuarioId fica vazio) e para quem está logado.

import { FeedbackIA } from "../models/index.js";
import { conferirAssinatura } from "../services/assinaturaResposta.js";

// Assinaturas já usadas: cada resposta só pode ser avaliada uma vez.
// (Fica na memória; é apagada quando a assinatura expira.)
const jaAvaliadas = new Map(); // assinatura -> expira

export async function registrarFeedback(req, res) {
    const { pergunta, resposta, util, token } = req.body || {};

    if (typeof pergunta !== "string" || typeof resposta !== "string" || typeof util !== "boolean") {
        return res.status(400).json({ mensagem: "Envie pergunta, resposta e util (true ou false)." });
    }
    if (pergunta.length > 2000 || resposta.length > 10000) {
        return res.status(400).json({ mensagem: "Texto grande demais." });
    }

    const conferida = conferirAssinatura(token, pergunta, resposta);
    if (!conferida) {
        return res.status(400).json({ mensagem: "Esta resposta não pode mais ser avaliada." });
    }
    if (jaAvaliadas.has(conferida.assinatura)) {
        return res.status(409).json({ mensagem: "Você já avaliou esta resposta." });
    }

    try {
        await FeedbackIA.create({
            pergunta,
            resposta,
            util,
            usuarioId: req.usuario ? req.usuario.id : null
        });
        jaAvaliadas.set(conferida.assinatura, conferida.expira);
        res.status(201).json({ mensagem: "Obrigado pela avaliação!" });
    } catch (erro) {
        console.error("Erro ao salvar feedback:", erro?.name);
        res.status(500).json({ mensagem: "Erro inesperado no servidor." });
    }
}

setInterval(() => {
    const agora = Date.now();
    for (const [a, expira] of jaAvaliadas) if (expira < agora) jaAvaliadas.delete(a);
}, 60 * 60 * 1000).unref();
