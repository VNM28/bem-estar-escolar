// ============================================================
// aluno.js - Lógica da tela do aluno (RF03, RF04, RF05)
// ============================================================

// As 4 perguntas do check-in. Em TODAS, a escala vai de 1 a 5 e os
// rótulos estão na ordem do 1 ao 5, no mesmo sentido que o back-end espera
// (inclusive no estresse: 1 = nada estressado, 5 = muito estressado).
const PERGUNTAS = [
  {
    campo: 'humor',
    titulo: 'Como você está se sentindo hoje?',
    rotulos: ['Muito mal', 'Mal', 'Mais ou menos', 'Bem', 'Muito bem'],
    emojis: ['😞', '🙁', '😐', '🙂', '😄'],
  },
  {
    campo: 'sono',
    titulo: 'Como foi a sua noite de sono?',
    rotulos: ['Péssima', 'Ruim', 'Regular', 'Boa', 'Ótima'],
  },
  {
    campo: 'estresse',
    titulo: 'Quão estressado(a) você se sente hoje?',
    rotulos: ['Nada', 'Pouco', 'Médio', 'Bastante', 'Muito'],
  },
  {
    campo: 'energia',
    titulo: 'Como está a sua energia hoje?',
    rotulos: ['Sem energia', 'Baixa', 'Média', 'Boa', 'Muita'],
  },
];

const EMOJIS_HUMOR = PERGUNTAS[0].emojis;

// ---------- Elementos da página ----------
const saudacao = document.getElementById('saudacao');
const avisoConsentimento = document.getElementById('aviso-consentimento');
const avisoJaRespondeu = document.getElementById('aviso-ja-respondeu');
const textoJaRespondeu = document.getElementById('texto-ja-respondeu');
const formCheckin = document.getElementById('form-checkin');
const areaPerguntas = document.getElementById('perguntas');
const campoComentario = document.getElementById('comentario');
const contador = document.getElementById('contador');
const caixaErro = document.getElementById('erro-checkin');
const erroGeral = document.getElementById('erro-geral');
const botaoEnviar = document.getElementById('btn-enviar');
const secaoHistorico = document.getElementById('secao-historico');
const corpoTabela = document.getElementById('tabela-historico');
const historicoVazio = document.getElementById('historico-vazio');

document.getElementById('btn-sair').addEventListener('click', sair);

// ---------- Montagem das perguntas ----------
// Cada pergunta é um <fieldset> com 5 botões de rádio (só um pode ficar marcado).
// Usar rádio de verdade garante que funciona com teclado e leitor de tela.
function criarPergunta(pergunta) {
  const conjunto = document.createElement('fieldset');
  conjunto.className = 'pergunta';

  const legenda = document.createElement('legend');
  legenda.textContent = pergunta.titulo;
  conjunto.appendChild(legenda);

  const escala = document.createElement('div');
  escala.className = 'escala';

  for (let valor = 1; valor <= 5; valor++) {
    const rotulo = document.createElement('label');
    rotulo.className = 'opcao';

    const entrada = document.createElement('input');
    entrada.type = 'radio';
    entrada.name = pergunta.campo;
    entrada.value = String(valor);

    const corpo = document.createElement('span');
    corpo.className = 'opcao-corpo';

    const simbolo = document.createElement('span');
    simbolo.className = 'opcao-simbolo';
    simbolo.textContent = pergunta.emojis ? pergunta.emojis[valor - 1] : String(valor);

    const texto = document.createElement('span');
    texto.className = 'opcao-rotulo';
    texto.textContent = pergunta.rotulos[valor - 1];

    corpo.append(simbolo, texto);
    rotulo.append(entrada, corpo);
    escala.appendChild(rotulo);
  }

  conjunto.appendChild(escala);
  return conjunto;
}

PERGUNTAS.forEach((pergunta) => areaPerguntas.appendChild(criarPergunta(pergunta)));

// ---------- Utilidades ----------
function mostrarErro(mensagem) {
  caixaErro.textContent = mensagem;
  caixaErro.hidden = false;
}

// '2026-11-28' vira '28/11/2026'. Separamos o texto à mão, em vez de usar
// new Date(), porque o Date interpreta essa data como UTC e, no Brasil,
// mostraria o dia anterior.
function formatarData(dataIso) {
  const [ano, mes, dia] = dataIso.split('-');
  return `${dia}/${mes}/${ano}`;
}

function mostrarJaRespondeu(mensagem) {
  textoJaRespondeu.textContent = mensagem;
  avisoJaRespondeu.hidden = false;
  formCheckin.hidden = true;
}

// ---------- Histórico ----------
function criarCelula(texto) {
  const celula = document.createElement('td');
  celula.textContent = texto;
  return celula;
}

async function carregarHistorico() {
  let registros;
  try {
    registros = await api('/checkins/meus');
  } catch (erro) {
    return; // o histórico é um extra: se falhar, o resto da tela continua funcionando
  }

  secaoHistorico.hidden = false;
  corpoTabela.replaceChildren(); // esvazia a tabela antes de preencher
  historicoVazio.hidden = registros.length > 0;

  for (const registro of registros) {
    const linha = document.createElement('tr');
    linha.append(
      criarCelula(formatarData(registro.data)),
      criarCelula(EMOJIS_HUMOR[registro.humor - 1]),
      criarCelula(registro.sono),
      criarCelula(registro.estresse),
      criarCelula(registro.energia)
    );
    corpoTabela.appendChild(linha);

    // O comentário vem de um usuário: sempre usamos textContent (nunca
    // innerHTML), para que ninguém consiga injetar código na página.
    if (registro.comentario) {
      const linhaComentario = document.createElement('tr');
      const celula = criarCelula(registro.comentario);
      celula.colSpan = 5;
      celula.className = 'comentario';
      linhaComentario.appendChild(celula);
      corpoTabela.appendChild(linhaComentario);
    }
  }
}

// ---------- Envio do check-in ----------
campoComentario.addEventListener('input', () => {
  contador.textContent = campoComentario.value.length;
});

formCheckin.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  caixaErro.hidden = true;

  // Lê a opção marcada em cada pergunta
  const dados = {};
  for (const pergunta of PERGUNTAS) {
    const marcada = formCheckin.querySelector(`input[name="${pergunta.campo}"]:checked`);
    if (!marcada) {
      mostrarErro('Responda as 4 perguntas antes de enviar.');
      return;
    }
    dados[pergunta.campo] = Number(marcada.value);
  }

  const comentario = campoComentario.value.trim();
  if (comentario) {
    dados.comentario = comentario;
  }

  botaoEnviar.disabled = true;
  botaoEnviar.textContent = 'Enviando...';

  try {
    await api('/checkins', { metodo: 'POST', corpo: dados });
    mostrarJaRespondeu('Check-in registrado. Obrigado! Volte amanhã para o próximo.');
    await carregarHistorico();
  } catch (erro) {
    mostrarErro(erro.message);
    botaoEnviar.disabled = false;
    botaoEnviar.textContent = 'Enviar check-in';
  }
});

// ---------- Início ----------
async function iniciar() {
  const usuario = exigirPerfil('aluno');
  if (!usuario) return; // não é aluno logado: já foi mandado para o login

  saudacao.textContent = `Olá, ${usuario.nome.split(' ')[0]}!`;

  try {
    const situacao = await api('/checkins/hoje');

    if (!situacao.temConsentimento) {
      // RF05: sem autorização do responsável, nada de check-in
      avisoConsentimento.hidden = false;
      return;
    }

    if (situacao.jaRespondeu) {
      mostrarJaRespondeu('Você já fez o check-in de hoje. Volte amanhã!');
    } else {
      formCheckin.hidden = false;
    }

    await carregarHistorico();
  } catch (erro) {
    // Não deu para descobrir a situação do aluno: mostra o erro e mantém
    // o formulário escondido (melhor do que deixá-lo enviar às cegas).
    erroGeral.textContent = erro.message;
    erroGeral.hidden = false;
  }
}

iniciar();
