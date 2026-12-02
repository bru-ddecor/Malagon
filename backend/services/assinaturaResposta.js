// Assinatura das respostas da IA (usada no botão "útil / não útil").
//
// Problema: se o POST /api/feedback aceitasse qualquer texto, alguém poderia
// encher o banco com perguntas e respostas inventadas.
// Solução: quando a IA responde, o servidor gera uma "assinatura" (HMAC) da
// pergunta + resposta, usando um segredo que só o servidor conhece.
// No feedback, o servidor confere a assinatura: se o texto foi alterado, ela não bate.
// A assinatura vale por 24 horas.

import crypto from "crypto";
import { authConfig } from "../config/auth.js";

const VALIDADE_MS = 24 * 60 * 60 * 1000;
// Chave própria para esta função, derivada do segredo do servidor.
const CHAVE = crypto.createHash("sha256").update("feedback-ia|" + authConfig.jwtSegredo).digest();

function calcular(expira, pergunta, resposta) {
    return crypto.createHmac("sha256", CHAVE)
        .update(`${expira}|${pergunta}|${resposta}`)
        .digest("hex");
}

// Gera o token "expira.assinatura" que vai junto da resposta da IA.
export function assinarResposta(pergunta, resposta) {
    const expira = Date.now() + VALIDADE_MS;
    return `${expira}.${calcular(expira, pergunta, resposta)}`;
}

// Confere o token. Devolve a assinatura (para evitar voto repetido) ou null se for inválido.
export function conferirAssinatura(token, pergunta, resposta) {
    if (typeof token !== "string") return null;
    const [expiraTexto, assinatura] = token.split(".");
    const expira = Number(expiraTexto);
    if (!Number.isFinite(expira) || expira < Date.now() || !/^[0-9a-f]{64}$/.test(assinatura || "")) return null;

    const esperada = calcular(expira, pergunta, resposta);
    // timingSafeEqual compara sem "vazar" pelo tempo quantos caracteres batem.
    const ok = crypto.timingSafeEqual(Buffer.from(esperada, "hex"), Buffer.from(assinatura, "hex"));
    return ok ? { assinatura, expira } : null;
}
