// =============================================================
// CÓPIA dos dados de financeiro/financeiro.js (feita na Etapa 4).
// O servidor usa estes dados para a IA responder igual às telas.
// NÃO edite só aqui: se o grupo mudar financeiro/financeiro.js, copie de novo
// e rode "npm run conferir-dados" para ver se as duas cópias batem.
// =============================================================

// =============================================
// MALAGON — PAINEL FINANCEIRO
// Base de cálculo: Málaga, Espanha (EUR).
// Todos os valores internos ficam em EUR e são
// convertidos para a moeda do destino e para BRL.
// =============================================

const CUSTOS_BASE = [
    { id: 'moradia',     nome: 'Moradia',      icone: '🏠', base: 550 },
    { id: 'alimentacao', nome: 'Alimentação',  icone: '🍽️', base: 250 },
    { id: 'transporte',  nome: 'Transporte',   icone: '🚌', base: 45  },
    { id: 'materiais',   nome: 'Materiais',    icone: '📚', base: 30  },
    { id: 'saude',       nome: 'Saúde',        icone: '🏥', base: 110 },
    { id: 'lazer',       nome: 'Lazer',        icone: '🎉', base: 120 },
];

// Redução aplicada quando o estudante divide moradia
const FATOR_MORADIA_COMPARTILHADA = 0.70;

// Variação de câmbio usada no cenário de risco
const ESTRESSE_CAMBIO = 0.15;

// Caução do aluguel, em meses de moradia
const CAUCAO_MESES = 2;

// =============================================
// BASE DE DADOS DOS PAÍSES
//
// indice = nível de preços relativo (Banco Mundial / PPP, 2023)
// moeda  = moeda local usada na exibição
// visto  = comprovação financeira mensal exigida para visto de
//          estudante, na moeda local. Referências de 2024/2025;
//          mudam todo ano e precisam ser confirmadas no consulado.
// setup  = custos de instalação, em EUR (passagem em BRL)
// =============================================
const PAISES = {
    ES: {
        indice: 0.674, ano: 2023, moeda: 'EUR',
        visto: { min: 600, fonte: 'IPREM — Consulado da Espanha' },
        setup: { passagemBrl: 5200, taxaVisto: 80,  matriculaAno: 1500,  seguroMes: 40 }
    },
    PT: {
        indice: 0.598, ano: 2023, moeda: 'EUR',
        visto: { min: 870, fonte: 'Salário mínimo nacional — AIMA' },
        setup: { passagemBrl: 4800, taxaVisto: 90,  matriculaAno: 1250,  seguroMes: 40 }
    },
    DE: {
        indice: 0.821, ano: 2023, moeda: 'EUR',
        visto: { min: 992, fonte: 'Sperrkonto (conta bloqueada)' },
        setup: { passagemBrl: 5400, taxaVisto: 75,  matriculaAno: 350,   seguroMes: 120 }
    },
    FR: {
        indice: 0.829, ano: 2023, moeda: 'EUR',
        visto: { min: 615, fonte: 'Campus France' },
        setup: { passagemBrl: 5300, taxaVisto: 99,  matriculaAno: 250,   seguroMes: 40 }
    },
    IT: {
        indice: 0.726, ano: 2023, moeda: 'EUR',
        visto: { min: 470, fonte: 'Consulado da Itália' },
        setup: { passagemBrl: 5200, taxaVisto: 50,  matriculaAno: 1000,  seguroMes: 40 }
    },
    NL: {
        indice: 0.876, ano: 2023, moeda: 'EUR',
        visto: { min: 1080, fonte: 'IND — serviço de imigração' },
        setup: { passagemBrl: 5300, taxaVisto: 228, matriculaAno: 2530,  seguroMes: 120 }
    },
    PL: {
        indice: 0.460, ano: 2023, moeda: 'PLN',
        visto: { min: 776, fonte: 'Urząd do Spraw Cudzoziemców' },
        setup: { passagemBrl: 5000, taxaVisto: 80,  matriculaAno: 2000,  seguroMes: 30 }
    },
    CZ: {
        indice: 0.522, ano: 2023, moeda: 'CZK',
        visto: { min: 10375, fonte: 'Ministério do Interior da Chéquia' },
        setup: { passagemBrl: 5000, taxaVisto: 60,  matriculaAno: 1000,  seguroMes: 30 }
    },
    SE: {
        indice: 0.860, ano: 2023, moeda: 'SEK',
        visto: { min: 10314, fonte: 'Migrationsverket' },
        setup: { passagemBrl: 6000, taxaVisto: 155, matriculaAno: 9000,  seguroMes: 40 }
    },
    NO: {
        indice: 1.109, ano: 2023, moeda: 'NOK',
        visto: { min: 12640, fonte: 'UDI — diretoria de imigração' },
        setup: { passagemBrl: 6200, taxaVisto: 500, matriculaAno: 600,   seguroMes: 40 }
    },
    CH: {
        indice: 1.260, ano: 2023, moeda: 'CHF',
        visto: { min: 1750, fonte: 'SEM — secretaria de migração' },
        setup: { passagemBrl: 5800, taxaVisto: 88,  matriculaAno: 1600,  seguroMes: 120 }
    },
    GB: {
        indice: 0.795, ano: 2023, moeda: 'GBP',
        visto: { min: 1023, fonte: 'UKVI — fora de Londres' },
        setup: { passagemBrl: 4600, taxaVisto: 524, matriculaAno: 17000, seguroMes: 55 }
    },
    US: {
        indice: 1.000, ano: 2023, moeda: 'USD',
        visto: { min: 1800, fonte: 'Definido pelo I-20 da universidade' },
        setup: { passagemBrl: 4200, taxaVisto: 350, matriculaAno: 20000, seguroMes: 150 }
    },
    CA: {
        indice: 0.840, ano: 2023, moeda: 'CAD',
        visto: { min: 1720, fonte: 'IRCC — fora de Quebec' },
        setup: { passagemBrl: 4500, taxaVisto: 150, matriculaAno: 15000, seguroMes: 70 }
    },
    AU: {
        indice: 0.860, ano: 2023, moeda: 'AUD',
        visto: { min: 2476, fonte: 'Department of Home Affairs' },
        setup: { passagemBrl: 7500, taxaVisto: 450, matriculaAno: 18000, seguroMes: 50 }
    },
    JP: {
        indice: 0.620, ano: 2023, moeda: 'JPY',
        visto: { min: 130000, fonte: 'Certificado de Elegibilidade (COE)' },
        setup: { passagemBrl: 6800, taxaVisto: 25,  matriculaAno: 4500,  seguroMes: 30 }
    },
    BR: {
        indice: 0.370, ano: 2023, moeda: 'BRL',
        visto: { min: 0, fonte: 'Estudante nacional — sem exigência' },
        setup: { passagemBrl: 1200, taxaVisto: 0,   matriculaAno: 3000,  seguroMes: 25 }
    },
};

// Cotações de contingência (1 EUR = X), usadas se a API falhar
const CAMBIO_FALLBACK = {
    EUR: 1,     BRL: 6.30,  USD: 1.17,  GBP: 0.87,  JPY: 172.0,
    CHF: 0.94,  CAD: 1.61,  AUD: 1.77,  SEK: 11.00, NOK: 11.70,
    PLN: 4.25,  CZK: 24.30,
};

export { CUSTOS_BASE, FATOR_MORADIA_COMPARTILHADA, ESTRESSE_CAMBIO, CAUCAO_MESES, PAISES, CAMBIO_FALLBACK };
