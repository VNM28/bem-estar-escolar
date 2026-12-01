// ============================================================
// server.js - Ponto de entrada da aplicação
// ============================================================

// Carrega as variáveis do arquivo .env (como o JWT_SECRET).
// Precisa ser a PRIMEIRA coisa a rodar.
require('dotenv').config();

const express = require('express');
const path = require('path');
const db = require('./db'); // ao importar, o banco e as tabelas são criados

// Sem o segredo do JWT o login não funciona, então paramos logo com um aviso claro
if (!process.env.JWT_SECRET) {
  console.error('ERRO: defina JWT_SECRET no arquivo .env (veja o passo a passo).');
  process.exit(1);
}

const app = express();
const PORTA = 3000;

// Permite que o servidor entenda dados enviados em formato JSON
app.use(express.json());

// Serve os arquivos do front-end (HTML, CSS, JS) da pasta "public"
app.use(express.static(path.join(__dirname, '..', 'public')));

// Rota de teste: confirma que servidor e banco estão funcionando
app.get('/api/saude', (req, res) => {
  const tabelas = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
    .all()
    .map((t) => t.name);

  res.json({ status: 'ok', mensagem: 'Servidor funcionando!', tabelas });
});

// Rotas da API (cada arquivo cuida de um assunto)
app.use('/api/auth', require('./routes/auth'));
app.use('/api/usuarios', require('./routes/usuarios'));
app.use('/api/consentimentos', require('./routes/consentimentos'));
app.use('/api/checkins', require('./routes/checkins'));
app.use('/api/notas', require('./routes/notas'));
app.use('/api/alunos', require('./routes/alunos'));
app.use('/api/painel', require('./routes/painel'));
app.use('/api/alertas', require('./routes/alertas'));
app.use('/api/turmas', require('./routes/turmas'));
app.use('/api/disciplinas', require('./routes/disciplinas'));

app.listen(PORTA, () => {
  console.log(`Servidor rodando em http://localhost:${PORTA}`);
});
