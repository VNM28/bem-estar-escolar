// ============================================================
// services/alertas.js - Regras de alerta automático (RF09)
// ============================================================
// IMPORTANTE: os alertas são uma ferramenta de TRIAGEM, não um diagnóstico.
// Eles apenas sinalizam que vale a pena a orientação conversar com o aluno
// e, se necessário, encaminhá-lo a um profissional de saúde.
//
// REGRAS:
//   1) Humor baixo persistente: os 5 últimos check-ins (feitos nos últimos
//      10 dias) têm humor 2 ou menos.
//   2) Queda brusca: a média de humor dos últimos 7 dias caiu 1 ponto ou
//      mais em relação à média das 3 semanas anteriores.

const db = require('../db');
const { hojeLocal, diasAtras } = require('../utils/datas');

// Os textos são FIXOS de propósito: assim dá para saber se o mesmo
// alerta já foi criado, comparando o texto.
const MOTIVO_HUMOR_BAIXO = 'Humor muito baixo (2 ou menos) nos 5 últimos check-ins';
const MOTIVO_QUEDA =
  'Queda brusca de humor: a média dos últimos 7 dias caiu 1 ponto ou mais em relação às 3 semanas anteriores';

// Limites das regras (fáceis de ajustar)
const HUMOR_BAIXO = 2;
const CHECKINS_SEGUIDOS = 5;
const JANELA_REGRA_1_DIAS = 10;
const QUEDA_MINIMA = 1;
const MIN_CHECKINS_RECENTES = 3;
const MIN_CHECKINS_ANTERIORES = 7;

// Para não "encher" a orientação de avisos repetidos: se já existe um alerta
// igual PENDENTE, ou um criado nos últimos 7 dias (mesmo que resolvido),
// não cria outro.
function criarAlertaSeNovo(alunoId, motivo) {
  const jaExiste = db
    .prepare(
      `SELECT id FROM alertas
        WHERE aluno_id = ? AND motivo = ?
          AND (status = 'pendente' OR data >= ?)`
    )
    .get(alunoId, motivo, diasAtras(7));

  if (jaExiste) return false;

  db.prepare('INSERT INTO alertas (aluno_id, motivo, data) VALUES (?, ?, ?)').run(
    alunoId,
    motivo,
    hojeLocal()
  );
  return true;
}

// Regra 1: os últimos 5 check-ins (dos últimos 10 dias) têm humor <= 2?
function regraHumorBaixo(alunoId) {
  const ultimos = db
    .prepare(
      `SELECT humor FROM checkins
        WHERE aluno_id = ? AND data >= ?
        ORDER BY data DESC
        LIMIT ?`
    )
    .all(alunoId, diasAtras(JANELA_REGRA_1_DIAS), CHECKINS_SEGUIDOS);

  return ultimos.length === CHECKINS_SEGUIDOS && ultimos.every((c) => c.humor <= HUMOR_BAIXO);
}

// Regra 2: a média dos últimos 7 dias caiu >= 1 ponto vs. as 3 semanas anteriores?
function regraQueda(alunoId) {
  // Últimos 7 dias: de hoje até 6 dias atrás
  const recente = db
    .prepare(
      `SELECT AVG(humor) AS media, COUNT(*) AS total FROM checkins
        WHERE aluno_id = ? AND data > ?`
    )
    .get(alunoId, diasAtras(7));

  // 3 semanas anteriores: de 7 a 27 dias atrás
  const anterior = db
    .prepare(
      `SELECT AVG(humor) AS media, COUNT(*) AS total FROM checkins
        WHERE aluno_id = ? AND data <= ? AND data > ?`
    )
    .get(alunoId, diasAtras(7), diasAtras(28));

  // Poucos dados = não dá para concluir nada
  if (recente.total < MIN_CHECKINS_RECENTES || anterior.total < MIN_CHECKINS_ANTERIORES) {
    return false;
  }

  return anterior.media - recente.media >= QUEDA_MINIMA;
}

// Verifica UM aluno e devolve a lista de motivos dos alertas NOVOS criados
function verificarAluno(alunoId) {
  const novos = [];

  if (regraHumorBaixo(alunoId) && criarAlertaSeNovo(alunoId, MOTIVO_HUMOR_BAIXO)) {
    novos.push(MOTIVO_HUMOR_BAIXO);
  }
  if (regraQueda(alunoId) && criarAlertaSeNovo(alunoId, MOTIVO_QUEDA)) {
    novos.push(MOTIVO_QUEDA);
  }

  return novos;
}

// Verifica TODOS os alunos. Devolve [{ aluno_id, aluno, motivo }, ...]
function verificarTodos() {
  const alunos = db.prepare("SELECT id, nome FROM usuarios WHERE perfil = 'aluno'").all();
  const criados = [];

  for (const aluno of alunos) {
    for (const motivo of verificarAluno(aluno.id)) {
      criados.push({ aluno_id: aluno.id, aluno: aluno.nome, motivo });
    }
  }

  return criados;
}

module.exports = { verificarAluno, verificarTodos };