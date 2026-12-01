// ============================================================
// admin-usuarios.js - Aba "Usuários" (RF02)
// ============================================================

const usrMensagem = document.getElementById('usr-mensagem');
const usrForm = document.getElementById('form-usuario');
const usrNome = document.getElementById('usr-nome');
const usrEmail = document.getElementById('usr-email');
const usrSenha = document.getElementById('usr-senha');
const usrPerfil = document.getElementById('usr-perfil');
const usrCampoTurma = document.getElementById('usr-campo-turma');
const usrTurma = document.getElementById('usr-turma');
const usrBotao = document.getElementById('usr-botao');
const usrFiltro = document.getElementById('usr-filtro');
const usrTabela = document.getElementById('usr-tabela');

const NOMES_PERFIL = { aluno: 'Aluno', orientador: 'Orientador(a)', admin: 'Administrador(a)' };

let usrLista = []; // todos os usuários buscados; o filtro age sobre esta lista

// Busca turmas (para o seletor do formulário) e usuários (para a tabela)
async function carregarUsuarios() {
  try {
    const [turmas, usuarios] = await Promise.all([api('/turmas'), api('/usuarios')]);

    // Guarda a turma já escolhida, para quem cadastra vários alunos da mesma turma
    // não ter que escolher de novo a cada cadastro.
    const turmaEscolhida = usrTurma.value;
    preencherSelect(
      usrTurma,
      turmas.map((t) => ({ valor: t.id, texto: `${t.nome} (${t.ano_letivo})` })),
      'Selecione a turma'
    );
    usrTurma.value = turmaEscolhida;
    usrLista = usuarios;
    desenharUsuarios();
  } catch (erro) {
    mostrarMensagem(usrMensagem, erro.message, 'erro');
  }
}

function desenharUsuarios() {
  usrTabela.replaceChildren();

  const visiveis = usrFiltro.value ? usrLista.filter((u) => u.perfil === usrFiltro.value) : usrLista;

  if (visiveis.length === 0) {
    const linha = document.createElement('tr');
    const celula = criarElemento('td', 'vazio', 'Nenhum usuário encontrado.');
    celula.colSpan = 5;
    linha.appendChild(celula);
    usrTabela.appendChild(linha);
    return;
  }

  for (const usuario of visiveis) {
    const celulaAcao = criarElemento('td', 'acao');
    celulaAcao.appendChild(
      criarBotao('Redefinir senha', 'botao botao-secundario botao-pequeno', () =>
        iniciarRedefinicaoDeSenha(usuario, celulaAcao)
      )
    );

    const linha = document.createElement('tr');
    linha.append(
      criarElemento('td', '', usuario.nome),
      criarElemento('td', '', usuario.email),
      criarElemento('td', '', NOMES_PERFIL[usuario.perfil] || usuario.perfil),
      criarElemento('td', '', usuario.turma || '–'),
      celulaAcao
    );
    usrTabela.appendChild(linha);
  }
}

// Troca o botão por um campo de nova senha + Salvar/Cancelar
function iniciarRedefinicaoDeSenha(usuario, celulaAcao) {
  const campo = document.createElement('input');
  campo.type = 'password';
  campo.className = 'campo-tabela';
  campo.autocomplete = 'new-password';
  campo.placeholder = 'Nova senha';
  campo.setAttribute('aria-label', `Nova senha de ${usuario.nome}`);

  const salvar = criarBotao('Salvar', 'botao botao-pequeno', async () => {
    if (campo.value.length < 6) {
      mostrarMensagem(usrMensagem, 'A nova senha deve ter pelo menos 6 caracteres.', 'erro');
      return;
    }

    try {
      await api(`/usuarios/${usuario.id}/senha`, { metodo: 'PUT', corpo: { senha: campo.value } });
      desenharUsuarios();
      mostrarMensagem(usrMensagem, `Senha de ${usuario.nome} redefinida.`, 'ok');
    } catch (erro) {
      mostrarMensagem(usrMensagem, erro.message, 'erro');
    }
  });

  const cancelar = criarBotao('Cancelar', 'botao botao-secundario botao-pequeno', desenharUsuarios);

  esconderMensagem(usrMensagem);
  celulaAcao.replaceChildren(campo, salvar, cancelar);
  campo.focus();
}

async function cadastrarUsuario(evento) {
  evento.preventDefault();
  esconderMensagem(usrMensagem);

  const nome = usrNome.value.trim();
  const email = usrEmail.value.trim();
  const perfil = usrPerfil.value;

  // Validações simples na tela (o back-end valida tudo de novo, é a validação que vale)
  if (!nome || !email || !usrSenha.value) {
    mostrarMensagem(usrMensagem, 'Preencha nome, e-mail e senha.', 'aviso');
    return;
  }
  if (usrSenha.value.length < 6) {
    mostrarMensagem(usrMensagem, 'A senha deve ter pelo menos 6 caracteres.', 'erro');
    return;
  }
  if (perfil === 'aluno' && !usrTurma.value) {
    mostrarMensagem(usrMensagem, 'Escolha a turma do aluno.', 'aviso');
    return;
  }

  const corpo = { nome, email, senha: usrSenha.value, perfil };
  if (perfil === 'aluno') corpo.turma_id = Number(usrTurma.value);

  usrBotao.disabled = true;
  try {
    await api('/usuarios', { metodo: 'POST', corpo });
    usrNome.value = '';
    usrEmail.value = '';
    usrSenha.value = '';
    await carregarUsuarios();
    mostrarMensagem(usrMensagem, `Usuário ${nome} cadastrado.`, 'ok');
  } catch (erro) {
    mostrarMensagem(usrMensagem, erro.message, 'erro');
  } finally {
    usrBotao.disabled = false;
  }
}

function iniciarUsuarios() {
  // Só aluno tem turma: nos outros perfis, o campo some
  usrPerfil.addEventListener('change', () => {
    usrCampoTurma.hidden = usrPerfil.value !== 'aluno';
  });
  usrFiltro.addEventListener('change', desenharUsuarios);
  usrForm.addEventListener('submit', cadastrarUsuario);
}
