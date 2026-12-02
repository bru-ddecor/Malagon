// Controller de autenticação: cadastro, login, logout e "quem sou eu".
//
// Medidas de segurança usadas aqui:
//  - senha guardada só como hash bcrypt
//  - sessão em JWT dentro de cookie httpOnly (o JavaScript da página não lê)
//  - validação de nome, e-mail e tamanho da senha
//  - mensagem de erro do login igual para "e-mail não existe" e "senha errada"
//  - nada de senha, hash ou token no log

import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { authConfig } from "../config/auth.js";
import { Usuario } from "../models/index.js";
import { registrarFalha, limparFalhas } from "../middleware/limiteLogin.js";
import { ehAdmin } from "../middleware/autenticacao.js";

const PERFIS = ["graduacao", "pos", "idioma", "pesquisa"];
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Hash "falso", usado quando o e-mail não existe: assim o login demora o mesmo tempo
// nos dois casos e ninguém descobre quais e-mails têm conta medindo o tempo da resposta.
const HASH_FALSO = bcrypt.hashSync("senha-que-nao-existe", authConfig.custoBcrypt);

const MSG_LOGIN_INVALIDO = "E-mail ou senha incorretos.";

function normalizarEmail(valor) {
    return typeof valor === "string" ? valor.trim().toLowerCase() : "";
}

// Confere a senha: precisa ser texto, entre 8 e 72 caracteres (bytes).
function senhaValida(senha) {
    if (typeof senha !== "string") return false;
    const bytes = Buffer.byteLength(senha, "utf8");
    return senha.length >= authConfig.senhaMin && bytes <= authConfig.senhaMax;
}

// Cria o token JWT e coloca no cookie da resposta.
function iniciarSessao(res, usuario) {
    // No token vai só o id do usuário ("sub"). Nada de senha ou dado pessoal.
    const token = jwt.sign({ sub: usuario.id }, authConfig.jwtSegredo, {
        algorithm: "HS256",
        expiresIn: authConfig.jwtValidade
    });
    res.cookie(authConfig.nomeCookie, token, authConfig.cookie);
}

// Só os dados que o front precisa ver.
function dadosPublicos(usuario) {
    return { id: usuario.id, nome: usuario.nome, email: usuario.email, plano: usuario.plano };
}

// POST /api/auth/cadastro  { nome, email, senha, perfil? }
export async function cadastrar(req, res) {
    const nome = typeof req.body?.nome === "string" ? req.body.nome.trim() : "";
    const email = normalizarEmail(req.body?.email);
    const senha = req.body?.senha;
    const perfil = PERFIS.includes(req.body?.perfil) ? req.body.perfil : null;

    if (nome.length < 2 || nome.length > 80) {
        return res.status(400).json({ mensagem: "Informe seu nome (2 a 80 caracteres)." });
    }
    if (!REGEX_EMAIL.test(email) || email.length > 254) {
        return res.status(400).json({ mensagem: "Informe um e-mail válido." });
    }
    if (!senhaValida(senha)) {
        return res.status(400).json({ mensagem: `A senha deve ter entre ${authConfig.senhaMin} e ${authConfig.senhaMax} caracteres.` });
    }

    try {
        const senhaHash = await bcrypt.hash(senha, authConfig.custoBcrypt);
        const usuario = await Usuario.create({ nome, email, senhaHash, perfil });
        iniciarSessao(res, usuario); // já entra logado depois de cadastrar
        res.status(201).json({ usuario: dadosPublicos(usuario) });
    } catch (erro) {
        if (erro.name === "SequelizeUniqueConstraintError") {
            // No cadastro não dá para esconder 100% que o e-mail existe,
            // mas a mensagem é neutra e não confirma nada sobre a conta.
            return res.status(409).json({ mensagem: "Não foi possível criar a conta com esse e-mail. Se você já tem conta, faça login." });
        }
        if (erro.name === "SequelizeValidationError") {
            return res.status(400).json({ mensagem: erro.errors[0].message });
        }
        console.error("Erro no cadastro:", erro.name); // só o tipo do erro, sem dados do usuário
        res.status(500).json({ mensagem: "Erro inesperado no servidor." });
    }
}

// POST /api/auth/login  { email, senha }
export async function entrar(req, res) {
    const email = normalizarEmail(req.body?.email);
    const senha = req.body?.senha;

    // Entrada claramente inválida: responde a mesma mensagem genérica e conta como falha.
    if (!REGEX_EMAIL.test(email) || typeof senha !== "string" || senha.length === 0 || Buffer.byteLength(senha) > authConfig.senhaMax) {
        registrarFalha(req);
        return res.status(401).json({ mensagem: MSG_LOGIN_INVALIDO });
    }

    try {
        const usuario = await Usuario.findOne({ where: { email } });
        // Compara sempre (com o hash falso se o e-mail não existir) para o tempo ser igual.
        const senhaCerta = await bcrypt.compare(senha, usuario ? usuario.senhaHash : HASH_FALSO);

        if (!usuario || !senhaCerta) {
            registrarFalha(req);
            return res.status(401).json({ mensagem: MSG_LOGIN_INVALIDO });
        }

        limparFalhas(req);
        iniciarSessao(res, usuario);
        res.json({ usuario: dadosPublicos(usuario) });
    } catch (erro) {
        console.error("Erro no login:", erro.name);
        res.status(500).json({ mensagem: "Erro inesperado no servidor." });
    }
}

// POST /api/auth/logout  -> apaga o cookie da sessão
export function sair(req, res) {
    const { maxAge, ...opcoes } = authConfig.cookie; // clearCookie usa as mesmas opções, sem maxAge
    res.clearCookie(authConfig.nomeCookie, opcoes);
    res.json({ mensagem: "Você saiu da sua conta." });
}

// GET /api/auth/eu  -> diz se há alguém logado (usado pela navbar)
// Responde 200 nos dois casos para não gerar erro no console do navegador do visitante.
export function quemSouEu(req, res) {
    if (!req.usuario) return res.json({ logado: false, usuario: null });
    // "admin" ajuda o dono a conferir se o e-mail dele está em ADMIN_EMAILS.
    res.json({ logado: true, usuario: { ...dadosPublicos(req.usuario), admin: ehAdmin(req.usuario) } });
}
