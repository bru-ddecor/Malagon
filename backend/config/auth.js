// Configurações do login (Etapa 3).
// O segredo do JWT fica no .env (JWT_SECRET) e NUNCA no código.

import crypto from "crypto";

const emProducao = process.env.NODE_ENV === "production";

let segredo = process.env.JWT_SECRET;

if (!segredo || segredo.length < 32) {
    if (emProducao) {
        // Em produção, sem segredo forte o servidor nem sobe: é mais seguro parar.
        throw new Error("Defina JWT_SECRET no .env com pelo menos 32 caracteres.");
    }
    // Em desenvolvimento, gera um segredo aleatório temporário.
    // Consequência: ao reiniciar o servidor, todos precisam entrar de novo.
    segredo = crypto.randomBytes(48).toString("hex");
    console.warn("Aviso: JWT_SECRET não definido no .env. Usando um segredo temporário (só para desenvolvimento).");
}

export const authConfig = {
    jwtSegredo: segredo,
    jwtValidade: "7d",                    // o login vale por 7 dias
    nomeCookie: "malagon_sessao",
    // Cookie da sessão:
    //  httpOnly -> o JavaScript da página não consegue ler (protege contra roubo por XSS)
    //  sameSite "lax" -> o navegador não manda o cookie em POSTs vindos de outros sites (protege contra CSRF)
    //  secure -> em produção, só trafega por HTTPS
    cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: emProducao,
        maxAge: 7 * 24 * 60 * 60 * 1000,  // 7 dias, em milissegundos
        path: "/"
    },
    custoBcrypt: 12,                      // quanto maior, mais lento para um atacante testar senhas
    senhaMin: 8,
    senhaMax: 72,                         // o bcrypt só usa os primeiros 72 bytes
    // Limite de tentativas de login erradas
    maxTentativas: Number(process.env.LOGIN_MAX_TENTATIVAS) || 5,
    bloqueioMinutos: Number(process.env.LOGIN_BLOQUEIO_MINUTOS) || 15
};
