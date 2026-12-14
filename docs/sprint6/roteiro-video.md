# Roteiro do vídeo — Sprint 6: IA local e área financeira

Duração prevista: cerca de 7 minutos (a entrega pede de 4 a 10). Milestone: [Sprint 6](https://github.com/yanmartinss/projeto-aps/milestone/6) · Features [#42](https://github.com/yanmartinss/projeto-aps/issues/42) e [#43](https://github.com/yanmartinss/projeto-aps/issues/43) · Tasks #44 a #50.

**Antes de gravar:** siga a lista "Antes de gravar" do [roteiro do projeto completo](../apresentacao/roteiro-projeto-completo.md). Para esta sprint o essencial é o Ollama ligado com o `bge-m3`.

---

## 1. Abertura (0:00–0:30)
**Fala:** "Olá, eu sou [nome], da turma [turma]. Na Sprint 6 o objetivo era implementar uma funcionalidade de IA com modelo local, sem serviços online, e uma funcionalidade de negócio nova. Fizemos a detecção de ocorrências parecidas e a área financeira com pagamento por Pix."

## 2. GitHub (0:30–1:15)
**Tela:** milestone 6, issues #42 e #43, lista de tasks.
**Fala:** "A sprint tem duas issues de feature, com história de usuário e critérios de aceitação, e sete tasks de desenvolvimento, todas concluídas."

## 3. IA local em uso (1:15–2:45)
- **Morador:** **Registrar ocorrência** → *"O portão da garagem não está fechando, fica aberto o dia todo."* → **Enviar ocorrência**. Mostre o aviso com a porcentagem. "O sistema percebeu que o problema já foi relatado, mesmo com outras palavras."
- **Síndico:** **Ocorrências** → abra um chamado e mostre **Possíveis duplicadas**.

## 4. Código da IA local (2:45–4:00)
**Tela:** `backend/src/ocorrencias/parecidas.ts`.
**Fala:** "O `criarOllamaEmbedder` é o único modelo usado aqui, então nada vai para a internet. O `indexarOcorrencia` gera o vetor depois do registro. O `candidatas` pega as ocorrências abertas dos últimos 60 dias. O `ordenarParecidas` calcula a similaridade de cosseno e fica com as três mais parecidas acima de 0,62. Se o Ollama estiver fora, a rota devolve 503 e a tela registra normalmente."

## 5. Área financeira em uso (4:00–5:30)
- **Síndico:** **Financeiro** → mostre os totais e gere uma cobrança avulsa (um apartamento, "Rateio", valor e vencimento). Edite o valor.
- **Morador:** **Pagamentos** → **Pagar com Pix** → **Copiar código** → **Já paguei**.
- **Síndico:** **Confirmar recebimento**. Mostre a cobrança como **Paga**.

## 6. Código do financeiro (5:30–6:40)
**Tela:** `schema.prisma` (`Cobranca`, `Pagamento`), `financeiro/pix.ts`, `financeiro/regras.ts`, `routes/financeiro.ts`.
**Fala:** "Cobrança tem vários pagamentos, com valores em centavos. O `gerarPixCopiaECola` monta o código no padrão do Banco Central e calcula o CRC16. A situação 'vencida' é calculada na hora pela data. Na API, o morador só enxerga as cobranças do próprio apartamento. Essas regras têm testes."

## 7. Fechamento (6:40–7:00)
**Fala:** "Com isso entregamos a IA local e a área financeira, com o documento de requisitos atualizado. Obrigado!"
