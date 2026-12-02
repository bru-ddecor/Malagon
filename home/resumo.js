// =============================================
// CARTÕES DE RESUMO DA TELA INÍCIO
// Mostram apenas dados reais. Se uma fonte falhar, aparece
// "Indisponível agora" — nunca um número inventado.
// =============================================
(function () {
    const el = (id) => document.getElementById(id);
    const INDISPONIVEL = 'Indisponível agora';

    // 1) Euro hoje: mesma API de câmbio que a tela Financeiro usa (Frankfurter, dados do Banco Central Europeu)
    async function carregarEuro() {
        try {
            const resp = await fetch('https://api.frankfurter.app/latest?from=EUR&to=BRL');
            if (!resp.ok) throw new Error('resposta inválida');
            const dados = await resp.json();
            const brl = dados && dados.rates && dados.rates.BRL;
            if (typeof brl !== 'number') throw new Error('cotação ausente');

            el('resumoEuro').textContent = brl.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
            const data = new Date(dados.date + 'T12:00:00').toLocaleDateString('pt-BR');
            el('resumoEuroDesc').textContent = '1 euro em reais · referência de ' + data + ' (Frankfurter).';
        } catch (e) {
            el('resumoEuro').textContent = INDISPONIVEL;
            el('resumoEuroDesc').textContent = 'Não foi possível consultar a cotação. Tente mais tarde.';
        }
    }

    // 2) e 3) Países e itens: contados pelo servidor a partir dos dados das telas (GET /api/resumo)
    async function carregarResumo() {
        try {
            const resp = await fetch('/api/resumo');
            if (!resp.ok) throw new Error('resposta inválida');
            const r = await resp.json();
            el('resumoPaises').textContent = r.paisesNoSimulador;
            el('resumoItens').textContent = r.itensVistoComuns;
            el('resumoItensDesc').textContent = r.itensVistoExtrasMax > 0
                ? 'Itens comuns a todos os destinos, mais até ' + r.itensVistoExtrasMax + ' específicos de cada país.'
                : 'Itens comuns a todos os destinos.';
        } catch (e) {
            el('resumoPaises').textContent = INDISPONIVEL;
            el('resumoItens').textContent = INDISPONIVEL;
        }
    }

    carregarEuro();
    carregarResumo();
})();
