// ============================================================
// services/estatistica.js - Cálculos para a correlação (RF10)
// ============================================================
// Funções puras: recebem listas de números e devolvem resultados.
// Não mexem em banco nem em rotas, por isso são fáceis de testar.

// Soma dos produtos dos desvios. É a base de tudo:
//   sxy = Σ (x - mediaX) * (y - mediaY)
function somasDosDesvios(xs, ys) {
  const n = xs.length;
  const mediaX = xs.reduce((a, b) => a + b, 0) / n;
  const mediaY = ys.reduce((a, b) => a + b, 0) / n;

  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mediaX;
    const dy = ys[i] - mediaY;
    sxy += dx * dy;
    sxx += dx * dx;
    syy += dy * dy;
  }
  return { n, mediaX, mediaY, sxy, sxx, syy };
}

// Coeficiente de correlação de Pearson (r), de -1 a +1:
//   +1 = quanto maior o X, maior o Y (perfeito)
//    0 = sem relação linear
//   -1 = quanto maior o X, menor o Y (perfeito)
// Devolve null se não der para calcular (ex.: todos os valores iguais).
function pearson(xs, ys) {
  if (xs.length < 2) return null;
  const { sxy, sxx, syy } = somasDosDesvios(xs, ys);
  if (sxx === 0 || syy === 0) return null; // sem variação, a divisão seria por zero

  const r = sxy / Math.sqrt(sxx * syy);
  return Math.max(-1, Math.min(1, r)); // evita 1.0000000002 por arredondamento
}

// Reta de tendência (regressão linear): y = inclinacao * x + intercepto
function reta(xs, ys) {
  const { mediaX, mediaY, sxy, sxx } = somasDosDesvios(xs, ys);
  if (sxx === 0) return null;
  const inclinacao = sxy / sxx;
  return { inclinacao, intercepto: mediaY - inclinacao * mediaX };
}

// Classificação usual da força da correlação (pelo valor absoluto de r)
function intensidade(r) {
  const a = Math.abs(r);
  if (a < 0.2) return 'muito fraca';
  if (a < 0.4) return 'fraca';
  if (a < 0.6) return 'moderada';
  if (a < 0.8) return 'forte';
  return 'muito forte';
}

// Intervalo de confiança de 95% para r (transformação de Fisher).
// Mostra a "margem de erro": com poucos alunos, o intervalo fica largo.
// Precisa de pelo menos 4 pontos.
function intervaloConfianca95(r, n) {
  if (n <= 3 || Math.abs(r) >= 1) return null;
  const z = Math.atanh(r);
  const erro = 1.96 / Math.sqrt(n - 3);
  return [Math.tanh(z - erro), Math.tanh(z + erro)];
}

module.exports = { pearson, reta, intensidade, intervaloConfianca95 };