// =============================================
// COTAÇÃO DO DIA (usada pela Início e pelo Financeiro)
// Fonte: Banco Central Europeu, pela API gratuita Frankfurter (sem chave).
// O BCE publica as cotações uma vez por dia útil: não é "tempo real".
//
// Tentamos dois endereços: o atual (api.frankfurter.dev/v1) e o antigo
// (api.frankfurter.app) como reserva. Em produção só o atual respondeu.
// Cada falha aparece no console com o motivo exato, para facilitar a investigação.
//
// Uso: const dados = await window.buscarCotacaoDoDia(['BRL', 'USD']);
//      -> { date: '2026-12-03', rates: { BRL: 6.09, USD: 1.05 } }  (1 euro = X)
//      -> null se nenhum endereço respondeu (aí a tela decide o que mostrar)
// =============================================
(function () {
    const TEMPO_LIMITE_MS = 8000; // sem resposta em 8 s, desiste (não trava a tela)

    function enderecos(simbolos) {
        const lista = simbolos.join(',');
        return [
            'https://api.frankfurter.dev/v1/latest?base=EUR&symbols=' + lista,
            'https://api.frankfurter.app/latest?from=EUR&to=' + lista
        ];
    }

    async function buscarComLimite(url) {
        const controle = new AbortController();
        const timer = setTimeout(() => controle.abort(), TEMPO_LIMITE_MS);
        try {
            return await fetch(url, { signal: controle.signal });
        } finally {
            clearTimeout(timer);
        }
    }

    window.buscarCotacaoDoDia = async function (simbolos) {
        for (const url of enderecos(simbolos)) {
            const host = new URL(url).host;
            try {
                const resp = await buscarComLimite(url);
                if (!resp.ok) {
                    console.warn('[Câmbio] ' + host + ' respondeu HTTP ' + resp.status + ' ' + resp.statusText);
                    continue;
                }
                const dados = await resp.json();
                if (!dados || !dados.rates || typeof dados.rates.BRL !== 'number' || !dados.date) {
                    console.warn('[Câmbio] ' + host + ' respondeu sem as cotações esperadas.');
                    continue;
                }
                return dados;
            } catch (erro) {
                const motivo = erro && erro.name === 'AbortError'
                    ? 'tempo esgotado (' + TEMPO_LIMITE_MS / 1000 + ' s sem resposta)'
                    // "Failed to fetch" = erro de rede: sem internet, CORS, bloqueador ou API fora do ar
                    : 'erro de rede: ' + (erro && erro.name) + ': ' + (erro && erro.message);
                console.warn('[Câmbio] falha ao consultar ' + host + ' — ' + motivo);
            }
        }
        return null;
    };
})();
