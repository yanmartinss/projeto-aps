import { useEffect, useState, type FormEvent } from 'react'
import { apiFinanceiro } from '../api'
import { CabecalhoTela } from '../components/CabecalhoTela'
import { Chips } from '../components/Chips'
import { Icone, type NomeIcone } from '../components/Icone'
import { brParaIso, dataHora, diaBR, diaIso, isoParaBr, mascararData, mesPorExtenso, reais } from '../format'
import { METODOS_PAGAMENTO, SITUACAO_COBRANCA, type Cobranca, type MetodoPagamento, type PainelFinanceiro, type SituacaoCobranca } from '../types'
import { SituacaoCobrancaTag } from './FinanceiroMorador'

/** Mês atual no fuso de Brasília, "AAAA-MM". */
function mesAtual(): string {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }).slice(0, 7)
}

/** "2026-12" -> "10/12/2026": sugestão de vencimento no dia 10 do mês. */
function vencimentoSugerido(competencia: string): string {
  return isoParaBr(`${competencia}-10`)
}

/** Aceita "450", "450,50" e "1.250,00". */
function lerValor(texto: string): number {
  const limpo = texto.trim().replace(/\./g, '').replace(',', '.')
  const n = Number(limpo)
  return Number.isFinite(n) ? n : NaN
}

function Total({ rotulo, valor, nota, icone, alerta }: { rotulo: string; valor: number; nota: string; icone: NomeIcone; alerta?: boolean }) {
  return (
    <div className="indicador">
      <span className="indicador-topo">
        <span className="rotulo">{rotulo}</span>
        <span className="indicador-icone">
          <Icone nome={icone} tamanho={18} />
        </span>
      </span>
      <strong className="indicador-valor indicador-valor--dinheiro">{reais(valor)}</strong>
      <small className={alerta ? 'texto-alerta' : undefined}>{nota}</small>
    </div>
  )
}

type Acao = { id: number; tipo: 'editar' | 'baixa' }

export function FinanceiroSindico() {
  const [competencia, setCompetencia] = useState(mesAtual)
  const [painel, setPainel] = useState<PainelFinanceiro | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [versao, setVersao] = useState(0)
  const [filtro, setFiltro] = useState<SituacaoCobranca | undefined>(undefined)
  const [ocupado, setOcupado] = useState(false)

  // formulário de nova cobrança
  const [paraTodos, setParaTodos] = useState(true)
  const [apartamento, setApartamento] = useState('')
  const [descricao, setDescricao] = useState('Taxa condominial')
  const [valor, setValor] = useState('')
  const [vencimento, setVencimento] = useState(() => vencimentoSugerido(mesAtual()))

  // ação em andamento numa linha da tabela
  const [acao, setAcao] = useState<Acao | null>(null)
  const [editValor, setEditValor] = useState('')
  const [editVenc, setEditVenc] = useState('')
  const [metodo, setMetodo] = useState<MetodoPagamento>('pix')

  useEffect(() => {
    let cancelado = false
    apiFinanceiro
      .painel(competencia)
      .then((p) => {
        if (!cancelado) {
          setPainel(p)
          setErro(null)
        }
      })
      .catch((err) => {
        if (!cancelado) setErro(err instanceof Error ? err.message : 'Não foi possível carregar o financeiro.')
      })
    return () => {
      cancelado = true
    }
  }, [competencia, versao])

  async function executar(fn: () => Promise<unknown>, sucesso: string) {
    setOcupado(true)
    setErro(null)
    setAviso(null)
    try {
      await fn()
      setAviso(sucesso)
      setAcao(null)
      setVersao((v) => v + 1)
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível concluir.')
    } finally {
      setOcupado(false)
    }
  }

  function lancar(e: FormEvent) {
    e.preventDefault()
    const v = lerValor(valor)
    const venc = brParaIso(vencimento)
    if (!(v > 0)) return setErro('Informe um valor maior que zero, por exemplo 450,00.')
    if (!venc) return setErro('Informe o vencimento no formato dd/mm/aaaa.')
    if (paraTodos) {
      void executar(async () => {
        const r = await apiFinanceiro.gerar({ competencia, descricao: descricao.trim(), valor: v, vencimento: venc })
        if (r.criadas === 0) throw new Error(`Todos os apartamentos já tinham "${descricao.trim()}" neste mês. Nada foi gerado.`)
      }, `Cobranças de ${mesPorExtenso(competencia)} geradas para os apartamentos com morador.`)
    } else {
      void executar(
        () => apiFinanceiro.criar({ apartamento: apartamento.trim(), competencia, descricao: descricao.trim(), valor: v, vencimento: venc }),
        `Cobrança lançada para o apartamento ${apartamento.trim()}.`,
      )
      setApartamento('')
    }
  }

  function abrirEdicao(c: Cobranca) {
    setAcao({ id: c.id, tipo: 'editar' })
    setEditValor((c.valorCentavos / 100).toFixed(2).replace('.', ','))
    setEditVenc(isoParaBr(diaIso(c.vencimento)))
  }

  function salvarEdicao(c: Cobranca) {
    const v = lerValor(editValor)
    const venc = brParaIso(editVenc)
    if (!(v > 0) || !venc) return setErro('Confira o valor e o vencimento (dd/mm/aaaa).')
    void executar(() => apiFinanceiro.atualizar(c.id, { valor: v, vencimento: venc }), `Cobrança do apartamento ${c.apartamento} atualizada.`)
  }

  function excluir(c: Cobranca) {
    if (!window.confirm(`Excluir "${c.descricao}" do apartamento ${c.apartamento}?`)) return
    void executar(() => apiFinanceiro.excluir(c.id), 'Cobrança excluída.')
  }

  function recusar(id: number) {
    const motivo = window.prompt('Por que o pagamento está sendo recusado? (o morador vai ver)')
    if (!motivo || motivo.trim().length < 3) return
    void executar(() => apiFinanceiro.conferir(id, { acao: 'recusar', motivo: motivo.trim() }), 'Pagamento recusado. A cobrança voltou a ficar em aberto.')
  }

  const itens = painel?.itens ?? []
  const lista = itens.filter((c) => !filtro || c.situacao === filtro)
  const r = painel?.resumo

  return (
    <section className="tela tela--larga" aria-labelledby="t-financeiro">
      <CabecalhoTela
        id="t-financeiro"
        kicker="Administração"
        titulo="Financeiro"
        texto="Gere as cobranças do mês, acompanhe quem já pagou e confira os pagamentos informados pelos moradores."
        acoes={
          <div className="campo campo--inline">
            <label htmlFor="fin-mes">Mês de referência</label>
            <input id="fin-mes" type="month" value={competencia} onChange={(e) => e.target.value && setCompetencia(e.target.value)} />
          </div>
        }
      />

      {r && (
        <div className="indicadores">
          <Total rotulo="Previsto no mês" valor={r.totalCentavos} nota={`${r.quantidade} ${r.quantidade === 1 ? 'cobrança' : 'cobranças'}`} icone="dinheiro" />
          <Total rotulo="Recebido" valor={r.recebidoCentavos} nota={`${r.pagas} ${r.pagas === 1 ? 'paga' : 'pagas'}`} icone="tarefas" />
          <Total rotulo="Em aberto" valor={r.emAbertoCentavos} nota={`${r.quantidade - r.pagas} a receber`} icone="relogio" />
          <Total
            rotulo="Vencido"
            valor={r.vencidoCentavos}
            nota={r.vencidas > 0 ? `${r.vencidas} ${r.vencidas === 1 ? 'vencida' : 'vencidas'}` : 'Nenhuma vencida'}
            icone="alerta"
            alerta={r.vencidas > 0}
          />
        </div>
      )}

      {erro && (
        <p className="erro" role="alert" style={{ marginTop: 24 }}>
          {erro}
        </p>
      )}
      {aviso && (
        <p className="ok" role="status" style={{ marginTop: 24 }}>
          {aviso}
        </p>
      )}

      {painel && painel.paraConferir.length > 0 && (
        <section className="painel-conferir" aria-labelledby="t-conferir">
          <h2 className="subtitulo" id="t-conferir">
            Pagamentos para conferir ({painel.paraConferir.length})
          </h2>
          <p className="ajuda">Confira no extrato do condomínio se o valor entrou antes de confirmar.</p>
          <ul className="lista-conferir">
            {painel.paraConferir.map((p) => (
              <li key={p.id}>
                <div>
                  <strong>
                    Apto {p.cobranca.apartamento} · {p.cobranca.descricao} ({p.cobranca.competencia.split('-').reverse().join('/')})
                  </strong>
                  <p className="ajuda">
                    {reais(p.valorCentavos)} por {METODOS_PAGAMENTO[p.metodo]}, informado por {p.usuario.nome} em {dataHora(p.criadoEm)}
                    {p.identificacao ? ` · ID: ${p.identificacao}` : ''}
                  </p>
                </div>
                <div className="linha-acao">
                  <button
                    type="button"
                    className="botao botao--aprovar botao--tabela"
                    disabled={ocupado}
                    onClick={() => void executar(() => apiFinanceiro.conferir(p.id, { acao: 'confirmar' }), `Pagamento do apartamento ${p.cobranca.apartamento} confirmado.`)}
                  >
                    Confirmar recebimento
                  </button>
                  <button type="button" className="botao botao--sec botao--tabela" disabled={ocupado} onClick={() => recusar(p.id)}>
                    Recusar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <form className="form" onSubmit={lancar} style={{ marginTop: 32 }}>
        <h2 className="subtitulo">Lançar cobrança de {mesPorExtenso(competencia)}</h2>
        <div className="filtros">
          <Chips<'todos' | 'um'>
            rotulo="Para"
            valor={paraTodos ? 'todos' : 'um'}
            onChange={(v) => setParaTodos(v !== 'um')}
            opcoes={[
              { valor: 'todos', texto: `Todos os apartamentos com morador${painel ? ` (${painel.apartamentosComMorador})` : ''}` },
              { valor: 'um', texto: 'Um apartamento' },
            ]}
          />
        </div>
        <div className="grade-financeiro">
          {!paraTodos && (
            <div className="campo">
              <label htmlFor="fin-apto">Apartamento</label>
              <input id="fin-apto" type="text" value={apartamento} maxLength={20} placeholder="302" required onChange={(e) => setApartamento(e.target.value)} />
            </div>
          )}
          <div className="campo">
            <label htmlFor="fin-desc">Descrição</label>
            <input id="fin-desc" type="text" value={descricao} maxLength={80} required onChange={(e) => setDescricao(e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor="fin-valor">Valor (R$)</label>
            <input id="fin-valor" type="text" inputMode="decimal" value={valor} placeholder="450,00" required onChange={(e) => setValor(e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor="fin-venc">Vencimento</label>
            <input
              id="fin-venc"
              type="text"
              inputMode="numeric"
              placeholder="dd/mm/aaaa"
              maxLength={10}
              value={vencimento}
              required
              onChange={(e) => setVencimento(mascararData(e.target.value))}
            />
          </div>
        </div>
        <div className="linha-acao">
          <button className="botao" type="submit" disabled={ocupado || descricao.trim().length < 3 || (!paraTodos && apartamento.trim() === '')}>
            {paraTodos ? 'Gerar cobranças do mês' : 'Lançar cobrança'}
          </button>
          {paraTodos && <p className="ajuda">Apartamentos que já têm essa cobrança no mês não recebem outra.</p>}
        </div>
      </form>

      <h2 className="subtitulo" style={{ marginTop: 40 }}>
        Cobranças de {mesPorExtenso(competencia)}
      </h2>
      <div className="filtros" style={{ marginTop: 16 }}>
        <Chips<SituacaoCobranca>
          rotulo="Mostrar"
          valor={filtro}
          onChange={setFiltro}
          opcoes={[
            { valor: undefined, texto: 'Todas' },
            { valor: 'aberta', texto: SITUACAO_COBRANCA.aberta },
            { valor: 'vencida', texto: 'Vencidas' },
            { valor: 'paga', texto: 'Pagas' },
          ]}
        />
      </div>

      {painel && lista.length === 0 && !erro && (
        <p className="vazio">{itens.length === 0 ? 'Nenhuma cobrança neste mês ainda. Use o formulário acima para gerar.' : 'Nenhuma cobrança com esse filtro.'}</p>
      )}

      {lista.length > 0 && (
        <div className="tabela-rolagem">
          <table className="tabela tabela-reservas">
            <thead>
              <tr>
                <th>Apto</th>
                <th>Descrição</th>
                <th>Valor</th>
                <th>Vencimento</th>
                <th>Situação</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((c) => {
                const editando = acao?.id === c.id && acao.tipo === 'editar'
                const baixando = acao?.id === c.id && acao.tipo === 'baixa'
                const informado = c.pagamentos.find((p) => p.status === 'informado')
                const confirmado = c.pagamentos.find((p) => p.status === 'confirmado')
                return (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.apartamento}</strong>
                    </td>
                    <td>{c.descricao}</td>
                    <td>
                      {editando ? (
                        <input aria-label="Novo valor" className="campo-tabela" type="text" inputMode="decimal" value={editValor} onChange={(e) => setEditValor(e.target.value)} />
                      ) : (
                        reais(c.valorCentavos)
                      )}
                    </td>
                    <td>
                      {editando ? (
                        <input
                          aria-label="Novo vencimento"
                          className="campo-tabela"
                          type="text"
                          inputMode="numeric"
                          maxLength={10}
                          value={editVenc}
                          onChange={(e) => setEditVenc(mascararData(e.target.value))}
                        />
                      ) : (
                        diaBR(c.vencimento)
                      )}
                    </td>
                    <td>
                      <SituacaoCobrancaTag situacao={c.situacao} />
                      {informado && <p className="ajuda">Pagamento informado, aguardando conferência</p>}
                      {confirmado && (
                        <p className="ajuda">
                          {METODOS_PAGAMENTO[confirmado.metodo]} em {c.pagaEm ? diaBR(c.pagaEm) : ''}
                        </p>
                      )}
                    </td>
                    <td>
                      {c.status !== 'aberta' ? (
                        <span className="ajuda">—</span>
                      ) : editando ? (
                        <div className="linha-acao">
                          <button type="button" className="botao botao--tabela" disabled={ocupado} onClick={() => salvarEdicao(c)}>
                            Salvar
                          </button>
                          <button type="button" className="botao botao--sec botao--tabela" onClick={() => setAcao(null)}>
                            Cancelar
                          </button>
                        </div>
                      ) : baixando ? (
                        <div className="linha-acao">
                          <select aria-label="Forma de pagamento" value={metodo} onChange={(e) => setMetodo(e.target.value as MetodoPagamento)}>
                            {Object.entries(METODOS_PAGAMENTO).map(([v, t]) => (
                              <option key={v} value={v}>
                                {t}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            className="botao botao--aprovar botao--tabela"
                            disabled={ocupado}
                            onClick={() => void executar(() => apiFinanceiro.darBaixa(c.id, metodo), `Baixa registrada para o apartamento ${c.apartamento}.`)}
                          >
                            Confirmar baixa
                          </button>
                          <button type="button" className="botao botao--sec botao--tabela" onClick={() => setAcao(null)}>
                            Voltar
                          </button>
                        </div>
                      ) : (
                        <div className="linha-acao">
                          <button type="button" className="botao botao--sec botao--tabela" disabled={ocupado || !!informado} onClick={() => abrirEdicao(c)}>
                            Editar
                          </button>
                          <button type="button" className="botao botao--sec botao--tabela" disabled={ocupado} onClick={() => setAcao({ id: c.id, tipo: 'baixa' })}>
                            Dar baixa
                          </button>
                          <button type="button" className="botao botao--sec botao--tabela" disabled={ocupado} onClick={() => excluir(c)}>
                            Excluir
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
