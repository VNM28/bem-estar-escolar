# Bem-Estar Escolar

Aplicação web full stack para acompanhar o **humor e o bem-estar dos alunos** de uma escola, no estilo dos questionários de bem-estar usados no esporte. Cada aluno responde a um check-in de menos de um minuto por dia, e a orientação pedagógica acompanha a evolução de um aluno, de uma turma ou da escola inteira e cruza esses dados com as notas.

> **Aviso importante.** Este é um projeto acadêmico. O sistema é uma ferramenta de **triagem e apoio**, e não faz diagnóstico: os alertas servem para a escola conversar com o aluno e, se necessário, encaminhá-lo a um profissional de saúde. Todos os dados de demonstração são **fictícios**.

![Tela de login](docs/img/login-desktop.png)

## O que o sistema faz

**Aluno**
- Faz um check-in diário (humor, sono, estresse e energia, de 1 a 5, mais um comentário opcional).
- Vê o próprio histórico.
- Só consegue responder depois que o responsável autorizou (LGPD).

**Orientador**
- Recebe **alertas** automáticos de padrões que merecem atenção, e marca como resolvidos.
- Vê a **evolução do bem-estar** por aluno, turma ou escola (gráficos).
- Vê a **correlação entre bem-estar e notas** (gráfico de dispersão, coeficiente de Pearson, intervalo de confiança e reta de tendência).
- Lança e corrige **notas**.

**Administrador**
- Cadastra usuários, turmas e disciplinas, redefine senhas e registra o consentimento dos responsáveis.
- Não enxerga dados individuais de saúde nem notas.

## Telas

| Aluno (check-in) | Orientador (alertas) |
|---|---|
| ![Check-in do aluno](docs/img/aluno-checkin.png) | ![Alertas](docs/img/orientador-alertas.png) |

| Orientador (notas) | Administração |
|---|---|
| ![Notas](docs/img/orientador-notas.png) | ![Usuários](docs/img/admin-usuarios.png) |

<!--
Depois de rodar o sistema, tire prints dos gráficos e salve em docs/img/ com estes nomes.
Em seguida, apague as duas linhas "<!--" e "-->" ao redor desta tabela para ela aparecer:

| Orientador (evolução) | Orientador (humor × notas) |
|---|---|
| ![Evolução](docs/img/orientador-evolucao.png) | ![Correlação](docs/img/orientador-correlacao.png) |
-->

As capturas usam os dados fictícios de demonstração.

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Front-end | HTML, CSS e JavaScript puros, com [Chart.js](https://www.chartjs.org/) para os gráficos |
| Back-end | Node.js com Express |
| Banco de dados | SQLite (um arquivo, sem servidor de banco para instalar) |
| Autenticação | JWT (token com validade de 8 horas) e senhas com bcrypt (`bcryptjs`) |

## Como executar

**Pré-requisitos:** [Node.js](https://nodejs.org) (versão LTS, 20 ou mais nova) e [Git](https://git-scm.com).
Os gráficos e as fontes são carregados da internet, então o computador precisa estar conectado.

```bash
# 1. Baixe o projeto e entre na pasta
git clone https://github.com/SEU-USUARIO/bem-estar-escolar.git
cd bem-estar-escolar

# 2. Instale as bibliotecas
npm install

# 3. Crie o arquivo de configuração
#    macOS / Linux:
cp .env.example .env
#    Windows (Prompt de Comando ou PowerShell):
copy .env.example .env
```

Abra o arquivo `.env` e troque o valor de `JWT_SECRET` por uma frase longa e secreta. Depois:

```bash
# 4. Crie as contas de teste, as disciplinas e uma turma
npm run seed

# 5. (Opcional) Gere dados fictícios de demonstração: 19 alunos, 30 dias de check-ins e notas
npm run seed:demo

# 6. Ligue o servidor
npm start
```

Abra **http://localhost:3000** no navegador. Para parar o servidor, use `Ctrl + C`.

### Contas de teste

Criadas por `npm run seed`:

| Perfil | E-mail | Senha |
|---|---|---|
| Administrador | `admin@escola.com` | `admin123` |
| Orientador | `orientador@escola.com` | `orient123` |
| Aluno | `aluno@escola.com` | `aluno123` |

Criadas por `npm run seed:demo` (19 alunos fictícios, de `demo01` a `demo19`):

| Perfil | E-mail | Senha |
|---|---|---|
| Aluno | `demo01@demo.escola.com` ... `demo19@demo.escola.com` | `demo123` |

> **Segurança.** Essas senhas são só para desenvolvimento e estão públicas neste repositório. **Não publique o sistema na internet com elas.** Para apagar os dados fictícios, use `npm run seed:demo:limpar`.

### Um roteiro rápido para conhecer

1. Entre como **orientador**, abra a aba **Alertas** e clique em **Verificar agora**. O aluno fictício "Hugo Martins", cujo humor despenca na última semana, gera dois alertas.
2. Abra **Evolução** e escolha "Um aluno", depois "Hugo Martins".
3. Abra **Humor × notas** para ver a correlação da escola.
4. Troque a turma para "9º C" e veja o aviso de anonimato (a turma tem só 3 alunos).
5. Entre como **aluno** (por exemplo `demo05@demo.escola.com`) e faça um check-in.

## Estrutura do projeto

```
bem-estar-escolar/
├── src/                      Back-end
│   ├── server.js             Liga o servidor e as rotas
│   ├── db.js                 Conexão com o SQLite e criação das tabelas
│   ├── seed.js               Contas e dados iniciais de teste
│   ├── seed-demo.js          Dados fictícios de demonstração
│   ├── middleware/auth.js    Verifica o token e o perfil de quem chama
│   ├── routes/               Um arquivo por assunto (auth, checkins, notas, painel...)
│   ├── services/             Regras de negócio (alertas, estatística)
│   └── utils/datas.js        Funções de data
├── public/                   Front-end (servido pelo próprio Express)
│   ├── index.html            Login
│   ├── aluno.html            Tela do aluno
│   ├── orientador.html       Painel do orientador
│   ├── admin.html            Administração
│   ├── css/estilo.css        Identidade visual
│   ├── js/                   Um script por tela ou aba
│   └── img/                  Ilustrações de fundo e logo (SVG)
├── docs/                     Documentação técnica
├── .env.example              Modelo do arquivo de configuração
└── package.json
```

## Documentação

| Documento | Conteúdo |
|---|---|
| [docs/ARQUITETURA.md](docs/ARQUITETURA.md) | Visão geral, diagramas, banco de dados, segurança e decisões de projeto |
| [docs/API.md](docs/API.md) | Todas as rotas da API, com quem pode usar cada uma |
| [docs/PUBLICAR-NO-GITHUB.md](docs/PUBLICAR-NO-GITHUB.md) | Passo a passo para publicar o projeto no GitHub |
| [docs/TESTES.md](docs/TESTES.md) | Roteiro de testes com resultados esperados |
| [docs/PRIVACIDADE-E-ETICA.md](docs/PRIVACIDADE-E-ETICA.md) | LGPD, cuidados com dados de menores, limitações e trabalhos futuros |

## Requisitos atendidos

| Código | Requisito | Onde está |
|---|---|---|
| RF01 | Login para aluno, orientador e administrador | `routes/auth.js`, `public/index.html` |
| RF02 | Administrador cadastra turmas, disciplinas e usuários | `routes/usuarios.js`, `turmas.js`, `disciplinas.js`, `public/admin.html` |
| RF03 | Check-in diário de bem-estar | `routes/checkins.js`, `public/aluno.html` |
| RF04 | Apenas um check-in por dia | `routes/checkins.js` e restrição `UNIQUE` no banco |
| RF05 | Consentimento do responsável antes do primeiro check-in | `routes/consentimentos.js`, `routes/checkins.js` |
| RF06 | Lançamento e consulta de notas | `routes/notas.js`, aba Notas |
| RF07 | Evolução do bem-estar de um aluno | `routes/painel.js`, aba Evolução |
| RF08 | Médias por turma e pela escola | `routes/painel.js`, aba Evolução |
| RF09 | Alertas de padrões preocupantes | `services/alertas.js`, `routes/alertas.js` |
| RF10 | Correlação entre bem-estar e notas | `services/estatistica.js`, `routes/painel.js`, aba Humor × notas |
| RNF01 | Senhas criptografadas | bcrypt em `routes/usuarios.js` e `auth.js` |
| RNF02 | Autenticação por token com validade | JWT de 8 horas, `middleware/auth.js` |
| RNF03 | Dados individuais só para o orientador | `exigirPerfil` em cada rota |
| RNF04 | Anonimato em grupos pequenos | mínimo de 5 alunos em `routes/painel.js` |
| RNF05 | Interface responsiva | CSS mobile-first em `public/css/estilo.css` |
| RNF06 | Instalação simples, sem servidor de banco | SQLite |

## Privacidade e limitações

O sistema trata **dados de saúde de menores de idade**, que pedem cuidado especial. Entre as medidas adotadas: consentimento do responsável como condição para o check-in, acesso individual restrito ao orientador, médias de grupo só com 5 alunos ou mais, senhas com hash, e o aluno nunca vê os alertas gerados sobre ele.

Também há limitações reais, e elas estão registradas com honestidade em [docs/PRIVACIDADE-E-ETICA.md](docs/PRIVACIDADE-E-ETICA.md). As principais:

- O administrador pode redefinir qualquer senha e, com isso, se passar por um orientador.
- Não há registro de auditoria dos acessos, nem vínculo entre orientador e turma.
- O sistema roda em HTTP local, sem limite de tentativas de login.
- As regras de alerta são simples e **não têm validação clínica**.
- Correlação não prova causa e efeito.

## Trabalhos futuros

- Importação de notas por planilha (CSV).
- Registro de auditoria e vínculo entre orientador e turma.
- Troca obrigatória de senha no primeiro acesso e recuperação de senha.
- Hospedar fontes e gráficos dentro do projeto, sem depender de terceiros.
- Testes automatizados e HTTPS em um ambiente de produção.
- Visão agregada com gráficos para a administração.

## Autoria

Projeto acadêmico de **[seu nome]**, [curso, disciplina e instituição], [ano].
