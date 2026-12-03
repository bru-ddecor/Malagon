// =============================================================
// UNIVERSIDADES EM DESTAQUE NA TELA INÍCIO
// Arquivo ÚNICO para o grupo atualizar.
//
// Regra da escolha: UMA universidade por país, só países que existem no simulador
// (backend/dados/custosDados.js). São universidades conhecidas em computação,
// engenharia e TI — isso é uma ESCOLHA do projeto, não um ranking oficial.
// Por isso a tela NÃO diz "mais procuradas" nem "melhores".
//
// Campos:
//  nome, sigla (usada quando não há foto), cidade, pais, codigoPais (o mesmo do simulador),
//  descricao (curta, SEM números), siteOficial (https),
//  wikipedia = título do artigo na Wikipédia em inglês (de lá vem a foto, pelo navegador),
//  foto (OPCIONAL): caminho de uma imagem da pasta img/ (ex.: "/img/uni-coimbra.jpg"),
//    com fotoAutor (texto) e fotoFonte (link https da página da foto). Sem foto local,
//    a foto é buscada na Wikipédia (reserva); se nada der certo, aparecem as iniciais.
//  custo / taxa (OPCIONAIS): só preencha com fonte. Exemplo:
//    custo: { valor: "€ 0.000 / ano", anoLetivo: "2026/2027", fonte: "https://link-oficial", verificadoEm: "AAAA-MM-DD" }
//  Sem valor com fonte, o cartão mostra só "Custos e taxas: consulte o site oficial".
//
// ORDEM IMPORTA: a tela Início mostra só as PRIMEIRAS (constante QUANTIDADE_NA_INICIO em home/home.js).
// Hoje: Coimbra, TUM e Waterloo. As outras ficam guardadas aqui para uso futuro.
// =============================================================
window.UNIVERSIDADES_DESTAQUE = [
    {
        nome: "Universidade de Coimbra",
        sigla: "UC",
        cidade: "Coimbra",
        pais: "Portugal",
        codigoPais: "PT",
        descricao: "Universidade pública e histórica no centro de Portugal, com cursos em várias áreas, incluindo engenharia informática.",
        siteOficial: "https://www.uc.pt",
        wikipedia: "University of Coimbra",
        // Foto local (pasta img/). Crédito: preencher autor e link da página da foto.
        // Enquanto estiver vazio, a tela mostra só "Foto: ver fonte" (sem inventar autor).
        foto: "/img/uni-coimbra.jpg",
        fotoAutor: "",
        fotoFonte: ""
    },
    {
        nome: "Technische Universität München",
        sigla: "TUM",
        cidade: "Munique",
        pais: "Alemanha",
        codigoPais: "DE",
        descricao: "Universidade técnica pública, conhecida por engenharia, informática e ciências naturais.",
        siteOficial: "https://www.tum.de",
        wikipedia: "Technical University of Munich",
        // Foto local (pasta img/). Crédito: preencher autor e link da página da foto.
        // Enquanto estiver vazio, a tela mostra só "Foto: ver fonte" (sem inventar autor).
        foto: "/img/uni-tum.jpg",
        fotoAutor: "",
        fotoFonte: ""
    },
    {
        nome: "University of Waterloo",
        sigla: "UW",
        cidade: "Waterloo",
        pais: "Canadá",
        codigoPais: "CA",
        descricao: "Universidade pública em Ontário, conhecida por engenharia, computação e pelos estágios cooperativos (co-op) integrados ao curso.",
        siteOficial: "https://uwaterloo.ca",
        wikipedia: "University of Waterloo",
        // Foto local (pasta img/). Crédito: preencher autor e link da página da foto.
        // Enquanto estiver vazio, a tela mostra só "Foto: ver fonte" (sem inventar autor).
        foto: "/img/uni-waterloo.jpg",
        fotoAutor: "",
        fotoFonte: ""
    },
    {
        nome: "Universidad de Málaga",
        sigla: "UMA",
        cidade: "Málaga",
        pais: "Espanha",
        codigoPais: "ES",
        descricao: "Universidade pública no sul da Espanha, com escolas de engenharia e informática. Málaga é a cidade-base do simulador do Malagon.",
        siteOficial: "https://www.uma.es",
        wikipedia: "University of Málaga"
    },
    {
        nome: "Delft University of Technology",
        sigla: "TU Delft",
        cidade: "Delft",
        pais: "Países Baixos",
        codigoPais: "NL",
        descricao: "Universidade técnica pública, conhecida por engenharia, arquitetura e ciência da computação.",
        siteOficial: "https://www.tudelft.nl",
        wikipedia: "Delft University of Technology"
    },
    {
        nome: "University of Edinburgh",
        sigla: "UoE",
        cidade: "Edimburgo",
        pais: "Reino Unido",
        codigoPais: "GB",
        descricao: "Universidade pública na capital da Escócia, conhecida pela pesquisa em informática e inteligência artificial.",
        siteOficial: "https://www.ed.ac.uk",
        wikipedia: "University of Edinburgh"
    },
    {
        nome: "Massachusetts Institute of Technology (MIT)",
        sigla: "MIT",
        cidade: "Cambridge",
        pais: "Estados Unidos",
        codigoPais: "US",
        descricao: "Instituição privada de pesquisa, referência em engenharia, computação e ciências.",
        siteOficial: "https://www.mit.edu",
        wikipedia: "Massachusetts Institute of Technology"
    }
];
