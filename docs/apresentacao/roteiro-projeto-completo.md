# Roteiro de apresentação — projeto inteiro

**Duração:** cerca de 15 minutos, 1 apresentador. Cada bloco tem o que mostrar (**Tela**) e o que dizer (**Fala**).

## Antes de gravar

1. Abra o Docker Desktop e rode, na raiz do projeto:
   ```
   docker compose up -d postgres ollama
   docker exec aps-ollama ollama pull bge-m3        # uma vez só
   docker exec aps-ollama ollama pull llama3.2:3b   # uma vez só (IA de reserva)
   ```
2. `npm run dev` em `backend` e, em outro terminal, em `frontend/projeto-aps-frontend`.
3. Confira que o `GEMINI_API_KEY` está no `backend/.env`. Se o Gemini falhar, o sistema usa o Ollama (`AI_FALLBACK=ollama`, modelo `llama3.2:3b` baixado), mais lento.
4. Confira na tela **Regimento** que o `exemplos/regimento-interno-vista-verde.pdf` está enviado (no banco de demonstração ele já está, com 52 trechos indexados).
5. Use as contas e os dados de demonstração da seção **Contas e dados de demonstração**, no fim deste roteiro.
6. Deixe abertas, nesta ordem: GitHub (milestones), o editor com os arquivos citados, o sistema em uma janela normal (síndico) e outra anônima (morador).
7. No editor, aumente o zoom (Ctrl +) para o código ficar legível no vídeo.

---

## 1. Abertura (0:00–1:00)

**Tela:** tela de login.

**Fala:** "Olá, eu sou [nome], da turma [turma]. Este é o Portal do Condomínio. O problema que ele resolve é comum: o morador manda o problema por WhatsApp, a mensagem se perde, o porteiro não sabe o que aconteceu no turno anterior e o síndico controla tudo em planilha. O sistema tem três perfis: o **morador**, que registra ocorrências, reserva áreas e paga o condomínio; o **funcionário**, que executa atividades e cuida das encomendas; e o **síndico**, que administra tudo."

## 2. Como o projeto foi conduzido (1:00–2:00)

**Tela:** GitHub → Issues → Milestones.

**Fala:** "O projeto foi feito em seis sprints, cada uma como uma milestone no GitHub: protótipos, documento de requisitos, autenticação, CRUDs relacionados, funcionalidades de negócio com o modelo relacional e, por último, IA local com a área financeira. Cada funcionalidade tem uma issue com a história de usuário e critérios de aceitação, e issues de tarefa."

**Tela:** `docs/requisitos/documento-de-requisitos.md` (backlog MoSCoW e seção 8) e `docs/prototipos`.

**Fala:** "O documento de requisitos tem a visão do produto, personas, user stories, backlog priorizado, riscos e a rastreabilidade entre as histórias e as issues. As telas foram prototipadas antes."

## 3. Arquitetura (2:00–3:00)

**Tela:** estrutura de pastas, `docker-compose.yml`, `backend/src/app.ts`.

**Fala:** "São três camadas: o front em React com Vite, uma API REST em Node com Express e TypeScript, e o banco PostgreSQL acessado pelo Prisma. O banco e a IA local sobem pelo Docker. No `app.ts` dá para ver o desenho da API: só `/auth` é público; todas as outras rotas passam pelo middleware `autenticar`. No final há um tratador de erros único, que transforma erro de validação em 400 e nunca vaza detalhe interno."

## 4. Banco de dados (3:00–4:30)

**Tela:** `docs/requisitos/modelo-relacional.png`, depois `backend/prisma/schema.prisma`.

**Fala:** "Este é o modelo relacional. O centro é a tabela `Usuario`, com o campo perfil. `Ocorrencia` se liga duas vezes a Usuario: quem registrou e quem é o responsável; e tem vários comentários. `AreaComum` tem muitas `Reserva`. `Tarefa` é atribuída a um funcionário. `Encomenda` se liga ao apartamento. `Cobranca` tem vários `Pagamento`. E o regimento é dividido em trechos, cada um com um vetor usado pela IA."

"Dois detalhes: dinheiro é guardado em **centavos**, para não ter erro de arredondamento, e há um índice único em cobrança por apartamento, mês e descrição, para nunca cobrar duas vezes."

## 5. Segurança (4:30–6:00)

**Tela:** `backend/src/auth/senha.ts` → `hashSenha` / `verificarSenha`.

**Fala:** "A senha nunca é guardada em texto. Usamos o scrypt, que já vem no Node, com um sal diferente para cada usuário, e a comparação é em tempo constante. Quando o e-mail não existe, o sistema gasta o mesmo tempo, para ninguém descobrir quais e-mails têm conta."

**Tela:** `auth/token.ts` → `assinarToken`; `auth/middleware.ts` → `autenticar` e `exigirPerfil`.

**Fala:** "O login devolve um token JWT. A cada requisição o `autenticar` valida o token e confere no banco se a conta ainda está ativa: se o síndico desativar um funcionário, ele perde o acesso na hora. O `exigirPerfil` confere a permissão **no servidor**, não só escondendo botão na tela."

**Tela:** `backend/src/schemas.ts`.

**Fala:** "Toda entrada é validada com Zod antes de chegar no banco."

## 6. Como a IA é usada (6:00–8:00)

**Tela:** `backend/src/ia/provedor.ts` → `obterProvedor`.

**Fala:** "A regra do projeto é: **a IA nunca decide o que precisa ser exato**. E ela sempre tem plano B. Aqui o provedor principal é o Gemini; se falhar por rede ou cota, o sistema tenta o Ollama, que é local."

**Tela:** `ia/servico.ts` → `classificar`.

**Fala:** "Na ocorrência, a IA sugere categoria, urgência e resumo. A resposta é validada por um schema: se vier fora do formato, é recusada, e a ocorrência é salva mesmo assim."

**Tela:** `regimento/servico.ts` → `perguntar`.

**Fala:** "O assistente do regimento faz busca semântica: transforma a pergunta em vetor, compara com os trechos do PDF e só manda os mais parecidos para o modelo. Se nada passar do limiar, responde que não encontrou. E só aceita citação de um trecho que realmente foi enviado."

**Tela:** `dashboard/servico.ts` → `numerosInventados`.

**Fala:** "No resumo do dia, os números são calculados pelo código. Se o texto da IA citar um número que não existe nos dados, o texto é descartado e entra um resumo por regra. A busca do síndico segue a mesma ideia: a IA traduz a frase em filtros, mas datas e apartamento são lidos pelo código."

## 7. IA 100% local: ocorrências parecidas (8:00–9:30)

**Tela:** `backend/src/ocorrencias/parecidas.ts` → `buscarParecidasComTexto` e `ordenarParecidas`; `regimento/vetores.ts` → `similaridade`.

**Fala:** "Na última sprint criamos uma funcionalidade que usa **somente modelo local**. Antes de registrar, o sistema verifica se o mesmo problema já foi relatado. O modelo bge-m3, rodando no Ollama na própria máquina, transforma o texto em um vetor, e comparamos por similaridade de cosseno com as ocorrências abertas dos últimos 60 dias. Nenhum texto sai para a internet. O limiar de 0,62 foi calibrado com testes: relatos do mesmo problema deram de 0,66 a 0,82, e de problemas diferentes, no máximo 0,57. Se o Ollama estiver fora do ar, o registro continua normalmente."

## 8. Regras de negócio e testes (9:30–10:30)

**Tela:** `reservas/regras.ts` → `validarReserva`; `financeiro/pix.ts` → `gerarPixCopiaECola`; terminal com `npm test` em `backend`.

**Fala:** "As regras ficam no código e são testadas. Reserva: só a partir de amanhã, até três meses à frente e sem duas na mesma área no mesmo dia. No Pix, geramos o código copia e cola no padrão do Banco Central, com o CRC16 de verificação, sem intermediário. São 66 testes automatizados, todos passando."

## 9. Demonstração (10:30–14:15)

### Morador — Ana, apartamento 302 (10:30–12:00)
1. **Início:** avisos, encomendas e comunicados. "Esta é a página do morador."
2. **Registrar ocorrência:** digite *"O portão da garagem não está fechando, fica aberto o dia todo."* e clique em **Enviar ocorrência**. Aparece o aviso de chamado parecido. "A IA local reconheceu o mesmo problema, escrito de outro jeito." Clique em **É o mesmo problema, não registrar**.
3. **Reservas:** escolha o espaço e um dia livre e clique em **Pedir reserva**.
4. **Pagamentos:** clique em **Pagar com Pix**, mostre o código e clique em **Já paguei**. (Sem chave configurada, a tela avisa que é demonstração.)
5. **Assistente:** faça uma pergunta de `exemplos/perguntas-de-teste.md`, clique em **Perguntar** e mostre o artigo citado.

### Síndico (12:00–13:30)
1. **Dashboard:** "Números reais e o resumo do dia."
2. **Busca na barra do topo:** *"vazamentos abertos este mês"*.
3. **Ocorrências:** quadro por status; arraste um cartão; abra um chamado, mostre **Possíveis duplicadas**, delegue e escreva na conversa.
4. **Reservas:** **Aprovar** a reserva que a Ana pediu.
5. **Financeiro:** totais do mês, **Confirmar recebimento** do pagamento informado e a geração de cobranças do mês.
6. **Comunicados** (rascunho com IA) e **Usuários** (criar e desativar funcionário), bem rápido.

### Funcionário — Carlos, portaria (13:30–14:15)
1. **Minhas atividades:** **Iniciar** e **Confirmar conclusão**.
2. **Encomendas:** registrar uma para o `302` e **Marcar como retirada**.
3. **Passagem de turno:** **Gerar resumo**.

## 10. Encerramento (14:15–15:00)

**Fala:** "Resumindo: um sistema completo para três perfis, com front, API, banco relacional, autenticação, regras testadas e IA com plano B, incluindo uma parte que roda só localmente. Como próximos passos: envio de avisos por e-mail e conciliação automática do Pix. Obrigado!"

---

## Contas e dados de demonstração

Todas as contas de demonstração usam a senha `demo12345`. O síndico usa o e-mail e a senha do `backend/.env` (no ambiente local: `sindico@condominio.local` / `sindico123`).

| Pessoa | E-mail e perfil |
|---|---|
| Ana Souza | `ana.302@demo.local`, moradora do apartamento 302 |
| Clara Mendes | `clara.501@demo.local`, moradora do apartamento 501 |
| Bruno Lima | `bruno.101@demo.local`, morador do apartamento 101 |
| Carlos Pereira | `carlos.portaria@demo.local`, funcionário da portaria |
| Marcos Oliveira | `marcos.manutencao@demo.local`, funcionário da manutenção |

| O que já está cadastrado | Situação |
|---|---|
| Ocorrências (8) | Todas classificadas pela IA. Status variados (aberta, em análise, em execução, resolvida); algumas delegadas ao Carlos ou ao Marcos, com conversa entre síndico, morador e funcionário. |
| Comunicados (3) | Falta de água (urgente), assembleia geral (convocação) e horário das festas de fim de ano (aviso). |
| Atividades (5) | Do Carlos: conferir câmeras da garagem, atualizar lista de prestadores (pendentes) e afixar aviso da assembleia (concluída). Do Marcos: trocar o registro do 402 (em andamento) e revisar a iluminação (pendente). |
| Encomendas (5) | Para os apartamentos 302, 501 e 101; duas já retiradas. |
| Reservas (4) | Ana (salão, 24/12) e Clara (churrasqueira, 19/12) aprovadas; Bruno (salão, 31/12) e Clara (quadra, 09/01) pendentes. |
| Financeiro | Novembro pago pelos três apartamentos. Dezembro: Clara informou o Pix e aguarda conferência; Ana e Bruno em aberto; Bruno tem ainda uma multa avulsa por barulho. |
| Regimento | PDF de exemplo enviado e indexado (52 trechos). |

Preparado para a demonstração:

1. Já existe a ocorrência da Clara sobre o portão da garagem travado aberto. Quando a Ana digitar *"O portão da garagem não está fechando, fica aberto o dia todo."*, o aviso de chamado parecido aparece (similaridade de 0,77; o mínimo é 0,62).
2. A taxa de dezembro da Ana está em aberto, para ela pagar com Pix ao vivo.
3. O pagamento de dezembro da Clara está esperando conferência, para o síndico clicar em **Confirmar recebimento**.
4. Há reservas pendentes para o síndico aprovar ou recusar.

## Onde a IA entra no uso do site

A IA complementa o trabalho das pessoas, mas não decide nada que precise ser exato: números, datas, valores e regras de reserva são sempre calculados pelo código. Reservas, encomendas, atividades, usuários e financeiro funcionam sem IA.

| Onde (perfil) | O que a IA faz | Se a IA falhar |
|---|---|---|
| Registrar ocorrência (morador e funcionário) | Sugere categoria, urgência e um resumo curto. A resposta é validada antes de ser gravada. | A ocorrência é salva sem classificação, e o síndico classifica à mão. |
| Ocorrências parecidas (morador, funcionário e síndico) | Antes de registrar, compara o texto com as ocorrências abertas dos últimos 60 dias e avisa se o problema já foi relatado. Para o síndico, mostra as possíveis duplicadas de cada chamado. Usa só o modelo local bge-m3, no Ollama. | O registro continua normalmente, só sem o aviso. |
| Assistente do regimento (todos) | Responde dúvidas com base no regimento, citando o artigo. Só usa os trechos mais parecidos com a pergunta e só aceita citação de trecho que foi enviado. | Se nada no regimento cobrir a pergunta, responde que não encontrou, em vez de inventar. |
| Dashboard: resumo do dia (síndico) | Escreve um texto curto em cima dos números que o código calculou. | Se o texto citar um número que não existe nos dados, ele é descartado e entra um resumo montado por regra. |
| Comunicados: rascunho (síndico) | Escreve o rascunho do aviso a partir de uma instrução curta. O síndico revisa antes de publicar. | Avisa que não conseguiu gerar; o síndico escreve o comunicado à mão. |
| Busca na barra do topo (síndico) | Traduz frases como "vazamentos abertos este mês" em filtros (tipo, categoria, urgência, status). Datas e apartamento são lidos pelo código. | Vale um dicionário de palavras (ex.: "vazamento", "aberta") montado no código. |
| Passagem de turno (funcionário e síndico) | Resume as ocorrências do período para quem assume o próximo turno. | Mostra o aviso para tentar de novo. |

Provedores: o Gemini é o principal. Se ele falhar por rede ou cota, o sistema tenta o Ollama local (`llama3.2:3b`). As ocorrências parecidas usam sempre o Ollama (`bge-m3`), sem serviço online.

---

## Se precisar cortar
Encurte o bloco 2 e os itens 6 (Síndico) e 3 (Funcionário) da demonstração. Não corte os blocos de código: banco, segurança e IA.

## Perguntas que o professor pode fazer

| Pergunta | Resposta curta |
|---|---|
| Por que PostgreSQL e Prisma? | Os dados são relacionados (usuário, ocorrência, reserva, cobrança). O Prisma dá tipos no código e controla as migrações. |
| O que acontece se a IA cair? | Gemini → Ollama → sem IA. A ocorrência é salva sem classificação e o resto funciona. |
| Qual é a diferença entre os dois usos do Ollama? | Como reserva, ele substitui o Gemini. Nas ocorrências parecidas, ele é o único usado: nunca há serviço online. |
| O que é um embedding? | Uma lista de números que representa o significado do texto. Textos com sentido parecido ficam com vetores próximos. |
| Como o Pix é confirmado? | O morador informa e o síndico confere no extrato. Não há integração com banco. |
| Como impedir que um morador veja a cobrança de outro? | A API filtra pelo apartamento do usuário logado; pedir a cobrança de outro devolve 404. |
| Como a senha é recuperada? | O síndico gera um link que vale 2 horas e só funciona uma vez. |
