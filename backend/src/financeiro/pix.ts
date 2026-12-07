/**
 * Código Pix "copia e cola" (BR Code, padrão EMV do Banco Central) para uma chave Pix com valor.
 * O código é montado aqui mesmo, sem serviço externo: o morador cola no app do banco e paga direto
 * para a chave do condomínio. Cada campo é "ID (2 dígitos) + tamanho (2 dígitos) + valor".
 */

function campo(id: string, valor: string): string {
  return `${id}${String(valor.length).padStart(2, "0")}${valor}`;
}

/** CRC16-CCITT (polinômio 0x1021, início 0xFFFF), exigido no fim do BR Code. */
export function crc16(texto: string): string {
  let crc = 0xffff;
  for (const byte of Buffer.from(texto, "utf8")) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/** Os campos de nome e cidade aceitam só ASCII: tira acentos e símbolos e corta no tamanho máximo. */
function ascii(texto: string, max: number): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9 .\-]/g, "")
    .trim()
    .slice(0, max);
}

export interface DadosPix {
  chave: string;
  recebedor: string;
  cidade: string;
  valorCentavos: number;
  /** Identificador que aparece no extrato do condomínio (até 25 letras e números). */
  txid: string;
  descricao?: string;
}

export function gerarPixCopiaECola(d: DadosPix): string {
  const conta =
    campo("00", "br.gov.bcb.pix") +
    campo("01", d.chave) +
    (d.descricao ? campo("02", ascii(d.descricao, 40)) : "");
  const semCrc =
    campo("00", "01") +
    campo("26", conta) +
    campo("52", "0000") +
    campo("53", "986") + // real
    campo("54", (d.valorCentavos / 100).toFixed(2)) +
    campo("58", "BR") +
    campo("59", ascii(d.recebedor, 25) || "CONDOMINIO") +
    campo("60", ascii(d.cidade, 15) || "BRASIL") +
    campo("62", campo("05", d.txid.replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "***")) +
    "6304";
  return semCrc + crc16(semCrc);
}

/** Chave e recebedor vêm do .env. Sem chave configurada, usa uma de exemplo e avisa que é demonstração. */
export function configuracaoPix(): { chave: string; recebedor: string; cidade: string; demonstracao: boolean } {
  const chave = process.env.FINANCEIRO_CHAVE_PIX?.trim();
  return {
    chave: chave || "financeiro@condominio.exemplo",
    recebedor: process.env.FINANCEIRO_RECEBEDOR?.trim() || "Condominio Residencial",
    cidade: process.env.FINANCEIRO_CIDADE?.trim() || "Sao Paulo",
    demonstracao: !chave,
  };
}
