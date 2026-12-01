// ============================================================
// routes/alunos.js - Lista de alunos para a orientação
// ============================================================
// O orientador precisa saber o id de cada aluno para lançar notas
// e consultar painéis. O admin já tem /api/usuarios, mas ele não
// é liberado para o orientador, por isso existe esta rota.

const express = require('express');
const db = require('../db');
const { autenticar, exigirPerfil } = require('../middleware/auth');

const router = express.Router();

router.use(autenticar, exigirPerfil('orientador', 'admin'));

// GET /api/alunos -> todos os alunos com a turma (sem e-mail nem senha)
router.get('/', (req, res) => {
  const alunos = db
    .prepare(
      `SELECT u.id, u.nome, t.nome AS turma
         FROM usuarios u
         LEFT JOIN turmas t ON t.id = u.turma_id
        WHERE u.perfil = 'aluno'
        ORDER BY t.nome, u.nome`
    )
    .all();
  res.json(alunos);
});

module.exports = router;