// ============================================================
// api.js - Funções compartilhadas por todas as telas
// ============================================================
// Cuida de três coisas:
//   1) guardar e apagar a "sessão" (token + dados do usuário)
//   2) conversar com a API do back-end, já enviando o token
//   3) levar cada perfil para a sua tela

const CHAVE_TOKEN = 'token';
const CHAVE_USUARIO = 'usuario';

// Qual tela abre para cada perfil depois do login
const PAGINAS = {
  aluno: '/aluno.html',
  orientador: '/orientador.html',
  admin: '/admin.html',
};

// ---------- Sessão ----------
// O navegador guarda o token no localStorage. Assim, se a pessoa recarregar
// a página, continua logada (até o token expirar, em 8 horas).
function salvarSessao(token, usuario) {
  localStorage.setItem(CHAVE_TOKEN, token);
  localStorage.setItem(CHAVE_USUARIO, JSON.stringify(usuario));
}

function obterToken() {
  return localStorage.getItem(CHAVE_TOKEN);
}

function obterUsuario() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_USUARIO));
  } catch (erro) {
    return null;
  }
}

function sair() {
  localStorage.removeItem(CHAVE_TOKEN);
  localStorage.removeItem(CHAVE_USUARIO);
  window.location.href = '/';
}

function irParaPagina(perfil) {
  window.location.href = PAGINAS[perfil] || '/';
}

// "Porteiro" do front-end: cada tela chama isto logo ao abrir.
// Se não estiver logado, ou se for do perfil errado, volta para o login.
// ATENÇÃO: isso é só para a navegação ficar organizada. A segurança de
// verdade está no back-end, que confere o token em toda requisição.
function exigirPerfil(perfilEsperado) {
  const usuario = obterUsuario();

  if (!obterToken() || !usuario || usuario.perfil !== perfilEsperado) {
    window.location.href = '/';
    return null;
  }
  return usuario;
}

// ---------- Chamadas à API ----------
// Uso:
//   const dados = await api('/checkins/meus');
//   await api('/checkins', { metodo: 'POST', corpo: { humor: 4, ... } });
// Se o servidor responder com erro, esta função lança um Error com a
// mensagem que veio do back-end (ex.: "Você já fez o check-in de hoje").
async function api(caminho, { metodo = 'GET', corpo } = {}) {
  const cabecalhos = { 'Content-Type': 'application/json' };
  const token = obterToken();
  if (token) {
    cabecalhos.Authorization = `Bearer ${token}`;
  }

  let resposta;
  try {
    resposta = await fetch(`/api${caminho}`, {
      method: metodo,
      headers: cabecalhos,
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
  } catch (erro) {
    // Falha de rede: servidor desligado, sem internet etc.
    throw new Error('Não foi possível conectar ao servidor. Tente novamente.');
  }

  let dados = null;
  try {
    dados = await resposta.json();
  } catch (erro) {
    // resposta sem corpo JSON: segue com dados = null
  }

  // Token vencido ou inválido: volta para o login.
  // (No próprio login, 401 significa "senha errada", então não redireciona.)
  if (resposta.status === 401 && caminho !== '/auth/login') {
    sair();
    throw new Error('Sua sessão expirou. Entre novamente.');
  }

  if (!resposta.ok) {
    const erro = new Error((dados && dados.erro) || 'Ocorreu um erro inesperado.');
    erro.status = resposta.status;
    throw erro;
  }

  return dados;
}
