// ============================================================
// routes/turmas.js - Cadastro de turmas (RF02)
// ============================================================
// Só o administrador cadastra turmas.
// (Não há rota de exclusão de propósito: apagar uma turma com alunos
// e check-ins poderia destruir dados. Fica como melhoria futura.)

const express = require('express');
const db = require('../db');
const { autenticar, exigirPerfil } = require('../middleware/auth');

const router = express.Router();

router.use(autenticar, exigirPerfil('admin'));

// GET /api/turmas -> lista as turmas com a quantidade de alunos
router.get('/', (req, res) => {
  const turmas = db
    .prepare(
      `SELECT t.id, t.nome, t.ano_letivo, COUNT(u.id) AS total_alunos
         FROM turmas t
         LEFT JOIN usuarios u ON u.turma_id = t.id AND u.perfil = 'aluno'
        GROUP BY t.id
        ORDER BY t.ano_letivo DESC, t.nome`
    )
    .all();
  res.json(turmas);
});

// POST /api/turmas
// Corpo: { "nome": "9º D", "ano_letivo": 2026 }
router.post('/', (req, res) => {
  const nome = String(req.body.nome || '').trim();
  const anoLetivo = req.body.ano_letivo;

  if (!nome || nome.length > 50) {
    return res.status(400).json({ erro: 'Informe o nome da turma (até 50 caracteres).' });
  }
  if (!Number.isInteger(anoLetivo) || anoLetivo < 2000 || anoLetivo > 2100) {
    return res.status(400).json({ erro: 'Informe um ano letivo válido (entre 2000 e 2100).' });
  }

  // Mesma turma no mesmo ano, sem diferenciar maiúsculas (comparação no JavaScript
  // porque o LOWER() do SQLite não trata letras acentuadas)
  const existente = db
    .prepare('SELECT nome FROM turmas WHERE ano_letivo = ?')
    .all(anoLetivo)
    .some((t) => t.nome.toLowerCase() === nome.toLowerCase());
  if (existente) {
    return res.status(409).json({ erro: `A turma ${nome} já existe em ${anoLetivo}.` });
  }

  const resultado = db
    .prepare('INSERT INTO turmas (nome, ano_letivo) VALUES (?, ?)')
    .run(nome, anoLetivo);

  res.status(201).json({ id: resultado.lastInsertRowid, nome, ano_letivo: anoLetivo });
});

module.exports = router;
