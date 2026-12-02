import { validarMensagens, perguntarIA, IaErro } from "../services/iaService.js";
import { devolverPergunta, restantes } from "../middleware/limiteDiario.js";

export async function conversar(req, res) {
    try {
        const mensagens = validarMensagens(req.body?.mensagens);
        const resposta = await perguntarIA(mensagens);
        res.json({ resposta, restantes: restantes(req) });
    } catch (erro) {
        devolverPergunta(req); // não gasta a pergunta do usuário se deu erro
        if (erro instanceof IaErro) {
            return res.status(erro.status).json({ mensagem: erro.message });
        }
        console.error(erro);
        res.status(500).json({ mensagem: "Erro inesperado no servidor." });
    }
}

// O Controller recebe a requisição, valida a conversa, chama o serviço da IA (iaService) e devolve a resposta em JSON.
