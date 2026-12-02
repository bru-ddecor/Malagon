// Página de planos (Etapa 6). NÃO há cobrança: o botão só registra o interesse.

(function () {
  const el = (id) => document.getElementById(id);
  let logado = false;

  function mensagem(texto, tipo) {
    const msg = el("msgInteresse");
    msg.textContent = texto;            // textContent: nada vira HTML
    msg.className = "plano-msg " + (tipo || "");
  }

  // Mostra os limites REAIS do servidor (se o dono mudar no .env, a página acompanha).
  fetch("/api/planos/limites")
    .then((r) => r.json())
    .then((l) => {
      document.querySelector('[data-limite="visitante"]').textContent = l.iaVisitantePorDia;
      document.querySelector('[data-limite="gratis"]').textContent = l.iaGratisPorDia;
    })
    .catch(() => { /* sem servidor: ficam os números padrão do HTML */ });

  // Adapta a página para quem está logado.
  fetch("/api/auth/eu", { credentials: "same-origin" })
    .then((r) => r.json())
    .then((d) => {
      if (!d.logado) return;
      logado = true;
      el("btnCriarConta").hidden = true;
      const u = d.usuario;
      if (u.plano === "premium" || u.admin) {
        // Já tem IA ilimitada: não faz sentido pedir o Premium.
        el("formInteresse").hidden = true;
        el("jaPremium").hidden = false;
        el("jaPremium").textContent = u.plano === "premium" ? "✓ Você já é Premium." : "✓ Você é administrador (IA sem limite).";
        return;
      }
      el("campoEmail").hidden = true;    // logado: usamos o e-mail da conta
      el("textoLogado").hidden = false;
      el("textoLogado").textContent = "Vamos usar o e-mail da sua conta: " + u.email;
    })
    .catch(() => {});

  el("formInteresse").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = el("emailInteresse").value.trim();
    if (!logado && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return mensagem("Informe um e-mail válido.", "erro");
    }
    const botao = el("formInteresse").querySelector("button");
    botao.disabled = true;
    try {
      const resp = await fetch("/api/planos/interesse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(logado ? {} : { email })
      });
      const dados = await resp.json().catch(() => ({}));
      if (resp.ok) {
        mensagem(dados.mensagem || "Obrigado! Registramos seu interesse.", "ok");
        el("formInteresse").reset();
        return; // botão continua desativado: já registrou
      }
      mensagem(dados.mensagem || "Não foi possível registrar agora.", "erro");
    } catch {
      mensagem("Sem conexão com o servidor. Tente novamente.", "erro");
    }
    botao.disabled = false;
  });
})();
