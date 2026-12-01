// ============================================================
// seed-demo.js - Gera DADOS FICTÍCIOS para demonstração
// ============================================================
// Cria 19 alunos de mentira em 3 turmas, com 30 dias de check-ins
// e notas de 2 bimestres. Serve para testar o painel e gravar o vídeo.
//
//   node src/seed-demo.js            -> gera (apaga os dados demo antigos antes)
//   node src/seed-demo.js --limpar   -> só apaga os dados demo
//
// Todos os alunos fictícios têm e-mail terminado em @demo.escola.com
// e senha "demo123". Os dados reais (admin, orientador, Aluno Teste)
// NÃO são tocados.
//
// Os valores são gerados de forma "quase aleatória", mas sempre iguais a
// cada execução (semente fixa), então os prints do PDF batem com o vídeo.

const bcrypt = require('bcryptjs');
const db = require('./db');
const { diasAtras } = require('./utils/datas');

const DOMINIO = '@demo.escola.com';
const DIAS_DE_HISTORICO = 30;

// ---------- Gerador de números "aleatórios" repetíveis ----------
function criarAleatorio(semente) {
  let a = semente;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const aleatorio = criarAleatorio(2026);

// Segundo gerador, separado do primeiro: assim os check-ins continuam
// exatamente iguais, e só as notas ganham a variação individual abaixo.
const aleatorioNotas = criarAleatorio(77);

// Ruído em torno de zero (soma de 3 sorteios dá uma curva em "sino")
function ruido(amplitude) {
  return (aleatorio() + aleatorio() + aleatorio() - 1.5) * amplitude;
}

function limitar(valor, minimo, maximo) {
  return Math.min(maximo, Math.max(minimo, valor));
}

// ---------- Apagar dados demo ----------
function limpar() {
  const ids = db
    .prepare('SELECT id FROM usuarios WHERE email LIKE ?')
    .all('%' + DOMINIO)
    .map((u) => u.id);

  const apagar = db.transaction(() => {
    for (const id of ids) {
      db.prepare('DELETE FROM alertas WHERE aluno_id = ?').run(id);
      db.prepare('DELETE FROM checkins WHERE aluno_id = ?').run(id);
      db.prepare('DELETE FROM notas WHERE aluno_id = ?').run(id);
      db.prepare('DELETE FROM consentimentos WHERE aluno_id = ?').run(id);
      db.prepare('DELETE FROM usuarios WHERE id = ?').run(id);
    }
    // Remove as turmas demo que ficaram vazias
    db.prepare(
      `DELETE FROM turmas
        WHERE nome IN ('9º B', '9º C')
          AND id NOT IN (SELECT turma_id FROM usuarios WHERE turma_id IS NOT NULL)`
    ).run();
  });
  apagar();
  return ids.length;
}

// ---------- Alunos fictícios ----------
// humor: nível médio de humor da pessoa (1 a 5)
// declina: true = o humor despenca na última semana (vai disparar alerta depois)
const TURMAS = [
  {
    nome: '9º A',
    alunos: [
      { nome: 'Ana Souza', humor: 4.3 },
      { nome: 'Bruno Lima', humor: 3.8 },
      { nome: 'Carla Mendes', humor: 3.2 },
      { nome: 'Diego Alves', humor: 4.0 },
      { nome: 'Elisa Rocha', humor: 3.5 },
      { nome: 'Felipe Costa', humor: 2.6 },
      { nome: 'Gabriela Nunes', humor: 4.5 },
      { nome: 'Hugo Martins', humor: 3.0, declina: true },
    ],
  },
  {
    nome: '9º B',
    alunos: [
      { nome: 'Isabela Dias', humor: 3.9 },
      { nome: 'João Pereira', humor: 3.1 },
      { nome: 'Larissa Ramos', humor: 4.2 },
      { nome: 'Mateus Barros', humor: 2.8 },
      { nome: 'Natália Pinto', humor: 2.1 },
      { nome: 'Otávio Cardoso', humor: 3.6 },
      { nome: 'Paula Freitas', humor: 4.4 },
      { nome: 'Rafael Gomes', humor: 3.3 },
    ],
  },
  {
    // Turma pequena de propósito: mostra a regra de anonimato (menos de 5 alunos)
    nome: '9º C',
    alunos: [
      { nome: 'Sofia Teixeira', humor: 3.7 },
      { nome: 'Thiago Moreira', humor: 2.9 },
      { nome: 'Valentina Araújo', humor: 4.1 },
    ],
  },
];

// ---------- Geração ----------
function gerar() {
  const removidos = limpar();
  if (removidos > 0) console.log(`Dados demo antigos removidos (${removidos} alunos).`);

  const disciplinas = db.prepare('SELECT id FROM disciplinas').all();
  if (disciplinas.length === 0) {
    console.error('Nenhuma disciplina cadastrada. Rode primeiro: node src/seed.js');
    process.exit(1);
  }

  const senhaHash = bcrypt.hashSync('demo123', 10); // mesma senha para todos: calcula 1 vez só

  const inserirUsuario = db.prepare(
    'INSERT INTO usuarios (nome, email, senha_hash, perfil, turma_id) VALUES (?, ?, ?, ?, ?)'
  );
  const inserirConsentimento = db.prepare(
    'INSERT INTO consentimentos (aluno_id, responsavel_nome) VALUES (?, ?)'
  );
  const inserirCheckin = db.prepare(
    `INSERT INTO checkins (aluno_id, data, humor, sono, estresse, energia)
     VALUES (?, ?, ?, ?, ?, ?)`
  );
  const inserirNota = db.prepare(
    'INSERT INTO notas (aluno_id, disciplina_id, valor, bimestre) VALUES (?, ?, ?, ?)'
  );

  let contador = 0;
  let totalCheckins = 0;
  let totalNotas = 0;

  // A transaction agrupa tudo em uma operação só: é bem mais rápido
  const criarTudo = db.transaction(() => {
    for (const turma of TURMAS) {
      // Reaproveita a turma se já existir
      let t = db.prepare('SELECT id FROM turmas WHERE nome = ?').get(turma.nome);
      if (!t) {
        const r = db.prepare('INSERT INTO turmas (nome, ano_letivo) VALUES (?, ?)').run(turma.nome, 2026);
        t = { id: r.lastInsertRowid };
      }

      for (const aluno of turma.alunos) {
        contador++;
        const email = `demo${String(contador).padStart(2, '0')}${DOMINIO}`;
        const { lastInsertRowid: alunoId } = inserirUsuario.run(aluno.nome, email, senhaHash, 'aluno', t.id);
        inserirConsentimento.run(alunoId, 'Responsável Demo');

        // 30 dias de check-ins (de 30 dias atrás até ontem)
        for (let d = DIAS_DE_HISTORICO; d >= 1; d--) {
          if (aleatorio() < 0.08) continue; // 8% dos dias o aluno esquece de responder

          // Quem "declina" tem humor muito baixo nos últimos 7 dias
          const base = aluno.declina && d <= 7 ? 1.6 : aluno.humor;

          const humor = Math.round(limitar(base + ruido(1.0), 1, 5));
          const sono = Math.round(limitar(0.6 * humor + 1.2 + ruido(1.0), 1, 5));
          const energia = Math.round(limitar(0.7 * humor + 0.9 + ruido(0.9), 1, 5));
          const estresse = Math.round(limitar(6.2 - 0.8 * humor + ruido(1.0), 1, 5));

          inserirCheckin.run(alunoId, diasAtras(d), humor, sono, estresse, energia);
          totalCheckins++;
        }

        // Notas dos bimestres 1 e 2. Quem tem humor médio maior tende a ter
        // notas maiores, MAS cada aluno também tem uma "facilidade" própria
        // (aptidão), que não depende do humor. Sem isso a relação ficaria
        // perfeita demais para ser realista.
        const aptidao = (aleatorioNotas() - 0.5) * 3.4;
        for (const bimestre of [1, 2]) {
          for (const disc of disciplinas) {
            const nota = limitar(2 * aluno.humor - 0.8 + aptidao + ruido(1.6), 0, 10);
            inserirNota.run(alunoId, disc.id, Math.round(nota * 10) / 10, bimestre);
            totalNotas++;
          }
        }
      }
    }
  });
  criarTudo();

  console.log(`Dados demo criados: ${contador} alunos, ${totalCheckins} check-ins, ${totalNotas} notas.`);
  console.log(`Login dos alunos fictícios: demo01${DOMINIO} ... demo${contador}${DOMINIO} (senha: demo123)`);
}

if (process.argv.includes('--limpar')) {
  console.log(`Dados demo removidos (${limpar()} alunos).`);
} else {
  gerar();
}
