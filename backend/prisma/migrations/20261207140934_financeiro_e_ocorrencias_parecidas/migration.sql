-- AlterTable
ALTER TABLE "Ocorrencia" ADD COLUMN     "embedding" BYTEA,
ADD COLUMN     "embeddingModelo" TEXT;

-- CreateTable
CREATE TABLE "Cobranca" (
    "id" SERIAL NOT NULL,
    "apartamento" TEXT NOT NULL,
    "apartamentoChave" TEXT NOT NULL,
    "competencia" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "valorCentavos" INTEGER NOT NULL,
    "vencimento" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'aberta',
    "pagaEm" TIMESTAMP(3),
    "criadaPorId" INTEGER NOT NULL,
    "criadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadaEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Cobranca_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pagamento" (
    "id" SERIAL NOT NULL,
    "cobrancaId" INTEGER NOT NULL,
    "usuarioId" INTEGER NOT NULL,
    "metodo" TEXT NOT NULL,
    "valorCentavos" INTEGER NOT NULL,
    "identificacao" TEXT,
    "status" TEXT NOT NULL DEFAULT 'informado',
    "motivoRecusa" TEXT,
    "conferidoPorId" INTEGER,
    "conferidoEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Pagamento_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Cobranca_status_vencimento_idx" ON "Cobranca"("status", "vencimento");

-- CreateIndex
CREATE UNIQUE INDEX "Cobranca_apartamentoChave_competencia_descricao_key" ON "Cobranca"("apartamentoChave", "competencia", "descricao");

-- CreateIndex
CREATE INDEX "Pagamento_cobrancaId_idx" ON "Pagamento"("cobrancaId");

-- CreateIndex
CREATE INDEX "Pagamento_status_idx" ON "Pagamento"("status");

-- AddForeignKey
ALTER TABLE "Cobranca" ADD CONSTRAINT "Cobranca_criadaPorId_fkey" FOREIGN KEY ("criadaPorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pagamento" ADD CONSTRAINT "Pagamento_cobrancaId_fkey" FOREIGN KEY ("cobrancaId") REFERENCES "Cobranca"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pagamento" ADD CONSTRAINT "Pagamento_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pagamento" ADD CONSTRAINT "Pagamento_conferidoPorId_fkey" FOREIGN KEY ("conferidoPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
