// Progresso do checklist de visto salvo NA CONTA (Etapa 5).
// Assim o aluno marca os itens num aparelho e vê o mesmo progresso em outro.
// As rotas exigem login (o progresso é sempre do usuário logado: req.usuario).

import { ProgressoVisto } from "../models/index.js";
import { ITENS_COMUNS, ITENS_POR_PAIS } from "../dados/vistoDados.js";

// Confere país e item contra os dados do próprio site (backend/dados/vistoDados.js).
// Valores desconhecidos são recusados: ninguém grava lixo no banco.
function paisValido(pais) {
    return typeof pais === "string" && Object.hasOwn(ITENS_POR_PAIS, pais);
}

function itemValido(pais, item) {
    if (typeof item !== "string") return false;
    return ITENS_COMUNS.some(i => i.id === item) || ITENS_POR_PAIS[pais].some(i => i.id === item);
}

// GET /api/progresso-visto?pais=ES  ->  { pais, concluidos: ["passaporte", ...] }
export async function listarProgresso(req, res) {
    const pais = req.query.pais;
    if (!paisValido(pais)) {
        return res.status(400).json({ mensagem: "País inválido." });
    }
    try {
        const linhas = await ProgressoVisto.findAll({
            where: { usuarioId: req.usuario.id, pais, concluido: true },
            attributes: ["item"]
        });
        res.json({ pais, concluidos: linhas.map(l => l.item) });
    } catch (erro) {
        console.error("Erro ao listar progresso:", erro?.name);
        res.status(500).json({ mensagem: "Erro inesperado no servidor." });
    }
}

// PUT /api/progresso-visto  { pais, item, concluido }  -> marca ou desmarca UM item
export async function salvarItem(req, res) {
    const { pais, item, concluido } = req.body || {};
    if (!paisValido(pais)) {
        return res.status(400).json({ mensagem: "País inválido." });
    }
    if (!itemValido(pais, item)) {
        return res.status(400).json({ mensagem: "Item inválido para este país." });
    }
    if (typeof concluido !== "boolean") {
        return res.status(400).json({ mensagem: "O campo concluido deve ser true ou false." });
    }

    const chave = { usuarioId: req.usuario.id, pais, item };
    try {
        // Cria a linha se não existir; se existir, só atualiza "concluido".
        // (O índice único usuário+país+item garante uma linha por item.)
        const [linha, criada] = await ProgressoVisto.findOrCreate({ where: chave, defaults: { concluido } });
        if (!criada && linha.concluido !== concluido) await linha.update({ concluido });
        res.json({ pais, item, concluido });
    } catch (erro) {
        // Dois cliques quase ao mesmo tempo podem tentar criar a mesma linha:
        // o banco recusa a segunda (índice único). Nesse caso, só atualizamos.
        if (erro?.name === "SequelizeUniqueConstraintError") {
            await ProgressoVisto.update({ concluido }, { where: chave });
            return res.json({ pais, item, concluido });
        }
        console.error("Erro ao salvar progresso:", erro?.name);
        res.status(500).json({ mensagem: "Erro inesperado no servidor." });
    }
}
