# Privacidade e ética

Este sistema trata de **dados sensíveis**: humor, sono e estresse de estudantes, muitos deles menores de idade. Este documento explica os cuidados adotados e, com a mesma importância, o que **ainda não** está resolvido.

> Este é um projeto acadêmico. Os dados de demonstração são todos **fictícios**. O sistema não foi avaliado por um profissional de saúde nem por um jurista e **não deve ser usado com estudantes reais** sem essa revisão.

## Princípios

1. **Triagem, não diagnóstico.** Os alertas dizem apenas que vale a pena conversar com o aluno. Não indicam doença e não substituem um profissional de saúde.
2. **Coletar o mínimo.** Quatro perguntas de 1 a 5 e um comentário opcional. Nada de localização, contatos ou outros dados.
3. **Ajuda, nunca punição.** Os dados existem para a orientação acolher o aluno. Não devem entrar em avaliação disciplinar ou de desempenho.
4. **Quem vê o quê é limitado** ao necessário para a função de cada perfil.

## LGPD (Lei 13.709/2018)

| Ponto | O que o sistema faz |
|---|---|
| Dado sensível | Informações de saúde têm proteção reforçada. O sistema trata o bem-estar como dado sensível em todas as rotas. |
| Menores de idade | O tratamento exige consentimento de um dos pais ou do responsável (art. 14). O check-in é **bloqueado** (erro 403) até a escola registrar o consentimento. |
| Finalidade | Acompanhamento pedagógico e de bem-estar pela orientação. Não há outro uso previsto. |
| Minimização | Só os campos necessários são coletados. |
| Acesso restrito | Dados individuais só para o orientador. O administrador não os enxerga. |
| Transparência | O aluno vê o próprio histórico. |

**Limitação:** o sistema registra *que* houve consentimento (nome do responsável e data), mas não guarda o termo assinado nem permite **revogá-lo** pela tela. Também não há rotina de exclusão de dados a pedido (direitos do titular, art. 18).

## Proteção contra identificação

- Médias de turma e escola só aparecem com **5 alunos ou mais**. Dias com menos de 5 respostas são descartados.
- Os pontos do gráfico de correlação **não têm nome**.
- O aluno **nunca vê** os alertas gerados sobre ele, para não gerar ansiedade nem o sentimento de estar sendo vigiado.

### Por que o orientador vê o gráfico de um aluno, se turmas pequenas ficam ocultas?

A regra de 5 alunos protege contra a **dedução de um indivíduo a partir de uma média**. O orientador, por outro lado, tem acesso individual por função: acompanhar um aluno é justamente o trabalho dele. É a mesma lógica de um prontuário, em que o profissional responsável vê o histórico do paciente, enquanto relatórios coletivos são anonimizados. Mesmo assim, esse acesso é o ponto mais delicado do sistema (veja as limitações).

## Limitações conhecidas

| Limitação | Risco | Como melhorar |
|---|---|---|
| O admin pode **redefinir a senha** de qualquer usuário | Poderia assumir a conta de um orientador e ver dados individuais | Troca de senha por e-mail ou token de uso único, e alerta ao usuário |
| **Sem registro de acessos** (log de auditoria) | Não dá para saber quem consultou os dados de qual aluno | Gravar quem viu o quê e quando |
| **Orientador não é ligado a turmas** | Qualquer orientador vê qualquer aluno | Vincular cada orientador às suas turmas |
| Servidor em **HTTP**, sem limite de tentativas de login | Senhas e dados poderiam ser interceptados ou adivinhados em produção | HTTPS, limitador de tentativas, senhas mais fortes |
| Regras de alerta **sem validação clínica** | Falsos positivos e falsos negativos | Revisão por psicólogos e ajuste com dados reais |
| **Correlação não é causalidade** | Concluir que baixo bem-estar "causa" notas baixas (ou o contrário) | Manter o aviso na tela e usar com cautela |
| O r ≈ 0,77 da demonstração vem de dados **simulados** com essa relação embutida de propósito | Tomar o valor como resultado real | Deixar claro em qualquer apresentação |
| Fontes (Google Fonts) e Chart.js vêm de **terceiros** por CDN | O navegador contata serviços externos | Hospedar os arquivos no próprio servidor |
| O admin **não tem tela de dados agregados** | Menos visibilidade da escola como um todo | Incluir uma visão agregada para o admin |
| Respostas autodeclaradas | Podem ser imprecisas ou influenciadas | Combinar com a observação dos professores |
| Comentário livre | O aluno pode escrever algo grave e ninguém ler a tempo | O comentário não é monitorado em tempo real. A tela deve orientar a procurar um adulto de confiança em emergências. |

## Se o sistema fosse usado de verdade

- Parceria com profissionais de **psicologia** da escola ou da rede.
- Avaliação por um **encarregado de dados (DPO)** e relatório de impacto (RIPD).
- Termo de consentimento redigido e revisado, com opção de **revogar**.
- Combinar com alunos e famílias **como os dados serão usados** e por quanto tempo ficam guardados.
- Plano de **encaminhamento** para quando um alerta indicar risco real.
- Em situação de crise, os canais oficiais como o **CVV (telefone 188)** devem ser conhecidos por toda a comunidade escolar.

## Trabalhos futuros relacionados

- Importação de notas por CSV (hoje o lançamento é manual).
- Revogação de consentimento e exportação/exclusão de dados do aluno.
- Log de auditoria e vínculo orientador-turma.
- Testes automatizados.
