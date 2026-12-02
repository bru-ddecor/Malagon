// Sessão do usuário: cria o token JWT e confere se ele ainda vale.
//
// Detalhe de segurança: dentro do token vai uma "marca da senha" (sv), calculada a partir
// do hash da senha atual. Quando o usuário TROCA a senha, a marca muda e todos os tokens
// antigos (de outros navegadores, ou de alguém que tinha roubado a senha) deixam de valer.
// A marca não revela nada da senha: é um HMAC com o segredo do servidor, cortado em 16 caracteres.

import crypto from "crypto";
import jwt from "jsonwebtoken";
import { authConfig } from "../config/auth.js";

export function marcaDaSenha(senhaHash) {
    return crypto.createHmac("sha256", authConfig.jwtSegredo)
        .update("sessao|" + senhaHash)
        .digest("hex")
        .slice(0, 16);
}

// Cria o token e coloca no cookie httpOnly da resposta.
export function iniciarSessao(res, usuario) {
    // No token vão só o id ("sub") e a marca da senha ("sv"). Nada de senha ou dado pessoal.
    const token = jwt.sign({ sub: usuario.id, sv: marcaDaSenha(usuario.senhaHash) }, authConfig.jwtSegredo, {
        algorithm: "HS256",
        expiresIn: authConfig.jwtValidade
    });
    res.cookie(authConfig.nomeCookie, token, authConfig.cookie);
}

// O token só vale se a marca bater com a senha ATUAL do usuário.
export function tokenAindaVale(dadosToken, usuario) {
    return Boolean(usuario) && dadosToken.sv === marcaDaSenha(usuario.senhaHash);
}
