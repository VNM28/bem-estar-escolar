// ============================================================
// seed.js - Cria dados iniciais para TESTE
// ============================================================
// Rode UMA vez com:  node src/seed.js
// Pode rodar de novo sem medo: ele não duplica nada.
//
// ATENÇÃO: as senhas abaixo são só para desenvolvimento.
// Em um sistema real, troque-as.

const bcrypt = require('bcryptjs');
const db = require('./db');

// 1) Turma de exemplo
let turma = db.prepare("SELECT id FROM turmas WHERE nome = '9º A'").get();
if (!turma) {
  const r = db.prepare('INSERT INTO turmas (nome, ano_letivo) VALUES (?, ?)').run('9º A', 2026);
  turma = { id: r.lastInsertRowid };
}

// 2) Disciplinas de exemplo ("OR IGNORE" pula as que já existem)
const inserirDisciplina = db.prepare('INSERT OR IGNORE INTO disciplinas (nome) VALUES (?)');
['Matemática', 'Português', 'História', 'Ciências'].forEach((d) => inserirDisciplina.run(d));

// 3) Usuários de exemplo, um de cada perfil
const usuarios = [
  { nome: 'Administrador', email: 'admin@escola.com', senha: 'admin123', perfil: 'admin', turma_id: null },
  { nome: 'Orientadora Maria', email: 'orientador@escola.com', senha: 'orient123', perfil: 'orientador', turma_id: null },
  { nome: 'Aluno Teste', email: 'aluno@escola.com', senha: 'aluno123', perfil: 'aluno', turma_id: turma.id },
];

const inserirUsuario = db.prepare(
  'INSERT OR IGNORE INTO usuarios (nome, email, senha_hash, perfil, turma_id) VALUES (?, ?, ?, ?, ?)'
);

usuarios.forEach((u) => {
  inserirUsuario.run(u.nome, u.email, bcrypt.hashSync(u.senha, 10), u.perfil, u.turma_id);
});

console.log('Dados de teste criados com sucesso!');
console.log('Logins: admin@escola.com / orientador@escola.com / aluno@escola.com');
