// ============================================================
// routes/notas.js - Lançamento manual de notas (RF06)
// ============================================================
// O orientador lança e consulta as notas. Mais adiante, o lançamento
// manual poderá ser substituído por importação de planilha (CSV).

const express = require('express');
const db = require('../db');
const { autenticar, exigirPerfil } = require('../middleware/auth');

const router = express.Router();

router.use(autenticar, exigirPerfil('orientador'));

// Valida o valor da nota: número entre 0 e 10
function valorValido(valor) {
  return typeof valor === 'number' && Number.isFinite(valor) && valor >= 0 && valor <= 10;
}

// Valida o bimestre: inteiro de 1 a 4
function bimestreValido(bimestre) {
  return Number.isInteger(bimestre) && bimestre >= 1 && bimestre <= 4;
}

// GET /api/notas/disciplinas -> lista as disciplinas (para escolher qual lançar)
router.get('/disciplinas', (req, res) => {
  res.json(db.prepare('SELECT id, nome FROM disciplinas ORDER BY nome').all());
});

// POST /api/notas
// Corpo: { "aluno_id": 3, "disciplina_id": 1, "valor": 7.5, "bimestre": 1 }
router.post('/', (req, res) => {
  const { aluno_id, disciplina_id, valor, bimestre } = req.body;

  if (!aluno_id || !disciplina_id) {
    return res.status(400).json({ erro: 'Informe aluno_id e disciplina_id.' });
  }
  if (!valorValido(valor)) {
    return res.status(400).json({ erro: 'A nota deve ser um número entre 0 e 10.' });
  }
  if (!bimestreValido(bimestre)) {
    return res.status(400).json({ erro: 'O bimestre deve ser um número inteiro de 1 a 4.' });
  }

  const aluno = db.prepare("SELECT id FROM usuarios WHERE id = ? AND perfil = 'aluno'").get(aluno_id);
  if (!aluno) {
    return res.status(404).json({ erro: 'Aluno não encontrado.' });
  }

  const disciplina = db.prepare('SELECT id FROM disciplinas WHERE id = ?').get(disciplina_id);
  if (!disciplina) {
    return res.status(404).json({ erro: 'Disciplina não encontrada.' });
  }

  // Evita duas notas para o mesmo aluno, disciplina e bimestre
  const existente = db
    .prepare('SELECT id FROM notas WHERE aluno_id = ? AND disciplina_id = ? AND bimestre = ?')
    .get(aluno_id, disciplina_id, bimestre);
  if (existente) {
    return res.status(409).json({
      erro: `Já existe nota para esse aluno, disciplina e bimestre. Para corrigir, use PUT /api/notas/${existente.id}.`,
    });
  }

  const resultado = db
    .prepare('INSERT INTO notas (aluno_id, disciplina_id, valor, bimestre) VALUES (?, ?, ?, ?)')
    .run(aluno_id, disciplina_id, valor, bimestre);

  res.status(201).json({ id: resultado.lastInsertRowid, mensagem: 'Nota lançada com sucesso.' });
});

// PUT /api/notas/:id -> corrige o valor de uma nota já lançada
// Corpo: { "valor": 8 }
router.put('/:id', (req, res) => {
  const { valor } = req.body;

  if (!valorValido(valor)) {
    return res.status(400).json({ erro: 'A nota deve ser um número entre 0 e 10.' });
  }

  const resultado = db.prepare('UPDATE notas SET valor = ? WHERE id = ?').run(valor, req.params.id);
  if (resultado.changes === 0) {
    return res.status(404).json({ erro: 'Nota não encontrada.' });
  }

  res.json({ mensagem: 'Nota atualizada com sucesso.' });
});

// GET /api/notas/aluno/:id -> todas as notas de um aluno, com a média geral
router.get('/aluno/:id', (req, res) => {
  const aluno = db
    .prepare(
      `SELECT u.id, u.nome, t.nome AS turma
         FROM usuarios u
         LEFT JOIN turmas t ON t.id = u.turma_id
        WHERE u.id = ? AND u.perfil = 'aluno'`
    )
    .get(req.params.id);
  if (!aluno) {
    return res.status(404).json({ erro: 'Aluno não encontrado.' });
  }

  const notas = db
    .prepare(
      `SELECT n.id, d.nome AS disciplina, n.bimestre, n.valor, n.data
         FROM notas n
         JOIN disciplinas d ON d.id = n.disciplina_id
        WHERE n.aluno_id = ?
        ORDER BY n.bimestre, d.nome`
    )
    .all(req.params.id);

  // Média geral: soma das notas dividida pela quantidade (null se não houver notas)
  const media =
    notas.length > 0
      ? Math.round((notas.reduce((soma, n) => soma + n.valor, 0) / notas.length) * 100) / 100
      : null;

  res.json({ aluno, notas, media });
});

module.exports = router;