# Roteiro do vídeo — Sprint 5: CRUDs relacionados (Funcionários × Atividades)

Duração prevista: cerca de 5 minutos. Milestone: [Sprint 5](https://github.com/yanmartinss/projeto-aps/milestone/4) · Features [#28](https://github.com/yanmartinss/projeto-aps/issues/28) e [#29](https://github.com/yanmartinss/projeto-aps/issues/29) · Tasks #30 a #33.

## Antes de gravar

- Suba o banco com `docker compose up -d` e rode `npm run dev` na pasta `backend` e na pasta `frontend/projeto-aps-frontend`.
- Deixe abertas três abas: a milestone 4 no GitHub, o `backend/prisma/schema.prisma` no editor e o sistema logado como síndico.
- Tenha à mão o login de funcionário `carlos.portaria@demo.local` (senha `demo12345`) para a parte 6.
- Faça uma passada sem gravar, para os dados ficarem limpos e não criar duplicatas na frente da câmera.

---

## 1. Abertura (0:00–0:20)

- **Tela:** sistema na tela inicial.
- **Fala:** "Olá, somos [integrantes], da turma [turma]. Nesta Sprint 5 fizemos o front e o back de dois CRUDs relacionados num banco relacional: os funcionários e as atividades da equipe. Cada atividade pertence a um funcionário."

## 2. Planejamento no GitHub (0:20–1:00)

- **Tela:** milestone "Sprint 5 — CRUDs relacionados" (prazo 05/10/2026), depois as issues abertas uma a uma.
- **Fala:** "Criamos a sprint como milestone, com o Sprint Goal na descrição. São duas issues de feature com história de usuário."
- Abra a **#28** e leia a história: "Como síndico, quero cadastrar, listar, alterar e desativar as contas dos funcionários, para controlar quem acessa o sistema."
- Abra a **#29**: "Como síndico, quero criar, editar e excluir atividades com prioridade e prazo, atribuídas a um funcionário…"
- **Fala:** "Os critérios de aceitação cobrem o Create, Read, Update e Delete. As tarefas técnicas estão nas issues #30 a #33: modelo do banco, API de funcionários, API de atividades e telas."
- Mostre o [documento de requisitos](../requisitos/documento-de-requisitos.md), seção 8: "E atualizamos o documento de requisitos com o link de cada issue."

## 3. Banco relacional (1:00–1:40)

- **Tela:** `backend/prisma/schema.prisma`, nos models `Usuario` e `Tarefa`. Opcional: a imagem `docs/requisitos/modelo-relacional.png`.
- **Fala:** "Usamos PostgreSQL com Prisma. O funcionário é um `Usuario` com perfil `funcionario`. A `Tarefa` tem duas chaves estrangeiras para `Usuario`: `funcionarioId`, quem executa, e `criadaPorId`, o síndico que criou. É um relacionamento um-para-muitos: um funcionário tem várias atividades."

## 4. CRUD 1: Funcionários (1:40–2:40)

- **Tela:** menu Administração → **Usuários**.
- **Read:** "Aqui o síndico vê todos os usuários, com perfil, situação e data de criação."
- **Create:** preencha "Nova conta de funcionário" (nome, e-mail e senha provisória) e clique em **Criar conta**. "A conta já aparece na lista."
- **Update:** troque a senha provisória e mostre que a lista atualiza.
- **Delete:** clique em **Desativar**. "A exclusão é lógica: desativar em vez de apagar, para não perder o histórico de atividades e ocorrências ligado a esse funcionário." Depois clique em **Reativar**.
- **Fala:** "Só o síndico acessa essa tela, e o backend bloqueia qualquer outro perfil."

## 5. CRUD 2: Atividades (2:40–3:50)

- **Tela:** menu **Atividades**.
- **Create:** em "Nova atividade", preencha "O que precisa ser feito?", os detalhes, a prioridade alta, um prazo e escolha o funcionário recém-criado.
- **Read:** use os filtros **Pendentes / Em andamento / Concluídas** e o filtro de funcionário. "O síndico vê todas e filtra por funcionário. É aqui que o relacionamento aparece."
- **Update:** edite a atividade, trocando o prazo ou o responsável.
- **Delete:** apague uma atividade e mostre o aviso "Atividade apagada."
- **Prova do relacionamento:** desative o funcionário na tela Usuários, volte para Atividades e mostre que ele não aparece mais para receber atividades. "Não dá para atribuir atividade a um funcionário desativado ou inexistente; o backend valida isso."

## 6. Visão do funcionário (3:50–4:30)

- **Tela:** clique em **Sair** e entre como `carlos.portaria@demo.local`. O menu mostra **Minhas atividades**.
- **Fala:** "O funcionário só vê as atividades dele." Clique em **Iniciar**, escreva uma anotação e clique em **Confirmar conclusão**.
- Volte a entrar como síndico: "O síndico vê o status atualizado e a anotação do funcionário."

## 7. Fechamento (4:30–5:00)

- **Tela:** issues #28 a #33 fechadas no GitHub.
- **Fala:** "Assim entregamos dois CRUDs completos, front e back, ligados pelo banco relacional, com as issues de feature e de tarefa no GitHub e o documento de requisitos atualizado. Obrigado!"

---

**Se precisar cortar tempo:** encurte a parte 3, que é só mostrar o código, e mantenha a prova do relacionamento na parte 5. É ela que mostra que os dois CRUDs são relacionados.
