// ============================================================
// routes/auth.js - Login (RF01)
// ============================================================

const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { autenticar } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/login
// Corpo esperado: { "email": "...", "senha": "..." }
router.post('/login', (req, res) => {
  const { senha } = req.body;
  const email = String(req.body.email || '').trim().toLowerCase();

  if (!email || !senha) {
    return res.status(400).json({ erro: 'Informe e-mail e senha.' });
  }

  // Busca o usuário pelo e-mail.
  // O "?" evita SQL Injection: o valor é enviado separado do comando SQL.
  const usuario = db.prepare('SELECT * FROM usuarios WHERE email = ?').get(email);

  // Compara a senha digitada com o hash guardado no banco.
  // A mensagem de erro é a MESMA nos dois casos, para não revelar
  // se o e-mail existe ou não.
  if (!usuario || !bcrypt.compareSync(senha, usuario.senha_hash)) {
    return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });
  }

  // Cria o token JWT: guarda o id e o perfil, e expira em 8 horas (RNF02)
  const token = jwt.sign(
    { id: usuario.id, perfil: usuario.perfil },
    process.env.JWT_SECRET,
    { expiresIn: '8h' }
  );

  res.json({
    token,
    usuario: { id: usuario.id, nome: usuario.nome, perfil: usuario.perfil },
  });
});

// GET /api/auth/eu  -> devolve os dados de quem está logado
router.get('/eu', autenticar, (req, res) => {
  const usuario = db
    .prepare('SELECT id, nome, email, perfil, turma_id FROM usuarios WHERE id = ?')
    .get(req.usuario.id);

  res.json(usuario);
});

module.exports = router;
