// Chat da Malagon IA — injeta um botão flutuante em qualquer página que carregar este arquivo.
(function () {
  const historico = []; // { role: "user" | "assistant", content }
  let ocupado = false;

  function el(tag, classe, texto) {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto) e.textContent = texto; // textContent evita injeção de HTML
    return e;
  }

  function montar() {
    // CSS
    if (!document.querySelector('link[href$="chat.css"]')) {
      const css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = "../shared/chat.css";
      document.head.appendChild(css);
    }

    const botao = el("button", "mia-btn", "💬 Pergunte à IA");
    botao.setAttribute("aria-label", "Abrir chat com a IA");

    const painel = el("div", "mia-painel");
    painel.setAttribute("role", "dialog");
    painel.setAttribute("aria-label", "Chat com a Malagon IA");

    const topo = el("div", "mia-topo");
    const titulo = el("div");
    titulo.append(el("strong", "", "Malagon IA"), el("small", "", "Tire dúvidas sobre intercâmbio"));
    const fechar = el("button", "mia-fechar", "×");
    fechar.setAttribute("aria-label", "Fechar chat");
    topo.append(titulo, fechar);

    const msgs = el("div", "mia-msgs");
    const sugestoes = el("div", "mia-sugestoes");
    ["Quais documentos preciso para o visto?", "Quanto custa viver em Portugal?", "Como escolher meu país?"].forEach((t) => {
      const b = el("button", "", t);
      b.type = "button";
      b.addEventListener("click", () => enviar(t));
      sugestoes.appendChild(b);
    });

    const form = el("form", "mia-form");
    const input = el("input");
    input.type = "text";
    input.placeholder = "Digite sua pergunta...";
    input.maxLength = 1000;
    input.autocomplete = "off";
    const enviarBtn = el("button", "", "Enviar");
    enviarBtn.type = "submit";
    form.append(input, enviarBtn);

    const rodape = el("div", "mia-rodape", "A IA pode errar. Confirme vistos e valores nos sites oficiais.");

    painel.append(topo, msgs, sugestoes, form, rodape);
    document.body.append(botao, painel);

    function adicionar(classe, texto) {
      const m = el("div", "mia-msg " + classe, texto);
      msgs.appendChild(m);
      msgs.scrollTop = msgs.scrollHeight;
      return m;
    }

    // Botões "útil / não útil" embaixo de cada resposta da IA.
    // Envia para POST /api/feedback junto com o token que o servidor mandou com a resposta.
    function botoesFeedback(mensagem, pergunta, resposta, token) {
      if (!token) return;
      const caixa = el("div", "mia-feedback");
      caixa.append(el("span", "", "Esta resposta foi útil?"));
      const sim = el("button", "", "👍 Útil");
      const nao = el("button", "", "👎 Não útil");
      [sim, nao].forEach((b) => {
        b.type = "button";
        b.addEventListener("click", async () => {
          sim.disabled = nao.disabled = true;
          try {
            const res = await fetch("/api/feedback", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ pergunta, resposta, util: b === sim, token })
            });
            const dados = await res.json().catch(() => ({}));
            caixa.replaceChildren(el("span", "", res.ok ? "Obrigado pela avaliação!" : (dados.mensagem || "Não foi possível enviar.")));
          } catch {
            sim.disabled = nao.disabled = false; // sem conexão: deixa tentar de novo
          }
        });
      });
      caixa.append(sim, nao);
      mensagem.appendChild(caixa);
      msgs.scrollTop = msgs.scrollHeight;
    }

    adicionar("ia", "Oi! Sou a IA da Malagon. Posso ajudar com país, universidade, custos, visto e documentos. Como posso ajudar?");

    async function enviar(texto) {
      texto = (texto || "").trim();
      if (!texto || ocupado) return;
      ocupado = true;
      enviarBtn.disabled = true;
      sugestoes.style.display = "none";
      input.value = "";

      adicionar("user", texto);
      historico.push({ role: "user", content: texto });
      const digitando = adicionar("ia digitando", "Pensando...");

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mensagens: historico })
        });
        const dados = await res.json().catch(() => ({}));
        digitando.remove();

        if (!res.ok) {
          historico.pop(); // pergunta não respondida não entra no histórico
          const erro = adicionar("erro", dados.mensagem || "Não consegui responder agora.");
          // Limite diário atingido: mostra o link para a página de planos.
          // Só aceita o endereço fixo da página de planos (nada vindo de fora vira link).
          if (res.status === 429 && dados.planos === "/planos/planos.html") {
            const link = el("a", "mia-link-planos", "Ver planos →");
            link.href = dados.planos;
            erro.append(document.createElement("br"), link);
          }
        } else {
          historico.push({ role: "assistant", content: dados.resposta });
          const msgIa = adicionar("ia", dados.resposta);
          botoesFeedback(msgIa, texto, dados.resposta, dados.feedbackToken);
          if (typeof dados.restantes === "number") {
            rodape.textContent = `${dados.restantes} pergunta(s) restante(s) hoje. A IA pode errar: confirme vistos e valores nos sites oficiais.`;
          }
        }
      } catch {
        digitando.remove();
        historico.pop();
        adicionar("erro", "Sem conexão com o servidor. Tente novamente.");
      } finally {
        ocupado = false;
        enviarBtn.disabled = false;
        input.focus();
      }
    }

    form.addEventListener("submit", (e) => { e.preventDefault(); enviar(input.value); });
    botao.addEventListener("click", () => {
      painel.classList.toggle("aberto");
      if (painel.classList.contains("aberto")) input.focus();
    });
    fechar.addEventListener("click", () => painel.classList.remove("aberto"));
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montar);
  else montar();
})();
