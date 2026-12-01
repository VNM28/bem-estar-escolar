// ============================================================
// admin.js - Liga as partes da tela do administrador
// ============================================================
// Este é o ÚLTIMO script carregado: ele usa funções dos outros
// (admin-usuarios.js, admin-cadastros.js, admin-consentimentos.js).

// O que fazer quando cada aba é aberta (buscar os dados atualizados)
const aoAbrirAba = {
  usuarios: carregarUsuarios,
  turmas: carregarTurmas,
  disciplinas: carregarDisciplinas,
  consentimentos: carregarConsentimentos,
};

// Mensagens que devem sumir ao trocar de aba
const IDS_MENSAGENS = ['usr-mensagem', 'tur-mensagem', 'dis-mensagem', 'cons-mensagem'];

function abrirAba(nome) {
  document.querySelectorAll('[role="tab"]').forEach((aba) => {
    aba.setAttribute('aria-selected', String(aba.dataset.aba === nome));
  });

  document.querySelectorAll('[role="tabpanel"]').forEach((painel) => {
    painel.hidden = painel.id !== `painel-${nome}`;
  });

  IDS_MENSAGENS.forEach((id) => esconderMensagem(document.getElementById(id)));
  aoAbrirAba[nome]();
}

function iniciarAdmin() {
  const usuario = exigirPerfil('admin');
  if (!usuario) return; // não é admin logado: já foi mandado para o login

  document.getElementById('nome-usuario').textContent = usuario.nome;
  document.getElementById('btn-sair').addEventListener('click', sair);

  document.querySelectorAll('[role="tab"]').forEach((aba) => {
    aba.addEventListener('click', () => abrirAba(aba.dataset.aba));
  });

  iniciarUsuarios();
  iniciarCadastros();

  abrirAba('usuarios'); // a aba inicial
}

iniciarAdmin();
