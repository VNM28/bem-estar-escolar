// ============================================================
// utils/datas.js - Funções de data usadas em vários arquivos
// ============================================================
// Todas devolvem datas no formato AAAA-MM-DD, no fuso do servidor
// (e não em UTC como o SQLite), para o "dia" bater com o horário local.

// Data de hoje
function hojeLocal() {
  return new Date().toLocaleDateString('sv-SE'); // ex.: 2026-11-28
}

// Data de N dias atrás (diasAtras(7) = uma semana atrás)
function diasAtras(n) {
  const data = new Date();
  data.setDate(data.getDate() - n);
  return data.toLocaleDateString('sv-SE');
}

module.exports = { hojeLocal, diasAtras };