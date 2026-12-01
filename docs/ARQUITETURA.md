# Arquitetura

Este documento explica como o sistema foi organizado e por quê.

## Visão geral

O sistema tem três partes. O navegador mostra as telas, o servidor Node.js aplica as regras e protege os dados, e o banco SQLite guarda tudo em um único arquivo.

```mermaid
flowchart LR
    subgraph Navegador
        A["HTML, CSS e JavaScript<br/>Chart.js nos gráficos"]
    end
    subgraph Servidor["Servidor Node.js (Express)"]
        C["Middlewares<br/>token e perfil"]
        B["Rotas /api/*"]
        D["Serviços<br/>alertas e estatística"]
    end
    E[("SQLite<br/>database/bemestar.db")]

    A -- "HTTP com JSON e<br/>Authorization Bearer" --> C
    C --> B
    B --> D
    B --> E
    D --> E
```

O próprio Express também entrega os arquivos da pasta `public/`, então o projeto inteiro sobe com um único comando (`npm start`).

## Fluxo de uma requisição: o check-in do aluno

```mermaid
sequenceDiagram
    participant N as Navegador
    participant S as Servidor Express
    participant B as SQLite

    N->>S: POST /api/auth/login (e-mail e senha)
    S->>B: busca o usuário pelo e-mail
    S-->>N: token JWT válido por 8 horas
    N->>S: POST /api/checkins com o token
    S->>S: autenticar e exigirPerfil aluno
    S->>B: confere consentimento e se já respondeu hoje
    S->>B: grava o check-in
    S->>S: verificarAluno aplica as regras de alerta
    S-->>N: 201 Check-in registrado
```

Duas coisas valem destaque:

- **O servidor valida tudo de novo.** A tela já barra valores inválidos, mas quem decide é o servidor, porque alguém pode chamar a API sem passar pela tela.
- **O aluno não fica sabendo do alerta.** A verificação acontece depois de gravar o check-in e a resposta é a mesma, gerando alerta ou não.

## Banco de dados

```mermaid
erDiagram
    TURMAS ||--o{ USUARIOS : "tem alunos"
    USUARIOS ||--o{ CHECKINS : registra
    USUARIOS ||--o{ NOTAS : recebe
    DISCIPLINAS ||--o{ NOTAS : classifica
    USUARIOS ||--o| CONSENTIMENTOS : possui
    USUARIOS ||--o{ ALERTAS : gera

    TURMAS {
        int id PK
        string nome
        int ano_letivo
    }
    USUARIOS {
        int id PK
        string nome
        string email UK
        string senha_hash
        string perfil
        int turma_id FK
    }
    DISCIPLINAS {
        int id PK
        string nome UK
    }
    NOTAS {
        int id PK
        int aluno_id FK
        int disciplina_id FK
        float valor
        int bimestre
        string data
    }
    CHECKINS {
        int id PK
        int aluno_id FK
        string data
        int humor
        int sono
        int estresse
        int energia
        string comentario
    }
    CONSENTIMENTOS {
        int id PK
        int aluno_id FK
        string responsavel_nome
        string data_aceite
    }
    ALERTAS {
        int id PK
        int aluno_id FK
        string motivo
        string data
        string status
    }
```

| Tabela | Para que serve | Regras guardadas no próprio banco |
|---|---|---|
| `usuarios` | Alunos, orientadores e administradores | `email` único. `perfil` só aceita `aluno`, `orientador` ou `admin`. A senha fica em `senha_hash`, nunca em texto. |
| `turmas` | Turmas da escola | Só alunos têm `turma_id` |
| `disciplinas` | Matérias | `nome` único |
| `notas` | Notas lançadas pelo orientador | `valor` de 0 a 10 e `bimestre` de 1 a 4 |
| `checkins` | Registro diário de bem-estar | `humor`, `sono`, `estresse` e `energia` de 1 a 5. `UNIQUE (aluno_id, data)` garante **um check-in por dia**. |
| `consentimentos` | Autorização do responsável | `aluno_id` único: um consentimento por aluno |
| `alertas` | Avisos para a orientação | `status` só aceita `pendente` ou `resolvido` |

As regras de faixa e de unicidade ficam **no banco**, e não só no código. Assim, mesmo um erro em alguma rota não consegue gravar uma nota 11 ou dois check-ins no mesmo dia.

## Camadas do back-end

| Pasta | Responsabilidade |
|---|---|
| `src/routes/` | Recebe a requisição, valida os dados e responde. Um arquivo por assunto. |
| `src/middleware/auth.js` | `autenticar` confere o token. `exigirPerfil` confere se o perfil pode usar a rota. |
| `src/services/` | Regras de negócio sem relação com HTTP: os alertas (`alertas.js`) e os cálculos estatísticos (`estatistica.js`). |
| `src/utils/datas.js` | Datas no fuso local (explicado abaixo) |
| `src/db.js` | Abre o banco e cria as tabelas |

Separar as regras em `services/` deixa as contas fáceis de testar e de explicar, sem misturá-las com o código das rotas.

## Segurança

| Medida | Como foi feita |
|---|---|
| Senhas | Guardadas com **bcrypt** (custo 10), então não dá para recuperar a senha original a partir do banco |
| Login | Mesma mensagem de erro para e-mail inexistente e senha errada, para não revelar quais e-mails existem |
| Sessão | **JWT** assinado com `JWT_SECRET`, válido por 8 horas |
| Autorização | `exigirPerfil` em cada grupo de rotas (veja a matriz abaixo) |
| Injeção de SQL | Todas as consultas usam parâmetros (`?`), nunca montam o SQL juntando texto |
| XSS | Textos digitados por usuários entram na página com `textContent`, nunca com `innerHTML` |
| Validação | Feita no servidor em todas as rotas que recebem dados |
| Anonimato | Médias de turma, escola e correlação só aparecem com **5 alunos ou mais** |
| Segredos | `.env` e o banco `database/` estão no `.gitignore` |

### Matriz de acesso

| Dado ou ação | Aluno | Orientador | Admin |
|---|:-:|:-:|:-:|
| Fazer o próprio check-in e ver o próprio histórico | sim | não | não |
| Check-ins, notas e alertas **individuais** | não | sim | não |
| Médias de turma e escola, correlação (mínimo de 5 alunos) | não | sim | sim |
| Cadastrar usuários, turmas e disciplinas, redefinir senhas | não | não | sim |
| Registrar consentimento do responsável | não | sim | sim |

## Regras de negócio

### Índice de bem-estar

```
bem-estar = (humor + sono + (6 - estresse) + energia) / 4
```

Vai de 1 a 5. O estresse entra **invertido** (`6 - estresse`), porque estresse alto é ruim. Assim, em todas as partes do índice, "maior" significa "melhor".

### Alertas

| Regra | Condição |
|---|---|
| Humor baixo persistente | Os 5 últimos check-ins, feitos nos últimos 10 dias, têm humor 2 ou menos |
| Queda brusca | A média de humor dos últimos 7 dias caiu 1 ponto ou mais em relação às 3 semanas anteriores (com pelo menos 3 check-ins recentes e 7 anteriores) |

Para não encher a orientação de avisos repetidos, o sistema não cria um alerta igual a outro que esteja pendente ou que tenha sido criado nos últimos 7 dias, mesmo que já resolvido. Os limites ficam como constantes no topo de `src/services/alertas.js`, fáceis de ajustar.

### Correlação entre bem-estar e notas

- Cada ponto é **um aluno**: o bem-estar médio dele no período contra a média das notas.
- Só entram alunos com pelo menos 5 check-ins no período.
- O coeficiente é o de **Pearson** (r, de -1 a +1), acompanhado do r², de um intervalo de confiança de 95% (transformação de Fisher) e da reta de tendência (regressão linear).
- Os pontos saem **sem nome**.
- A resposta traz sempre o aviso de que correlação não prova causa e efeito.

### Anonimato em grupos

Um grupo (turma ou escola) com menos de 5 alunos não tem dados exibidos. Dentro de um grupo liberado, os dias com menos de 5 respostas também são descartados do gráfico. Isso reduz o risco de alguém deduzir o valor de um aluno a partir de uma média.

## Decisões de projeto

| Decisão | Motivo |
|---|---|
| **SQLite** em vez de um servidor de banco | Instalação simples: o banco é um arquivo, e o projeto roda em qualquer computador |
| **JavaScript puro** no front-end | Sem framework para aprender e sem etapa de compilação. Um script por tela ou aba. |
| **Datas no fuso local**, não em UTC | O SQLite usa UTC e, no Brasil, depois das 21h ele já "viraria" o dia. A regra de um check-in por dia seria aplicada no dia errado. Por isso as datas vêm de `utils/datas.js`. |
| **Datas no formato texto AAAA-MM-DD** | Evita o problema de fuso do `new Date()` no navegador. Ele leria `2026-11-28` como UTC e mostraria o dia anterior. |
| **Consentimento registrado pela escola** | O responsável não é usuário do sistema, então a escola registra a autorização depois de receber o termo assinado |
| **Sem rota de exclusão** de usuários e turmas | Apagar poderia destruir dados de check-in e de notas por engano |
| **Dados demo com semente fixa** | Os valores são sempre iguais a cada execução, então prints e vídeo batem |
| **Visual de papelaria escolar** | O sistema é usado em escola: caderno para o aluno, papel milimetrado para quem analisa dados |

## Desafios encontrados

Alguns problemas reais que apareceram durante o desenvolvimento e como foram resolvidos:

- **Dia virando às 21h.** O `date('now')` do SQLite trabalha em UTC. A solução foi calcular a data no JavaScript, no fuso do servidor.
- **Nomes com acento.** A função `LOWER()` do SQLite só trata letras sem acento, então "HISTÓRIA" não era reconhecida como repetida de "História". A comparação passou a ser feita em JavaScript.
- **Respostas atrasadas nos gráficos.** Se a pessoa trocava o filtro rápido demais, uma resposta antiga podia desenhar por cima da nova. Cada consulta ganhou um número, e as respostas velhas são ignoradas.
- **Um gráfico por canvas.** O Chart.js não aceita dois gráficos no mesmo canvas, então o anterior é destruído antes de desenhar o novo.
- **Admin enxergando dados individuais.** Uma revisão do controle de acesso mostrou que o administrador conseguia ver dados de saúde, contra o que o requisito dizia. O acesso foi restringido ao orientador, e o admin ficou só com as visões agregadas.
