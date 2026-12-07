import { useEffect, useState } from 'react'
import { apiFinanceiro } from '../api'
import { CabecalhoTela } from '../components/CabecalhoTela'
import { dataHora, diaBR, mesPorExtenso, reais } from '../format'
import { METODOS_PAGAMENTO, SITUACAO_COBRANCA, type Cobranca, type PixCobranca, type SituacaoCobranca } from '../types'

const COR: Record<SituacaoCobranca, string> = { aberta: 'neutro', vencida: 'recusada', paga: 'aprovada', cancelada: 'cancelada' }

export function SituacaoCobrancaTag({ situacao }: { situacao: SituacaoCobranca }) {
  return (
    <span className="sts" data-s={COR[situacao]}>
      {SITUACAO_COBRANCA[situacao]}
    </span>
  )
}

function CartaoCobranca({ c, aoMudar }: { c: Cobranca; aoMudar: () => void }) {
  const [pix, setPix] = useState<PixCobranca | null>(null)
  const [identificacao, setIdentificacao] = useState('')
  const [copiado, setCopiado] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const informado = c.pagamentos.find((p) => p.status === 'informado')
  const recusado = c.pagamentos.find((p) => p.status === 'recusado')
  const confirmado = c.pagamentos.find((p) => p.status === 'confirmado')
  const podePagar = c.status === 'aberta' && !informado

  async function abrirPix() {
    setOcupado(true)
    setErro(null)
    try {
      setPix(await apiFinanceiro.pix(c.id))
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível gerar o Pix.')
    } finally {
      setOcupado(false)
    }
  }

  async function copiar() {
    if (!pix) return
    try {
      await navigator.clipboard.writeText(pix.copiaECola)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2500)
    } catch {
      setErro('Não foi possível copiar. Selecione o código e copie manualmente.')
    }
  }

  async function informar() {
    setOcupado(true)
    setErro(null)
    try {
      await apiFinanceiro.informarPagamento(c.id, identificacao.trim() || undefined)
      setPix(null)
      aoMudar()
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível informar o pagamento.')
    } finally {
      setOcupado(false)
    }
  }

  return (
    <li className="cartao-cobranca" data-situacao={c.situacao}>
      <div className="cobranca-topo">
        <div>
          <p className="rotulo">{mesPorExtenso(c.competencia)}</p>
          <h3>{c.descricao}</h3>
        </div>
        <SituacaoCobrancaTag situacao={c.situacao} />
      </div>
      <p className="cobranca-valor">{reais(c.valorCentavos)}</p>
      <p className="ajuda">
        {c.situacao === 'paga' && c.pagaEm
          ? `Paga em ${diaBR(c.pagaEm)}${confirmado ? ` (${METODOS_PAGAMENTO[confirmado.metodo]})` : ''}`
          : `Vence em ${diaBR(c.vencimento)}`}
      </p>

      {informado && (
        <p className="nota" role="status">
          Você informou o pagamento em {dataHora(informado.criadoEm)}. O síndico vai conferir no extrato e dar baixa.
        </p>
      )}
      {!informado && recusado && c.status === 'aberta' && (
        <p className="erro">Pagamento informado não foi confirmado: {recusado.motivoRecusa}</p>
      )}

      {podePagar && !pix && (
        <div className="linha-acao">
          <button type="button" className="botao" disabled={ocupado} onClick={() => void abrirPix()}>
            Pagar com Pix
          </button>
        </div>
      )}

      {pix && (
        <div className="pix">
          <label htmlFor={`pix-${c.id}`} className="rotulo">
            Pix copia e cola para {pix.recebedor}
          </label>
          <textarea id={`pix-${c.id}`} readOnly value={pix.copiaECola} rows={3} onFocus={(e) => e.target.select()} />
          <div className="linha-acao">
            <button type="button" className="botao botao--sec" onClick={() => void copiar()}>
              {copiado ? 'Código copiado' : 'Copiar código'}
            </button>
            <p className="ajuda">Abra o app do seu banco, escolha Pix copia e cola e cole o código. O valor já vem preenchido.</p>
          </div>
          {pix.demonstracao && <p className="nota">Modo de demonstração: a chave Pix do condomínio ainda não foi configurada. Não pague este código.</p>}
          <div className="campo" style={{ marginTop: 16 }}>
            <label htmlFor={`id-${c.id}`}>ID da transação (opcional)</label>
            <input
              id={`id-${c.id}`}
              type="text"
              maxLength={120}
              value={identificacao}
              placeholder="Aparece no comprovante do banco"
              onChange={(e) => setIdentificacao(e.target.value)}
            />
          </div>
          <div className="linha-acao">
            <button type="button" className="botao" disabled={ocupado} onClick={() => void informar()}>
              Já paguei
            </button>
            <button type="button" className="botao botao--sec" onClick={() => setPix(null)}>
              Fechar
            </button>
          </div>
        </div>
      )}

      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
    </li>
  )
}

export function FinanceiroMorador({ apartamento }: { apartamento: string }) {
  const [itens, setItens] = useState<Cobranca[] | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    let cancelado = false
    apiFinanceiro
      .minhas()
      .then((r) => {
        if (!cancelado) {
          setItens(r.itens)
          setErro(null)
        }
      })
      .catch((err) => {
        if (!cancelado) setErro(err instanceof Error ? err.message : 'Não foi possível carregar as cobranças.')
      })
    return () => {
      cancelado = true
    }
  }, [versao])

  const pendentes = (itens ?? []).filter((c) => c.status === 'aberta')
  const historico = (itens ?? []).filter((c) => c.status !== 'aberta')
  const totalPendente = pendentes.reduce((s, c) => s + c.valorCentavos, 0)

  return (
    <section className="tela" aria-labelledby="t-fin-morador">
      <CabecalhoTela
        id="t-fin-morador"
        kicker={`Apartamento ${apartamento}`}
        titulo="Pagamentos"
        texto="As cobranças do condomínio para o seu apartamento. Pague por Pix e avise aqui: o síndico confere e dá baixa."
      />

      {erro && (
        <p className="erro" role="alert" style={{ marginTop: 24 }}>
          {erro}
        </p>
      )}

      {itens !== null && (
        <p className="lead" style={{ marginTop: 24 }}>
          {pendentes.length === 0 ? 'Você está em dia com o condomínio.' : `Em aberto: ${reais(totalPendente)} em ${pendentes.length} ${pendentes.length === 1 ? 'cobrança' : 'cobranças'}.`}
        </p>
      )}

      {pendentes.length > 0 && (
        <ul className="lista-cobrancas">
          {pendentes.map((c) => (
            <CartaoCobranca key={c.id} c={c} aoMudar={() => setVersao((v) => v + 1)} />
          ))}
        </ul>
      )}

      {historico.length > 0 && (
        <>
          <h2 className="subtitulo" style={{ marginTop: 40 }}>
            Histórico
          </h2>
          <ul className="lista-cobrancas">
            {historico.map((c) => (
              <CartaoCobranca key={c.id} c={c} aoMudar={() => setVersao((v) => v + 1)} />
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
