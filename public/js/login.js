// ============================================================
// login.js - Lógica da tela de login
// ============================================================

const formLogin = document.getElementById('form-login');
const campoEmail = document.getElementById('email');
const campoSenha = document.getElementById('senha');
const caixaErro = document.getElementById('erro-login');
const botaoEntrar = document.getElementById('btn-entrar');

// Se a pessoa já está logada, não precisa ver o login de novo
const usuarioLogado = obterUsuario();
if (obterToken() && usuarioLogado) {
  irParaPagina(usuarioLogado.perfil);
}

function mostrarErro(mensagem) {
  caixaErro.textContent = mensagem; // textContent (e não innerHTML) evita injeção de HTML
  caixaErro.hidden = false;
}

formLogin.addEventListener('submit', async (evento) => {
  evento.preventDefault(); // impede o navegador de recarregar a página
  caixaErro.hidden = true;

  const email = campoEmail.value.trim();
  const senha = campoSenha.value;

  if (!email || !senha) {
    mostrarErro('Informe o e-mail e a senha.');
    return;
  }

  // Desativa o botão enquanto espera, para não enviar duas vezes
  botaoEntrar.disabled = true;
  botaoEntrar.textContent = 'Entrando...';

  try {
    const resposta = await api('/auth/login', { metodo: 'POST', corpo: { email, senha } });
    salvarSessao(resposta.token, resposta.usuario);
    irParaPagina(resposta.usuario.perfil);
  } catch (erro) {
    mostrarErro(erro.message);
    botaoEntrar.disabled = false;
    botaoEntrar.textContent = 'Entrar';
  }
});
