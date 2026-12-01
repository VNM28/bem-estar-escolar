// ============================================================
// painel-evolucao.js - Aba "Evolução" (RF07 e RF08)
// ============================================================
// Gráfico de linhas com a evolução do bem-estar de um aluno, de uma
// turma ou da escola inteira. Usa a biblioteca Chart.js.

const evoEscopo = document.getElementById('evo-escopo');
const evoCampoTurma = document.getElementById('evo-campo-turma');
const evoTurma = document.getElementById('evo-turma');
const evoCampoAluno = document.getElementById('evo-campo-aluno');
const evoAluno = document.getElementById('evo-aluno');
const evoDias = document.getElementById('evo-dias');
const evoMensagem = document.getElementById('evo-mensagem');
const evoConteudo = document.getElementById('evo-conteudo');
const evoResumo = document.getElementById('evo-resumo');
const evoComentarios = document.getElementById('evo-comentarios');
const evoListaComentarios = document.getElementById('evo-lista-comentarios');

// Cores das linhas (escolhidas para se distinguirem bem entre si e do fundo branco)
const COR_HUMOR = '#2540b5'; // azul-tinta
const COR_BEM_ESTAR = '#0e8f73'; // verde-hortelã escuro
const COR_SONO = '#7c4dcc'; // roxo
const COR_ESTRESSE = '#c93a55'; // vermelho de margem
const COR_ENERGIA = '#c77d0a'; // âmbar

let evoGrafico = null; // o gráfico atual (guardado para poder destruir antes de desenhar outro)
let evoContador = 0; // numera as consultas, para ignorar respostas que chegam atrasadas

// Monta uma linha do gráfico. "oculta" = começa escondida (a pessoa liga clicando na legenda)
function criarLinha(rotulo, valores, cor, oculta = false) {
  return {
    label: rotulo,
    data: valores,
    borderColor: cor,
    backgroundColor: cor,
    borderWidth: 2,
    tension: 0.25,
    pointRadius: valores.length > 45 ? 0 : 3,
    hidden: oculta,
  };
}

function atualizarCamposEvolucao() {
  evoCampoTurma.hidden = evoEscopo.value !== 'turma';
  evoCampoAluno.hidden = evoEscopo.value !== 'aluno';
}

// Chamada pela aba de alertas: abre a evolução já com o aluno escolhido
function verEvolucaoDoAluno(alunoId) {
  evoEscopo.value = 'aluno';
  atualizarCamposEvolucao();
  evoAluno.value = String(alunoId);
  abrirAba('evolucao');
}

async function atualizarEvolucao() {
  esconderMensagem(evoMensagem);

  if (!graficosDisponiveis()) {
    evoConteudo.hidden = true;
    mostrarMensagem(evoMensagem, MSG_SEM_GRAFICOS, 'erro');
    return;
  }

  // Descobre qual rota chamar, conforme "Escola / Turma / Aluno"
  const escopo = evoEscopo.value;
  const dias = evoDias.value;
  let caminho;

  if (escopo === 'escola') {
    caminho = `/painel/escola?dias=${dias}`;
  } else if (escopo === 'turma') {
    if (!evoTurma.value) {
      evoConteudo.hidden = true;
      mostrarMensagem(evoMensagem, 'Nenhuma turma cadastrada.', 'aviso');
      return;
    }
    caminho = `/painel/turma/${evoTurma.value}?dias=${dias}`;
  } else {
    if (!evoAluno.value) {
      evoConteudo.hidden = true;
      mostrarMensagem(evoMensagem, 'Nenhum aluno cadastrado.', 'aviso');
      return;
    }
    caminho = `/painel/aluno/${evoAluno.value}?dias=${dias}`;
  }

  const minhaConsulta = ++evoContador;
  let dados;
  try {
    dados = await api(caminho);
  } catch (erro) {
    if (minhaConsulta !== evoContador) return;
    evoConteudo.hidden = true;
    // 403 aqui quase sempre é a regra de anonimato (grupo com menos de 5 alunos):
    // não é um "erro" do sistema, e sim uma proteção, por isso aparece como aviso.
    mostrarMensagem(evoMensagem, erro.message, erro.status === 403 ? 'aviso' : 'erro');
    return;
  }

  // Se a pessoa já mudou o filtro enquanto esperávamos, esta resposta é velha: ignora
  if (minhaConsulta !== evoContador) return;

  if (dados.serie.length === 0) {
    evoConteudo.hidden = true;
    mostrarMensagem(evoMensagem, 'Não há check-ins suficientes neste período para esta seleção.', 'aviso');
    return;
  }

  evoConteudo.hidden = false; // o canvas precisa estar visível antes de desenhar
  desenharResumoEvolucao(escopo, dados);
  desenharGraficoEvolucao(escopo, dados);
  desenharComentarios(escopo, dados);
}

function desenharResumoEvolucao(escopo, dados) {
  evoResumo.replaceChildren();

  if (escopo === 'aluno') {
    evoResumo.append(criarResumo(dados.total_checkins, 'Check-ins no período'));
  } else {
    evoResumo.append(
      criarResumo(dados.total_alunos, 'Alunos no grupo'),
      criarResumo(dados.serie.length, 'Dias com dados suficientes')
    );
  }

  evoResumo.append(
    criarResumo(formatarNumero(dados.media_humor), 'Humor médio (1 a 5)'),
    criarResumo(formatarNumero(dados.media_bem_estar), 'Bem-estar médio (1 a 5)')
  );
}

function desenharGraficoEvolucao(escopo, dados) {
  const serie = dados.serie;
  // Atenção: o eixo horizontal só tem os dias COM check-in, então dias em que
  // o aluno não respondeu não aparecem como "buraco" no gráfico.
  const rotulos = serie.map((s) => formatarDataCurta(s.data));

  const linhas = [
    criarLinha('Humor', serie.map((s) => s.humor), COR_HUMOR),
    criarLinha('Bem-estar', serie.map((s) => s.bem_estar), COR_BEM_ESTAR),
  ];

  // No painel de UM aluno, as 3 outras medidas ficam disponíveis (começam escondidas)
  if (escopo === 'aluno') {
    linhas.push(
      criarLinha('Sono', serie.map((s) => s.sono), COR_SONO, true),
      criarLinha('Estresse', serie.map((s) => s.estresse), COR_ESTRESSE, true),
      criarLinha('Energia', serie.map((s) => s.energia), COR_ENERGIA, true)
    );
  }

  // Um canvas só pode ter UM gráfico: destruímos o anterior antes de criar o novo
  if (evoGrafico) evoGrafico.destroy();

  evoGrafico = new Chart(document.getElementById('evo-grafico'), {
    type: 'line',
    data: { labels: rotulos, datasets: linhas },
    options: {
      responsive: true,
      maintainAspectRatio: false, // usa a altura da caixa (.grafico-caixa)
      interaction: { mode: 'index', intersect: false },
      scales: {
        y: { min: 1, max: 5, ticks: { stepSize: 1 }, title: { display: true, text: 'Escala de 1 a 5' } },
        x: { title: { display: true, text: 'Data' } },
      },
      plugins: { legend: { position: 'bottom' } },
    },
  });
}

// Só no painel do aluno: lista os comentários que ele escreveu nos check-ins
function desenharComentarios(escopo, dados) {
  evoListaComentarios.replaceChildren();

  const comComentario = escopo === 'aluno' ? dados.serie.filter((s) => s.comentario) : [];
  evoComentarios.hidden = comComentario.length === 0;

  // Do mais recente para o mais antigo
  for (const registro of comComentario.slice().reverse()) {
    const item = document.createElement('li');
    item.append(
      criarElemento('time', '', formatarData(registro.data)),
      criarElemento('p', '', registro.comentario) // textContent: o texto do aluno nunca vira HTML
    );
    evoListaComentarios.appendChild(item);
  }
}

function iniciarEvolucao() {
  preencherSelect(
    evoTurma,
    baseDados.turmas.map((t) => ({ valor: t.id, texto: `${t.nome} (${t.total_alunos} alunos)` }))
  );
  preencherSelect(
    evoAluno,
    baseDados.alunos.map((a) => ({ valor: a.id, texto: `${a.nome} (${a.turma || 'sem turma'})` }))
  );

  evoEscopo.addEventListener('change', () => {
    atualizarCamposEvolucao();
    atualizarEvolucao();
  });
  [evoTurma, evoAluno, evoDias].forEach((campo) => campo.addEventListener('change', atualizarEvolucao));
}
