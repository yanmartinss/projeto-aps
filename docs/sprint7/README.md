# Sprint 7 — IA local e área financeira

Milestone: [Sprint 7 — IA local + área financeira](https://github.com/yanmartinss/projeto-aps/milestone/6) · Features: [#42](https://github.com/yanmartinss/projeto-aps/issues/42) e [#43](https://github.com/yanmartinss/projeto-aps/issues/43)

## 1. Ocorrências parecidas com IA local (#42)

Antes de registrar uma ocorrência, o sistema verifica se o mesmo problema já foi relatado. O texto vira um vetor (embedding) gerado pelo modelo **bge-m3 rodando no Ollama, na própria máquina do servidor**, e é comparado por similaridade de cosseno com as ocorrências em aberto dos últimos 60 dias. **Nenhum texto é enviado para serviço online**: essa funcionalidade usa sempre o Ollama, mesmo quando o resto do sistema está configurado com o Gemini.

![Aviso de chamado parecido](05-morador-ocorrencia-parecida.png)

O síndico vê as possíveis duplicadas no painel de cada ocorrência e abre a outra com um clique:

![Possíveis duplicadas](06-sindico-possiveis-duplicadas.png)

**Como funciona**

| Etapa | Onde |
|---|---|
| Ao registrar, o vetor da ocorrência é gerado em segundo plano (não atrasa a resposta) | `backend/src/routes/ocorrencias.ts` → `indexarOcorrencia` |
| Ocorrências antigas sem vetor são indexadas na primeira busca | `backend/src/ocorrencias/parecidas.ts` → `candidatas` |
| Só vetores do mesmo modelo são comparados (`embeddingModelo`) | `Ocorrencia.embedding` / `Ocorrencia.embeddingModelo` |
| Limiar de 0,62, calibrado com os dados de teste: relatos do mesmo problema deram 0,66 a 0,82; problemas diferentes, no máximo 0,57 | `PARECIDAS_LIMIAR` no `.env` |
| Se o Ollama estiver fora do ar, o registro segue normalmente | `views/Registrar.tsx` |

Pré-requisito: `docker compose up -d ollama` e `docker exec aps-ollama ollama pull bge-m3`.

## 2. Área financeira: cobranças e pagamento por Pix (#43)

**Síndico (Financeiro):** gera a cobrança do mês para todos os apartamentos com morador (sem duplicar), lança cobranças avulsas (multa, rateio), edita valor e vencimento, exclui, dá baixa manual e confere os pagamentos informados. Os totais (previsto, recebido, em aberto, vencido) são calculados pelo sistema.

![Financeiro do síndico](01-sindico-financeiro.png)

**Morador (Pagamentos):** vê as cobranças do próprio apartamento, gera o **Pix copia e cola** com o valor já preenchido e avisa que pagou. A cobrança fica "pagamento informado" até o síndico conferir no extrato.

![Pix copia e cola](04-morador-pix.png)

**Como funciona**

| Regra | Onde |
|---|---|
| Código Pix no padrão BR Code do Banco Central (campos EMV + CRC16), gerado no servidor, sem intermediário | `backend/src/financeiro/pix.ts` |
| Valores em centavos; vencimento no fim do dia (Brasília); "vencida" calculada na hora | `backend/src/financeiro/regras.ts` |
| Uma cobrança por apartamento + mês + descrição (índice único no banco) | `schema.prisma` → `Cobranca` |
| Morador só acessa as cobranças do próprio apartamento | `backend/src/routes/financeiro.ts` |
| Avisos no sino: pagamentos para conferir (síndico), cobranças vencidas e a vencer em 7 dias (morador) | `backend/src/routes/notificacoes.ts` |
| Testes: CRC16, BR Code, centavos, vencimento, situação e resumo do mês | `backend/src/financeiro/financeiro.test.ts` |

Configuração no `backend/.env`: `FINANCEIRO_CHAVE_PIX`, `FINANCEIRO_RECEBEDOR`, `FINANCEIRO_CIDADE`. Sem chave configurada, a tela avisa que é modo de demonstração.

Outras telas: [financeiro de novembro (com vencida)](02-sindico-financeiro-novembro.png) · [pagamentos do morador](03-morador-pagamentos.png)
