// Página "Minha conta": mostra os dados de quem está logado e permite trocar a senha.
// Não redireciona ninguém: visitante só vê um aviso com link para entrar.

(function () {
  const el = (id) => document.getElementById(id);

  // Mostra a mensagem do formulário (textContent evita injeção de HTML).
  function mensagem(texto, tipo) {
    const msg = el("msgSenha");
    msg.textContent = texto;
    msg.className = "conta-msg " + (tipo || "");
  }

  async function carregar() {
    try {
      const resp = await fetch("/api/auth/eu", { credentials: "same-origin" });
      const dados = await resp.json();
      if (!dados.logado) {
        el("avisoVisitante").hidden = false;
        return;
      }
      const u = dados.usuario;
      el("contaNome").textContent = u.nome;
      el("contaEmail").textContent = u.email;
      el("contaPlano").textContent = (u.plano === "premium" ? "Premium" : "Grátis") + (u.admin ? " · Administrador" : "");
      el("dadosConta").hidden = false;
      el("cardSenha").hidden = false;
    } catch {
      el("avisoVisitante").hidden = false;
      el("avisoVisitante").querySelector("p").textContent = "Não foi possível falar com o servidor. Tente de novo em instantes.";
    }
  }

  // Troca de senha: POST /api/auth/senha
  el("formSenha").addEventListener("submit", async (e) => {
    e.preventDefault();
    const senhaAtual = el("senhaAtual").value;
    const senhaNova = el("senhaNova").value;

    // Conferências rápidas no navegador (o servidor confere tudo de novo).
    if (!senhaAtual) return mensagem("Informe a senha atual.", "erro");
    if (senhaNova.length < 8) return mensagem("A nova senha deve ter pelo menos 8 caracteres.", "erro");
    if (senhaNova !== el("senhaConfirma").value) return mensagem("A confirmação não é igual à nova senha.", "erro");

    const botao = e.submitter || el("formSenha").querySelector("button");
    botao.disabled = true;
    mensagem("Enviando...", "");
    try {
      const resp = await fetch("/api/auth/senha", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ senhaAtual, senhaNova })
      });
      const dados = await resp.json().catch(() => ({}));
      if (resp.status === 401) {
        mensagem("Sua sessão expirou. Entre de novo para trocar a senha.", "erro");
      } else if (!resp.ok) {
        mensagem(dados.mensagem || "Não foi possível trocar a senha.", "erro");
      } else {
        el("formSenha").reset();
        mensagem(dados.mensagem || "Senha alterada!", "ok");
      }
    } catch {
      mensagem("Sem conexão com o servidor. Tente novamente.", "erro");
    } finally {
      botao.disabled = false;
    }
  });

  carregar();
})();
