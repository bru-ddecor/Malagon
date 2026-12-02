import { iaConfig } from "../config/ia.js";

// Limite de perguntas por dia no plano grátis.
// Por enquanto a identificação é pelo IP (ainda não há login real).
// Quando o login existir, troque identificar() por req.usuario.id
// e libere o plano premium (ver "plano" abaixo).
// Obs.: fica na memória; reiniciar o servidor zera a contagem.
const usos = new Map(); // chave -> { dia, total }

function hoje() {
    return new Date().toISOString().slice(0, 10);
}

function identificar(req) {
    return req.ip || req.socket?.remoteAddress || "desconhecido";
}

function limiteDoPlano(req) {
    const plano = req.usuario?.plano || "gratis";
    return plano === "premium" ? Infinity : iaConfig.limiteGratisPorDia;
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
        return res.status(429).json({
            mensagem: `Você usou suas ${limite} perguntas grátis de hoje. Volte amanhã ou assine o Premium para perguntas ilimitadas.`,
            restantes: 0
        });
    }

    uso.total += 1; // reserva a pergunta já; devolve se a IA falhar
    req.iaUso = uso;
    req.iaLimite = limite;
    next();
}

export function devolverPergunta(req) {
    if (req.iaUso && req.iaUso.total > 0) req.iaUso.total -= 1;
}

export function restantes(req) {
    return req.iaLimite === Infinity ? null : Math.max(0, req.iaLimite - req.iaUso.total);
}

// Evita a memória crescer para sempre.
setInterval(() => {
    for (const [k, v] of usos) if (v.dia !== hoje()) usos.delete(k);
}, 60 * 60 * 1000).unref();
