// ============================================================
// admin-cadastros.js - Abas "Turmas" e "Disciplinas" (RF02)
// ============================================================

// ---------- Turmas ----------
const turMensagem = document.getElementById('tur-mensagem');
const turForm = document.getElementById('form-turma');
const turNome = document.getElementById('tur-nome');
const turAno = document.getElementById('tur-ano');
const turTabela = document.getElementById('tur-tabela');

async function carregarTurmas() {
  try {
    const turmas = await api('/turmas');
    turTabela.replaceChildren();

    if (turmas.length === 0) {
      const linha = document.createElement('tr');
      const celula = criarElemento('td', 'vazio', 'Nenhuma turma cadastrada.');
      celula.colSpan = 3;
      linha.appendChild(celula);
      turTabela.appendChild(linha);
      return;
    }

    for (const turma of turmas) {
      const linha = document.createElement('tr');
      linha.append(
        criarElemento('td', '', turma.nome),
        criarElemento('td', '', turma.ano_letivo),
        criarElemento('td', '', turma.total_alunos)
      );
      turTabela.appendChild(linha);
    }
  } catch (erro) {
    mostrarMensagem(turMensagem, erro.message, 'erro');
  }
}

async function cadastrarTurma(evento) {
  evento.preventDefault();
  esconderMensagem(turMensagem);

  const nome = turNome.value.trim();
  const ano = Number(turAno.value);

  if (!nome) {
    mostrarMensagem(turMensagem, 'Informe o nome da turma.', 'aviso');
    return;
  }
  if (!Number.isInteger(ano) || ano < 2000 || ano > 2100) {
    mostrarMensagem(turMensagem, 'Informe um ano letivo válido.', 'aviso');
    return;
  }

  try {
    await api('/turmas', { metodo: 'POST', corpo: { nome, ano_letivo: ano } });
    turNome.value = '';
    await carregarTurmas();
    mostrarMensagem(turMensagem, `Turma ${nome} cadastrada.`, 'ok');
  } catch (erro) {
    mostrarMensagem(turMensagem, erro.message, 'erro');
  }
}

// ---------- Disciplinas ----------
const disMensagem = document.getElementById('dis-mensagem');
const disForm = document.getElementById('form-disciplina');
const disNome = document.getElementById('dis-nome');
const disTabela = document.getElementById('dis-tabela');

async function carregarDisciplinas() {
  try {
    const disciplinas = await api('/disciplinas');
    disTabela.replaceChildren();

    if (disciplinas.length === 0) {
      const linha = document.createElement('tr');
      linha.appendChild(criarElemento('td', 'vazio', 'Nenhuma disciplina cadastrada.'));
      disTabela.appendChild(linha);
      return;
    }

    for (const disciplina of disciplinas) {
      const linha = document.createElement('tr');
      linha.appendChild(criarElemento('td', '', disciplina.nome));
      disTabela.appendChild(linha);
    }
  } catch (erro) {
    mostrarMensagem(disMensagem, erro.message, 'erro');
  }
}

async function cadastrarDisciplina(evento) {
  evento.preventDefault();
  esconderMensagem(disMensagem);

  const nome = disNome.value.trim();
  if (!nome) {
    mostrarMensagem(disMensagem, 'Informe o nome da disciplina.', 'aviso');
    return;
  }

  try {
    await api('/disciplinas', { metodo: 'POST', corpo: { nome } });
    disNome.value = '';
    await carregarDisciplinas();
    mostrarMensagem(disMensagem, `Disciplina ${nome} cadastrada.`, 'ok');
  } catch (erro) {
    mostrarMensagem(disMensagem, erro.message, 'erro');
  }
}

function iniciarCadastros() {
  turAno.value = String(new Date().getFullYear()); // sugere o ano atual
  turForm.addEventListener('submit', cadastrarTurma);
  disForm.addEventListener('submit', cadastrarDisciplina);
}
