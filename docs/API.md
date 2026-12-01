# API

Todas as rotas começam com `/api` e trocam dados em JSON.

## Autenticação

Faça login em `POST /api/auth/login`, guarde o `token` da resposta e envie-o em todas as outras chamadas:

```
Authorization: Bearer <token>
```

O token vale 8 horas. Sem token, ou com token inválido ou vencido, a resposta é **401**. Com token de um perfil que não pode usar a rota, a resposta é **403**.

Erros sempre vêm no formato `{ "erro": "mensagem" }`.

| Código | Significado |
|---|---|
| 200 / 201 | Deu certo / criado |
| 400 | Dados inválidos |
| 401 | Sem login, token inválido ou vencido |
| 403 | Perfil sem permissão, ou dados ocultos pela regra de anonimato |
| 404 | Item não encontrado |
| 409 | Conflito (item repetido, ou check-in já feito hoje) |

## Resumo das rotas

| Método | Rota | Quem pode | Para que serve |
|---|---|---|---|
| GET | `/api/saude` | público | Confere se servidor e banco estão no ar |
| POST | `/api/auth/login` | público | Login |
| GET | `/api/auth/eu` | qualquer logado | Dados de quem está logado |
| POST | `/api/usuarios` | admin | Cadastra usuário |
| GET | `/api/usuarios` | admin | Lista usuários |
| PUT | `/api/usuarios/:id/senha` | admin | Redefine a senha de alguém |
| GET | `/api/turmas` | admin | Lista turmas com total de alunos |
| POST | `/api/turmas` | admin | Cadastra turma |
| GET | `/api/disciplinas` | admin | Lista disciplinas |
| POST | `/api/disciplinas` | admin | Cadastra disciplina |
| GET | `/api/consentimentos/pendentes` | orientador, admin | Alunos sem consentimento |
| POST | `/api/consentimentos` | orientador, admin | Registra consentimento |
| POST | `/api/checkins` | aluno | Faz o check-in de hoje |
| GET | `/api/checkins/hoje` | aluno | Situação do aluno hoje |
| GET | `/api/checkins/meus` | aluno | Últimos 30 check-ins do próprio aluno |
| GET | `/api/alunos` | orientador, admin | Lista de alunos (id, nome, turma) |
| GET | `/api/notas/disciplinas` | orientador | Disciplinas, para lançar notas |
| POST | `/api/notas` | orientador | Lança nota |
| PUT | `/api/notas/:id` | orientador | Corrige o valor de uma nota |
| GET | `/api/notas/aluno/:id` | orientador | Notas e média de um aluno |
| GET | `/api/painel/turmas` | orientador, admin | Turmas e total de alunos |
| GET | `/api/painel/aluno/:id` | orientador | Evolução de **um** aluno |
| GET | `/api/painel/turma/:id` | orientador, admin | Evolução de uma turma |
| GET | `/api/painel/escola` | orientador, admin | Evolução da escola |
| GET | `/api/painel/correlacao` | orientador, admin | Correlação entre bem-estar e notas |
| GET | `/api/alertas` | orientador | Lista alertas |
| POST | `/api/alertas/verificar` | orientador | Roda as regras em todos os alunos |
| PUT | `/api/alertas/:id/resolver` | orientador | Marca alerta como resolvido |

## Detalhes

### POST `/api/auth/login`

```json
{ "email": "orientador@escola.com", "senha": "orient123" }
```

Resposta **200**:

```json
{ "token": "eyJhbGciOi...", "usuario": { "id": 2, "nome": "Orientadora Maria", "perfil": "orientador" } }
```

O e-mail é comparado sem diferenciar maiúsculas e sem espaços nas pontas. E-mail ou senha errados dão **401** com a mesma mensagem nos dois casos.

### POST `/api/usuarios` (admin)

```json
{ "nome": "Maria Nova", "email": "maria@escola.com", "senha": "abc123", "perfil": "aluno", "turma_id": 1 }
```

- `perfil`: `aluno`, `orientador` ou `admin`.
- `turma_id` é obrigatório (e precisa existir) só para `aluno`.
- Senha com pelo menos 6 caracteres. E-mail repetido dá **409**.

### PUT `/api/usuarios/:id/senha` (admin)

```json
{ "senha": "nova-senha" }
```

### POST `/api/turmas` (admin)

```json
{ "nome": "9º D", "ano_letivo": 2026 }
```

`ano_letivo` é um número inteiro entre 2000 e 2100. Turma repetida no mesmo ano dá **409** (a comparação ignora maiúsculas).

### POST `/api/disciplinas` (admin)

```json
{ "nome": "Geografia" }
```

### POST `/api/consentimentos`

```json
{ "aluno_id": 3, "responsavel_nome": "Nome do responsável" }
```

Um aluno só pode ter um consentimento (segundo registro dá **409**).

### POST `/api/checkins` (aluno)

```json
{ "humor": 4, "sono": 3, "estresse": 2, "energia": 4, "comentario": "opcional, até 500 caracteres" }
```

Os quatro valores são números inteiros de 1 a 5. Escalas: humor, sono e energia (1 é o pior); estresse (1 é nada estressado, 5 é muito).

| Resposta | Quando |
|---|---|
| 201 | Registrado |
| 400 | Valor fora de 1 a 5, ou comentário longo demais |
| 403 | Consentimento do responsável ainda não registrado |
| 409 | O aluno já fez o check-in de hoje |

### GET `/api/checkins/hoje` (aluno)

```json
{ "temConsentimento": true, "jaRespondeu": false }
```

### POST `/api/notas` (orientador)

```json
{ "aluno_id": 3, "disciplina_id": 1, "valor": 7.5, "bimestre": 1 }
```

`valor` de 0 a 10, `bimestre` de 1 a 4. Já existindo nota para o mesmo aluno, disciplina e bimestre, a resposta é **409**, e a correção é feita com `PUT /api/notas/:id` e `{ "valor": 8 }`.

### GET `/api/notas/aluno/:id` (orientador)

Devolve `{ "aluno": {...}, "notas": [...], "media": 5.35 }`. `media` é `null` se o aluno não tiver notas.

### Painel

Todas aceitam `?dias=30` (padrão 30, máximo 365).

**GET `/api/painel/aluno/:id`** devolve a série diária de um aluno (humor, sono, estresse, energia, índice de bem-estar e comentário), mais `total_checkins`, `media_humor` e `media_bem_estar`.

**GET `/api/painel/turma/:id`** e **GET `/api/painel/escola`** devolvem **só médias por dia**, nunca registros individuais:

```json
{
  "grupo": "a escola", "periodo_dias": 30, "total_alunos": 20, "minimo_para_exibir": 5,
  "media_humor": 3.51, "media_bem_estar": 3.21,
  "serie": [ { "data": "2026-11-01", "humor": 3.4, "bem_estar": 3.1, "respostas": 17 } ]
}
```

Com menos de 5 alunos no grupo, a resposta é **403** com a explicação. Dias com menos de 5 respostas não entram na série.

**GET `/api/painel/correlacao`** aceita, além de `dias`:

| Parâmetro | Efeito |
|---|---|
| `turma_id` | Só uma turma (sem ele, a escola toda) |
| `bimestre` | Só as notas de um bimestre, de 1 a 4 |

Resposta (resumida):

```json
{
  "escopo": "a escola", "n_alunos": 19,
  "correlacao": 0.772, "r_quadrado": 0.596,
  "intensidade": "forte", "direcao": "positiva",
  "intervalo_confianca_95": [0.49, 0.91],
  "reta": { "inclinacao": 2.1, "intercepto": 1.0 },
  "pontos": [ { "bem_estar": 3.2, "nota": 5.4 } ],
  "aviso": "Correlação não prova causa e efeito..."
}
```

Os `pontos` não trazem nome. Com menos de 5 alunos com dados suficientes (pelo menos 5 check-ins e uma nota), a resposta é **403**.

### Alertas

**GET `/api/alertas?status=pendente`**: `status` pode ser `pendente` (padrão), `resolvido` ou `todos`.

**POST `/api/alertas/verificar`** não precisa de corpo e devolve `{ "novos": 2, "alertas": [...] }`. Os alertas também são criados sozinhos a cada check-in.

**PUT `/api/alertas/:id/resolver`** marca o alerta como resolvido.

## Testando sem a tela

Com a extensão **Thunder Client** do VS Code (ou outra ferramenta de requisições):

1. Faça `POST /api/auth/login` e copie o `token`.
2. Nas outras requisições, abra **Auth**, escolha **Bearer** e cole o token.
3. Atenção ao método: o navegador só faz **GET** pela barra de endereço, então rotas de **POST** e **PUT** precisam de uma ferramenta como essa.
