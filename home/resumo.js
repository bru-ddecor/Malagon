// =============================================
// CARTÕES DO TOPO DA TELA INÍCIO
// 1) Conversor de moedas (cotação do dia do Banco Central Europeu, via API Frankfurter)
// 2) Números reais do site (GET /api/resumo): quantos destinos e quantos itens do visto
// Regra: se uma fonte falhar, mostramos que está indisponível. Nunca um número inventado.
// =============================================
(function () {
    const el = (id) => document.getElementById(id);

    // ---------------------------------------------
    // 1) CONVERSOR DE MOEDAS
    // ---------------------------------------------
    // Moedas que o site já cita (as mesmas da tela Financeiro). Só aparecem as que a API devolver.
    const MOEDAS = {
        BRL: 'Real (BRL)',
        EUR: 'Euro (EUR)',
        USD: 'Dólar americano (USD)',
        GBP: 'Libra esterlina (GBP)',
        CAD: 'Dólar canadense (CAD)',
        AUD: 'Dólar australiano (AUD)',
        CHF: 'Franco suíço (CHF)',
        JPY: 'Iene (JPY)',
        SEK: 'Coroa sueca (SEK)',
        NOK: 'Coroa norueguesa (NOK)',
        PLN: 'Zloty polonês (PLN)',
        CZK: 'Coroa tcheca (CZK)'
    };
    const VALOR_MAXIMO = 1e12; // acima disso não convertemos (evita números absurdos na tela)

    // Endereços da Frankfurter. O primeiro é o atual; o segundo é o antigo (o mesmo que a tela
    // Financeiro usa). Se um falhar, tentamos o outro, e cada falha fica registrada no console.
    const simbolos = Object.keys(MOEDAS).filter((m) => m !== 'EUR').join(',');
    const FONTES_CAMBIO = [
        'https://api.frankfurter.dev/v1/latest?base=EUR&symbols=' + simbolos,
        'https://api.frankfurter.app/latest?from=EUR&to=' + simbolos
    ];

    const campoValor = el('convValor');
    const campoDe = el('convDe');
    const campoPara = el('convPara');
    const botaoInverter = el('convInverter');
    const resultado = el('convResultado');
    const info = el('convInfo');

    let taxas = null;       // { EUR: 1, BRL: 6.1, ... } = quanto vale 1 euro em cada moeda
    let dataCotacao = '';

    // Busca com tempo limite: se a API não responder em 8 s, desistimos (não trava a tela).
    async function buscarComLimite(url, ms) {
        const controle = new AbortController();
        const timer = setTimeout(() => controle.abort(), ms);
        try {
            return await fetch(url, { signal: controle.signal });
        } finally {
            clearTimeout(timer);
        }
    }

    // Tenta cada endereço. No console aparece o MOTIVO exato da falha
    // (status HTTP, tempo esgotado ou erro de rede/CORS). Nada sensível é registrado.
    async function buscarCotacoes() {
        for (const url of FONTES_CAMBIO) {
            const host = new URL(url).host;
            try {
                const resp = await buscarComLimite(url, 8000);
                if (!resp.ok) {
                    console.warn('[Conversor] ' + host + ' respondeu HTTP ' + resp.status + ' ' + resp.statusText);
                    continue;
                }
                const dados = await resp.json();
                if (!dados || !dados.rates || typeof dados.rates.BRL !== 'number') {
                    console.warn('[Conversor] ' + host + ' respondeu sem as cotações esperadas (campo "rates").');
                    continue;
                }
                return dados;
            } catch (erro) {
                const motivo = erro && erro.name === 'AbortError'
                    ? 'tempo esgotado (8 s sem resposta)'
                    // "TypeError: Failed to fetch" = erro de rede: sem internet, bloqueio de CORS,
                    // bloqueador/extensão do navegador ou a API fora do ar. A aba "Rede" (F12) mostra qual.
                    : 'erro de rede: ' + (erro && erro.name) + ': ' + (erro && erro.message);
                console.warn('[Conversor] falha ao consultar ' + host + ' — ' + motivo);
            }
        }
        return null;
    }

    // Aceita "1.234,56" (formato brasileiro), "1234.56" e "1234,56".
    // Devolve um número, ou um texto explicando o problema.
    function lerValor(texto) {
        let t = String(texto || '').trim().replace(/\s/g, '');
        if (t === '') return { erro: 'Digite um valor para converter.' };
        if (t.startsWith('-')) return { erro: 'Digite um valor positivo.' };
        if (t.includes(',')) {
            t = t.replace(/\./g, '').replace(',', '.');      // vírgula decimal; pontos de milhar
        } else if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(t)) {
            t = t.replace(/\./g, '');                         // "1.000" ou "1.234.567" = milhar (jeito brasileiro)
        }                                                     // senão "1.5" = ponto decimal
        if (!/^\d*\.?\d*$/.test(t) || t === '.') return { erro: 'Valor inválido. Use só números, com vírgula ou ponto.' };
        const numero = Number(t);
        if (!Number.isFinite(numero)) return { erro: 'Valor inválido.' };
        if (numero > VALOR_MAXIMO) return { erro: 'Valor muito alto para converter.' };
        return { numero };
    }

    function formatarMoeda(valor, moeda) {
        return valor.toLocaleString('pt-BR', { style: 'currency', currency: moeda, maximumFractionDigits: 2 });
    }

    function converter() {
        if (!taxas) return;
        const lido = lerValor(campoValor.value);
        resultado.classList.toggle('conv-erro', !!lido.erro);
        if (lido.erro) {
            resultado.textContent = lido.erro;
            return;
        }
        const de = campoDe.value;
        const para = campoPara.value;
        // Todas as cotações são "1 euro = X". Para ir de uma moeda a outra: valor / taxa(de) * taxa(para)
        const convertido = (lido.numero / taxas[de]) * taxas[para];
        resultado.textContent = formatarMoeda(lido.numero, de) + ' = ' + formatarMoeda(convertido, para);
    }

    // Pequeno atraso ao digitar: a conta é refeita só quando a pessoa para por um instante.
    // (A API é consultada UMA vez ao abrir a página; a conversão é feita aqui no navegador.)
    let atraso;
    function converterComAtraso() {
        clearTimeout(atraso);
        atraso = setTimeout(converter, 250);
    }

    function preencherMoedas() {
        const disponiveis = Object.keys(MOEDAS).filter((m) => typeof taxas[m] === 'number');
        for (const select of [campoDe, campoPara]) {
            select.innerHTML = '';
            for (const codigo of disponiveis) {
                const opcao = document.createElement('option');
                opcao.value = codigo;
                opcao.textContent = MOEDAS[codigo];
                select.appendChild(opcao);
            }
        }
        campoDe.value = 'EUR';   // padrão: 1 EUR -> BRL
        campoPara.value = 'BRL';
    }

    async function iniciarConversor() {
        if (!campoValor) return;
        const dados = await buscarCotacoes();
        if (!dados) {
            resultado.textContent = 'Cotação indisponível agora';
            resultado.classList.add('conv-erro');
            info.textContent = 'Não foi possível consultar a cotação do dia. Tente novamente mais tarde.';
            return; // os campos continuam desativados: nada de número inventado
        }
        taxas = { EUR: 1, ...dados.rates };
        dataCotacao = new Date(dados.date + 'T12:00:00').toLocaleDateString('pt-BR');
        info.textContent = 'Cotação do dia ' + dataCotacao + ' · Banco Central Europeu via Frankfurter';
        preencherMoedas();
        [campoValor, campoDe, campoPara, botaoInverter].forEach((c) => { c.disabled = false; });
        campoValor.addEventListener('input', converterComAtraso);
        campoDe.addEventListener('change', converter);
        campoPara.addEventListener('change', converter);
        botaoInverter.addEventListener('click', () => {
            const de = campoDe.value;
            campoDe.value = campoPara.value;
            campoPara.value = de;
            converter();
        });
        converter();
    }

    // ---------------------------------------------
    // 2) NÚMEROS REAIS DO SITE (GET /api/resumo)
    // ---------------------------------------------
    async function carregarResumo() {
        try {
            const resp = await fetch('/api/resumo');
            if (!resp.ok) throw new Error('HTTP ' + resp.status);
            const r = await resp.json();
            if (Number.isInteger(r.paisesNoSimulador)) {
                el('resumoFinanceiro').textContent = 'Simulador de custo de vida em ' + r.paisesNoSimulador + ' destinos';
            }
            if (Number.isInteger(r.itensVistoComuns)) {
                el('resumoItens').textContent = r.itensVistoComuns + ' itens comuns a todos os destinos'
                    + (r.itensVistoExtrasMax > 0 ? ', mais até ' + r.itensVistoExtrasMax + ' de cada país' : '');
            }
        } catch (erro) {
            // Mantém os textos sem número que já estão no HTML.
            console.warn('[Início] /api/resumo indisponível: ' + (erro && erro.message));
        }
    }

    iniciarConversor();
    carregarResumo();
})();
