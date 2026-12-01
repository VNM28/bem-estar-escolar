// ============================================================
// painel-correlacao.js - Aba "Humor × notas" (RF10)
// ============================================================
// Gráfico de dispersão: cada ponto é UM aluno (bem-estar médio × nota média),
// com a reta de tendência. Os pontos chegam sem nome, por privacidade.

const corEscopo = document.getElementById('cor-escopo');
const corCampoTurma = document.getElementById('cor-campo-turma');
const corTurma = document.getElementById('cor-turma');
const corBimestre = document.getElementById('cor-bimestre');
const corDias = document.getElementById('cor-dias');
const corMensagem = document.getElementById('cor-mensagem');
const corConteudo = document.getElementById('cor-conteudo');
const corResumo = document.getElementById('cor-resumo');
const corInterpretacao = document.getElementById('cor-interpretacao');
const corAviso = document.getElementById('cor-aviso');

let corGrafico = null;
let corContador = 0;

async function atualizarCorrelacao() {
  esconderMensagem(corMensagem);

  if (!graficosDisponiveis()) {
    corConteudo.hidden = true;
    mostrarMensagem(corMensagem, MSG_SEM_GRAFICOS, 'erro');
    return;
  }

  // Monta os parâmetros da URL: ?dias=30&bimestre=1&turma_id=2
  const parametros = new URLSearchParams({ dias: corDias.value });
  if (corBimestre.value) parametros.set('bimestre', corBimestre.value);
  if (corEscopo.value === 'turma') {
    if (!corTurma.value) {
      corConteudo.hidden = true;
      mostrarMensagem(corMensagem, 'Nenhuma turma cadastrada.', 'aviso');
      return;
    }
    parametros.set('turma_id', corTurma.value);
  }

  const minhaConsulta = ++corContador;
  let dados;
  try {
    dados = await api(`/painel/correlacao?${parametros}`);
  } catch (erro) {
    if (minhaConsulta !== corContador) return;
    corConteudo.hidden = true;
    mostrarMensagem(corMensagem, erro.message, erro.status === 403 ? 'aviso' : 'erro');
    return;
  }
  if (minhaConsulta !== corContador) return;

  corConteudo.hidden = false;
  desenharResumoCorrelacao(dados);
  desenharDispersao(dados);
  corInterpretacao.textContent = montarInterpretacao(dados);
  corAviso.textContent = dados.aviso;
}

function desenharResumoCorrelacao(dados) {
  const ic = dados.intervalo_confianca_95;
  const classificacao =
    dados.intensidade === null ? '–' : primeiraMaiuscula(`${dados.intensidade} ${dados.direcao}`);

  corResumo.replaceChildren(
    criarResumo(formatarNumero(dados.correlacao, 2), 'Correlação (r, de −1 a +1)'),
    criarResumo(classificacao, 'Classificação'),
    criarResumo(dados.n_alunos, 'Alunos na análise'),
    criarResumo(ic ? `${formatarNumero(ic[0])} a ${formatarNumero(ic[1])}` : '–', 'Intervalo de confiança (95%)')
  );
}

// Texto explicando o resultado em linguagem simples
function montarInterpretacao(dados) {
  if (dados.correlacao === null) {
    return 'Não foi possível calcular a correlação: todos os alunos têm o mesmo valor em uma das medidas.';
  }

  const porcentagem = Math.round(dados.r_quadrado * 100);
  let texto =
    `Para ${dados.escopo}, há uma correlação ${dados.intensidade} ${dados.direcao} ` +
    `entre o bem-estar médio e a nota média (r = ${formatarNumero(dados.correlacao, 2)}). ` +
    `Cerca de ${porcentagem}% da variação das notas médias acompanha, de forma linear, ` +
    `a variação do bem-estar neste grupo.`;

  // Com poucos alunos, o intervalo de confiança é largo: vale avisar
  if (dados.n_alunos < 30) {
    texto += ' Como o número de alunos é pequeno, o intervalo de confiança é largo: interprete com cautela.';
  }
  return texto;
}

function desenharDispersao(dados) {
  const pontos = dados.pontos.map((p) => ({ x: p.bem_estar, y: p.nota }));

  const conjuntos = [
    {
      type: 'scatter',
      label: 'Alunos',
      data: pontos,
      backgroundColor: '#2563eb',
      pointRadius: 5,
      pointHoverRadius: 7,
    },
  ];

  // Reta de tendência: basta calcular y nas pontas do eixo x ocupado pelos pontos
  if (dados.reta) {
    const xs = pontos.map((p) => p.x);
    const xMin = Math.min(...xs);
    const xMax = Math.max(...xs);
    const yNa = (x) => dados.reta.inclinacao * x + dados.reta.intercepto;

    conjuntos.push({
      type: 'line',
      label: 'Tendência',
      data: [
        { x: xMin, y: yNa(xMin) },
        { x: xMax, y: yNa(xMax) },
      ],
      borderColor: '#dc2626',
      borderWidth: 2,
      borderDash: [6, 4],
      pointRadius: 0,
      pointHoverRadius: 0,
      pointHitRadius: 0, // a linha não "captura" o mouse: só os pontos mostram dica
    });
  }

  if (corGrafico) corGrafico.destroy();

  corGrafico = new Chart(document.getElementById('cor-grafico'), {
    type: 'scatter',
    data: { datasets: conjuntos },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: { min: 1, max: 5, title: { display: true, text: 'Bem-estar médio (1 a 5)' } },
        y: { min: 0, max: 10, title: { display: true, text: 'Nota média (0 a 10)' } },
      },
      plugins: {
        legend: { position: 'bottom' },
        tooltip: {
          callbacks: {
            label: (item) =>
              `Bem-estar ${formatarNumero(item.parsed.x)} · Nota ${formatarNumero(item.parsed.y)}`,
          },
        },
      },
    },
  });
}

function iniciarCorrelacao() {
  preencherSelect(
    corTurma,
    baseDados.turmas.map((t) => ({ valor: t.id, texto: `${t.nome} (${t.total_alunos} alunos)` }))
  );

  corEscopo.addEventListener('change', () => {
    corCampoTurma.hidden = corEscopo.value !== 'turma';
    atualizarCorrelacao();
  });
  [corTurma, corBimestre, corDias].forEach((campo) => campo.addEventListener('change', atualizarCorrelacao));
}
