/**
 * Ocorrências parecidas, com IA 100% local.
 *
 * O texto de cada ocorrência vira um vetor (embedding) gerado pelo modelo bge-m3 rodando no Ollama,
 * na própria máquina do servidor: nenhum texto sai para serviço online, seja qual for o provedor de
 * IA configurado para o resto do sistema. Ao registrar uma ocorrência, o texto novo é comparado com
 * as ocorrências em aberto (similaridade de cosseno) para avisar que o problema já foi relatado.
 */
import { prisma } from "../db.js";
import { ErroHttp } from "../erros.js";
import { criarOllamaEmbedder } from "../ia/embeddings.js";
import { deBytes, paraBytes, similaridade } from "../regimento/vetores.js";
import { STATUS_ENCERRADOS } from "../schemas.js";

/** A partir de quanto (0 a 1) duas ocorrências contam como "parecidas". Com o bge-m3, relatos do mesmo problema
 * deram 0,66 a 0,82 e relatos de problemas diferentes no máximo 0,57. */
export const LIMIAR_PADRAO = Number(process.env.PARECIDAS_LIMIAR ?? 0.62);
const MAX_RESULTADOS = 3;
/** Só compara com ocorrências recentes: um vazamento de um ano atrás não é o mesmo de hoje. */
const JANELA_DIAS = Number(process.env.PARECIDAS_JANELA_DIAS ?? 60);
/** Quantas ocorrências antigas (sem vetor) indexar por busca, para não travar o pedido. */
const INDEXAR_POR_VEZ = 32;

export interface OcorrenciaParecida {
  id: number;
  resumo: string;
  categoria: string | null;
  urgencia: string | null;
  status: string;
  criadaEm: Date;
  /** 0 a 1: quão parecido é o texto (cosseno entre os vetores). */
  similaridade: number;
}

export interface ResultadoParecidas {
  itens: OcorrenciaParecida[];
  /** Modelo usado, ex.: "ollama:bge-m3". Sempre um modelo local. */
  modelo: string;
  limiar: number;
  comparadas: number;
}

function embedderLocal() {
  return criarOllamaEmbedder();
}

async function vetorizar(textos: string[]): Promise<number[][]> {
  try {
    return await embedderLocal().embed(textos, "documento");
  } catch (erro) {
    console.error("IA local (Ollama) indisponível:", erro instanceof Error ? erro.message.slice(0, 200) : erro);
    throw new ErroHttp(503, "A IA local (Ollama) não está disponível agora. A ocorrência pode ser registrada normalmente.");
  }
}

/** Gera e guarda o vetor de uma ocorrência. Chamado depois de registrar; falha sem quebrar o registro. */
export async function indexarOcorrencia(id: number, texto: string): Promise<void> {
  try {
    const [v] = await embedderLocal().embed([texto], "documento");
    await prisma.ocorrencia.update({ where: { id }, data: { embedding: paraBytes(v), embeddingModelo: embedderLocal().modelo } });
  } catch (erro) {
    console.warn(`Não foi possível indexar a ocorrência ${id} na IA local:`, erro instanceof Error ? erro.message.slice(0, 120) : erro);
  }
}

/** Ocorrências em aberto e recentes, com o vetor do modelo atual (indexa na hora as que ainda não têm). */
async function candidatas(excluirId?: number) {
  const modelo = embedderLocal().modelo;
  const desde = new Date(Date.now() - JANELA_DIAS * 86_400_000);
  const lista = await prisma.ocorrencia.findMany({
    where: { status: { notIn: STATUS_ENCERRADOS }, criadaEm: { gte: desde }, ...(excluirId ? { id: { not: excluirId } } : {}) },
    select: { id: true, texto: true, resumo: true, categoria: true, urgencia: true, status: true, criadaEm: true, embedding: true, embeddingModelo: true },
    orderBy: { criadaEm: "desc" },
  });

  const semVetor = lista.filter((o) => !o.embedding || o.embeddingModelo !== modelo).slice(0, INDEXAR_POR_VEZ);
  if (semVetor.length > 0) {
    const vetores = await vetorizar(semVetor.map((o) => o.texto));
    await prisma.$transaction(
      semVetor.map((o, i) => {
        o.embedding = paraBytes(vetores[i]);
        o.embeddingModelo = modelo;
        return prisma.ocorrencia.update({ where: { id: o.id }, data: { embedding: o.embedding, embeddingModelo: modelo } });
      }),
    );
  }
  return { modelo, lista: lista.filter((o) => o.embedding && o.embeddingModelo === modelo) };
}

function ordenarParecidas(
  vetor: ArrayLike<number>,
  lista: Awaited<ReturnType<typeof candidatas>>["lista"],
  limiar: number,
): OcorrenciaParecida[] {
  return lista
    .map((o) => ({
      id: o.id,
      resumo: o.resumo ?? (o.texto.length > 140 ? `${o.texto.slice(0, 140)}…` : o.texto),
      categoria: o.categoria,
      urgencia: o.urgencia,
      status: o.status,
      criadaEm: o.criadaEm,
      similaridade: Math.round(similaridade(vetor, deBytes(o.embedding!)) * 100) / 100,
    }))
    .filter((o) => o.similaridade >= limiar)
    .sort((a, b) => b.similaridade - a.similaridade)
    .slice(0, MAX_RESULTADOS);
}

/** Antes de registrar: o texto digitado já foi relatado em outra ocorrência em aberto? */
export async function buscarParecidasComTexto(texto: string, limiar = LIMIAR_PADRAO): Promise<ResultadoParecidas> {
  const { modelo, lista } = await candidatas();
  const [vetor] = await vetorizar([texto]);
  return { itens: ordenarParecidas(vetor, lista, limiar), modelo, limiar, comparadas: lista.length };
}

/** Para o síndico: outras ocorrências em aberto parecidas com esta (possíveis duplicadas). */
export async function buscarParecidasDe(id: number, limiar = LIMIAR_PADRAO): Promise<ResultadoParecidas> {
  const o = await prisma.ocorrencia.findUnique({ where: { id }, select: { texto: true, embedding: true, embeddingModelo: true } });
  if (!o) throw new ErroHttp(404, "Ocorrência não encontrada.");
  const { modelo, lista } = await candidatas(id);
  const vetor = o.embedding && o.embeddingModelo === modelo ? deBytes(o.embedding) : (await vetorizar([o.texto]))[0];
  return { itens: ordenarParecidas(vetor, lista, limiar), modelo, limiar, comparadas: lista.length };
}
