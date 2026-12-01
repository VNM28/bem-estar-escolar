// ============================================================
// admin-consentimentos.js - Aba "Consentimentos" (RF05 / LGPD)
// ============================================================
// Lista os alunos que ainda não têm autorização do responsável e
// permite registrar o nome de quem autorizou.

const consMensagem = document.getElementById('cons-mensagem');
const consVazio = document.getElementById('cons-vazio');
const consTabela = document.getElementById('cons-tabela');

async function carregarConsentimentos() {
  try {
    const pendentes = await api('/consentimentos/pendentes');
    consTabela.replaceChildren();
    consVazio.hidden = pendentes.length > 0;

    for (const aluno of pendentes) {
      const campo = document.createElement('input');
      campo.type = 'text';
      campo.className = 'campo-tabela';
      campo.maxLength = 100;
      campo.placeholder = 'Nome do responsável';
      campo.setAttribute('aria-label', `Nome do responsável por ${aluno.nome}`);

      const celulaAcao = criarElemento('td', 'acao');
      celulaAcao.appendChild(
        criarBotao('Registrar', 'botao botao-pequeno', () => registrarConsentimento(aluno, campo))
      );

      const celulaCampo = document.createElement('td');
      celulaCampo.appendChild(campo);

      const linha = document.createElement('tr');
      linha.append(
        criarElemento('td', '', aluno.nome),
        criarElemento('td', '', aluno.turma || '–'),
        celulaCampo,
        celulaAcao
      );
      consTabela.appendChild(linha);
    }
  } catch (erro) {
    mostrarMensagem(consMensagem, erro.message, 'erro');
  }
}

async function registrarConsentimento(aluno, campo) {
  esconderMensagem(consMensagem);

  const responsavel = campo.value.trim();
  if (!responsavel) {
    mostrarMensagem(consMensagem, `Informe o nome do responsável por ${aluno.nome}.`, 'aviso');
    return;
  }

  try {
    await api('/consentimentos', {
      metodo: 'POST',
      corpo: { aluno_id: aluno.id, responsavel_nome: responsavel },
    });
    await carregarConsentimentos();
    mostrarMensagem(consMensagem, `Consentimento registrado para ${aluno.nome}.`, 'ok');
  } catch (erro) {
    mostrarMensagem(consMensagem, erro.message, 'erro');
  }
}
