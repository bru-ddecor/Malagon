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
  // Os dados ficam em home/universidadesDestaque.js (com fonte e data de cada valor).
  // Antes os cartões vinham de /universidades, que não tem descrição, custo nem taxa:
  // por isso aparecia "undefined". Agora todo campo que faltar vira "A consultar".
  const containerUniversidades = document.getElementById("container-universidades");

  // Texto seguro: se o campo não existir, mostra "A consultar"
  const ouAConsultar = (valor) => (valor === undefined || valor === null || valor === "" ? "A consultar" : String(valor));

  // Cria um elemento com classe e texto (textContent não interpreta HTML: mais seguro)
  function criar(tag, classe, texto) {
    const elemento = document.createElement(tag);
    if (classe) elemento.className = classe;
    if (texto !== undefined) elemento.textContent = texto;
    return elemento;
  }

  // Só aceita links https (evita link perigoso como "javascript:")
  const linkSeguro = (url) => (typeof url === "string" && url.startsWith("https://") ? url : null);

  // Uma métrica (Custo ou Taxa): valor com ano letivo, ou "Consulte o site oficial" com o link
  function criarMetrica(rotulo, dado, linkReserva) {
    const caixa = criar("div");
    caixa.appendChild(criar("span", null, rotulo));
    const info = dado || {};
    if (info.valor) {
      caixa.appendChild(criar("strong", null, info.valor));
      caixa.appendChild(criar("small", "uni-ano", "Ano letivo " + ouAConsultar(info.anoLetivo)));
    } else {
      const link = linkSeguro(info.fonte) || linkSeguro(linkReserva);
      if (link) {
        const a = criar("a", "uni-consultar", "Consulte o site oficial");
        a.href = link;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        caixa.appendChild(a);
      } else {
        caixa.appendChild(criar("strong", null, "A consultar"));
      }
    }
    return caixa;
  }

  function renderizarUniversidades(lista) {
    if (!containerUniversidades) return;
    containerUniversidades.innerHTML = "";

    if (!Array.isArray(lista) || lista.length === 0) {
      containerUniversidades.appendChild(criar("p", "uni-vazio", "Nenhuma universidade em destaque no momento."));
      return;
    }

    lista.forEach((item) => {
      const card = criar("div", "card uni-card");

      // Topo sem foto (não usamos fotos da internet): país e cidade
      const topo = criar("div", "uni-topo");
      topo.appendChild(criar("span", "badge-ranking", ouAConsultar(item.pais)));
      topo.appendChild(criar("span", "uni-cidade", ouAConsultar(item.cidade)));
      card.appendChild(topo);

      const conteudo = criar("div", "card-content");
      conteudo.appendChild(criar("h3", null, ouAConsultar(item.nome)));
      conteudo.appendChild(criar("p", null, ouAConsultar(item.descricao)));

      const metricas = criar("div", "card-metrics");
      metricas.appendChild(criarMetrica("Custo (propina anual, estudante internacional)", item.custo, item.linkOficial));
      metricas.appendChild(criarMetrica("Taxa de candidatura", item.taxa, item.linkOficial));
      conteudo.appendChild(metricas);

      const rodape = criar("p", "uni-aviso", "Valores de referência, confirme no site oficial. ");
      const oficial = linkSeguro(item.linkOficial);
      if (oficial) {
        const a = criar("a", null, "Site oficial ↗");
        a.href = oficial;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        rodape.appendChild(a);
      }
      conteudo.appendChild(rodape);

      card.appendChild(conteudo);
      containerUniversidades.appendChild(card);
    });
  }

  renderizarUniversidades(window.UNIVERSIDADES_DESTAQUE);
});