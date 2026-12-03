document.addEventListener("DOMContentLoaded", () => {
  // 1. SLIDER DE IMAGENS DE FUNDO
  const imagens = document.querySelectorAll(".bg");
  let index = 0;

  if (imagens.length > 0) {
    setInterval(() => {
      imagens[index].classList.remove("ativo");
      index = (index + 1) % imagens.length;
      imagens[index].classList.add("ativo");
    }, 4500);
  }

  // 2. SCROLL SUAVE
  const btnVerMais = document.getElementById("btnVerMais");
  if (btnVerMais) {
    btnVerMais.addEventListener("click", () => {
      const universidadeSection = document.querySelector(".universidades");
      if (universidadeSection) {
        universidadeSection.scrollIntoView({ behavior: "smooth" });
      }
    });
  }

  // 3. CALCULADORA INTERATIVA
  const rangeAluguel = document.getElementById("range-aluguel");
  const rangeAlimentacao = document.getElementById("range-alimentacao");
  const rangeTransporte = document.getElementById("range-transporte");
  const rangeLazer = document.getElementById("range-lazer");

  const valAluguel = document.getElementById("valor-aluguel");
  const valAlimentacao = document.getElementById("valor-alimentacao");
  const valTransporte = document.getElementById("valor-transporte");
  const valLazer = document.getElementById("valor-lazer");
  const totalEstimado = document.getElementById("total-estimado");

  function atualizarCalculadora() {
    if (!rangeAluguel) return;

    const aluguel = parseInt(rangeAluguel.value);
    const alimentacao = parseInt(rangeAlimentacao.value);
    const transporte = parseInt(rangeTransporte.value);
    const lazer = parseInt(rangeLazer.value);

    valAluguel.textContent = `€ ${aluguel}`;
    valAlimentacao.textContent = `€ ${alimentacao}`;
    valTransporte.textContent = `€ ${transporte}`;
    valLazer.textContent = `€ ${lazer}`;

    const total = aluguel + alimentacao + transporte + lazer;
    totalEstimado.textContent = `~ € ${total.toLocaleString("pt-BR")},00 / mês`;
  }

  [rangeAluguel, rangeAlimentacao, rangeTransporte, rangeLazer].forEach((slider) => {
    if (slider) slider.addEventListener("input", atualizarCalculadora);
  });

  // 4. UNIVERSIDADES EM DESTAQUE
  // Dados em home/universidadesDestaque.js; foto pela Wikipédia (home/fotoWikipedia.js).
  // Cartão: foto, nome, "Cidade, País", descrição, custos (só com fonte) e botões.
  // Campo que faltar simplesmente não aparece (nunca "undefined").
  const containerUniversidades = document.getElementById("container-universidades");
  const QUANTOS_VISIVEIS = 6; // o resto aparece no botão "Ver mais"

  // Cria um elemento com classe e texto (textContent não interpreta HTML: mais seguro)
  function criar(tag, classe, texto) {
    const elemento = document.createElement(tag);
    if (classe) elemento.className = classe;
    if (texto !== undefined && texto !== null) elemento.textContent = texto;
    return elemento;
  }

  // Só aceita links https (evita link perigoso como "javascript:")
  const linkSeguro = (url) => (typeof url === "string" && url.startsWith("https://") ? url : null);

  // Link que abre em nova aba sem dar acesso à nossa página (noopener noreferrer)
  function linkNovaAba(texto, url, classe) {
    const a = criar("a", classe, texto);
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    return a;
  }

  // Iniciais para o fundo quando não há foto (ex.: "UC", "TUM")
  function iniciais(item) {
    if (item.sigla) return item.sigla;
    return String(item.nome || "?").split(/\s+/).filter((p) => /^[A-ZÀ-Ý]/.test(p)).map((p) => p[0]).join("").slice(0, 4);
  }

  // Linha de custos: valor + ano letivo + fonte, só se TUDO tiver fonte; senão, o aviso simples
  function criarLinhaCustos(item) {
    const comFonte = [["Custo", item.custo], ["Taxa", item.taxa]].filter(([, d]) => d && d.valor && linkSeguro(d.fonte));
    if (comFonte.length === 0) return criar("p", "uni-custos", "Custos e taxas: consulte o site oficial");
    const linha = criar("p", "uni-custos");
    comFonte.forEach(([rotulo, d], i) => {
      if (i > 0) linha.appendChild(document.createTextNode(" · "));
      linha.appendChild(document.createTextNode(rotulo + ": " + d.valor + (d.anoLetivo ? " (" + d.anoLetivo + ")" : "") + " "));
      linha.appendChild(linkNovaAba("fonte", d.fonte, "uni-fonte"));
    });
    return linha;
  }

  // Coloca a foto da Wikipédia por cima do fundo com iniciais (se houver foto)
  async function carregarFoto(item, caixaFoto, conteudo) {
    if (!window.buscarFotoWikipedia || !item.wikipedia) return;
    const foto = await window.buscarFotoWikipedia(item.wikipedia);
    if (!foto) return; // sem foto: fica o degradê com as iniciais
    const img = document.createElement("img");
    img.src = foto.src;
    img.alt = item.nome;
    img.loading = "lazy";
    img.width = 400;   // tamanho fixo: a página não "pula" quando a foto chega
    img.height = 160;
    img.onerror = () => img.remove(); // imagem quebrada: volta a mostrar as iniciais
    img.onload = () => {
      // Crédito: a licença varia por imagem; o link leva ao artigo, onde a imagem tem autor e licença
      const credito = criar("p", "uni-credito", "Foto: ");
      credito.appendChild(linkNovaAba("Wikimedia Commons", foto.pagina));
      conteudo.appendChild(credito);
    };
    caixaFoto.appendChild(img);
  }

  function criarCartao(item) {
    const card = criar("div", "card uni-card");

    const caixaFoto = criar("div", "uni-foto");
    caixaFoto.appendChild(criar("span", "uni-iniciais", iniciais(item)));
    card.appendChild(caixaFoto);

    const conteudo = criar("div", "card-content");
    if (item.nome) conteudo.appendChild(criar("h3", null, item.nome));
    const local = [item.cidade, item.pais].filter(Boolean).join(", ");
    if (local) conteudo.appendChild(criar("p", "uni-local", local));
    if (item.descricao) conteudo.appendChild(criar("p", "uni-descricao", item.descricao));
    conteudo.appendChild(criarLinhaCustos(item));

    const acoes = criar("div", "uni-acoes");
    const site = linkSeguro(item.siteOficial);
    if (site) acoes.appendChild(linkNovaAba("Site oficial ↗", site, "uni-btn"));
    // O Financeiro ainda não abre com o país escolhido pelo link: leva só para a página
    const custoVida = criar("a", "uni-btn-sec", "Ver custo de vida");
    custoVida.href = "../financeiro/financeiro.html";
    acoes.appendChild(custoVida);
    conteudo.appendChild(acoes);

    card.appendChild(conteudo);
    carregarFoto(item, caixaFoto, conteudo);
    return card;
  }

  function renderizarUniversidades(lista) {
    if (!containerUniversidades) return;
    containerUniversidades.innerHTML = "";

    if (!Array.isArray(lista) || lista.length === 0) {
      containerUniversidades.appendChild(criar("p", "uni-vazio", "Nenhuma universidade em destaque no momento."));
      return;
    }

    const cartoes = lista.map(criarCartao);
    cartoes.forEach((card, i) => {
      if (i >= QUANTOS_VISIVEIS) card.hidden = true;
      containerUniversidades.appendChild(card);
    });

    // Botão "Ver mais": só aparece se houver cartões escondidos
    if (cartoes.length > QUANTOS_VISIVEIS) {
      const botao = criar("button", "uni-ver-mais", "Ver mais universidades");
      botao.type = "button";
      botao.addEventListener("click", () => {
        cartoes.forEach((card) => { card.hidden = false; });
        botao.remove();
      });
      containerUniversidades.after(botao);
    }
  }

  renderizarUniversidades(window.UNIVERSIDADES_DESTAQUE);
});