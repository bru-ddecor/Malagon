// =============================================
// MAPA DA TELA LOCALIZAÇÃO — desenho da rota
// Usado pelo local.js. Fica separado para mexer o mínimo no arquivo do grupo.
//
// Mapa base: tiles do OpenStreetMap (gratuitos, sem chave).
// Política de uso do OSM (https://operations.osmfoundation.org/policies/tiles/):
//  - mostrar a atribuição "© OpenStreetMap contributors" (o Leaflet mostra no canto do mapa);
//  - não pré-carregar nem baixar tiles em massa: só carregamos o que aparece na tela;
//  - uso leve: é um site pequeno; se o uso crescer muito, trocar por um provedor próprio.
// Tema escuro: em vez de outro provedor, aplicamos um filtro de CSS nos tiles (local.css).
// =============================================
(function () {
    // Cria um elemento com texto (textContent não interpreta HTML: nomes vindos da busca ficam seguros)
    function texto(tag, classe, conteudo) {
        const elemento = document.createElement(tag);
        if (classe) elemento.className = classe;
        elemento.textContent = conteudo;
        return elemento;
    }

    // Nome curto da cidade: "Lisboa, Portugal" -> "Lisboa"
    function nomeCurto(nomeCompleto, reserva) {
        const nome = String(nomeCompleto || '').split(',')[0].trim();
        return nome || reserva;
    }

    // Arco suave (curva de Bézier) entre dois pontos, só para ficar mais bonito que uma reta.
    // É ilustrativo: a distância mostrada é sempre a "em linha reta" (Haversine, no local.js).
    function pontosDoArco(a, b) {
        const meio = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const dLat = b[0] - a[0];
        const dLon = b[1] - a[1];
        // ponto de controle afastado para o lado, 20% do tamanho da rota
        const controle = [meio[0] + dLon * 0.2, meio[1] - dLat * 0.2];
        const pontos = [];
        for (let i = 0; i <= 40; i++) {
            const t = i / 40;
            const u = 1 - t;
            pontos.push([
                u * u * a[0] + 2 * u * t * controle[0] + t * t * b[0],
                u * u * a[1] + 2 * u * t * controle[1] + t * t * b[1]
            ]);
        }
        return pontos;
    }

    let camadaRota = null;     // marcadores + arco da rota atual (apagados a cada novo desenho)
    let caixaDistancia = null; // caixinha "≈ X km em linha reta" no canto do mapa

    window.mapaRota = {
        // Mapa base do OpenStreetMap, com atribuição visível
        adicionarMapaBase(map) {
            L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
                maxZoom: 19,
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'
            }).addTo(map);
        },

        // Desenha origem, destino, o arco tracejado e a distância; ajusta o zoom para caber tudo.
        desenhar(map, origem, destino, nomeOrigem, nomeDestino, km) {
            if (camadaRota) map.removeLayer(camadaRota);
            camadaRota = L.layerGroup().addTo(map);

            // Se a rota cruzar a "linha" de 180° (ex.: Brasil -> Japão), ajusta o destino
            // para o arco ir pelo caminho mais curto no mapa.
            const fim = [destino[0], destino[1]];
            if (fim[1] - origem[1] > 180) fim[1] -= 360;
            if (fim[1] - origem[1] < -180) fim[1] += 360;

            const pontos = [
                { coord: origem, rotulo: 'Origem', nome: nomeOrigem, classe: 'rotulo-origem' },
                { coord: fim, rotulo: 'Destino', nome: nomeDestino, classe: 'rotulo-destino' }
            ];
            pontos.forEach((p) => {
                const marcador = L.marker(p.coord).addTo(camadaRota);
                // Rótulo sempre visível: "Origem · São Paulo"
                marcador.bindTooltip(texto('span', null, p.rotulo + ' · ' + nomeCurto(p.nome, p.rotulo)), {
                    permanent: true, direction: 'top', offset: [0, -36], className: 'rotulo-mapa ' + p.classe
                });
                // Ao clicar: nome completo
                const popup = document.createElement('div');
                popup.appendChild(texto('strong', null, p.rotulo));
                popup.appendChild(document.createElement('br'));
                popup.appendChild(texto('span', null, p.nome || p.rotulo));
                marcador.bindPopup(popup);
            });

            L.polyline(pontosDoArco(origem, fim), {
                color: '#ff7a00', weight: 3, opacity: 0.9, dashArray: '8 8'
            }).addTo(camadaRota);

            // Distância numa caixinha no canto do mapa (assim não cobre os rótulos das cidades)
            if (!caixaDistancia) {
                caixaDistancia = L.control({ position: 'topright' });
                caixaDistancia.onAdd = () => texto('div', 'rotulo-mapa rotulo-distancia', '');
                caixaDistancia.addTo(map);
            }
            caixaDistancia.getContainer().textContent = '≈ ' + km.toLocaleString('pt-BR') + ' km em linha reta';

            // Zoom para caber os dois pontos, com margem (e sem aproximar demais em rotas curtas)
            map.fitBounds(L.latLngBounds([origem, fim]), { padding: [60, 60], maxZoom: 10 });
        },

        // Evita o mapa "cinza"/cortado: recalcula o tamanho quando o tema muda,
        // quando a aba volta a ficar visível e quando a janela muda de tamanho.
        vigiarTamanho(map) {
            const recalcular = () => setTimeout(() => map.invalidateSize(), 150);
            new MutationObserver(recalcular).observe(document.documentElement, {
                attributes: true, attributeFilter: ['data-theme']
            });
            document.addEventListener('visibilitychange', () => {
                if (!document.hidden) recalcular();
            });
            window.addEventListener('resize', recalcular);
            recalcular();
        }
    };
})();
