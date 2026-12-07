import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { crc16, gerarPixCopiaECola } from "./pix.js";
import { competenciaValida, reaisParaCentavos, resumir, situacao, vencimentoDoDia } from "./regras.js";

describe("Pix copia e cola", () => {
  it("calcula o CRC16-CCITT do vetor de teste padrão", () => {
    assert.equal(crc16("123456789"), "29B1");
  });

  it("monta o BR Code com chave, valor, recebedor e CRC válido no fim", () => {
    const codigo = gerarPixCopiaECola({
      chave: "financeiro@condominio.exemplo",
      recebedor: "Condomínio Vista Verde",
      cidade: "São Paulo",
      valorCentavos: 45000,
      txid: "COB-12",
    });
    assert.ok(codigo.startsWith("000201"));
    assert.ok(codigo.includes("0014br.gov.bcb.pix"));
    assert.ok(codigo.includes("5406450.00"));
    assert.ok(codigo.includes("5922Condominio Vista Verde"), "nome sem acento");
    assert.ok(codigo.includes("62090505COB12"), "txid só com letras e números");
    const semCrc = codigo.slice(0, -4);
    assert.ok(semCrc.endsWith("6304"));
    assert.equal(codigo.slice(-4), crc16(semCrc));
  });
});

describe("regras financeiras", () => {
  it("converte reais em centavos sem erro de ponto flutuante", () => {
    assert.equal(reaisParaCentavos(0.1 + 0.2), 30);
    assert.equal(reaisParaCentavos(450.35), 45035);
  });

  it("vence no fim do dia em Brasília", () => {
    assert.equal(vencimentoDoDia("2026-12-10").toISOString(), "2026-12-11T02:59:59.000Z");
  });

  it("marca como vencida só a cobrança aberta com vencimento no passado", () => {
    const v = vencimentoDoDia("2026-12-10");
    assert.equal(situacao({ status: "aberta", vencimento: v }, new Date("2026-12-10T20:00:00-03:00")), "aberta");
    assert.equal(situacao({ status: "aberta", vencimento: v }, new Date("2026-12-11T00:00:01-03:00")), "vencida");
    assert.equal(situacao({ status: "paga", vencimento: v }, new Date("2027-01-01")), "paga");
  });

  it("valida a competência AAAA-MM", () => {
    assert.ok(competenciaValida("2026-12"));
    assert.ok(!competenciaValida("2026-13"));
    assert.ok(!competenciaValida("12/2026"));
  });

  it("resume o mês sem contar as canceladas", () => {
    const agora = new Date("2026-12-20T12:00:00-03:00");
    const r = resumir(
      [
        { status: "paga", vencimento: vencimentoDoDia("2026-12-10"), valorCentavos: 45000 },
        { status: "aberta", vencimento: vencimentoDoDia("2026-12-10"), valorCentavos: 45000 },
        { status: "aberta", vencimento: vencimentoDoDia("2026-12-30"), valorCentavos: 50000 },
        { status: "cancelada", vencimento: vencimentoDoDia("2026-12-10"), valorCentavos: 99900 },
      ],
      agora,
    );
    assert.deepEqual(r, {
      totalCentavos: 140000,
      recebidoCentavos: 45000,
      emAbertoCentavos: 95000,
      vencidoCentavos: 45000,
      quantidade: 3,
      pagas: 1,
      vencidas: 1,
    });
  });
});
