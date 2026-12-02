// Middlewares de autenticação: descobrem quem está logado pelo cookie.

import jwt from "jsonwebtoken";
import { authConfig } from "../config/auth.js";
import { Usuario } from "../models/index.js";
import { tokenAindaVale } from "../services/sessao.js";

// Lê o cookie da sessão. Se o token for válido, coloca o usuário em req.usuario.
// Se não houver token (ou for inválido/expirado), segue como visitante.
export async function lerUsuario(req, res, next) {
    req.usuario = null;
    const token = req.cookies?.[authConfig.nomeCookie];
    if (!token) return next();

    try {
        // verify confere a assinatura: se alguém alterar o token, ele é rejeitado.
        const dados = jwt.verify(token, authConfig.jwtSegredo, { algorithms: ["HS256"] });
        // Busca no banco para ter os dados atualizados (ex.: plano) e saber se a conta ainda existe.
        const usuario = await Usuario.findByPk(dados.sub);
        // Se a senha foi trocada depois que este token foi criado, ele não vale mais.
        req.usuario = tokenAindaVale(dados, usuario) ? usuario : null;
    } catch {
        req.usuario = null; // token inválido ou expirado: trata como visitante
    }
    next();
}

// Bloqueia a rota para quem não está logado (resposta 401).
export function exigirLogin(req, res, next) {
    if (!req.usuario) {
        return res.status(401).json({ mensagem: "Você precisa entrar na sua conta." });
    }
    next();
}

// Bloqueia a rota para quem não é administrador.
// Sem login -> 401 (precisa entrar). Logado mas não admin -> 403 (proibido).
// Use sempre depois de lerUsuario.
export function exigirAdmin(req, res, next) {
    if (!req.usuario) {
        return res.status(401).json({ mensagem: "Você precisa entrar na sua conta." });
    }
    if (!ehAdmin(req.usuario)) {
        return res.status(403).json({ mensagem: "Apenas administradores podem fazer isso." });
    }
    next();
}

// Diz se o usuário é administrador (e-mail na lista ADMIN_EMAILS do .env).
export function ehAdmin(usuario) {
    return Boolean(usuario) && authConfig.adminEmails.includes(usuario.email.toLowerCase());
}
