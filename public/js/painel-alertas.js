// ============================================================
// painel-alertas.js - Aba "Alertas" (RF09)
// ============================================================

const alertasStatus = document.getElementById('alertas-status');
const alertasMensagem = document.getElementById('alertas-mensagem');
const listaAlertas = document.getElementById('lista-alertas');
const botaoVerificar = document.getElementById('btn-verificar');
const badgeAlertas = document.getElementById('badge-alertas');

// Atualiza a bolinha vermelha da aba com o número de alertas pendentes
async function atualizarBadgeAlertas() {
  try {
    const pendentes = await api('/alertas?status=pendente');
    badgeAlertas.textContent = String(pendentes.length);
    badgeAlertas.hidden = pendentes.length === 0;
  } catch (erro) {
    // a bolinha é só um extra: se falhar, o resto continua funcionando
  }
}

async function carregarAlertas() {
  esconderMensagem(alertasMensagem);

  try {
    const alertas = await api(`/alertas?status=${alertasStatus.value}`);
    desenharAlertas(alertas);
  } catch (erro) {
    mostrarMensagem(alertasMensagem, erro.message, 'erro');
  }

  atualizarBadgeAlertas();
}

function desenharAlertas(alertas) {
  listaAlertas.replaceChildren();

  if (alertas.length === 0) {
    listaAlertas.appendChild(criarElemento('p', 'vazio', 'Nenhum alerta nesta lista.'));
    return;
  }

  for (const alerta of alertas) {
    const resolvido = alerta.status === 'resolvido';
    const cartao = criarElemento('article', resolvido ? 'alerta-item resolvido' : 'alerta-item');

    // Turma e data aparecem lado a lado, cada uma no seu espaço
    const meta = criarElemento('span', 'alerta-meta');
    meta.append(
      criarElemento('span', '', alerta.turma || 'Sem turma'),
      criarElemento('span', '', formatarData(alerta.data))
    );

    const cabecalho = criarElemento('div', 'alerta-cabecalho');
    cabecalho.append(criarElemento('span', '', alerta.aluno), meta);

    const acoes = criarElemento('div', 'alerta-acoes');
    acoes.appendChild(
      criarBotao('Ver evolução', 'botao botao-secundario botao-pequeno', () =>
        verEvolucaoDoAluno(alerta.aluno_id)
      )
    );
    if (!resolvido) {
      acoes.appendChild(
        criarBotao('Marcar como resolvido', 'botao botao-pequeno', () => resolverAlerta(alerta.id))
      );
    }

    cartao.append(cabecalho, criarElemento('p', '', alerta.motivo), acoes);
    listaAlertas.appendChild(cartao);
  }
}

async function resolverAlerta(id) {
  try {
    await api(`/alertas/${id}/resolver`, { metodo: 'PUT' });
    await carregarAlertas();
  } catch (erro) {
    mostrarMensagem(alertasMensagem, erro.message, 'erro');
  }
}

async function verificarAgora() {
  botaoVerificar.disabled = true;
  botaoVerificar.textContent = 'Verificando...';

  try {
    const resultado = await api('/alertas/verificar', { metodo: 'POST' });
    await carregarAlertas();

    // A lista recarregada esconde mensagens, então mostramos o resultado depois dela
    mostrarMensagem(
      alertasMensagem,
      resultado.novos === 0
        ? 'Verificação concluída: nenhum alerta novo.'
        : `Verificação concluída: ${resultado.novos} alerta(s) novo(s).`,
      'ok'
    );
  } catch (erro) {
    mostrarMensagem(alertasMensagem, erro.message, 'erro');
  } finally {
    botaoVerificar.disabled = false;
    botaoVerificar.textContent = 'Verificar agora';
  }
}

function iniciarAlertas() {
  alertasStatus.addEventListener('change', carregarAlertas);
  botaoVerificar.addEventListener('click', verificarAgora);
}
