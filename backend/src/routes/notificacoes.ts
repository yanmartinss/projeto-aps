import { Router } from "express";
import { prisma } from "../db.js";
import { normalizarApartamento } from "../reservas/regras.js";
import { STATUS_ENCERRADOS } from "../schemas.js";
import { usuarioDaRequisicao } from "../auth/middleware.js";

export const notificacoesRouter = Router();

interface Aviso {
  tela: string;
  quantidade: number;
  texto: string;
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** O sino da barra superior: o que está esperando por esta pessoa. Tudo calculado do banco, sem IA. */
notificacoesRouter.get("/", async (req, res) => {
  const eu = usuarioDaRequisicao(req);
  const agora = new Date();
  const avisos: Aviso[] = [];
  const add = (tela: string, quantidade: number, texto: string) => {
    if (quantidade > 0) avisos.push({ tela, quantidade, texto });
  };

  if (eu.perfil === "sindico") {
    const [urgentes, pendentes, atrasadas, pedidosSenha] = await Promise.all([
      prisma.ocorrencia.count({ where: { urgencia: "alta", status: { notIn: STATUS_ENCERRADOS } } }),
      prisma.reserva.count({ where: { status: "pendente" } }),
      prisma.tarefa.count({ where: { status: { not: "concluida" }, prazo: { lt: agora } } }),
      prisma.usuario.count({ where: { senhaSolicitadaEm: { not: null }, ativo: true } }),
    ]);
    const paraConferir = await prisma.pagamento.count({ where: { status: "informado" } });
    add("financeiro", paraConferir, `${plural(paraConferir, "pagamento aguarda", "pagamentos aguardam")} sua conferência`);
    add("usuarios", pedidosSenha, `${plural(pedidosSenha, "pedido de nova senha", "pedidos de nova senha")}`);
    add("ocorrencias", urgentes, `${plural(urgentes, "ocorrência urgente", "ocorrências urgentes")} em aberto`);
    add("reservas", pendentes, `${plural(pendentes, "reserva aguarda", "reservas aguardam")} sua resposta`);
    add("tarefas", atrasadas, `${plural(atrasadas, "atividade atrasada", "atividades atrasadas")} da equipe`);
  } else if (eu.perfil === "funcionario") {
    const [abertas, atrasadas, delegadas] = await Promise.all([
      prisma.tarefa.count({ where: { funcionarioId: eu.id, status: { not: "concluida" } } }),
      prisma.tarefa.count({ where: { funcionarioId: eu.id, status: { not: "concluida" }, prazo: { lt: agora } } }),
      prisma.ocorrencia.count({ where: { responsavelId: eu.id, status: { notIn: STATUS_ENCERRADOS } } }),
    ]);
    add("tarefas", atrasadas, `${plural(atrasadas, "atividade atrasada", "atividades atrasadas")}`);
    add("tarefas", abertas - atrasadas, `${plural(abertas - atrasadas, "atividade", "atividades")} para fazer`);
    add("minhas", delegadas, `${plural(delegadas, "ocorrência delegada", "ocorrências delegadas")} a você`);
  } else {
    const tresDias = new Date(agora.getTime() - 3 * 86_400_000);
    const [decididas, resolvidas, encomendas] = await Promise.all([
      prisma.reserva.count({ where: { usuarioId: eu.id, status: { in: ["aprovada", "recusada"] }, atualizadaEm: { gte: tresDias } } }),
      prisma.ocorrencia.count({ where: { autorId: eu.id, status: "resolvida", resolvidaEm: { gte: tresDias } } }),
      eu.apartamento ? prisma.encomenda.count({ where: { apartamentoChave: normalizarApartamento(eu.apartamento), status: "aguardando" } }) : 0,
    ]);
    const emSeteDias = new Date(agora.getTime() + 7 * 86_400_000);
    const [vencidas, aVencer] = eu.apartamento
      ? await Promise.all([
          prisma.cobranca.count({ where: { apartamentoChave: normalizarApartamento(eu.apartamento), status: "aberta", vencimento: { lt: agora } } }),
          prisma.cobranca.count({
            where: { apartamentoChave: normalizarApartamento(eu.apartamento), status: "aberta", vencimento: { gte: agora, lte: emSeteDias } },
          }),
        ])
      : [0, 0];
    add("financeiro", vencidas, `${plural(vencidas, "cobrança vencida", "cobranças vencidas")}`);
    add("financeiro", aVencer, `${plural(aVencer, "cobrança vence", "cobranças vencem")} nos próximos 7 dias`);
    add("encomendas", encomendas, `${plural(encomendas, "encomenda aguarda", "encomendas aguardam")} retirada na portaria`);
    add("reservas", decididas, `${plural(decididas, "reserva foi respondida", "reservas foram respondidas")} pelo síndico`);
    add("minhas", resolvidas, `${plural(resolvidas, "ocorrência foi resolvida", "ocorrências foram resolvidas")}`);
  }

  res.json({ total: avisos.reduce((s, a) => s + a.quantidade, 0), avisos });
});
