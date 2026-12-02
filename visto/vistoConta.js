// =============================================
// MALAGON — CHECKLIST DE VISTO SALVO NA CONTA (Etapa 5)
//
// Este arquivo é carregado ANTES do visto.js e cria o objeto "vistoConta".
// O visto.js do grupo continua igual para visitantes (salva no navegador, localStorage).
// Quando a pessoa está logada, o visto.js chama este arquivo para:
//   - carregar o progresso da conta (GET /api/progresso-visto?pais=XX);
//   - salvar cada mudança na conta (PUT /api/progresso-visto).
// No primeiro acesso logado, os itens marcados neste aparelho (localStorage) são
// JUNTADOS aos da conta: só acrescentamos itens; nada da conta é apagado.
// =============================================

(function () {
  const PREFIXO = "malagon-visto-";            // mesma chave usada pelo visto.js: malagon-visto-ES etc.
  const doServidor = {};                       // pais -> Set com o que o servidor já confirmou
  let fila = Promise.resolve();                // envios em fila, um de cada vez, na ordem dos cliques

  // Aviso discreto embaixo do texto do cabeçalho da página.
  function aviso(texto, link) {
    let p = document.getElementById("vistoContaAviso");
    if (!p) {
      p = document.createElement("p");
      p.id = "vistoContaAviso";
      p.style.cssText = "margin-top:10px;font-size:12px;color:var(--color-muted);";
      const destino = document.querySelector(".page-header .header-left") || document.body;
      destino.appendChild(p);
    }
    p.textContent = texto + " ";            // textContent: nada vira HTML
    if (link) {
      const a = document.createElement("a");
      a.href = link.href;
      a.textContent = link.texto;
      a.style.cssText = "color:var(--color-logo);font-weight:600;text-decoration:none;";
      p.appendChild(a);
    }
  }

  async function pedir(url, opcoes) {
    const resp = await fetch(url, { credentials: "same-origin", ...opcoes });
    if (!resp.ok) throw new Error("HTTP " + resp.status);
    return resp.json();
  }

  async function buscarDaConta(pais) {
    const dados = await pedir("/api/progresso-visto?pais=" + encodeURIComponent(pais));
    doServidor[pais] = new Set(dados.concluidos);
    return dados.concluidos;
  }

  async function enviarItem(pais, item, concluido) {
    await pedir("/api/progresso-visto", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pais, item, concluido })
    });
    if (!doServidor[pais]) doServidor[pais] = new Set();
    if (concluido) doServidor[pais].add(item); else doServidor[pais].delete(item);
  }

  // Junta os itens marcados neste aparelho (de todos os países) ao progresso da conta.
  // Depois de juntar, apaga a cópia do navegador: assim, se a pessoa desmarcar algo
  // na conta, o item não "volta" sozinho na próxima visita.
  async function juntarDoAparelho() {
    let juntados = 0;
    for (const chave of Object.keys(localStorage)) {
      if (!chave.startsWith(PREFIXO) || chave === PREFIXO + "embarque") continue;
      const pais = chave.slice(PREFIXO.length);
      let locais;
      try { locais = JSON.parse(localStorage.getItem(chave)) || []; } catch { locais = []; }
      if (!Array.isArray(locais) || locais.length === 0) { localStorage.removeItem(chave); continue; }

      try {
        const naConta = new Set(await buscarDaConta(pais));
        let tudoCerto = true;
        for (const item of locais) {
          if (naConta.has(item)) continue;           // já estava na conta
          try { await enviarItem(pais, item, true); juntados++; }
          catch (e) {
            // 400 = item que não existe mais no checklist: ignora. Outro erro: tenta na próxima visita.
            if (!String(e.message).includes("400")) tudoCerto = false;
          }
        }
        if (tudoCerto) localStorage.removeItem(chave);
      } catch {
        /* país desconhecido ou servidor fora do ar: deixa a cópia local para a próxima vez */
      }
    }
    return juntados;
  }

  window.vistoConta = {
    logado: false,

    // O que já sabemos do servidor para este país (mostra na hora, sem piscar).
    emCache(pais) {
      return new Set(doServidor[pais] || []);
    },

    // Busca o progresso do país na conta e devolve a lista para o visto.js desenhar.
    carregar(pais, aoCarregar) {
      buscarDaConta(pais)
        .then(lista => aoCarregar(lista))
        .catch(() => aviso("Não foi possível carregar seu progresso da conta agora. Recarregue a página."));
    },

    // Salva na conta. Recebe o conjunto ATUAL de itens marcados e manda só o que mudou.
    // A comparação acontece quando chega a vez na fila, para respeitar a ordem dos cliques.
    salvar(pais, marcadosAgora) {
      const foto = new Set(marcadosAgora);   // cópia do momento do clique
      fila = fila.then(async () => {
        const antes = doServidor[pais] || new Set();
        try {
          for (const item of foto) if (!antes.has(item)) await enviarItem(pais, item, true);
          for (const item of [...antes]) if (!foto.has(item)) await enviarItem(pais, item, false);
        } catch {
          aviso("Não foi possível salvar na sua conta agora. Verifique a conexão; tentaremos de novo na próxima alteração.");
        }
      });
    },

    // Chamado uma vez pelo visto.js ao abrir a página.
    async iniciar(recarregar) {
      try {
        const eu = await pedir("/api/auth/eu");
        if (!eu.logado) {
          aviso("Entre na sua conta para salvar seu progresso em qualquer aparelho.", { href: "../login/login.html", texto: "Entrar" });
          return;
        }
        this.logado = true;
        let juntados = 0;
        try { juntados = await juntarDoAparelho(); } catch { /* navegador sem localStorage: nada a juntar */ }
        aviso(juntados
          ? `Progresso salvo na sua conta. Juntamos ${juntados} item(ns) que estavam marcados neste aparelho.`
          : "Progresso salvo na sua conta.");
        recarregar();   // o visto.js recarrega o país atual, agora vindo da conta
      } catch {
        /* servidor fora do ar: a página segue funcionando como visitante (localStorage) */
      }
    }
  };
})();
