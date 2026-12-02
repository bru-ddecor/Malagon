document.addEventListener("DOMContentLoaded", () => {
  const container = document.querySelector('.container');
  const cadastroBtn = document.querySelector('.btn-cadastro');
  const loginBtn = document.querySelector('.btn-login');

  // Alterna para a tela
  if (cadastroBtn) {
    cadastroBtn.addEventListener('click', () => {
      container.classList.add('active');
    });
  }

  // Alterna para a tela de login
  if (loginBtn) {
    loginBtn.addEventListener('click', () => {
      container.classList.remove('active');
    });
  }

  // ===== Integração com a API de login (Etapa 3) =====

  // Mostra uma mensagem (erro ou sucesso) logo acima do botão do formulário.
  function mostrarMensagem(form, texto, erro = true) {
    let msg = form.querySelector('.msg-form');
    if (!msg) {
      msg = document.createElement('p');
      msg.className = 'msg-form';
      msg.setAttribute('role', 'alert');
      msg.style.cssText = 'margin: 0 0 12px; font-size: 13px;';
      form.querySelector('button[type="submit"]').before(msg);
    }
    msg.style.color = erro ? '#ff5c5c' : '#3ecf8e';
    msg.textContent = texto; // textContent (e não innerHTML) evita injeção de HTML
  }

  // Envia os dados para a API e trata a resposta.
  async function enviar(form, url, dados) {
    const botao = form.querySelector('button[type="submit"]');
    botao.disabled = true;
    try {
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin', // envia/recebe o cookie da sessão
        body: JSON.stringify(dados)
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        mostrarMensagem(form, json.mensagem || 'Não foi possível concluir. Tente novamente.');
        return;
      }
      mostrarMensagem(form, 'Tudo certo! Entrando...', false);
      window.location.href = '../home/home.html'; // vai para a home já logado
    } catch {
      mostrarMensagem(form, 'Não foi possível falar com o servidor. Abra o site por http://localhost:3000 (npm start).');
    } finally {
      botao.disabled = false;
    }
  }

  // Login: POST /api/auth/login
  const formLogin = document.getElementById('form-login');
  if (formLogin) {
    formLogin.addEventListener('submit', (e) => {
      e.preventDefault();
      enviar(formLogin, '/api/auth/login', {
        email: formLogin.querySelector('input[type="email"]').value,
        senha: formLogin.querySelector('input[type="password"]').value
      });
    });
  }

  // Cadastro: POST /api/auth/cadastro (a conta já entra logada)
  const formCadastro = document.getElementById('form-cadastro');
  if (formCadastro) {
    formCadastro.addEventListener('submit', (e) => {
      e.preventDefault();
      const senha = formCadastro.querySelector('input[type="password"]').value;
      if (senha.length < 8) {
        mostrarMensagem(formCadastro, 'A senha deve ter pelo menos 8 caracteres.');
        return;
      }
      enviar(formCadastro, '/api/auth/cadastro', {
        nome: formCadastro.querySelector('input[type="text"]').value,
        email: formCadastro.querySelector('input[type="email"]').value,
        perfil: formCadastro.querySelector('select').value,
        senha
      });
    });
  }
});