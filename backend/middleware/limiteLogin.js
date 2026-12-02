// Limite de tentativas de login (proteção contra "força bruta",
// quando alguém tenta adivinhar a senha testando muitas combinações).
//
// Regra: depois de X senhas erradas para o mesmo e-mail vindo do mesmo IP,
// o login fica bloqueado por alguns minutos. A troca de senha usa a mesma regra,
// contando pela conta logada em vez do e-mail digitado (veja contarPelaConta). Também há um limite maior por IP,
// para quem tenta vários e-mails diferentes.
// Obs.: fica na memória; reiniciar o servidor zera a contagem.

import { authConfig } from "../config/auth.js";

const falhas = new Map(); // chave -> { total, bloqueadoAte, ultimaFalha }
const LIMITE_POR_IP = authConfig.maxTentativas * 4;
const JANELA_MS = authConfig.bloqueioMinutos * 60 * 1000;

function chaves(req) {
    const ip = req.ip || "desconhecido";
    // No login, a conta é o e-mail digitado; na troca de senha, é o id de quem está logado.
    const conta = req.chaveConta || String(req.body?.email || "").trim().toLowerCase().slice(0, 254);
    return [
        { chave: "ip:" + ip, limite: LIMITE_POR_IP },
        { chave: "email:" + ip + "|" + conta, limite: authConfig.maxTentativas }
    ];
}

// Middleware: roda ANTES do login. Se estiver bloqueado, nem confere a senha.
export function verificarBloqueio(req, res, next) {
    const agora = Date.now();
    for (const { chave } of chaves(req)) {
        const f = falhas.get(chave);
        if (f?.bloqueadoAte && f.bloqueadoAte > agora) {
            const minutos = Math.ceil((f.bloqueadoAte - agora) / 60000);
            res.set("Retry-After", String(Math.ceil((f.bloqueadoAte - agora) / 1000)));
            return res.status(429).json({
                mensagem: `Muitas tentativas ${req.chaveConta ? "com a senha atual errada" : "de login"}. Tente novamente em ${minutos} minuto(s).`
            });
        }
    }
    next();
}

// Middleware da troca de senha: conta as tentativas pela conta logada.
// Usar depois de lerUsuario/exigirLogin.
export function contarPelaConta(req, res, next) {
    req.chaveConta = "usuario:" + req.usuario.id;
    next();
}

// Chamada pelo controller quando a senha (ou o e-mail) está errada.
export function registrarFalha(req) {
    const agora = Date.now();
    for (const { chave, limite } of chaves(req)) {
        let f = falhas.get(chave);
        // Falhas antigas (mais velhas que a janela) são esquecidas.
        if (!f || agora - f.ultimaFalha > JANELA_MS) f = { total: 0, bloqueadoAte: 0 };
        f.total += 1;
        f.ultimaFalha = agora;
        if (f.total >= limite) {
            f.bloqueadoAte = agora + JANELA_MS;
            f.total = 0; // depois do bloqueio, começa a contar de novo
        }
        falhas.set(chave, f);
    }
}

// Chamada quando o login dá certo: zera as falhas daquele e-mail.
export function limparFalhas(req) {
    falhas.delete(chaves(req)[1].chave);
}

// Limpeza periódica para a memória não crescer para sempre.
setInterval(() => {
    const agora = Date.now();
    for (const [k, f] of falhas) {
        if (f.bloqueadoAte < agora && agora - f.ultimaFalha > JANELA_MS) falhas.delete(k);
    }
}, 10 * 60 * 1000).unref();

// Limite de cadastros por IP: no máximo 10 tentativas "de verdade" por hora.
// Evita que alguém crie contas em massa ou use o cadastro para testar e-mails.
// Só contam as tentativas que passaram da validação (chegam ao banco): errar o
// formato do e-mail ou escolher uma senha fraca não gasta o limite da rede
// (importante em redes compartilhadas, como o Wi-Fi da escola).
const cadastros = new Map(); // ip -> { inicio, total }
const MAX_CADASTROS_HORA = 10;

function usoCadastro(req) {
    const ip = req.ip || "desconhecido";
    let c = cadastros.get(ip);
    if (!c || Date.now() - c.inicio > 60 * 60 * 1000) {
        c = { inicio: Date.now(), total: 0 };
        cadastros.set(ip, c);
    }
    return c;
}

// Middleware: só CONFERE se a rede já passou do limite.
export function limiteCadastro(req, res, next) {
    if (usoCadastro(req).total >= MAX_CADASTROS_HORA) {
        return res.status(429).json({ mensagem: "Muitos cadastros feitos a partir desta rede. Tente mais tarde." });
    }
    next();
}

// Chamada pelo controller quando os dados são válidos e o cadastro vai ao banco: aí conta.
export function contarCadastro(req) {
    usoCadastro(req).total += 1;
}

setInterval(() => {
    const agora = Date.now();
    for (const [ip, c] of cadastros) if (agora - c.inicio > 60 * 60 * 1000) cadastros.delete(ip);
}, 10 * 60 * 1000).unref();
