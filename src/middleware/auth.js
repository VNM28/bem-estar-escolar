// ============================================================
// middleware/auth.js - "Porteiros" das rotas
// ============================================================
// Um middleware é uma função que roda ANTES da rota principal.
// Aqui temos dois:
//   1) autenticar    -> confere se a pessoa está logada (token válido)
//   2) exigirPerfil  -> confere se o perfil dela pode acessar a rota

const jwt = require('jsonwebtoken');

// O token chega no cabeçalho da requisição assim:
//   Authorization: Bearer eyJhbGciOi...
function autenticar(req, res, next) {
  const cabecalho = req.headers.authorization || '';
  const [tipo, token] = cabecalho.split(' ');

  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({ erro: 'Token não informado.' });
  }

  try {
    // jwt.verify confere a assinatura e a validade do token.
    // Se for falso ou estiver expirado, lança um erro.
    const dados = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = dados; // guarda { id, perfil } para as próximas funções usarem
    next(); // libera a requisição para seguir adiante
  } catch (erro) {
    return res.status(401).json({ erro: 'Token inválido ou expirado.' });
  }
}

// Uso: exigirPerfil('admin')  ou  exigirPerfil('orientador', 'admin')
function exigirPerfil(...perfisPermitidos) {
  return (req, res, next) => {
    if (!perfisPermitidos.includes(req.usuario.perfil)) {
      return res.status(403).json({ erro: 'Acesso negado para o seu perfil.' });
    }
    next();
  };
}

module.exports = { autenticar, exigirPerfil };
