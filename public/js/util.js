// ============================================================
// util.js - Funções de apoio usadas pelo painel do orientador
// ============================================================

const MSG_SEM_GRAFICOS =
  'Não foi possível carregar a biblioteca de gráficos. Verifique a conexão com a internet e recarregue a página.';

// '2026-11-28' vira '28/11/2026' (separando o texto à mão, para evitar
// problema de fuso horário do new Date())
function formatarData(dataIso) {
  const [ano, mes, dia] = dataIso.split('-');
  return `${dia}/${mes}/${ano}`;
}

// '2026-11-28' vira '28/11' (para os rótulos do gráfico)
function formatarDataCurta(dataIso) {
  const [, mes, dia] = dataIso.split('-');
  return `${dia}/${mes}`;
}

// 3.5 vira '3,50' (formato brasileiro). Valor nulo vira '–'.
function formatarNumero(valor, casas = 2) {
  if (valor === null || valor === undefined) return '–';
  return Number(valor).toLocaleString('pt-BR', {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });
}

// Notas: 7.5 vira '7,5' e 7.25 vira '7,25' (não arredonda o que foi lançado)
function formatarNota(valor) {
  return Number(valor).toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  });
}

function primeiraMaiuscula(texto) {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// Cria um elemento HTML já com classe e texto.
// Usa textContent (e não innerHTML) para o texto nunca ser tratado como HTML.
function criarElemento(tag, classe, texto) {
  const elemento = document.createElement(tag);
  if (classe) elemento.className = classe;
  if (texto !== undefined) elemento.textContent = texto;
  return elemento;
}

// Cria o botão e já liga a ação de clique
function criarBotao(texto, classe, aoClicar) {
  const botao = criarElemento('button', classe, texto);
  botao.type = 'button';
  botao.addEventListener('click', aoClicar);
  return botao;
}

// Preenche um <select>. opcoes = [{ valor, texto }, ...]
// Se textoInicial for informado, cria uma primeira opção vazia com esse texto.
function preencherSelect(select, opcoes, textoInicial) {
  select.replaceChildren();

  if (textoInicial !== undefined) {
    const vazia = document.createElement('option');
    vazia.value = '';
    vazia.textContent = textoInicial;
    select.appendChild(vazia);
  }

  for (const opcao of opcoes) {
    const item = document.createElement('option');
    item.value = String(opcao.valor);
    item.textContent = opcao.texto;
    select.appendChild(item);
  }
}

// Mostra uma mensagem colorida. tipo: 'erro' | 'aviso' | 'ok'
function mostrarMensagem(elemento, texto, tipo = 'erro') {
  elemento.className = `mensagem-${tipo}`;
  elemento.textContent = texto;
  elemento.hidden = false;
}

function esconderMensagem(elemento) {
  elemento.textContent = '';
  elemento.hidden = true;
}

// Um quadradinho de resumo: valor grande em cima, descrição embaixo
function criarResumo(valor, rotulo) {
  const item = criarElemento('div', 'resumo-item');
  item.append(criarElemento('span', 'resumo-valor', valor), criarElemento('span', 'resumo-rotulo', rotulo));
  return item;
}

// O Chart.js vem da internet: se não carregou, a variável Chart não existe
function graficosDisponiveis() {
  return typeof Chart !== 'undefined';
}

// Faz todos os gráficos usarem a mesma fonte e as mesmas cores do resto do sistema
function aplicarEstiloGraficos() {
  if (!graficosDisponiveis()) return;
  Chart.defaults.font.family = "'Atkinson Hyperlegible', 'Segoe UI', system-ui, sans-serif";
  Chart.defaults.font.size = 13;
  Chart.defaults.color = '#3b4560';
  Chart.defaults.borderColor = '#d7e6f3';
}
