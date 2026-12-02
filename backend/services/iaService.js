import { iaConfig, PROMPT_SISTEMA } from "../config/ia.js";
import { montarContexto } from "./contextoIA.js";

// Erro com código HTTP, para o controller responder corretamente.
export class IaErro extends Error {
    constructor(mensagem, status = 500) {
        super(mensagem);
        this.status = status;
    }
}

// Valida e limpa o histórico vindo do navegador (nunca confie no front-end).
export function validarMensagens(mensagens) {
    if (!Array.isArray(mensagens) || mensagens.length === 0) {
        throw new IaErro("Envie ao menos uma mensagem.", 400);
    }

    const limpas = mensagens
        .slice(-iaConfig.maxMensagensHistorico)
        .map((m) => ({
            role: m && m.role === "assistant" ? "assistant" : "user",
            content: String((m && m.content) ?? "").trim()
        }))
        .filter((m) => m.content.length > 0);

    if (limpas.length === 0 || limpas[limpas.length - 1].role !== "user") {
        throw new IaErro("A última mensagem deve ser sua pergunta.", 400);
    }

    // A API exige que a conversa comece com o usuário.
    while (limpas.length && limpas[0].role !== "user") limpas.shift();

    if (limpas.some((m) => m.content.length > iaConfig.maxCaracteresMensagem)) {
        throw new IaErro(
            `Mensagem muito longa (máximo ${iaConfig.maxCaracteresMensagem} caracteres).`,
            400
        );
    }

    return limpas;
}

// Chama a API da Anthropic. A chave NUNCA vai para o navegador.
export async function perguntarIA(mensagens) {
    const chave = process.env.ANTHROPIC_API_KEY;
    if (!chave) {
        throw new IaErro("A IA ainda não está configurada no servidor.", 503);
    }

    let resposta;
    try {
        resposta = await fetch(iaConfig.apiUrl, {
            method: "POST",
            headers: {
                "content-type": "application/json",
                "x-api-key": chave,
                "anthropic-version": "2023-06-01"
            },
            body: JSON.stringify({
                model: iaConfig.modelo,
                max_tokens: iaConfig.maxTokensResposta,
                // Regras da IA + dados do próprio site (custos e checklist de visto),
                // para a resposta bater com o que o aluno vê nas telas.
                system: PROMPT_SISTEMA + "\n\n" + montarContexto(mensagens),
                messages: mensagens
            }),
            signal: AbortSignal.timeout(iaConfig.timeoutMs)
        });
    } catch {
        throw new IaErro("A IA demorou para responder. Tente de novo.", 504);
    }

    if (!resposta.ok) {
        // Detalhes só no log do servidor, nunca para o usuário.
        console.error("Erro da API Anthropic:", resposta.status, await resposta.text());
        throw new IaErro("A IA está indisponível agora. Tente em instantes.", 502);
    }

    const dados = await resposta.json();
    const texto = (dados.content || [])
        .filter((b) => b.type === "text")
        .map((b) => b.text)
        .join("\n")
        .trim();

    if (!texto) throw new IaErro("A IA não retornou resposta.", 502);
    return texto;
}
