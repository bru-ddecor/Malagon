import { validarMensagens, perguntarIA, IaErro } from "../services/iaService.js";
import { devolverPergunta, restantes } from "../middleware/limiteDiario.js";
import { assinarResposta } from "../services/assinaturaResposta.js";

export async function conversar(req, res) {
    try {
        const mensagens = validarMensagens(req.body?.mensagens);
        const resposta = await perguntarIA(mensagens);
        const pergunta = mensagens[mensagens.length - 1].content;
        res.json({
            resposta,
            restantes: restantes(req),
            // Token que permite avaliar esta resposta em POST /api/feedback
            feedbackToken: assinarResposta(pergunta, resposta)
        });
    } catch (erro) {
        devolverPergunta(req); // não gasta a pergunta do usuário se deu erro
        if (erro instanceof IaErro) {
            return res.status(erro.status).json({ mensagem: erro.message });
        }
        console.error("Erro no chat:", erro?.name);
        res.status(500).json({ mensagem: "Erro inesperado no servidor." });
    }
}

// O Controller recebe a requisição, valida a conversa, chama o serviço da IA (iaService) e devolve a resposta em JSON.
