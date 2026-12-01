// ============================================================
// routes/consentimentos.js - Consentimento do responsável (RF05 / LGPD)
// ============================================================
// Dados de saúde de menores só podem ser coletados com autorização
// do responsável. O orientador registra aqui que recebeu o termo
// assinado pela família.

const express = require('express');
const db = require('../db');
const { autenticar, exigirPerfil } = require('../middleware/auth');

const router = express.Router();

router.use(autenticar, exigirPerfil('orientador', 'admin'));

// POST /api/consentimentos
// Corpo: { "aluno_id": 3, "responsavel_nome": "Nome do responsável" }
router.post('/', (req, res) => {
  const { aluno_id, responsavel_nome } = req.body;

  if (!aluno_id || !responsavel_nome || !responsavel_nome.trim()) {
    return res.status(400).json({ erro: 'Informe aluno_id e responsavel_nome.' });
  }

  const aluno = db
    .prepare("SELECT id, nome FROM usuarios WHERE id = ? AND perfil = 'aluno'")
    .get(aluno_id);
  if (!aluno) {
    return res.status(404).json({ erro: 'Aluno não encontrado.' });
  }

  if (db.prepare('SELECT id FROM consentimentos WHERE aluno_id = ?').get(aluno_id)) {
    return res.status(409).json({ erro: 'Esse aluno já possui consentimento registrado.' });
  }

  db.prepare('INSERT INTO consentimentos (aluno_id, responsavel_nome) VALUES (?, ?)').run(
    aluno_id,
    responsavel_nome.trim()
  );

  res.status(201).json({ mensagem: `Consentimento registrado para ${aluno.nome}.` });
});

// GET /api/consentimentos/pendentes -> alunos que ainda não têm consentimento
router.get('/pendentes', (req, res) => {
  const alunos = db
    .prepare(
      `SELECT u.id, u.nome, t.nome AS turma
         FROM usuarios u
         LEFT JOIN turmas t ON t.id = u.turma_id
        WHERE u.perfil = 'aluno'
          AND u.id NOT IN (SELECT aluno_id FROM consentimentos)
        ORDER BY u.nome`
    )
    .all();
  res.json(alunos);
});

module.exports = router;