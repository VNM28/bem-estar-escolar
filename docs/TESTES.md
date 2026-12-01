# Roteiro de testes

Testes manuais para conferir que o sistema funciona. Use o servidor ligado (`npm start`), os dados de `npm run seed` e `npm run seed:demo`, e uma ferramenta como o **Thunder Client** para as rotas da API.

Cada tabela tem o que fazer e o resultado esperado. Vale tirar prints dos resultados para o relatório.

## 1. Login e perfis

| # | Ação | Esperado |
|---|---|---|
| 1.1 | Entrar com `admin@escola.com` / `admin123` | Abre a tela de Administração |
| 1.2 | Entrar com `orientador@escola.com` / `orient123` | Abre o painel do orientador |
| 1.3 | Entrar com `demo01@demo.escola.com` / `demo123` | Abre a tela do aluno |
| 1.4 | Senha errada | Mensagem "E-mail ou senha inválidos." sem recarregar a página |
| 1.5 | Entrar com o e-mail em maiúsculas (`ADMIN@escola.com`) | Funciona |
| 1.6 | Clicar em **Sair** e abrir `/aluno.html` direto | Volta para o login |
| 1.7 | Logado como aluno, abrir `/orientador.html` | Volta para o login |

## 2. Controle de acesso (API)

Faça login em cada perfil e use o token em **Auth, Bearer**.

| # | Requisição | Aluno | Orientador | Admin |
|---|---|:-:|:-:|:-:|
| 2.1 | GET `/api/painel/aluno/ID` (qualquer aluno) | 403 | 200 | **403** |
| 2.2 | GET `/api/alertas` | 403 | 200 | **403** |
| 2.3 | GET `/api/notas/aluno/ID` | 403 | 200 | **403** |
| 2.4 | GET `/api/painel/escola` | 403 | 200 | 200 |
| 2.5 | GET `/api/turmas` | 403 | 403 | 200 |
| 2.6 | POST `/api/checkins` | 400 (corpo vazio) | 403 | 403 |
| 2.7 | Qualquer rota sem token | 401 | 401 | 401 |

As linhas 2.1 a 2.3 mostram que o administrador **não** vê dados individuais de saúde.

## 3. Consentimento e check-in (RF03, RF04, RF05)

| # | Ação | Esperado |
|---|---|---|
| 3.1 | Como admin, cadastre um aluno novo em uma turma | Aparece na lista de usuários |
| 3.2 | Entre como esse aluno | Aviso "Falta uma autorização", sem formulário |
| 3.3 | Via API, o aluno faz POST `/api/checkins` | 403, consentimento pendente |
| 3.4 | Como admin, aba **Consentimentos**, registre o responsável | Aluno sai da lista de pendentes |
| 3.5 | Entre como o aluno de novo | O formulário de check-in aparece |
| 3.6 | Envie com só 2 perguntas respondidas | "Responda as 4 perguntas antes de enviar." |
| 3.7 | Envie com as 4 respondidas | "Check-in registrado" e o registro no histórico |
| 3.8 | Recarregue a página | "Você já fez o check-in de hoje", sem formulário |
| 3.9 | Via API, POST `/api/checkins` com `"humor": 9` | 400 |
| 3.10 | Via API, repita um check-in no mesmo dia | 409 |

## 4. Notas (RF06)

Como orientador, aba **Notas**.

| # | Ação | Esperado |
|---|---|---|
| 4.1 | Escolha um aluno | Tabela com as notas e a média geral |
| 4.2 | Lance uma nota de 8,5 em um bimestre ainda sem nota | "Nota lançada com sucesso" e uma linha nova |
| 4.3 | Lance a mesma combinação de novo | Mensagem orientando a usar **Editar** (409) |
| 4.4 | Lance nota 11 | Barrada ("entre 0 e 10") |
| 4.5 | **Editar**, digite 9,25 e **Salvar** | A tabela mostra 9,25 |

## 5. Alertas (RF09)

| # | Ação | Esperado |
|---|---|---|
| 5.1 | Como orientador, aba **Alertas**, clique em **Verificar agora** | 2 alertas novos, ambos de **Hugo Martins** |
| 5.2 | Clique de novo em **Verificar agora** | 0 alertas novos (não duplica) |
| 5.3 | A aba mostra uma bolinha vermelha com o número | Mostra 2 |
| 5.4 | **Ver evolução** em um alerta | Abre a aba Evolução com o Hugo selecionado |
| 5.5 | **Marcar como resolvido** | Some dos pendentes, e a bolinha diminui |
| 5.6 | Filtro **Todos** | O alerta resolvido aparece com a barra verde e sem botão |
| 5.7 | Os outros alunos demo (por exemplo Natália, humor baixo mas estável) | Não geram alerta |

## 6. Evolução e correlação (RF07, RF08, RF10)

| # | Ação | Esperado |
|---|---|---|
| 6.1 | Evolução, **Escola inteira**, 30 dias | Gráfico de linhas (humor e bem-estar) e 4 quadros de resumo |
| 6.2 | **Uma turma**, 9º A | Gráfico da turma |
| 6.3 | **Uma turma**, 9º C | Aviso amarelo de anonimato (3 alunos), sem gráfico |
| 6.4 | **Um aluno**, Hugo Martins | Linhas de humor e bem-estar, com Sono, Estresse e Energia ocultos na legenda. Clicar na legenda liga cada uma. |
| 6.5 | Humor × notas, **Escola inteira** | 19 alunos, correlação **0,77**, "Forte positiva", intervalo de 0,49 a 0,91 |
| 6.6 | Passe o mouse em um ponto | Aparece bem-estar e nota, **sem nome** |
| 6.7 | Humor × notas, turma 9º C | Aviso de anonimato |
| 6.8 | Filtre o 1º bimestre | O gráfico muda (r em torno de 0,76) |
| 6.9 | Desligue a internet e recarregue | As abas com gráfico avisam sobre a conexão. A aba Notas continua funcionando. |

Esses valores valem para os dados demo com a semente fixa. As médias da aba Evolução podem variar um pouco com a data de hoje.

## 7. Administração (RF02)

| # | Ação | Esperado |
|---|---|---|
| 7.1 | Turmas: cadastre "9º D" | Aparece na lista com 0 alunos |
| 7.2 | Cadastre "9º d" de novo | Recusada: já existe |
| 7.3 | Disciplinas: cadastre "Geografia" | Aparece na lista |
| 7.4 | Cadastre "HISTÓRIA" | Recusada: já existe (ignora maiúsculas e acentos nas letras maiúsculas) |
| 7.5 | Usuários: cadastre com e-mail já usado | Recusado |
| 7.6 | **Redefinir senha** de um usuário e entre com a nova | Funciona. A senha antiga não funciona mais. |

## 8. Responsividade (RNF05)

Aperte `F12` e ative o modo de dispositivo (ícone de celular e tablet, ou `Ctrl + Shift + M`).

| # | Ação | Esperado |
|---|---|---|
| 8.1 | Login em 390 px de largura | Capa vertical, sem rolagem lateral |
| 8.2 | Tela do aluno | Os 5 botões de cada pergunta cabem na linha. A tabela do histórico cabe sem rolar de lado. |
| 8.3 | Painel do orientador | As abas rolam de lado, e os gráficos se ajustam |

## Como esta versão foi verificada

Durante o desenvolvimento, a lógica foi testada fora do navegador:

- Uma **matriz de controle de acesso** com 20 rotas e 4 situações (aluno, orientador, admin e sem login), confirmando 200, 201, 400, 401 ou 403 em cada célula.
- As telas do orientador e do admin foram executadas contra o back-end real com um navegador simulado.
- Os cálculos estatísticos foram conferidos com valores conhecidos (por exemplo, r = 0,8 em um exemplo feito à mão).
- Capturas de tela das telas foram feitas em um navegador de verdade (Chromium) com login real.

Esses testes não estão neste repositório, que **não tem testes automatizados**. Eles seriam um bom trabalho futuro.
