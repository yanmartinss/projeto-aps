# Documento de Requisitos Ágeis — Portal do Condomínio

**Sprint 3** · Entregável oficial do projeto, base para protótipo, implementação e testes.
Sistema: Portal do Condomínio (Residencial Vista Verde) · Repositório: `projeto-aps`.

**Sumário:** [1. Visão do Produto](#1-visão-do-produto) · [2. Personas](#2-personas) · [3. Estrutura de Requisitos](#3-estrutura-de-requisitos) · [4. User Stories](#4-user-stories) · [5. Product Backlog Prioritário](#5-product-backlog-prioritário-moscow) · [6. Análise de Riscos e Desafios](#6-análise-de-riscos-e-desafios) · [7. Modelagem do Banco](#7-modelagem-do-banco-de-dados)

---

## 1. Visão do Produto

**Objetivo (SMART):**
Um portal web para moradores, funcionários e síndico de um condomínio residencial que centraliza ocorrências, reservas de áreas comuns, comunicados, encomendas e atividades da equipe, com IA para triar chamados e responder dúvidas sobre o regimento interno. Até o fim do semestre letivo (dezembro de 2026), o sistema deve:

- receber **100% das ocorrências e reservas** do condomínio piloto pelo portal, no lugar do grupo de WhatsApp e do caderno da portaria;
- dar **primeira resposta a toda ocorrência em até 24 horas**, medido pela data de abertura e pela primeira mensagem ou mudança de status;
- **classificar corretamente pelo menos 80%** das ocorrências (categoria e urgência), medido num conjunto de teste de 50 ocorrências revisadas pelo síndico;
- responder às dúvidas do regimento **sempre citando o artigo de origem**, ou dizer que não encontrou.

| Item | Descrição |
|---|---|
| **Público-alvo** | Moradores, funcionários (portaria e zeladoria) e síndico de condomínios residenciais de pequeno e médio porte. |
| **Problema** | A comunicação do condomínio está espalhada em WhatsApp, papel e conversas de corredor: pedidos se perdem, ninguém sabe o andamento, reservas entram em conflito e todas as dúvidas caem no síndico. |
| **Solução** | Um só sistema com uma tela para cada perfil, histórico de tudo e IA que faz o trabalho repetitivo: classificar chamados, resumir o dia, rascunhar avisos e responder dúvidas do regimento. |
| **Benefício esperado** | Menos mensagens perdidas e respostas mais rápidas, transparência para o morador, passagem de turno sem informação perdida, menos trabalho manual para o síndico e, numa próxima fase, pagamento do condomínio pelo próprio portal. |

**Alcançável e relevante:** a pilha (React, Node.js, PostgreSQL, API do Gemini com Ollama de reserva) já foi validada nos protótipos da Sprint 2, e o problema foi levantado com base na rotina real de um condomínio.

---

## 2. Personas

| | **Ana Souza** | **Carlos Lima** | **Roberto Dias** |
|---|---|---|---|
| **Papel** | Moradora do apartamento 302, 34 anos, trabalha fora o dia todo | Porteiro do turno da noite | Síndico morador, voluntário, com emprego próprio |
| **Objetivo principal** | Pedir reparos, reservar o salão e saber das encomendas pelo celular, sem depender de ninguém estar online | Registrar o que acontece no turno, saber o que tem para fazer e passar o turno sem esquecer nada | Ter uma visão geral do condomínio e responder rápido sem virar "central de atendimento" |
| **Problema / dor** | Manda mensagem no grupo e não sabe se alguém viu; não conhece as regras do regimento; descobre a encomenda dias depois | Recados de boca e anotações no caderno se perdem; não sabe o que o síndico pediu; não tem como avisar o morador da encomenda | Tudo chega no WhatsApp pessoal dele; não sabe o que está pendente; perde tempo respondendo as mesmas dúvidas e escrevendo avisos |

---

## 3. Estrutura de Requisitos

Organograma em três níveis: **Épico → Funcionalidade → User Story**. Os códigos US-xx estão detalhados na seção 4.

![Estrutura de requisitos](estrutura-requisitos.png)

<details>
<summary>Versão em texto (Mermaid)</summary>

```mermaid
flowchart LR
  P([Portal do Condomínio])
  P --> E1[E1 · Acesso e contas]
  P --> E2[E2 · Ocorrências]
  P --> E3[E3 · Reservas de áreas comuns]
  P --> E4[E4 · Comunicação do condomínio]
  P --> E5[E5 · Gestão da equipe]
  P --> E6[E6 · Inteligência artificial]
  P --> E7[E7 · Financeiro]
  P --> E8[E8 · Experiência e prototipação]

  E1 --> F11[Autenticação] --> US01[US-01 Login] & US02[US-02 Cadastro de morador] & US03[US-03 Recuperar senha]
  E1 --> F12[Gestão de usuários] --> US04[US-04 Contas de funcionários]
  E2 --> F21[Abertura de chamados] --> US06[US-06 Registrar ocorrência] & US09[US-09 Cancelar ocorrência]
  E2 --> F22[Acompanhamento] --> US07[US-07 Acompanhar e conversar]
  E2 --> F23[Gestão pelo síndico] --> US08[US-08 Quadro, status e delegação]
  E3 --> F31[Pedido de reserva] --> US11[US-11 Solicitar reserva] & US13[US-13 Cancelar reserva]
  E3 --> F32[Aprovação] --> US12[US-12 Calendário do síndico]
  E4 --> F41[Mural] --> US14[US-14 CRUD de comunicados]
  E4 --> F42[Portaria] --> US16[US-16 Encomendas] & US18[US-18 Passagem de turno]
  E4 --> F43[Avisos] --> US17[US-17 Notificações]
  E5 --> F51[Atividades] --> US19[US-19 CRUD de atividades] & US20[US-20 Andamento]
  E6 --> F61[Triagem] --> US10[US-10 Classificação automática]
  E6 --> F62[Assistente do regimento] --> US25[US-25 Enviar regimento] & US21[US-21 Resposta com fonte]
  E6 --> F63[Apoio ao síndico] --> US15[US-15 Rascunho de comunicado] & US22[US-22 Resumo verificado] & US23[US-23 Busca explicada]
  E6 --> F64[Confiabilidade] --> US24[US-24 Plano B sem IA]
  E7 --> F71[Cobrança] --> US27[US-27 Gerar cobranças] & US26[US-26 Pagar condomínio]
  E8 --> F81[Protótipos] --> US05[US-05 Protótipo das telas]
```

</details>

---

## 4. User Stories

Formato: **Título** — Como [papel], quero [funcionalidade] para [benefício]. A coluna "Cobre" mostra os tipos exigidos: prototipação, login, IA, CRUD e negócio.

| ID | Título | Descrição | Épico | Cobre |
|---|---|---|---|---|
| US-01 | Login do usuário | Como morador, funcionário ou síndico, quero entrar com e-mail e senha para acessar as funções do meu perfil com segurança. | E1 | Login |
| US-02 | Cadastro de morador | Como morador, quero criar minha conta informando nome, apartamento, e-mail e senha para usar o portal sem depender do síndico. | E1 | Login, CRUD (criar) |
| US-03 | Recuperar senha | Como usuário, quero pedir uma nova senha quando esquecer a minha para voltar a acessar o sistema. | E1 | Login |
| US-04 | Gerenciar contas de funcionários | Como síndico, quero criar, listar, desativar e redefinir a senha das contas de funcionários para controlar quem acessa o sistema. | E1 | CRUD |
| US-05 | Protótipo das telas | Como equipe do projeto, quero protótipos de todas as telas e do fluxo de navegação para validar a experiência com os usuários antes de implementar. | E8 | Prototipação |
| US-06 | Registrar ocorrência | Como morador ou funcionário, quero descrever um problema com minhas palavras para que ele chegue ao síndico registrado e com data. | E2 | CRUD (criar), negócio |
| US-07 | Acompanhar minhas ocorrências | Como morador, quero ver o status das minhas ocorrências e conversar com o síndico nelas para saber o que está sendo feito. | E2 | CRUD (ler), negócio |
| US-08 | Gerir ocorrências | Como síndico, quero ver as ocorrências num quadro por status, mudar o status e delegar a um funcionário para despachar os chamados rapidamente. | E2 | CRUD (atualizar), negócio |
| US-09 | Cancelar ocorrência | Como funcionário, quero cancelar uma ocorrência registrada por engano, informando o motivo, para não poluir a fila do síndico. | E2 | CRUD (excluir lógico) |
| US-10 | Classificação automática por IA | Como síndico, quero que cada ocorrência chegue com categoria, urgência e resumo sugeridos pela IA, e poder corrigir, para priorizar sem ler tudo. | E6 | IA |
| US-11 | Solicitar reserva | Como morador, quero escolher a área comum e o dia e ver na hora se a data está livre para reservar sem conflito. | E3 | Negócio, CRUD (criar) |
| US-12 | Aprovar reservas | Como síndico, quero ver as reservas num calendário e aprovar ou recusar com motivo para organizar o uso das áreas. | E3 | Negócio, CRUD (atualizar) |
| US-13 | Cancelar reserva | Como morador, quero cancelar minha reserva para liberar a data para outra pessoa. | E3 | CRUD (excluir lógico) |
| US-14 | Comunicados | Como síndico, quero publicar, listar e apagar comunicados no mural para que todos fiquem informados. | E4 | CRUD |
| US-15 | Rascunho de comunicado com IA | Como síndico, quero descrever o aviso em poucas palavras e receber um rascunho pronto para revisar, para economizar tempo. | E6 | IA |
| US-16 | Encomendas | Como funcionário da portaria, quero registrar a encomenda pelo número do apartamento e marcar quando for retirada, para o morador ser avisado. | E4 | CRUD, negócio |
| US-17 | Notificações | Como usuário, quero ver no sino o que mudou (resposta na ocorrência, reserva aprovada, encomenda) para não precisar procurar. | E4 | Negócio |
| US-18 | Passagem de turno | Como funcionário, quero gerar um relatório do período do meu turno com o que aconteceu e o que ficou pendente para passar ao próximo. | E4 | IA, negócio |
| US-19 | Atividades da equipe | Como síndico, quero criar, editar, atribuir e excluir atividades com prioridade e prazo para organizar o trabalho dos funcionários. | E5 | CRUD |
| US-20 | Andamento da atividade | Como funcionário, quero iniciar e concluir minhas atividades com uma observação para o síndico saber o andamento. | E5 | CRUD (atualizar) |
| US-21 | Assistente com fonte citada | Como morador, quero perguntar sobre o regimento e receber a resposta com o artigo de onde ela saiu para confiar na resposta e conferir. | E6 | **IA (explicabilidade)** |
| US-22 | Resumo do dia verificado | Como síndico, quero um resumo do dia escrito pela IA em que todo número vem do sistema e é conferido, descartando o texto se citar um número inexistente. | E6 | **IA (métricas e confiabilidade)** |
| US-23 | Busca explicada | Como síndico, quero buscar em linguagem natural ("vazamentos abertos este mês") e ver os filtros que a IA entendeu para saber por que vieram aqueles resultados. | E6 | IA (explicabilidade) |
| US-24 | Plano B sem IA | Como síndico, quero que o sistema continue funcionando se a IA falhar, usando a IA local ou salvando sem classificação, para não parar o atendimento. | E6 | IA (uso de dados e disponibilidade) |
| US-25 | Enviar regimento | Como síndico, quero enviar o PDF do regimento interno para que o assistente responda com base nele. | E6 | IA, CRUD |
| US-26 | Pagar o condomínio | Como morador, quero ver a taxa do mês e pagar por Pix ou boleto no portal para não precisar ir ao banco nem mandar comprovante. | E7 | **Negócio (pagamento)** |
| US-27 | Gerar cobranças | Como síndico, quero gerar as cobranças mensais por apartamento e ver quem está em dia, para controlar a inadimplência. | E7 | Negócio, CRUD |
| US-28 | Aplicativo mobile nativo | Como morador, quero um app na loja do celular para receber notificações push. | — | — |
| US-29 | Integração com câmeras e portaria remota | Como síndico, quero ver as câmeras e liberar o portão pelo portal. | — | — |
| US-30 | Envio de e-mail e WhatsApp | Como usuário, quero receber os avisos também por e-mail e WhatsApp. | — | — |

---

## 5. Product Backlog Prioritário (MoSCoW)

| Prioridade | User Stories |
|---|---|
| **Must** (essenciais) | US-01 Login · US-02 Cadastro de morador · US-04 Contas de funcionários · US-05 Protótipo das telas · US-06 Registrar ocorrência · US-07 Acompanhar ocorrências · US-08 Gerir ocorrências · US-10 Classificação por IA · US-11 Solicitar reserva · US-12 Aprovar reservas · US-14 Comunicados · US-21 Assistente com fonte · US-24 Plano B sem IA · US-25 Enviar regimento |
| **Should** (importantes, mas não críticas) | US-03 Recuperar senha · US-13 Cancelar reserva · US-16 Encomendas · US-17 Notificações · US-18 Passagem de turno · US-19 Atividades · US-20 Andamento · US-22 Resumo do dia verificado |
| **Could** (desejáveis) | US-09 Cancelar ocorrência · US-15 Rascunho de comunicado · US-23 Busca explicada · US-26 Pagar o condomínio · US-27 Gerar cobranças |
| **Won't** (fora do escopo inicial) | US-28 App mobile nativo · US-29 Câmeras e portaria remota · US-30 E-mail e WhatsApp |

### Lista final do Product Backlog (em ordem de prioridade)

| # | ID | User Story | MoSCoW | Situação |
|---|---|---|---|---|
| 1 | US-05 | Protótipo das telas | Must | Feito (Sprint 2) |
| 2 | US-01 | Login do usuário | Must | Implementado |
| 3 | US-02 | Cadastro de morador | Must | Implementado |
| 4 | US-04 | Contas de funcionários | Must | Implementado |
| 5 | US-06 | Registrar ocorrência | Must | Implementado |
| 6 | US-10 | Classificação automática por IA | Must | Implementado |
| 7 | US-24 | Plano B sem IA | Must | Implementado |
| 8 | US-08 | Gerir ocorrências | Must | Implementado |
| 9 | US-07 | Acompanhar ocorrências | Must | Implementado |
| 10 | US-11 | Solicitar reserva | Must | Implementado |
| 11 | US-12 | Aprovar reservas | Must | Implementado |
| 12 | US-14 | Comunicados | Must | Implementado |
| 13 | US-25 | Enviar regimento | Must | Implementado |
| 14 | US-21 | Assistente com fonte citada | Must | Implementado |
| 15 | US-22 | Resumo do dia verificado | Should | Implementado |
| 16 | US-16 | Encomendas | Should | Implementado |
| 17 | US-17 | Notificações | Should | Implementado |
| 18 | US-19 | Atividades da equipe | Should | Implementado |
| 19 | US-20 | Andamento da atividade | Should | Implementado |
| 20 | US-18 | Passagem de turno | Should | Implementado |
| 21 | US-03 | Recuperar senha | Should | Implementado |
| 22 | US-13 | Cancelar reserva | Should | Implementado |
| 23 | US-23 | Busca explicada | Could | Implementado |
| 24 | US-15 | Rascunho de comunicado | Could | Implementado |
| 25 | US-09 | Cancelar ocorrência | Could | Implementado |
| 26 | US-27 | Gerar cobranças | Could | Próximo passo |
| 27 | US-26 | Pagar o condomínio | Could | Próximo passo |
| — | US-28 · US-29 · US-30 | App nativo, câmeras, e-mail/WhatsApp | Won't | Fora da primeira versão |

---

## 6. Análise de Riscos e Desafios

| # | Risco | Tipo | Impacto | Mitigação |
|---|---|---|---|---|
| R1 | A IA classificar uma ocorrência com a urgência errada (ex.: um vazamento grave marcado como baixa) ou inventar uma regra que não está no regimento. | Técnico / ético | **Alto** | A IA só sugere: o síndico vê e corrige categoria e urgência. O assistente responde só com trechos do regimento, cita o artigo e diz "não encontrei" quando não há base. Tudo que a IA devolve é validado (Zod) antes de ser salvo. |
| R2 | A API de IA (Gemini) ficar fora do ar ou estourar a cota gratuita. | Técnico | **Médio** | IA local (Ollama) como reserva. Sem nenhuma IA, a ocorrência é salva sem classificação e o sistema segue funcionando (US-24). |
| R3 | Vazamento de dados pessoais dos moradores (nome, apartamento, e-mail) ou envio de dados desnecessários para a IA. | Legal (LGPD) / dados | **Alto** | Senhas com hash, login com token JWT com validade, acesso por perfil, limite de tentativas de login. Para a IA vai só o texto necessário para a tarefa. Dados de teste fictícios no desenvolvimento. |
| R4 | Moradores não aderirem e continuarem usando o grupo de WhatsApp. | Negócio | **Médio** | Cadastro em menos de um minuto, telas simples para o morador, avisos de encomenda e respostas só pelo portal, divulgação pelo síndico em assembleia. |
| R5 | Pagamento online (área financeira) com fraude, cobrança duplicada ou falha na integração com o meio de pagamento. | Técnico / legal | **Alto** | Usar um gateway de pagamento certificado, primeiro em modo de testes (sandbox); não guardar dados de cartão; conciliar pagamentos pelo retorno do gateway; liberar só depois de testes com o síndico. |

---

## 7. Modelagem do Banco de Dados

Diagrama relacional de todo o sistema (PostgreSQL). As tabelas **COBRANCA** e **PAGAMENTO** são da área financeira (US-26 e US-27), prevista para a próxima etapa; as demais já existem no banco.

![Modelo relacional](modelo-relacional.png)

<details>
<summary>Versão em texto (Mermaid)</summary>

```mermaid
erDiagram
  USUARIO {
    int id PK
    string nome
    string email UK
    string senhaHash
    string perfil "morador | funcionario | sindico"
    string apartamento "só morador"
    boolean ativo
    datetime senhaSolicitadaEm
    datetime criadoEm
  }
  OCORRENCIA {
    int id PK
    string texto
    string autorPerfil
    int autorId FK
    int responsavelId FK
    string categoria "sugerida pela IA"
    string urgencia "baixa | media | alta"
    string resumo
    string status "aberta ... resolvida | cancelada"
    boolean classificada
    datetime resolvidaEm
    datetime criadaEm
    datetime atualizadaEm
  }
  COMENTARIO_OCORRENCIA {
    int id PK
    int ocorrenciaId FK
    int autorId FK
    string texto
    datetime criadoEm
  }
  AREA_COMUM {
    int id PK
    string nome UK
    int abre "minutos desde 0h"
    int fecha
    int duracaoMaxMin
  }
  RESERVA {
    int id PK
    int areaId FK
    int usuarioId FK
    string apartamento
    datetime inicio
    datetime fim
    string status "pendente | aprovada | recusada | cancelada"
    string motivoRecusa
    datetime criadaEm
  }
  COMUNICADO {
    int id PK
    string titulo
    string texto
    string categoria "urgente | convocacao | aviso"
    int autorId FK
    datetime criadoEm
  }
  TAREFA {
    int id PK
    string titulo
    string descricao
    string prioridade "baixa | normal | alta"
    string status "pendente | em_andamento | concluida"
    datetime prazo
    string observacao
    int funcionarioId FK
    int criadaPorId FK
    datetime concluidaEm
  }
  ENCOMENDA {
    int id PK
    string apartamento
    string apartamentoChave
    string descricao
    string status "aguardando | retirada"
    int registradaPorId FK
    datetime recebidaEm
    datetime retiradaEm
  }
  DOCUMENTO_REGIMENTO {
    int id PK
    string nome
    string modeloEmbedding
    datetime criadoEm
  }
  TRECHO_REGIMENTO {
    int id PK
    int documentoId FK
    int ordem
    string artigo "ex.: Art. 18"
    string texto
    bytes embedding "vetor para a busca da IA"
  }
  COBRANCA {
    int id PK "prevista"
    string apartamento
    string competencia "mês/ano"
    decimal valor
    date vencimento
    string status "aberta | paga | vencida"
    int criadaPorId FK
  }
  PAGAMENTO {
    int id PK "previsto"
    int cobrancaId FK
    int usuarioId FK
    string metodo "pix | boleto"
    decimal valor
    string idTransacaoGateway
    string status "pendente | confirmado | falhou"
    datetime pagoEm
  }

  USUARIO ||--o{ OCORRENCIA : "registra"
  USUARIO |o--o{ OCORRENCIA : "é responsável"
  OCORRENCIA ||--o{ COMENTARIO_OCORRENCIA : "tem"
  USUARIO ||--o{ COMENTARIO_OCORRENCIA : "escreve"
  AREA_COMUM ||--o{ RESERVA : "recebe"
  USUARIO ||--o{ RESERVA : "solicita"
  USUARIO ||--o{ COMUNICADO : "publica"
  USUARIO ||--o{ TAREFA : "executa"
  USUARIO ||--o{ TAREFA : "cria"
  USUARIO ||--o{ ENCOMENDA : "registra"
  DOCUMENTO_REGIMENTO ||--o{ TRECHO_REGIMENTO : "dividido em"
  USUARIO ||--o{ COBRANCA : "gera"
  COBRANCA ||--o{ PAGAMENTO : "quitada por"
  USUARIO ||--o{ PAGAMENTO : "paga"
```

</details>

**Observações do modelo**

- **Usuário** é uma tabela só, com o campo `perfil`; o apartamento só é preenchido para morador.
- **Ocorrência** tem duas ligações com Usuário: quem registrou (autor) e o funcionário responsável.
- **Encomenda** e **Cobrança** se ligam ao apartamento por texto, não a um usuário, porque um apartamento pode ter mais de um morador, ou nenhum cadastrado ainda.
- **Trecho do regimento** guarda o vetor (embedding) usado pela IA para achar os artigos mais parecidos com a pergunta.
- Os valores fixos (status, categoria, urgência, perfil) são validados na API com Zod.
