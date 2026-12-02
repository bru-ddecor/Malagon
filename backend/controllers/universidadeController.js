// Controller de universidades: CRUD real no banco (Criar, Ler, Atualizar, Apagar).
// O Controller recebe a requisição encaminhada pela rota, valida os dados
// e usa o modelo (Sequelize) para conversar com o banco.

import { Universidade } from "../models/index.js";

// Só estes campos podem ser enviados pelo usuário (evita alterar id, datas etc.).
const CAMPOS_PERMITIDOS = ["nome", "cidade", "pais", "site"];

// Copia do corpo só os campos permitidos, tirando espaços extras.
// Campo enviado vazio vira null (ex.: apagar o site).
function lerCampos(corpo) {
    const dados = {};
    for (const campo of CAMPOS_PERMITIDOS) {
        if (corpo?.[campo] === undefined) continue;
        const valor = corpo[campo];
        if (valor !== null && typeof valor !== "string") {
            throw { status: 400, mensagem: `O campo "${campo}" deve ser texto.` };
        }
        const limpo = valor === null ? null : valor.trim();
        dados[campo] = limpo === "" ? null : limpo;
    }
    return dados;
}

// Confere se o :id da URL é um número inteiro positivo.
function lerId(req) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        throw { status: 400, mensagem: "ID inválido." };
    }
    return id;
}

// Transforma erros conhecidos em respostas claras, sem mostrar detalhes internos.
function responderErro(res, erro) {
    if (erro?.status) {
        return res.status(erro.status).json({ mensagem: erro.mensagem });
    }
    if (erro?.name === "SequelizeValidationError") {
        return res.status(400).json({ mensagem: erro.errors[0].message });
    }
    console.error("Erro em universidades:", erro?.name);
    res.status(500).json({ mensagem: "Erro inesperado no servidor." });
}

// GET /universidades  (opcional: ?busca=texto para filtrar pelo nome)
export async function listarUniversidades(req, res) {
    try {
        const universidades = await Universidade.findAll({ order: [["nome", "ASC"]] });
        const busca = typeof req.query.busca === "string" ? req.query.busca.trim().toLowerCase() : "";
        res.json(busca
            ? universidades.filter(u => u.nome.toLowerCase().includes(busca))
            : universidades);
    } catch (erro) {
        responderErro(res, erro);
    }
}

// GET /universidades/:id
export async function buscarUniversidade(req, res) {
    try {
        const universidade = await Universidade.findByPk(lerId(req));
        if (!universidade) {
            return res.status(404).json({ mensagem: "Universidade não encontrada" });
        }
        res.json(universidade);
    } catch (erro) {
        responderErro(res, erro);
    }
}

// POST /universidades  { nome, cidade?, pais?, site? }
export async function criarUniversidade(req, res) {
    try {
        const dados = lerCampos(req.body);
        if (!dados.nome) {
            return res.status(400).json({ mensagem: "O nome é obrigatório." });
        }
        const universidade = await Universidade.create(dados);
        res.status(201).json(universidade);
    } catch (erro) {
        responderErro(res, erro);
    }
}

// PUT /universidades/:id  (envia só os campos que quer mudar)
export async function atualizarUniversidade(req, res) {
    try {
        const universidade = await Universidade.findByPk(lerId(req));
        if (!universidade) {
            return res.status(404).json({ mensagem: "Universidade não encontrada" });
        }
        const dados = lerCampos(req.body);
        if ("nome" in dados && !dados.nome) {
            return res.status(400).json({ mensagem: "O nome é obrigatório." });
        }
        await universidade.update(dados);
        res.json(universidade);
    } catch (erro) {
        responderErro(res, erro);
    }
}

// DELETE /universidades/:id
export async function apagarUniversidade(req, res) {
    try {
        const universidade = await Universidade.findByPk(lerId(req));
        if (!universidade) {
            return res.status(404).json({ mensagem: "Universidade não encontrada" });
        }
        await universidade.destroy();
        res.status(204).end(); // 204 = deu certo, sem conteúdo para devolver
    } catch (erro) {
        responderErro(res, erro);
    }
}
