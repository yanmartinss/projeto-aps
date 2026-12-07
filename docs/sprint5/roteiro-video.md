# Roteiro do vídeo — Sprint 5: Modelagem relacional + funcionalidades de negócio

Duração prevista: cerca de 9 minutos (a entrega pede de 5 a 10). O vídeo precisa explicar **o modelo de dados, o código da implementação e as funcionalidades implementadas**.

Milestone: [Sprint 5](https://github.com/yanmartinss/projeto-aps/milestone/5) · Features [#34 Gestão de ocorrências](https://github.com/yanmartinss/projeto-aps/issues/34), [#35 Reservas de áreas comuns](https://github.com/yanmartinss/projeto-aps/issues/35) e [#36 Encomendas da portaria](https://github.com/yanmartinss/projeto-aps/issues/36) · Tasks #37 a #41.

## Antes de gravar

- Suba o banco com `docker compose up -d` e rode `npm run dev` na pasta `backend` e na pasta `frontend/projeto-aps-frontend`.
- Deixe abertas as abas: a milestone 5 no GitHub, `docs/requisitos/modelo-relacional.png`, e no editor `backend/prisma/schema.prisma`, `backend/src/routes/ocorrencias.ts`, `backend/src/reservas/regras.ts` e `backend/src/routes/encomendas.ts`.
- Logins de demonstração (senha `demo12345`): morador `ana.302@demo.local`, portaria `carlos.portaria@demo.local`, e a sua conta de síndico. Use uma janela anônima para ter dois perfis abertos ao mesmo tempo.
- Faça uma passada sem gravar para escolher um dia livre de reserva e não criar dados repetidos na frente da câmera.

---

## 1. Abertura (0:00–0:30)

- **Tela:** sistema na tela inicial.
- **Fala:** "Olá, somos [integrantes], da turma [turma]. Nesta Sprint 5 fizemos a modelagem relacional de todo o projeto e o front e o back de três funcionalidades de negócio que usam os CRUDs e o banco: gestão de ocorrências, reservas de áreas comuns e encomendas da portaria."

## 2. Planejamento no GitHub (0:30–1:30)

- **Tela:** milestone "Sprint 5 — Funcionalidades de negócio + modelagem relacional".
- **Fala:** "Criamos a sprint no GitHub com o Sprint Goal na descrição. Cada funcionalidade tem uma issue de feature com a história de usuário."
- Abra a **#34** e leia: "Como morador, quero registrar um problema do condomínio e acompanhar o andamento conversando com o síndico, para saber o que está sendo feito."
- Passe rápido pela **#35** (reservas) e pela **#36** (encomendas), mostrando os critérios de aceitação.
- **Fala:** "As atividades de desenvolvimento estão nas tasks #37 a #41: modelagem, API e telas de cada funcionalidade."
- Mostre o [documento de requisitos](../requisitos/documento-de-requisitos.md), seção 8: "E atualizamos o documento de requisitos com o link de cada issue."

## 3. Modelo de dados (1:30–3:00)

- **Tela:** `modelo-relacional.png`, depois `schema.prisma`.
- **Fala:** "Este é o modelo relacional do projeto inteiro, em PostgreSQL com o Prisma. Toda entidade tem pelo menos três campos e se relaciona com outra."
- **Usuário:** "Uma tabela só para os três perfis — morador, funcionário e síndico —, com o campo `perfil`."
- **Ocorrência:** "Tem duas chaves estrangeiras para Usuário: o autor, quem registrou, e o responsável, o funcionário que recebeu a tarefa. E tem um para muitos com **ComentarioOcorrencia**, que é a conversa do chamado."
- **AreaComum e Reserva:** "Uma área comum tem muitas reservas, e cada reserva pertence a um usuário. A reserva guarda início, fim e status."
- **Encomenda:** "Ligada ao Usuário que registrou na portaria, e ao apartamento do morador."
- **Fala:** "Os valores fixos, como status, categoria e urgência, são validados na API com o Zod antes de chegar no banco."

## 4. Código da implementação (3:00–5:00)

- **Tela:** estrutura de pastas e depois cada arquivo.
- **Fala:** "O front é React com Vite e conversa com uma API em Node com Express. A API usa o Prisma para acessar o PostgreSQL, e cada rota confere o perfil de quem está logado pelo token JWT."
- **`routes/ocorrencias.ts`:** mostre o `POST /` ("cria a ocorrência e pede para a IA sugerir categoria, urgência e resumo; se a IA falhar, salva sem classificação"), o `PATCH /:id` ("o síndico muda status e delega para um funcionário") e o `POST /:id/comentarios` ("a conversa").
- **`reservas/regras.ts`:** mostre o `validarReserva`: "Aqui ficam as regras de negócio: só a partir de amanhã, até três meses à frente, dentro do horário da área e sem duas reservas ativas da mesma área no mesmo dia." Mostre o `regras.test.ts`: "e essas regras têm testes automatizados."
- **`routes/encomendas.ts`:** mostre o `POST /`, o `PATCH /:id/retirar` e o `DELETE /:id`. "O apartamento é normalizado — `304 B` e `304b` viram a mesma chave — para o aviso chegar ao morador certo."

## 5. Funcionalidade 1 — Gestão de ocorrências (5:00–6:30)

- **Morador (Ana):** em **Registrar ocorrência**, escreva um problema e envie. "A IA já sugere categoria e urgência." Mostre em **Minhas ocorrências**.
- **Síndico:** abra **Ocorrências**. "O quadro mostra os chamados por status." Abra o chamado da Ana, mude o status para **Em análise**, delegue para um funcionário e escreva uma mensagem na conversa.
- **Morador:** atualize **Minhas ocorrências** e mostre o novo status e a resposta do síndico.

## 6. Funcionalidade 2 — Reservas de áreas comuns (6:30–7:45)

- **Morador:** em **Reservas**, escolha um espaço (Salão de festas, Churrasqueira ou Quadra) e uma data, e clique em **Pedir reserva**. "O sistema já diz na hora se o dia está livre."
- Tente a mesma área em um dia já ocupado, ou para hoje, e mostre a mensagem de erro. "Essas são as regras que mostramos no código."
- **Síndico:** em **Reservas**, mostre o calendário e clique em **Aprovar** (ou **Recusar** com motivo).
- **Morador:** mostre a reserva aprovada.

## 7. Funcionalidade 3 — Encomendas da portaria (7:45–8:45)

- **Portaria (Carlos):** em **Encomendas**, use **Registrar encomenda que chegou** com o apartamento escrito como `302` e o que chegou.
- **Morador (Ana):** mostre o aviso no sino e no Início, e a lista **Aguardando retirada**.
- **Portaria:** clique em **Marcar como retirada**. Mostre que ela passa para **Retiradas** com a data.

## 8. Fechamento (8:45–9:15)

- **Tela:** issues #34 a #41 fechadas no GitHub.
- **Fala:** "Com isso entregamos a modelagem relacional de todo o projeto e três funcionalidades de negócio completas, front e back, usando o banco e os CRUDs das sprints anteriores. Obrigado!"

---

**Se passar de 10 minutos:** encurte a parte 2 (só a #34 lida em voz alta) e a parte 7. Não corte a parte 3 (modelo de dados) nem a parte 4 (código): elas são exigidas na entrega.
