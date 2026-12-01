// ============================================================
// painel-notas.js - Aba "Notas" (RF06)
// ============================================================
// O orientador escolhe um aluno, vê as notas dele, lança novas e corrige as existentes.

const notasAluno = document.getElementById('notas-aluno');
const notasMensagem = document.getElementById('notas-mensagem');
const notasConteudo = document.getElementById('notas-conteudo');
const notasTitulo = document.getElementById('notas-titulo');
const notasVazio = document.getElementById('notas-vazio');
const notasTabela = document.getElementById('notas-tabela');
const notasMedia = document.getElementById('notas-media');
const formNota = document.getElementById('form-nota');
const notaDisciplina = document.getElementById('nota-disciplina');
const notaBimestre = document.getElementById('nota-bimestre');
const notaValor = document.getElementById('nota-valor');
const botaoNota = document.getElementById('btn-nota');

// Confere se o texto digitado é um número entre 0 e 10
function notaDigitadaValida(texto) {
  const valor = Number(texto);
  return texto !== '' && !Number.isNaN(valor) && valor >= 0 && valor <= 10;
}

async function carregarNotas() {
  esconderMensagem(notasMensagem);

  if (!notasAluno.value) {
    notasConteudo.hidden = true;
    return;
  }

  let dados;
  try {
    dados = await api(`/notas/aluno/${notasAluno.value}`);
  } catch (erro) {
    notasConteudo.hidden = true;
    mostrarMensagem(notasMensagem, erro.message, 'erro');
    return;
  }

  notasConteudo.hidden = false;
  notasTitulo.textContent = `${dados.aluno.nome} (${dados.aluno.turma || 'sem turma'})`;
  notasVazio.hidden = dados.notas.length > 0;
  notasMedia.textContent = dados.media === null ? '' : `Média geral: ${formatarNota(dados.media)}`;

  notasTabela.replaceChildren();
  for (const nota of dados.notas) {
    const celulaNota = criarElemento('td', '', formatarNota(nota.valor));
    const celulaAcao = criarElemento('td', 'acao');
    celulaAcao.appendChild(
      criarBotao('Editar', 'botao botao-secundario botao-pequeno', () =>
        iniciarEdicao(nota, celulaNota, celulaAcao)
      )
    );

    const linha = document.createElement('tr');
    linha.append(
      criarElemento('td', '', nota.disciplina),
      criarElemento('td', '', `${nota.bimestre}º`),
      celulaNota,
      criarElemento('td', '', formatarData(nota.data)),
      celulaAcao
    );
    notasTabela.appendChild(linha);
  }
}

// Troca a célula da nota por um campo editável, com os botões Salvar e Cancelar
function iniciarEdicao(nota, celulaNota, celulaAcao) {
  const campo = document.createElement('input');
  campo.type = 'number';
  campo.min = '0';
  campo.max = '10';
  campo.step = '0.1';
  campo.value = String(nota.valor);
  campo.className = 'campo-nota';
  campo.setAttribute('aria-label', `Nova nota de ${nota.disciplina}, ${nota.bimestre}º bimestre`);

  const salvar = criarBotao('Salvar', 'botao botao-pequeno', async () => {
    if (!notaDigitadaValida(campo.value)) {
      mostrarMensagem(notasMensagem, 'A nota deve ser um número entre 0 e 10.', 'erro');
      return;
    }

    try {
      await api(`/notas/${nota.id}`, { metodo: 'PUT', corpo: { valor: Number(campo.value) } });
      await carregarNotas(); // recarrega a tabela (isso também esconde mensagens antigas)
      mostrarMensagem(notasMensagem, 'Nota atualizada.', 'ok');
    } catch (erro) {
      mostrarMensagem(notasMensagem, erro.message, 'erro');
    }
  });

  const cancelar = criarBotao('Cancelar', 'botao botao-secundario botao-pequeno', carregarNotas);

  celulaNota.replaceChildren(campo);
  celulaAcao.replaceChildren(salvar, cancelar);
  campo.focus();
}

async function lancarNota(evento) {
  evento.preventDefault();
  esconderMensagem(notasMensagem);

  if (!notasAluno.value) {
    mostrarMensagem(notasMensagem, 'Escolha um aluno antes de lançar a nota.', 'aviso');
    return;
  }
  if (!notaDisciplina.value) {
    mostrarMensagem(notasMensagem, 'Escolha a disciplina.', 'aviso');
    return;
  }
  if (!notaDigitadaValida(notaValor.value)) {
    mostrarMensagem(notasMensagem, 'A nota deve ser um número entre 0 e 10.', 'erro');
    return;
  }

  botaoNota.disabled = true;
  try {
    await api('/notas', {
      metodo: 'POST',
      corpo: {
        aluno_id: Number(notasAluno.value),
        disciplina_id: Number(notaDisciplina.value),
        valor: Number(notaValor.value),
        bimestre: Number(notaBimestre.value),
      },
    });
    notaValor.value = '';
    await carregarNotas();
    mostrarMensagem(notasMensagem, 'Nota lançada com sucesso.', 'ok');
  } catch (erro) {
    mostrarMensagem(
      notasMensagem,
      erro.status === 409
        ? 'Já existe uma nota para este aluno, disciplina e bimestre. Use "Editar" na tabela para corrigi-la.'
        : erro.message,
      'erro'
    );
  } finally {
    botaoNota.disabled = false;
  }
}

function iniciarNotas() {
  preencherSelect(
    notasAluno,
    baseDados.alunos.map((a) => ({ valor: a.id, texto: `${a.nome} (${a.turma || 'sem turma'})` })),
    'Selecione um aluno'
  );
  preencherSelect(
    notaDisciplina,
    baseDados.disciplinas.map((d) => ({ valor: d.id, texto: d.nome }))
  );

  notasAluno.addEventListener('change', carregarNotas);
  formNota.addEventListener('submit', lancarNota);
}
