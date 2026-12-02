import { iaConfig } from "../config/ia.js";

// Limite de perguntas por dia para a IA (Etapa 4).
//  - Visitante (sem login): contado pelo IP. Limite: IA_LIMITE_VISITANTE (padrão 3).
//  - Logado no plano grátis: contado pelo id da conta. Limite: IA_LIMITE_GRATIS (padrão 10).
//    Assim trocar de rede ou de navegador não "zera" o limite de quem tem conta.
//  - Premium: sem limite.
// Precisa rodar DEPOIS do middleware lerUsuario (que preenche req.usuario).
// Obs.: fica na memória; reiniciar o servidor zera a contagem.
const usos = new Map(); // chave -> { dia, total }

function hoje() {
    return new Date().toISOString().slice(0, 10);
}

// Quem está perguntando: a conta (se logado) ou o IP (visitante).
function identificar(req) {
    if (req.usuario) return "usuario:" + req.usuario.id;
    return "ip:" + (req.ip || req.socket?.remoteAddress || "desconhecido");
}

function limiteDoPlano(req) {
    if (!req.usuario) return iaConfig.limiteVisitantePorDia;
    if (req.usuario.plano === "premium") return Infinity;
    return iaConfig.limiteGratisPorDia;
}

function mensagemLimite(req, limite) {
    if (!req.usuario) {
        return `Você usou suas ${limite} perguntas de visitante hoje. Crie uma conta grátis para ter ${iaConfig.limiteGratisPorDia} perguntas por dia, ou volte amanhã.`;
    }
    return `Você usou suas ${limite} perguntas grátis de hoje. Volte amanhã.`;
}

export function limiteDiario(req, res, next) {
    const chave = identificar(req);
    const limite = limiteDoPlano(req);
    let uso = usos.get(chave);

    if (!uso || uso.dia !== hoje()) {
        uso = { dia: hoje(), total: 0 };
        usos.set(chave, uso);
    }

    if (uso.total >= limite) {
        return res.status(429).json({ mensagem: mensagemLimite(req, limite), restantes: 0 });
    }

    uso.total += 1; // reserva a pergunta já; devolve se a IA falhar
    req.iaUso = uso;
    req.iaLimite = limite;
    next();
}

// Chamado quando a IA dá erro: a pergunta não é descontada.
export function devolverPergunta(req) {
    if (req.iaUso && req.iaUso.total > 0) req.iaUso.total -= 1;
}

// Quantas perguntas ainda restam hoje (null = ilimitado).
export function restantes(req) {
    return req.iaLimite === Infinity ? null : Math.max(0, req.iaLimite - req.iaUso.total);
}

// Evita a memória crescer para sempre.
setInterval(() => {
    for (const [k, v] of usos) if (v.dia !== hoje()) usos.delete(k);
}, 60 * 60 * 1000).unref();
