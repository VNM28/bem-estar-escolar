# Passo a passo: publicar no GitHub

## 0. Antes de tudo

1. Crie uma conta em <https://github.com> (se ainda não tiver).
2. Instale o **Git**: <https://git-scm.com/downloads>. Depois, abra um terminal novo e confira com `git --version`.
3. Configure seu nome e e-mail (uma vez só):

```
git config --global user.name "Seu Nome"
git config --global user.email "seu-email@exemplo.com"
```

## 1. Conferir o package.json

Na pasta do projeto, o arquivo `package.json` precisa ter estes scripts (é o que o README manda executar). Os comandos abaixo os adicionam sem mexer no resto:

```
npm pkg set scripts.start="node src/server.js"
npm pkg set scripts.seed="node src/seed.js"
npm pkg set scripts.seed:demo="node src/seed-demo.js"
npm pkg set scripts.seed:demo:limpar="node src/seed-demo.js --limpar"
```

Confira também se, em `dependencies`, aparecem `express`, `better-sqlite3`, `bcryptjs`, `jsonwebtoken` e `dotenv`. Se faltar algum, rode `npm install nome-do-pacote`.

## 2. Preencher os espaços do README

Abra o `README.md` e troque:

- `SEU-USUARIO` pelo seu nome de usuário do GitHub (aparece no link de `git clone`);
- `[seu nome]` e demais campos de autoria pelos seus dados, da disciplina e do professor.

## 3. Conferir o que NÃO pode subir

O arquivo `.gitignore` já bloqueia `node_modules/`, `database/` e `.env`. O `.env` guarda o segredo das senhas e **nunca** deve ir para o GitHub. Confira depois do passo 4: o comando `git status` não pode listar esses itens.

## 4. Criar o repositório local e o primeiro commit

Dentro da pasta do projeto:

```
git init
git add .
git status
```

Leia a lista do `git status`. Ela **não** deve mostrar `.env`, `node_modules` nem `database`. Se estiver certa:

```
git commit -m "Primeira versão: sistema de bem-estar escolar"
git branch -M main
```

## 5. Criar o repositório no GitHub

1. No site, clique em **+** (canto superior direito) e em **New repository**.
2. Nome: `bem-estar-escolar`. Descrição: uma frase sobre o projeto.
3. Escolha **Public** (ou Private e convide o professor, se ele pedir).
4. **Não** marque "Add a README", `.gitignore` nem licença, porque o projeto já tem os seus.
5. Clique em **Create repository**.

## 6. Enviar o código

O GitHub mostra os comandos na tela seguinte. Eles serão parecidos com:

```
git remote add origin https://github.com/SEU-USUARIO/bem-estar-escolar.git
git push -u origin main
```

Na primeira vez, o navegador pede para você entrar no GitHub. Quando terminar, recarregue a página do repositório: os arquivos e o README aparecem formatados, com os diagramas Mermaid desenhados.

## 7. Depois, para cada mudança

```
git add .
git commit -m "Descreva o que mudou"
git push
```

## 8. Conferir como o professor vai ver

Abra o link do repositório em uma **janela anônima** e confira:

- o README aparece com as imagens;
- os diagramas de `docs/ARQUITETURA.md` aparecem como desenhos;
- não há `.env` na lista de arquivos.

Se algum dia o `.env` subir por engano, trocar o `JWT_SECRET` e apagar o arquivo do histórico é o caminho. Só apagar o arquivo no commit seguinte **não** basta, porque ele continua no histórico.

## 9. Prints com gráficos de verdade

Os prints da pasta `docs/img/` foram gerados sem os gráficos reais, porque o ambiente de preparação não tinha internet. No seu computador:

1. Rode `npm run seed` e `npm run seed:demo`, e depois `npm start`.
2. Entre como orientador e tire prints das abas **Evolução** (um aluno) e **Humor × notas**.
3. Salve como `evolucao-aluno.png` e `correlacao.png` em `docs/img/`.
4. No `README.md`, procure a tabela comentada de prints e remova o `<!--` e o `-->` que a envolvem. Ajuste os nomes dos arquivos, se forem outros.
5. Faça o commit e o push.
