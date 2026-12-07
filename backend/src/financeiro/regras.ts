/** Regras da área financeira que não dependem do banco (testadas em regras.test.ts). */

export const STATUS_COBRANCA = ["aberta", "paga", "cancelada"] as const;
export const METODOS_PAGAMENTO = ["pix", "dinheiro", "transferencia"] as const;
export const STATUS_PAGAMENTO = ["informado", "confirmado", "recusado"] as const;

/** Situação mostrada na tela: a cobrança aberta com vencimento no passado aparece como "vencida". */
export type Situacao = "aberta" | "vencida" | "paga" | "cancelada";

/** Valor em reais (como a pessoa digita) para centavos inteiros, sem erro de arredondamento de ponto flutuante. */
export function reaisParaCentavos(reais: number): number {
  return Math.round(reais * 100);
}

/** "2026-12-10" -> último segundo desse dia em Brasília (UTC-3): a cobrança vence no fim do dia. */
export function vencimentoDoDia(data: string): Date {
  return new Date(`${data}T23:59:59-03:00`);
}

export function situacao(c: { status: string; vencimento: Date }, agora: Date): Situacao {
  if (c.status === "aberta" && c.vencimento.getTime() < agora.getTime()) return "vencida";
  return c.status as Situacao;
}

/** Mês de referência válido no formato "AAAA-MM". */
export function competenciaValida(c: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(c);
}

/** "2026-12" -> "12/2026". */
export function competenciaBR(c: string): string {
  const [ano, mes] = c.split("-");
  return `${mes}/${ano}`;
}

export function formatarReais(centavos: number): string {
  return (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/** Totais do painel do síndico, calculados pelo código (nunca pela IA). Canceladas ficam de fora. */
export function resumir(cobrancas: { status: string; vencimento: Date; valorCentavos: number }[], agora: Date) {
  const r = { totalCentavos: 0, recebidoCentavos: 0, emAbertoCentavos: 0, vencidoCentavos: 0, quantidade: 0, pagas: 0, vencidas: 0 };
  for (const c of cobrancas) {
    const s = situacao(c, agora);
    if (s === "cancelada") continue;
    r.quantidade++;
    r.totalCentavos += c.valorCentavos;
    if (s === "paga") {
      r.pagas++;
      r.recebidoCentavos += c.valorCentavos;
    } else {
      r.emAbertoCentavos += c.valorCentavos;
      if (s === "vencida") {
        r.vencidas++;
        r.vencidoCentavos += c.valorCentavos;
      }
    }
  }
  return r;
}
