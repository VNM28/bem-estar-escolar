// ============================================================
// routes/painel.js - Painel do orientador (RF07 / RF08 / RF10 / RNF04)
// ============================================================
// Mostra a evolução do bem-estar por aluno, por turma e pela escola.
// Também calcula a correlação entre bem-estar e notas (RF10).
//
// ÍNDICE DE BEM-ESTAR (de 1 a 5):
//   (humor + sono + (6 - estresse) + energia) / 4
// O estresse entra "invertido" (6 - estresse), porque estresse alto
// é ruim. Assim, em TODAS as partes do índice, quanto maior, melhor.

const express = require('express');
const db = require('../db');
const { autenticar, exigirPerfil } = require('../middleware/auth');
const { diasAtras } = require('../utils/datas');
const { pearson, reta, intensidade, intervaloConfianca95 } = require('../services/estatistica');

const router = express.Router();

// CONTROLE DE ACESSO (RNF03):
//   - dados INDIVIDUAIS (/aluno/:id) -> só o orientador
//   - visões AGREGADAS e anonimizadas (turma, escola, correlação) -> orientador e admin
// Assim, o admin (gestão) acompanha o panorama da escola sem nunca ver um aluno em particular.
router.use(autenticar);
const soOrientador = exigirPerfil('orientador');
const orientadorOuAdmin = exigirPerfil('orientador', 'admin');

// RNF04: grupos com menos alunos que isso não têm dados exibidos,
// para ninguém ser identificado pela média.
const MIN_GRUPO = 5;

// Na correlação, só entram alunos com pelo menos este número de check-ins
// no período (com menos que isso, a média do aluno não é confiável).
const MIN_CHECKINS_ALUNO = 5;

// Trecho de SQL que calcula o índice de bem-estar de um check-in
const BEM_ESTAR_SQL = '(c.humor + c.sono + (6 - c.estresse) + c.energia) / 4.0';

// Lê ?dias=30 da URL. Padrão: 30. Máximo: 365.
function lerDias(req) {
  const dias = parseInt(req.query.dias, 10);
  if (!Number.isInteger(dias) || dias < 1) return 30;
  return Math.min(dias, 365);
}

// Média de uma lista de números, com 2 casas (null se a lista for vazia)
function media(valores) {
  if (valores.length === 0) return null;
  const soma = valores.reduce((total, v) => total + v, 0);
  return Math.round((soma / valores.length) * 100) / 100;
}

// GET /api/painel/turmas -> lista as turmas (para saber o id de cada uma)
router.get('/turmas', orientadorOuAdmin, (req, res) => {
  const turmas = db
    .prepare(
      `SELECT t.id, t.nome, COUNT(u.id) AS total_alunos
         FROM turmas t
         LEFT JOIN usuarios u ON u.turma_id = t.id AND u.perfil = 'aluno'
        GROUP BY t.id
        ORDER BY t.nome`
    )
    .all();
  res.json(turmas);
});

// GET /api/painel/aluno/:id?dias=30 -> evolução de UM aluno (RF07)
// Aqui os dados são individuais: só o orientador/admin chega até aqui.
router.get('/aluno/:id', soOrientador, (req, res) => {
  const dias = lerDias(req);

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

  const serie = db
    .prepare(
      `SELECT c.data, c.humor, c.sono, c.estresse, c.energia,
              ROUND(${BEM_ESTAR_SQL}, 2) AS bem_estar, c.comentario
         FROM checkins c
        WHERE c.aluno_id = ? AND c.data >= ?
        ORDER BY c.data`
    )
    .all(aluno.id, diasAtras(dias));

  res.json({
    aluno,
    periodo_dias: dias,
    total_checkins: serie.length,
    media_humor: media(serie.map((s) => s.humor)),
    media_bem_estar: media(serie.map((s) => s.bem_estar)),
    serie,
  });
});

// Monta a resposta de um GRUPO (turma ou escola), aplicando o anonimato.
//   totalAlunos  -> quantos alunos o grupo tem
//   condicaoSql  -> filtro do grupo (ex.: 'u.turma_id = ?')
//   params       -> valores do filtro
function responderGrupo(res, nome, totalAlunos, condicaoSql, params, dias) {
  // Regra de anonimato: grupo pequeno demais não mostra nada
  if (totalAlunos < MIN_GRUPO) {
    return res.status(403).json({
      erro: `Dados ocultos: ${nome} tem menos de ${MIN_GRUPO} alunos e a média poderia identificar alguém.`,
    });
  }

  // Média por dia. O HAVING descarta os dias com poucas respostas,
  // pelo mesmo motivo: a média de 2 ou 3 alunos expõe indivíduos.
  const serie = db
    .prepare(
      `SELECT c.data,
              ROUND(AVG(c.humor), 2) AS humor,
              ROUND(AVG(${BEM_ESTAR_SQL}), 2) AS bem_estar,
              COUNT(*) AS respostas
         FROM checkins c
         JOIN usuarios u ON u.id = c.aluno_id
        WHERE ${condicaoSql} AND c.data >= ?
        GROUP BY c.data
       HAVING COUNT(*) >= ?
        ORDER BY c.data`
    )
    .all(...params, diasAtras(dias), MIN_GRUPO);

  res.json({
    grupo: nome,
    periodo_dias: dias,
    total_alunos: totalAlunos,
    minimo_para_exibir: MIN_GRUPO,
    media_humor: media(serie.map((s) => s.humor)),
    media_bem_estar: media(serie.map((s) => s.bem_estar)),
    serie,
  });
}

// GET /api/painel/turma/:id?dias=30 -> evolução de uma turma (RF08)
router.get('/turma/:id', orientadorOuAdmin, (req, res) => {
  const turma = db.prepare('SELECT id, nome FROM turmas WHERE id = ?').get(req.params.id);
  if (!turma) {
    return res.status(404).json({ erro: 'Turma não encontrada.' });
  }

  const { total } = db
    .prepare("SELECT COUNT(*) AS total FROM usuarios WHERE turma_id = ? AND perfil = 'aluno'")
    .get(turma.id);

  responderGrupo(res, `a turma ${turma.nome}`, total, 'u.turma_id = ?', [turma.id], lerDias(req));
});

// GET /api/painel/escola?dias=30 -> evolução da escola inteira (RF08)
router.get('/escola', orientadorOuAdmin, (req, res) => {
  const { total } = db.prepare("SELECT COUNT(*) AS total FROM usuarios WHERE perfil = 'aluno'").get();

  responderGrupo(res, 'a escola', total, "u.perfil = 'aluno'", [], lerDias(req));
});

// GET /api/painel/correlacao  (RF10)
// Parâmetros opcionais na URL:
//   ?dias=30        período dos check-ins (padrão 30)
//   ?turma_id=1     só uma turma (sem isso, a escola toda)
//   ?bimestre=1     só as notas de um bimestre (sem isso, todas as notas)
//
// Cada PONTO é um aluno: (bem-estar médio, nota média). Os pontos saem
// SEM nome, e só há resultado com pelo menos MIN_GRUPO alunos (RNF04).
router.get('/correlacao', orientadorOuAdmin, (req, res) => {
  const dias = lerDias(req);

  // Filtro opcional de bimestre
  let bimestre = null;
  if (req.query.bimestre !== undefined) {
    bimestre = parseInt(req.query.bimestre, 10);
    if (!Number.isInteger(bimestre) || bimestre < 1 || bimestre > 4) {
      return res.status(400).json({ erro: 'O bimestre deve ser um número de 1 a 4.' });
    }
  }

  // Filtro opcional de turma
  let escopo = 'a escola';
  let filtroTurma = '';
  const params = [diasAtras(dias)];
  if (req.query.turma_id !== undefined) {
    const turma = db.prepare('SELECT id, nome FROM turmas WHERE id = ?').get(req.query.turma_id);
    if (!turma) {
      return res.status(404).json({ erro: 'Turma não encontrada.' });
    }
    escopo = `a turma ${turma.nome}`;
    filtroTurma = 'AND u.turma_id = ?';
    params.push(turma.id);
  }
  params.push(MIN_CHECKINS_ALUNO);

  // Bem-estar médio de cada aluno no período (só quem tem check-ins suficientes)
  const bemEstar = db
    .prepare(
      `SELECT u.id AS aluno_id, AVG(${BEM_ESTAR_SQL}) AS bem_estar
         FROM checkins c
         JOIN usuarios u ON u.id = c.aluno_id
        WHERE u.perfil = 'aluno' AND c.data >= ? ${filtroTurma}
        GROUP BY u.id
       HAVING COUNT(c.id) >= ?`
    )
    .all(...params);

  // Nota média de cada aluno
  const notas = db
    .prepare(
      `SELECT aluno_id, AVG(valor) AS nota
         FROM notas
         ${bimestre ? 'WHERE bimestre = ?' : ''}
        GROUP BY aluno_id`
    )
    .all(...(bimestre ? [bimestre] : []));

  // Junta as duas listas: só entra quem tem bem-estar E nota
  const notaDoAluno = new Map(notas.map((n) => [n.aluno_id, n.nota]));
  const pontos = bemEstar
    .filter((a) => notaDoAluno.has(a.aluno_id))
    .map((a) => ({ bem_estar: a.bem_estar, nota: notaDoAluno.get(a.aluno_id) }))
    .sort((p, q) => p.bem_estar - q.bem_estar);

  // Anonimato: poucos alunos = não mostra nada
  if (pontos.length < MIN_GRUPO) {
    return res.status(403).json({
      erro:
        `Dados ocultos: ${escopo} tem menos de ${MIN_GRUPO} alunos com dados suficientes ` +
        `(mínimo de ${MIN_CHECKINS_ALUNO} check-ins no período e pelo menos uma nota).`,
    });
  }

  const xs = pontos.map((p) => p.bem_estar);
  const ys = pontos.map((p) => p.nota);
  const r = pearson(xs, ys);
  const tendencia = reta(xs, ys);
  const ic = r === null ? null : intervaloConfianca95(r, pontos.length);

  const arredondar = (valor, casas = 2) =>
    valor === null ? null : Math.round(valor * 10 ** casas) / 10 ** casas;

  res.json({
    escopo,
    periodo_dias: dias,
    bimestre,
    n_alunos: pontos.length,
    correlacao: arredondar(r, 3),
    r_quadrado: r === null ? null : arredondar(r * r, 3),
    intensidade: r === null ? null : intensidade(r),
    direcao: r === null ? null : r >= 0 ? 'positiva' : 'negativa',
    intervalo_confianca_95: ic ? ic.map((v) => arredondar(v, 3)) : null,
    reta: tendencia
      ? { inclinacao: arredondar(tendencia.inclinacao, 3), intercepto: arredondar(tendencia.intercepto, 3) }
      : null,
    pontos: pontos.map((p) => ({ bem_estar: arredondar(p.bem_estar), nota: arredondar(p.nota) })),
    aviso:
      'Correlação não prova causa e efeito: bem-estar e notas podem se influenciar ' +
      'mutuamente ou depender de outros fatores. Use como apoio, não como diagnóstico.',
  });
});

module.exports = router;
