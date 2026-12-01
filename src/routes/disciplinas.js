// ============================================================
// routes/disciplinas.js - Cadastro de disciplinas (RF02)
// ============================================================
// Só o administrador cadastra disciplinas. O orientador usa a lista
// pela rota GET /api/notas/disciplinas, na hora de lançar notas.

const express = require('express');
const db = require('../db');
const { autenticar, exigirPerfil } = require('../middleware/auth');

const router = express.Router();

router.use(autenticar, exigirPerfil('admin'));

// GET /api/disciplinas
router.get('/', (req, res) => {
  res.json(db.prepare('SELECT id, nome FROM disciplinas ORDER BY nome').all());
});

// POST /api/disciplinas
// Corpo: { "nome": "Geografia" }
router.post('/', (req, res) => {
  const nome = String(req.body.nome || '').trim();

  if (!nome || nome.length > 60) {
    return res.status(400).json({ erro: 'Informe o nome da disciplina (até 60 caracteres).' });
  }

  // Compara sem diferenciar maiúsculas: "história" e "HISTÓRIA" são a mesma disciplina.
  // A comparação é feita aqui no JavaScript, e não com LOWER() do SQLite, porque o
  // SQLite só trata letras SEM acento (ele não transformaria o "Ó" de HISTÓRIA em "ó").
  const jaExiste = db
    .prepare('SELECT nome FROM disciplinas')
    .all()
    .some((d) => d.nome.toLowerCase() === nome.toLowerCase());

  if (jaExiste) {
    return res.status(409).json({ erro: `A disciplina ${nome} já existe.` });
  }

  const resultado = db.prepare('INSERT INTO disciplinas (nome) VALUES (?)').run(nome);
  res.status(201).json({ id: resultado.lastInsertRowid, nome });
});

module.exports = router;
