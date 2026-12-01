// ============================================================
// routes/alertas.js - Central de alertas da orientação (RF09)
// ============================================================

const express = require('express');
const db = require('../db');
const { autenticar, exigirPerfil } = require('../middleware/auth');
const { verificarTodos } = require('../services/alertas');

const router = express.Router();

router.use(autenticar, exigirPerfil('orientador'));

// GET /api/alertas?status=pendente   (ou resolvido, ou todos)
// Sem o parâmetro, mostra só os pendentes.
router.get('/', (req, res) => {
  const status = req.query.status || 'pendente';

  if (!['pendente', 'resolvido', 'todos'].includes(status)) {
    return res.status(400).json({ erro: 'status deve ser: pendente, resolvido ou todos.' });
  }

  const alertas = db
    .prepare(
      `SELECT a.id, a.aluno_id, u.nome AS aluno, t.nome AS turma,
              a.motivo, a.data, a.status
         FROM alertas a
         JOIN usuarios u ON u.id = a.aluno_id
         LEFT JOIN turmas t ON t.id = u.turma_id
        WHERE (? = 'todos' OR a.status = ?)
        ORDER BY a.status, a.data DESC, u.nome`
    )
    .all(status, status);

  res.json(alertas);
});

// POST /api/alertas/verificar -> roda as regras em todos os alunos agora
// (os alertas também são criados sozinhos a cada check-in)
router.post('/verificar', (req, res) => {
  const criados = verificarTodos();
  res.json({ novos: criados.length, alertas: criados });
});

// PUT /api/alertas/:id/resolver -> marca como resolvido (aluno já foi acompanhado)
router.put('/:id/resolver', (req, res) => {
  const resultado = db
    .prepare("UPDATE alertas SET status = 'resolvido' WHERE id = ?")
    .run(req.params.id);

  if (resultado.changes === 0) {
    return res.status(404).json({ erro: 'Alerta não encontrado.' });
  }

  res.json({ mensagem: 'Alerta marcado como resolvido.' });
});

module.exports = router;