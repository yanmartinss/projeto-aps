import { Router } from "express";
import { prisma } from "../db.js";
import { exigirPerfil, usuarioDaRequisicao, type UsuarioAutenticado } from "../auth/middleware.js";
import { ErroHttp } from "../erros.js";
import { normalizarApartamento } from "../reservas/regras.js";
import { dataLocalISO } from "../reservas/tempo.js";
import { configuracaoPix, gerarPixCopiaECola } from "../financeiro/pix.js";
import { competenciaBR, reaisParaCentavos, resumir, situacao, vencimentoDoDia } from "../financeiro/regras.js";
import {
  atualizarCobrancaSchema,
  baixaManualSchema,
  conferirPagamentoSchema,
  criarCobrancaSchema,
  gerarCobrancasSchema,
  idParamSchema,
  informarPagamentoSchema,
  listarCobrancasQuerySchema,
} from "../schemas.js";

export const financeiroRouter = Router();

const pessoa = { select: { id: true, nome: true, apartamento: true } } as const;
const incluir = {
  criadaPor: { select: { id: true, nome: true } },
  pagamentos: { orderBy: { criadoEm: "desc" }, include: { usuario: pessoa, conferidoPor: { select: { id: true, nome: true } } } },
} as const;

type CobrancaComPagamentos = Awaited<ReturnType<typeof buscarCobranca>>;

async function buscarCobranca(id: number) {
  const c = await prisma.cobranca.findUnique({ where: { id }, include: incluir });
  if (!c) throw new ErroHttp(404, "Cobrança não encontrada.");
  return c;
}

/** A situação (aberta, vencida, paga, cancelada) é calculada na hora: "vencida" depende do relógio. */
function comSituacao<T extends { status: string; vencimento: Date }>(c: T, agora = new Date()) {
  return { ...c, situacao: situacao(c, agora) };
}

/** O morador só enxerga as cobranças do apartamento da própria conta. */
function exigirDoMeuApartamento(eu: UsuarioAutenticado, c: { apartamentoChave: string }) {
  if (!eu.apartamento || normalizarApartamento(eu.apartamento) !== c.apartamentoChave) {
    throw new ErroHttp(404, "Cobrança não encontrada.");
  }
}

function exigirAberta(c: NonNullable<CobrancaComPagamentos>) {
  if (c.status !== "aberta") throw new ErroHttp(409, c.status === "paga" ? "Essa cobrança já foi paga." : "Essa cobrança foi cancelada.");
}

/** Apartamentos com pelo menos um morador ativo, sem repetir (o nome mostrado é o primeiro cadastrado). */
async function apartamentosComMorador(): Promise<Map<string, string>> {
  const moradores = await prisma.usuario.findMany({
    where: { perfil: "morador", ativo: true, apartamento: { not: null } },
    select: { apartamento: true },
    orderBy: { criadoEm: "asc" },
  });
  const mapa = new Map<string, string>();
  for (const m of moradores) {
    const chave = normalizarApartamento(m.apartamento!);
    if (chave && !mapa.has(chave)) mapa.set(chave, m.apartamento!.trim());
  }
  return mapa;
}

// ---------------------------------------------------------------- síndico

/** Painel do mês: cobranças, totais calculados pelo código e pagamentos esperando conferência. */
financeiroRouter.get("/cobrancas", exigirPerfil("sindico"), async (req, res) => {
  const competencia = listarCobrancasQuerySchema.parse(req.query).competencia ?? dataLocalISO(new Date()).slice(0, 7);
  const agora = new Date();
  const [itens, paraConferir] = await Promise.all([
    prisma.cobranca.findMany({ where: { competencia }, include: incluir, orderBy: [{ apartamentoChave: "asc" }, { id: "asc" }] }),
    prisma.pagamento.findMany({
      where: { status: "informado" },
      include: { usuario: pessoa, cobranca: { select: { id: true, apartamento: true, competencia: true, descricao: true, valorCentavos: true } } },
      orderBy: { criadoEm: "asc" },
    }),
  ]);
  const apartamentos = await apartamentosComMorador();
  res.json({
    competencia,
    itens: itens.map((c) => comSituacao(c, agora)),
    resumo: resumir(itens, agora),
    paraConferir,
    apartamentosComMorador: apartamentos.size,
  });
});

/** Gera a cobrança do mês para cada apartamento com morador. As que já existem são mantidas. */
financeiroRouter.post("/cobrancas/gerar", exigirPerfil("sindico"), async (req, res) => {
  const d = gerarCobrancasSchema.parse(req.body);
  const eu = usuarioDaRequisicao(req);
  const apartamentos = await apartamentosComMorador();
  if (apartamentos.size === 0) throw new ErroHttp(422, "Ainda não há moradores cadastrados para cobrar.");

  const r = await prisma.cobranca.createMany({
    data: [...apartamentos].map(([chave, apartamento]) => ({
      apartamento,
      apartamentoChave: chave,
      competencia: d.competencia,
      descricao: d.descricao,
      valorCentavos: reaisParaCentavos(d.valor),
      vencimento: vencimentoDoDia(d.vencimento),
      criadaPorId: eu.id,
    })),
    skipDuplicates: true, // a mesma cobrança (apartamento + mês + descrição) não é gerada duas vezes
  });
  res.status(201).json({ criadas: r.count, jaExistiam: apartamentos.size - r.count, competencia: d.competencia });
});

/** Cobrança avulsa para um apartamento (multa, rateio de obra...). */
financeiroRouter.post("/cobrancas", exigirPerfil("sindico"), async (req, res) => {
  const d = criarCobrancaSchema.parse(req.body);
  const eu = usuarioDaRequisicao(req);
  const chave = normalizarApartamento(d.apartamento);
  if (!chave) throw new ErroHttp(422, "Apartamento inválido.");
  const existe = await prisma.cobranca.findUnique({
    where: { apartamentoChave_competencia_descricao: { apartamentoChave: chave, competencia: d.competencia, descricao: d.descricao } },
  });
  if (existe) throw new ErroHttp(409, `O apartamento ${d.apartamento} já tem "${d.descricao}" em ${competenciaBR(d.competencia)}.`);
  const c = await prisma.cobranca.create({
    data: {
      apartamento: d.apartamento,
      apartamentoChave: chave,
      competencia: d.competencia,
      descricao: d.descricao,
      valorCentavos: reaisParaCentavos(d.valor),
      vencimento: vencimentoDoDia(d.vencimento),
      criadaPorId: eu.id,
    },
    include: incluir,
  });
  res.status(201).json(comSituacao(c));
});

/** Corrige descrição, valor ou vencimento, só enquanto a cobrança está aberta e sem pagamento esperando conferência. */
financeiroRouter.patch("/cobrancas/:id", exigirPerfil("sindico"), async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const d = atualizarCobrancaSchema.parse(req.body);
  const c = await buscarCobranca(id);
  exigirAberta(c);
  if (c.pagamentos.some((p) => p.status === "informado")) {
    throw new ErroHttp(409, "O morador já informou o pagamento desta cobrança. Confira o pagamento antes de alterar.");
  }
  const atualizada = await prisma.cobranca.update({
    where: { id },
    data: {
      ...(d.descricao ? { descricao: d.descricao } : {}),
      ...(d.valor !== undefined ? { valorCentavos: reaisParaCentavos(d.valor) } : {}),
      ...(d.vencimento ? { vencimento: vencimentoDoDia(d.vencimento) } : {}),
    },
    include: incluir,
  });
  res.json(comSituacao(atualizada));
});

/** Exclui a cobrança lançada por engano. Se já houve pagamento informado, ela é cancelada e fica no histórico. */
financeiroRouter.delete("/cobrancas/:id", exigirPerfil("sindico"), async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const c = await buscarCobranca(id);
  if (c.status === "paga") throw new ErroHttp(409, "Cobrança paga não pode ser excluída.");
  if (c.pagamentos.length === 0) {
    await prisma.cobranca.delete({ where: { id } });
    return res.status(204).end();
  }
  await prisma.$transaction([
    prisma.pagamento.updateMany({ where: { cobrancaId: id, status: "informado" }, data: { status: "recusado", motivoRecusa: "Cobrança cancelada pelo síndico." } }),
    prisma.cobranca.update({ where: { id }, data: { status: "cancelada" } }),
  ]);
  res.status(204).end();
});

/** Baixa manual: o síndico recebeu em dinheiro, transferência ou Pix conferido no extrato. */
financeiroRouter.post("/cobrancas/:id/baixa", exigirPerfil("sindico"), async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const d = baixaManualSchema.parse(req.body);
  const eu = usuarioDaRequisicao(req);
  const c = await buscarCobranca(id);
  exigirAberta(c);
  const agora = new Date();
  await prisma.$transaction([
    prisma.pagamento.updateMany({ where: { cobrancaId: id, status: "informado" }, data: { status: "recusado", motivoRecusa: "Baixa dada manualmente pelo síndico." } }),
    prisma.pagamento.create({
      data: {
        cobrancaId: id,
        usuarioId: eu.id,
        metodo: d.metodo,
        valorCentavos: c.valorCentavos,
        identificacao: d.identificacao || null,
        status: "confirmado",
        conferidoPorId: eu.id,
        conferidoEm: agora,
      },
    }),
    prisma.cobranca.update({ where: { id }, data: { status: "paga", pagaEm: agora } }),
  ]);
  res.json(comSituacao(await buscarCobranca(id)));
});

/** Confere o pagamento que o morador informou: confirmar quita a cobrança; recusar devolve para "aberta". */
financeiroRouter.post("/pagamentos/:id/conferir", exigirPerfil("sindico"), async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const d = conferirPagamentoSchema.parse(req.body);
  const eu = usuarioDaRequisicao(req);
  const p = await prisma.pagamento.findUnique({ where: { id }, include: { cobranca: true } });
  if (!p) throw new ErroHttp(404, "Pagamento não encontrado.");
  if (p.status !== "informado") throw new ErroHttp(409, "Esse pagamento já foi conferido.");
  const agora = new Date();
  if (d.acao === "confirmar") {
    if (p.cobranca.status !== "aberta") throw new ErroHttp(409, "A cobrança não está mais aberta.");
    await prisma.$transaction([
      prisma.pagamento.update({ where: { id }, data: { status: "confirmado", conferidoPorId: eu.id, conferidoEm: agora } }),
      prisma.cobranca.update({ where: { id: p.cobrancaId }, data: { status: "paga", pagaEm: agora } }),
    ]);
  } else {
    await prisma.pagamento.update({
      where: { id },
      data: { status: "recusado", motivoRecusa: d.motivo, conferidoPorId: eu.id, conferidoEm: agora },
    });
  }
  res.json(comSituacao(await buscarCobranca(p.cobrancaId)));
});

// ---------------------------------------------------------------- morador

/** As cobranças do apartamento do morador, das mais recentes para as mais antigas. */
financeiroRouter.get("/minhas", exigirPerfil("morador"), async (req, res) => {
  const eu = usuarioDaRequisicao(req);
  if (!eu.apartamento) return res.json({ itens: [], pix: null });
  const itens = await prisma.cobranca.findMany({
    where: { apartamentoChave: normalizarApartamento(eu.apartamento), status: { not: "cancelada" } },
    include: incluir,
    orderBy: [{ competencia: "desc" }, { vencimento: "asc" }],
  });
  const { recebedor, demonstracao } = configuracaoPix();
  const agora = new Date();
  res.json({ itens: itens.map((c) => comSituacao(c, agora)), pix: { recebedor, demonstracao } });
});

/** Código Pix "copia e cola" com o valor da cobrança, gerado no servidor (sem serviço externo). */
financeiroRouter.get("/cobrancas/:id/pix", exigirPerfil("morador"), async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const eu = usuarioDaRequisicao(req);
  const c = await buscarCobranca(id);
  exigirDoMeuApartamento(eu, c);
  exigirAberta(c);
  const cfg = configuracaoPix();
  res.json({
    copiaECola: gerarPixCopiaECola({
      chave: cfg.chave,
      recebedor: cfg.recebedor,
      cidade: cfg.cidade,
      valorCentavos: c.valorCentavos,
      txid: `COND${c.id}`,
      descricao: `${c.descricao} ${competenciaBR(c.competencia)} apto ${c.apartamento}`,
    }),
    chave: cfg.chave,
    recebedor: cfg.recebedor,
    valorCentavos: c.valorCentavos,
    demonstracao: cfg.demonstracao,
  });
});

/** O morador avisa que pagou. O pagamento fica "informado" até o síndico conferir no extrato. */
financeiroRouter.post("/cobrancas/:id/pagamentos", exigirPerfil("morador"), async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const d = informarPagamentoSchema.parse(req.body);
  const eu = usuarioDaRequisicao(req);
  const c = await buscarCobranca(id);
  exigirDoMeuApartamento(eu, c);
  exigirAberta(c);
  if (c.pagamentos.some((p) => p.status === "informado")) {
    throw new ErroHttp(409, "O pagamento desta cobrança já foi informado e aguarda a conferência do síndico.");
  }
  await prisma.pagamento.create({
    data: { cobrancaId: id, usuarioId: eu.id, metodo: "pix", valorCentavos: c.valorCentavos, identificacao: d.identificacao || null },
  });
  res.status(201).json(comSituacao(await buscarCobranca(id)));
});
