// =============================================================
// FOTO DE UMA UNIVERSIDADE PELA WIKIPÉDIA (buscada pelo NAVEGADOR)
// Mesma ideia da tela Universidades (academico.js): a API REST da Wikipédia
// devolve um resumo do artigo, com uma miniatura ("thumbnail").
//   https://en.wikipedia.org/api/rest_v1/page/summary/<título>
//
// Licença: as imagens vêm do Wikimedia Commons e a licença VARIA por imagem.
// Por isso mostramos o crédito "Foto: Wikimedia Commons" com link para o artigo,
// onde a página da imagem informa autor e licença.
//
// Cache simples em sessionStorage: dentro da mesma aba, cada artigo é consultado uma vez só.
// Uso: const foto = await window.buscarFotoWikipedia('University of Coimbra');
//      -> { src: 'https://upload.wikimedia.org/...', pagina: 'https://en.wikipedia.org/wiki/...' }
//      -> null se não houver imagem ou se a Wikipédia não responder
// =============================================================
(function () {
    const PREFIXO_CACHE = 'malagon-wiki-foto:';

    function lerCache(titulo) {
        try {
            const salvo = sessionStorage.getItem(PREFIXO_CACHE + titulo);
            return salvo === null ? undefined : JSON.parse(salvo); // undefined = ainda não consultado
        } catch {
            return undefined;
        }
    }

    function gravarCache(titulo, valor) {
        try { sessionStorage.setItem(PREFIXO_CACHE + titulo, JSON.stringify(valor)); } catch { /* cheio ou bloqueado: segue sem cache */ }
    }

    // Só aceitamos imagens do próprio Wikimedia (nada de outros sites)
    const imagemDaWikimedia = (url) => typeof url === 'string' && url.startsWith('https://upload.wikimedia.org/');

    window.buscarFotoWikipedia = async function (titulo) {
        if (!titulo) return null;
        const doCache = lerCache(titulo);
        if (doCache !== undefined) return doCache;

        try {
            const url = 'https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(titulo.replace(/ /g, '_'));
            const resp = await fetch(url);
            if (!resp.ok) {
                console.warn('[Foto] Wikipédia respondeu HTTP ' + resp.status + ' para "' + titulo + '"');
                if (resp.status === 404) gravarCache(titulo, null); // artigo não existe: não adianta tentar de novo
                return null;
            }
            const dados = await resp.json();
            const src = dados && dados.thumbnail && dados.thumbnail.source;
            const pagina = (dados && dados.content_urls && dados.content_urls.desktop && dados.content_urls.desktop.page)
                || 'https://en.wikipedia.org/wiki/' + encodeURIComponent(titulo.replace(/ /g, '_'));
            const resultado = imagemDaWikimedia(src) ? { src, pagina } : null;
            gravarCache(titulo, resultado); // artigo sem imagem também fica no cache
            return resultado;
        } catch (erro) {
            // Fora do ar ou bloqueada: não grava no cache, para tentar de novo na próxima visita
            console.warn('[Foto] Wikipédia indisponível: ' + (erro && erro.message));
            return null;
        }
    };
})();
