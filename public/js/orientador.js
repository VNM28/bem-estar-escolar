// ============================================================
// orientador.js - Liga as partes do painel do orientador
// ============================================================
// Este é o ÚLTIMO script carregado: ele usa funções dos outros
// (painel-alertas.js, painel-evolucao.js etc.).

// Dados "de base" buscados uma vez só, no início, e usados para
// preencher as listas de turmas, alunos e disciplinas das abas.
const baseDados = { turmas: [], alunos: [], disciplinas: [] };

// O que fazer quando cada aba é aberta (atualizar os dados dela)
const aoAbrirAba = {
  alertas: carregarAlertas,
  evolucao: atualizarEvolucao,
  correlacao: atualizarCorrelacao,
  notas: carregarNotas,
};

// Mostra o painel da aba escolhida e esconde os outros
function abrirAba(nome) {
  document.querySelectorAll('[role="tab"]').forEach((aba) => {
    aba.setAttribute('aria-selected', String(aba.dataset.aba === nome));
  });

  document.querySelectorAll('[role="tabpanel"]').forEach((painel) => {
    painel.hidden = painel.id !== `painel-${nome}`;
  });

  aoAbrirAba[nome]();
}

async function iniciarPainel() {
  const usuario = exigirPerfil('orientador');
  if (!usuario) return; // não é orientador logado: já foi mandado para o login

  aplicarEstiloGraficos();

  document.getElementById('nome-usuario').textContent = usuario.nome;
  document.getElementById('btn-sair').addEventListener('click', sair);

  document.querySelectorAll('[role="tab"]').forEach((aba) => {
    aba.addEventListener('click', () => abrirAba(aba.dataset.aba));
  });

  // Busca as três listas ao mesmo tempo (Promise.all espera todas terminarem)
  try {
    const [turmas, alunos, disciplinas] = await Promise.all([
      api('/painel/turmas'),
      api('/alunos'),
      api('/notas/disciplinas'),
    ]);
    baseDados.turmas = turmas;
    baseDados.alunos = alunos;
    baseDados.disciplinas = disciplinas;
  } catch (erro) {
    const caixa = document.getElementById('erro-geral');
    caixa.textContent = erro.message;
    caixa.hidden = false;
    return;
  }

  iniciarAlertas();
  iniciarEvolucao();
  iniciarCorrelacao();
  iniciarNotas();

  abrirAba('alertas'); // a aba inicial
}

iniciarPainel();
