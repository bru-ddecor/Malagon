// Planos (Etapa 6) — SEM COBRANÇA REAL.
// O Premium ainda é liberado manualmente pelo admin; aqui só medimos o interesse.

import { iaConfig } from "../config/ia.js";
import { InteressePremium } from "../models/index.js";
import { limitePorRede } from "../middleware/limitePorRede.js";

// No máximo 20 registros válidos de interesse por hora, por rede.
export const limiteInteresse = limitePorRede({
    maximo: 20,
    janelaMinutos: 60,
    mensagem: "Muitos registros feitos a partir desta rede. Tente mais tarde."
});

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// GET /api/planos/limites -> números reais usados pelo servidor,
// para a página de planos nunca mostrar um limite diferente do que vale de verdade.
export function limitesDosPlanos(req, res) {
    res.json({
        iaVisitantePorDia: iaConfig.limiteVisitantePorDia,
        iaGratisPorDia: iaConfig.limiteGratisPorDia
    });
}

// POST /api/planos/interesse  { email? }
// Logado: usa o e-mail da conta (o enviado é ignorado). Visitante: precisa informar o e-mail.
// A resposta é a MESMA se o e-mail já estava na lista: assim ninguém descobre quem já se inscreveu.
export async function registrarInteresse(req, res) {
    const email = req.usuario
        ? req.usuario.email
        : (typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "");

    if (!REGEX_EMAIL.test(email) || email.length > 254) {
        return res.status(400).json({ mensagem: "Informe um e-mail válido." });
    }

    limiteInteresse.contar(req); // pedido válido: conta no limite da rede

    try {
        const [registro, criado] = await InteressePremium.findOrCreate({
            where: { email },
            defaults: { usuarioId: req.usuario ? req.usuario.id : null }
        });
        // Se a pessoa se inscreveu como visitante e depois voltou logada, ligamos à conta.
        if (!criado && !registro.usuarioId && req.usuario) await registro.update({ usuarioId: req.usuario.id });
        res.status(201).json({ mensagem: "Obrigado! Registramos seu interesse no Premium. Avisaremos quando ele estiver disponível." });
    } catch (erro) {
        if (erro?.name === "SequelizeUniqueConstraintError") {
            // Dois envios quase ao mesmo tempo: o segundo bate no e-mail único. Tudo bem.
            return res.status(201).json({ mensagem: "Obrigado! Registramos seu interesse no Premium. Avisaremos quando ele estiver disponível." });
        }
        console.error("Erro ao registrar interesse:", erro?.name);
        res.status(500).json({ mensagem: "Erro inesperado no servidor." });
    }
}

// GET /api/admin/interesse (só admin) -> { total, interessados: [...] }, mais recentes primeiro.
export async function listarInteresse(req, res) {
    try {
        const lista = await InteressePremium.findAll({
            order: [["criadoEm", "DESC"]],
            attributes: ["email", "usuarioId", "criadoEm"]
        });
        res.json({ total: lista.length, interessados: lista });
    } catch (erro) {
        console.error("Erro ao listar interesse:", erro?.name);
        res.status(500).json({ mensagem: "Erro inesperado no servidor." });
    }
}
