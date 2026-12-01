// ============================================================
// routes/checkins.js - Check-in diário de bem-estar (RF03 / RF04 / RF05)
// ============================================================

const express = require('express');
const db = require('../db');
const { autenticar, exigirPerfil } = require('../middleware/auth');
const { hojeLocal } = require('../utils/datas');
const { verificarAluno } = require('../services/alertas');

const router = express.Router();

// Só alunos usam estas rotas
router.use(autenticar, exigirPerfil('aluno'));

// Confere se o valor é um número inteiro de 1 a 5
function notaValida(valor) {
  return Number.isInteger(valor) && valor >= 1 && valor <= 5;
}

// POST /api/checkins
// Corpo: { "humor": 4, "sono": 3, "estresse": 2, "energia": 4, "comentario": "opcional" }
router.post('/', (req, res) => {
  const alunoId = req.usuario.id;
  const { humor, sono, estresse, energia, comentario } = req.body;

  // RF05: sem consentimento do responsável, não pode registrar nada
  const consentimento = db.prepare('SELECT id FROM consentimentos WHERE aluno_id = ?').get(alunoId);
  if (!consentimento) {
    return res.status(403).json({
      erro: 'O consentimento do responsável ainda não foi registrado. Procure a orientação.',
    });
  }

  // Validação dos campos (todos de 1 a 5)
  if (![humor, sono, estresse, energia].every(notaValida)) {
    return res.status(400).json({
      erro: 'humor, sono, estresse e energia devem ser números inteiros de 1 a 5.',
    });
  }
  if (comentario && String(comentario).length > 500) {
    return res.status(400).json({ erro: 'O comentário pode ter no máximo 500 caracteres.' });
  }

  // RF04: só um check-in por dia
  const hoje = hojeLocal();
  if (db.prepare('SELECT id FROM checkins WHERE aluno_id = ? AND data = ?').get(alunoId, hoje)) {
    return res.status(409).json({ erro: 'Você já fez o check-in de hoje. Volte amanhã!' });
  }

  db.prepare(
    `INSERT INTO checkins (aluno_id, data, humor, sono, estresse, energia, comentario)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(alunoId, hoje, humor, sono, estresse, energia, comentario ? String(comentario).trim() : null);

  // RF09: depois de salvar, confere se surgiu algum padrão preocupante.
  // O aluno NÃO é avisado do alerta (só a orientação vê). E, se a verificação
  // falhar por algum motivo, o check-in já salvo não é perdido.
  try {
    verificarAluno(alunoId);
  } catch (erro) {
    console.error('Falha ao verificar alertas:', erro.message);
  }

  res.status(201).json({ mensagem: 'Check-in registrado. Obrigado!' });
});

// GET /api/checkins/hoje -> o front-end usa para saber o que mostrar ao aluno
router.get('/hoje', (req, res) => {
  const alunoId = req.usuario.id;

  const temConsentimento = !!db
    .prepare('SELECT id FROM consentimentos WHERE aluno_id = ?')
    .get(alunoId);
  const jaRespondeu = !!db
    .prepare('SELECT id FROM checkins WHERE aluno_id = ? AND data = ?')
    .get(alunoId, hojeLocal());

  res.json({ temConsentimento, jaRespondeu });
});

// GET /api/checkins/meus -> histórico do próprio aluno (últimos 30 registros)
router.get('/meus', (req, res) => {
  const historico = db
    .prepare(
      `SELECT data, humor, sono, estresse, energia, comentario
         FROM checkins
        WHERE aluno_id = ?
        ORDER BY data DESC
        LIMIT 30`
    )
    .all(req.usuario.id);

  res.json(historico);
});

module.exports = router;
