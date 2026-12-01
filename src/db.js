// ============================================================
// db.js - Conexão com o banco de dados (SQLite) e criação das tabelas
// ============================================================
// SQLite guarda tudo em UM arquivo (database/bemestar.db),
// por isso não precisa instalar nenhum servidor de banco.

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Garante que a pasta "database" existe antes de criar o arquivo
const pastaBanco = path.join(__dirname, '..', 'database');
if (!fs.existsSync(pastaBanco)) {
  fs.mkdirSync(pastaBanco);
}

// Abre (ou cria, se não existir) o arquivo do banco
const db = new Database(path.join(pastaBanco, 'bemestar.db'));

// Ativa as chaves estrangeiras (relações entre tabelas).
// No SQLite isso vem DESLIGADO por padrão.
db.pragma('foreign_keys = ON');

// Cria as tabelas, só se ainda não existirem ("IF NOT EXISTS")
db.exec(`
  -- Turmas da escola (ex.: "9º A")
  CREATE TABLE IF NOT EXISTS turmas (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    nome        TEXT NOT NULL,
    ano_letivo  INTEGER NOT NULL
  );

  -- Disciplinas (ex.: "Matemática")
  CREATE TABLE IF NOT EXISTS disciplinas (
    id    INTEGER PRIMARY KEY AUTOINCREMENT,
    nome  TEXT NOT NULL UNIQUE
  );

  -- Usuários do sistema: alunos, orientadores e administradores
  CREATE TABLE IF NOT EXISTS usuarios (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    nome        TEXT NOT NULL,
    email       TEXT NOT NULL UNIQUE,
    senha_hash  TEXT NOT NULL,            -- nunca guardamos a senha pura!
    perfil      TEXT NOT NULL CHECK (perfil IN ('aluno', 'orientador', 'admin')),
    turma_id    INTEGER,                  -- só preenchido para alunos
    FOREIGN KEY (turma_id) REFERENCES turmas(id)
  );

  -- Notas lançadas pelo orientador
  CREATE TABLE IF NOT EXISTS notas (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    aluno_id       INTEGER NOT NULL,
    disciplina_id  INTEGER NOT NULL,
    valor          REAL NOT NULL CHECK (valor >= 0 AND valor <= 10),
    bimestre       INTEGER NOT NULL CHECK (bimestre BETWEEN 1 AND 4),
    data           TEXT NOT NULL DEFAULT (date('now')),
    FOREIGN KEY (aluno_id) REFERENCES usuarios(id),
    FOREIGN KEY (disciplina_id) REFERENCES disciplinas(id)
  );

  -- Check-in diário de bem-estar do aluno (escala de 1 a 5)
  CREATE TABLE IF NOT EXISTS checkins (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    aluno_id    INTEGER NOT NULL,
    data        TEXT NOT NULL DEFAULT (date('now')),
    humor       INTEGER NOT NULL CHECK (humor BETWEEN 1 AND 5),
    sono        INTEGER NOT NULL CHECK (sono BETWEEN 1 AND 5),
    estresse    INTEGER NOT NULL CHECK (estresse BETWEEN 1 AND 5),
    energia     INTEGER NOT NULL CHECK (energia BETWEEN 1 AND 5),
    comentario  TEXT,
    FOREIGN KEY (aluno_id) REFERENCES usuarios(id),
    UNIQUE (aluno_id, data)               -- RF04: só 1 check-in por dia
  );

  -- Consentimento do responsável (LGPD)
  CREATE TABLE IF NOT EXISTS consentimentos (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    aluno_id          INTEGER NOT NULL UNIQUE,
    responsavel_nome  TEXT NOT NULL,
    data_aceite       TEXT NOT NULL DEFAULT (date('now')),
    FOREIGN KEY (aluno_id) REFERENCES usuarios(id)
  );

  -- Alertas gerados automaticamente para a orientação
  CREATE TABLE IF NOT EXISTS alertas (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    aluno_id  INTEGER NOT NULL,
    motivo    TEXT NOT NULL,
    data      TEXT NOT NULL DEFAULT (date('now')),
    status    TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'resolvido')),
    FOREIGN KEY (aluno_id) REFERENCES usuarios(id)
  );
`);

// Exporta a conexão para outros arquivos poderem usar: require('./db')
module.exports = db;