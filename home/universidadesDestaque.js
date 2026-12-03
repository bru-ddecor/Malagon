// =============================================================
// UNIVERSIDADES EM DESTAQUE NA TELA INÍCIO
// Arquivo ÚNICO para o grupo atualizar. Regras:
//  - Todo valor precisa de FONTE (link oficial) e da data em que foi conferido (verificadoEm).
//  - Sem certeza do valor? Deixe valor: null. A tela mostra "Consulte o site oficial".
//  - Campo que faltar aparece como "A consultar" (nunca "undefined").
//
// custo = propina (mensalidade anual) para ESTUDANTE INTERNACIONAL de licenciatura (graduação)
// taxa  = taxa de inscrição/candidatura
// Exemplo de valor preenchido:
//   custo: { valor: "€ 0.000 / ano", anoLetivo: "2026/2027", fonte: "https://link-oficial", verificadoEm: "AAAA-MM-DD" }
//
// Por que estas 3: Portugal é um destino muito citado por estudantes brasileiros
// (sugestão do dono do projeto, com base em reportagem do DN Brasil sobre Coimbra).
// Valores ainda NÃO preenchidos: as páginas oficiais não puderam ser abertas
// no ambiente de desenvolvimento em 03/12/2026. Preencher conferindo no site oficial.
// =============================================================
window.UNIVERSIDADES_DESTAQUE = [
    {
        nome: "Universidade de Coimbra",
        cidade: "Coimbra",
        pais: "Portugal",
        descricao: "Universidade pública e histórica no centro de Portugal, com cursos em todas as grandes áreas.",
        linkOficial: "https://www.uc.pt",
        custo: { valor: null, anoLetivo: null, fonte: "https://www.uc.pt", verificadoEm: null },
        taxa:  { valor: null, anoLetivo: null, fonte: "https://www.uc.pt", verificadoEm: null }
    },
    {
        nome: "Universidade de Lisboa",
        cidade: "Lisboa",
        pais: "Portugal",
        descricao: "Universidade pública na capital do país, formada por várias faculdades e institutos.",
        linkOficial: "https://www.ulisboa.pt",
        custo: { valor: null, anoLetivo: null, fonte: "https://www.ulisboa.pt", verificadoEm: null },
        taxa:  { valor: null, anoLetivo: null, fonte: "https://www.ulisboa.pt", verificadoEm: null }
    },
    {
        nome: "Universidade do Porto",
        cidade: "Porto",
        pais: "Portugal",
        descricao: "Universidade pública no norte de Portugal, com faculdades de engenharia, ciências, saúde e humanas.",
        linkOficial: "https://www.up.pt",
        custo: { valor: null, anoLetivo: null, fonte: "https://www.up.pt", verificadoEm: null },
        taxa:  { valor: null, anoLetivo: null, fonte: "https://www.up.pt", verificadoEm: null }
    }
];
