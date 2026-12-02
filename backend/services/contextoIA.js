// Monta o "contexto" que vai junto com cada pergunta para a IA:
// os dados do PRÓPRIO SITE (checklist de visto e custos por país).
// Assim a IA responde com os mesmos números e itens que o aluno vê nas telas,
// em vez de inventar. Para economizar, só os países citados na conversa
// recebem os detalhes; os outros aparecem num resumo de uma linha.

import { FASES, ITENS_COMUNS, ITENS_POR_PAIS, DICAS, PAISES_SCHENGEN } from "../dados/vistoDados.js";
import { CUSTOS_BASE, FATOR_MORADIA_COMPARTILHADA, CAUCAO_MESES, PAISES } from "../dados/custosDados.js";

// Nomes dos países como aparecem nas telas + apelidos comuns, para reconhecer na pergunta.
const NOMES = {
    ES: ["Espanha", "espanhol", "espanhola", "madri", "barcelona", "malaga"],
    PT: ["Portugal", "portugues", "lisboa", "coimbra"],
    DE: ["Alemanha", "alemao", "alema", "berlim", "munique"],
    FR: ["França", "frances", "francesa", "paris"],
    IT: ["Itália", "italiano", "italiana", "roma", "milao"],
    NL: ["Países Baixos", "holanda", "holandes", "amsterda"],
    PL: ["Polônia", "polones", "polonesa", "varsovia"],
    CZ: ["República Tcheca", "chequia", "tcheco", "tcheca", "praga"],
    SE: ["Suécia", "sueco", "sueca", "estocolmo"],
    NO: ["Noruega", "noruegues", "oslo"],
    CH: ["Suíça", "suico", "suica", "zurique", "genebra"],
    GB: ["Reino Unido", "inglaterra", "londres", "escocia", "britanico", "uk"],
    US: ["Estados Unidos", "eua", "americano", "nova york"],
    CA: ["Canadá", "canadense", "toronto", "vancouver", "montreal"],
    AU: ["Austrália", "australiano", "sydney", "melbourne"],
    JP: ["Japão", "japones", "japonesa", "toquio"],
    BR: ["Brasil"]
};

// Tira acentos e deixa minúsculo, para "Japão" e "japao" serem iguais.
function normalizar(texto) {
    return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

// Descobre quais países foram citados nas últimas mensagens do usuário (no máximo 3).
export function paisesCitados(mensagens) {
    const texto = " " + normalizar(
        mensagens.filter(m => m.role === "user").slice(-3).map(m => m.content).join(" ")
    ).replace(/[^a-z0-9]+/g, " ") + " ";
    const achados = [];
    for (const [codigo, nomes] of Object.entries(NOMES)) {
        if (nomes.some(n => texto.includes(" " + normalizar(n) + " "))) achados.push(codigo);
    }
    return achados.slice(0, 3);
}

function nomePais(codigo) {
    return NOMES[codigo][0];
}

function dinheiro(valor, moeda) {
    return `${Math.round(valor).toLocaleString("pt-BR")} ${moeda}`;
}

// Mesmo cálculo da tela Financeiro, com as opções que já vêm marcadas lá
// ("dividir moradia" e "incluir seguro"). Valores em EUR, base Málaga.
function custoMensal(codigo) {
    const pais = PAISES[codigo];
    const fator = pais.indice / PAISES.ES.indice;
    const itens = CUSTOS_BASE.map(c => {
        let valor = c.base * fator;
        if (c.id === "moradia") valor *= FATOR_MORADIA_COMPARTILHADA;
        return { nome: c.nome, valor: Math.round(valor) };
    });
    itens.push({ nome: "Seguro internacional", valor: Math.round(pais.setup.seguroMes) });
    const moradiaSozinho = Math.round(CUSTOS_BASE[0].base * fator);
    return { itens, total: itens.reduce((s, i) => s + i.valor, 0), moradiaSozinho };
}

// Uma linha por país: custo mensal e comprovação exigida para o visto.
function resumoPais(codigo) {
    const p = PAISES[codigo];
    const visto = p.visto.min
        ? `comprovação p/ visto ${dinheiro(p.visto.min, p.moeda)}/mês (fonte: ${p.visto.fonte})`
        : p.visto.fonte;
    return `- ${nomePais(codigo)} (${codigo}): custo de vida ~${custoMensal(codigo).total} EUR/mês; ${visto}`;
}

// Detalhes completos de um país citado na conversa.
function detalhePais(codigo) {
    const p = PAISES[codigo];
    const c = custoMensal(codigo);
    const linhas = [`### ${nomePais(codigo)} (${codigo})`];

    linhas.push(`Custo mensal estimado (EUR): ${c.itens.map(i => `${i.nome} ${i.valor}`).join(", ")}. Total ~${c.total} EUR/mês. ` +
        `(Moradia considerando dividir; morando sozinho a moradia sobe para ~${c.moradiaSozinho} EUR.)`);
    linhas.push(`Custos de instalação: passagem ida e volta ~${dinheiro(p.setup.passagemBrl, "BRL")}; taxa do visto ~${p.setup.taxaVisto} EUR; ` +
        `matrícula/taxas acadêmicas ~${p.setup.matriculaAno} EUR/ano; caução do aluguel = ${CAUCAO_MESES} meses de moradia.`);
    linhas.push(p.visto.min
        ? `Comprovação financeira para o visto: mínimo ${dinheiro(p.visto.min, p.moeda)} por mês. Fonte indicada no site: ${p.visto.fonte}.`
        : `Visto: ${p.visto.fonte}.`);

    const extras = ITENS_POR_PAIS[codigo] || [];
    if (extras.length) {
        linhas.push("Itens específicos do checklist deste país:");
        for (const i of extras) {
            const fase = FASES.find(f => f.id === i.fase)?.nome || i.fase;
            linhas.push(`  - ${i.nome} (${fase}): ${i.sub}`);
        }
    }
    const dicas = [...(DICAS[codigo] || []), ...(PAISES_SCHENGEN.includes(codigo) ? DICAS.Schengen : [])];
    for (const d of dicas) linhas.push(`Dica do site: ${d.titulo}: ${d.texto}`);
    return linhas.join("\n");
}

// Texto final que entra no prompt do sistema.
export function montarContexto(mensagens) {
    const citados = paisesCitados(mensagens);

    const checklist = FASES.map(f =>
        `- ${f.nome} (${f.desc}): ` + ITENS_COMUNS.filter(i => i.fase === f.id).map(i => i.nome).join("; ")
    ).join("\n");

    const partes = [
        "DADOS DO SITE MALAGON (use como referência principal; são estimativas de referência, não valores oficiais):",
        "Custos por país: base Málaga (Espanha) ajustada pelo nível de preços do Banco Mundial (PPP, 2023). " +
        "Comprovações de visto são referências de 2024/2025 e mudam todo ano. Câmbio para reais varia; a tela Financeiro mostra a cotação do dia.",
        "",
        "Resumo por país:",
        Object.keys(PAISES).map(resumoPais).join("\n"),
        "",
        "Checklist comum de visto de estudante (tela Visto), por fase:",
        checklist
    ];

    if (citados.length) {
        partes.push("", "DETALHES DOS PAÍSES CITADOS NA CONVERSA:", ...citados.map(detalhePais));
    }
    return partes.join("\n");
}
