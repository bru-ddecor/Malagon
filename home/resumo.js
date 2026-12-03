// =============================================
// CARTÕES DO TOPO DA TELA INÍCIO
// 1) Conversor de moedas (cotação do dia do Banco Central Europeu, via API Frankfurter;
//    a busca fica em shared/cotacao.js, a mesma usada pela tela Financeiro)
// 2) Números reais do site (GET /api/resumo): quantos destinos e quantos itens do visto
// 3) Status do sistema no rodapé (GET /saude)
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

    const campoValor = el('convValor');
    const campoDe = el('convDe');
    const campoPara = el('convPara');
    const botaoInverter = el('convInverter');
    const resultado = el('convResultado');
    const info = el('convInfo');

    let taxas = null;       // { EUR: 1, BRL: 6.1, ... } = quanto vale 1 euro em cada moeda
    let dataCotacao = '';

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
        // Busca compartilhada com o Financeiro (shared/cotacao.js): mesmos endereços e mesmo log no console
        const dados = await window.buscarCotacaoDoDia(Object.keys(MOEDAS).filter((m) => m !== 'EUR'));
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
                el('resumoFinanceiro').textContent = r.paisesNoSimulador + ' destinos, câmbio e relatório em PDF';
            }
        } catch (erro) {
            // Mantém os textos sem número que já estão no HTML.
            console.warn('[Início] /api/resumo indisponível: ' + (erro && erro.message));
        }
    }

    // ---------------------------------------------
    // 3) STATUS DO SISTEMA NO RODAPÉ (GET /saude)
    // Verde "Online" só se o servidor E o banco responderem ok; senão cinza "Indisponível".
    // ---------------------------------------------
    async function verificarStatus() {
        const selo = el('statusSistema');
        if (!selo) return;
        let online = false;
        try {
            const resp = await fetch('/saude', { cache: 'no-store' });
            const dados = await resp.json();
            online = resp.ok && dados && dados.status === 'ok';
            if (!online) console.warn('[Status] /saude respondeu HTTP ' + resp.status + ' (banco: ' + (dados && dados.banco) + ')');
        } catch (erro) {
            console.warn('[Status] /saude não respondeu: ' + (erro && erro.message));
        }
        selo.classList.remove('status-verificando');
        selo.classList.toggle('status-off', !online);
        selo.textContent = online ? '● Status do sistema: Online' : '● Status do sistema: Indisponível';
    }

    iniciarConversor();
    carregarResumo();
    verificarStatus();
})();
