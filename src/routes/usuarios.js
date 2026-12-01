// ============================================================
// routes/usuarios.js - Cadastro e manutenção de usuários (RF02)
// ============================================================
// Só o ADMINISTRADOR cadastra usuários. Não existe "cadastre-se"
// aberto ao público, porque o sistema é de uso interno da escola.

const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { autenticar, exigirPerfil } = require('../middleware/auth');

const router = express.Router();

// Todas as rotas deste arquivo exigem login + perfil admin
router.use(autenticar, exigirPerfil('admin'));

// POST /api/usuarios
// Corpo: { "nome", "email", "senha", "perfil", "turma_id" (só para aluno) }
router.post('/', (req, res) => {
  const { senha, perfil, turma_id } = req.body;
  const nome = String(req.body.nome || '').trim();
  // E-mail sempre em minúsculas e sem espaços, para o login não falhar por causa de maiúscula
  const email = String(req.body.email || '').trim().toLowerCase();

  // --- Validações ---
  if (!nome || !email || !senha || !perfil) {
    return res.status(400).json({ erro: 'Informe nome, e-mail, senha e perfil.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ erro: 'E-mail inválido.' });
  }
  if (!['aluno', 'orientador', 'admin'].includes(perfil)) {
    return res.status(400).json({ erro: 'Perfil inválido.' });
  }
  if (typeof senha !== 'string' || senha.length < 6) {
    return res.status(400).json({ erro: 'A senha deve ter pelo menos 6 caracteres.' });
  }
  if (perfil === 'aluno') {
    const turma = turma_id && db.prepare('SELECT id FROM turmas WHERE id = ?').get(turma_id);
    if (!turma) {
      return res.status(400).json({ erro: 'Aluno precisa de uma turma válida (turma_id).' });
    }
  }
  if (db.prepare('SELECT id FROM usuarios WHERE email = ?').get(email)) {
    return res.status(409).json({ erro: 'Já existe um usuário com esse e-mail.' });
  }

  // --- Salva no banco com a senha criptografada (RNF01) ---
  // O número 10 é o "custo" do bcrypt: quanto maior, mais difícil de quebrar.
  const senhaHash = bcrypt.hashSync(senha, 10);

  const resultado = db
    .prepare(
      'INSERT INTO usuarios (nome, email, senha_hash, perfil, turma_id) VALUES (?, ?, ?, ?, ?)'
    )
    .run(nome, email, senhaHash, perfil, perfil === 'aluno' ? turma_id : null);

  res.status(201).json({ id: resultado.lastInsertRowid, nome, email, perfil });
});

// GET /api/usuarios -> lista todos, com o nome da turma (nunca mostra o hash da senha)
router.get('/', (req, res) => {
  const usuarios = db
    .prepare(
      `SELECT u.id, u.nome, u.email, u.perfil, u.turma_id, t.nome AS turma
         FROM usuarios u
         LEFT JOIN turmas t ON t.id = u.turma_id
        ORDER BY u.nome`
    )
    .all();
  res.json(usuarios);
});

// PUT /api/usuarios/:id/senha -> o admin redefine a senha de alguém
// (útil quando a pessoa esquece a senha: não há "esqueci minha senha" automático)
// Corpo: { "senha": "nova-senha" }
router.put('/:id/senha', (req, res) => {
  const { senha } = req.body;

  if (typeof senha !== 'string' || senha.length < 6) {
    return res.status(400).json({ erro: 'A senha deve ter pelo menos 6 caracteres.' });
  }

  const resultado = db
    .prepare('UPDATE usuarios SET senha_hash = ? WHERE id = ?')
    .run(bcrypt.hashSync(senha, 10), req.params.id);

  if (resultado.changes === 0) {
    return res.status(404).json({ erro: 'Usuário não encontrado.' });
  }

  res.json({ mensagem: 'Senha redefinida com sucesso.' });
});

module.exports = router;
