// Ações exclusivas de administrador (e-mails da lista ADMIN_EMAILS no .env).

import { Usuario } from "../models/index.js";

const PLANOS = ["gratis", "premium"];

// PATCH /api/admin/usuarios/plano  { email, plano }
// Ativa ou desativa o Premium de um usuário sem precisar mexer no banco.
// (Ainda não há cobrança: o Premium é liberado manualmente pelo admin.)
export async function mudarPlano(req, res) {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const plano = req.body?.plano;

    if (!email || email.length > 254) {
        return res.status(400).json({ mensagem: "Informe o e-mail do usuário." });
    }
    if (!PLANOS.includes(plano)) {
        return res.status(400).json({ mensagem: 'O plano deve ser "gratis" ou "premium".' });
    }

    try {
        const usuario = await Usuario.findOne({ where: { email } });
        if (!usuario) {
            return res.status(404).json({ mensagem: "Nenhum usuário com esse e-mail." });
        }
        await usuario.update({ plano });
        // Registro simples de auditoria: quem mudou e para qual plano (sem senha nem token).
        console.log(`Admin ${req.usuario.id} mudou o plano do usuário ${usuario.id} para ${plano}.`);
        res.json({ mensagem: `Plano de ${usuario.email} agora é "${plano}".`, usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email, plano: usuario.plano } });
    } catch (erro) {
        console.error("Erro ao mudar plano:", erro?.name);
        res.status(500).json({ mensagem: "Erro inesperado no servidor." });
    }
}
