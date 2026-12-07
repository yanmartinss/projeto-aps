import { useState, type FormEvent } from 'react'
import { api, apiParecidas } from '../api'
import { Urgencia } from '../components/Urgencia'
import { dataCurta } from '../format'
import { CATEGORIAS, STATUS, type Ocorrencia, type ResultadoParecidas } from '../types'

export function Registrar() {
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [etapa, setEtapa] = useState<'parecidas' | 'registro' | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [recibo, setRecibo] = useState<Ocorrencia | null>(null)
  const [parecidas, setParecidas] = useState<ResultadoParecidas | null>(null)
  const [desistiu, setDesistiu] = useState(false)

  async function registrar() {
    setEnviando(true)
    setEtapa('registro')
    setErro(null)
    try {
      const criada = await api.criar(texto.trim())
      setRecibo(criada)
      setTexto('')
      setParecidas(null)
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível enviar.')
    } finally {
      setEnviando(false)
      setEtapa(null)
    }
  }

  /** Primeiro procura chamados parecidos em aberto (IA local); se houver, pergunta antes de registrar. */
  async function enviar(e: FormEvent) {
    e.preventDefault()
    setRecibo(null)
    setDesistiu(false)
    setErro(null)
    setEnviando(true)
    setEtapa('parecidas')
    try {
      const r = await apiParecidas.doTexto(texto.trim())
      if (r.itens.length > 0) {
        setParecidas(r)
        setEnviando(false)
        setEtapa(null)
        return
      }
    } catch {
      // IA local fora do ar: a verificação é só uma ajuda, o registro segue normalmente.
    }
    await registrar()
  }

  function naoRegistrar() {
    setParecidas(null)
    setTexto('')
    setDesistiu(true)
  }

  const curto = texto.trim().length < 5

  return (
    <section className="tela" aria-labelledby="t-registrar">
      <h1 className="titulo" id="t-registrar">
        O que aconteceu no condomínio?
      </h1>
      <p className="lead">
        Conte com suas palavras. Quanto mais exato o local e o horário, mais rápido o síndico resolve.
      </p>

      <form className="form" onSubmit={enviar}>
        <div className="campo">
          <label htmlFor="relato">Relato</label>
          <textarea
            id="relato"
            value={texto}
            maxLength={2000}
            onChange={(e) => {
              setTexto(e.target.value)
              setParecidas(null)
            }}
            aria-describedby="relato-ajuda"
            placeholder="Ex.: Vazamento no teto da garagem do bloco B, molhando os carros."
          />
          <p className="ajuda" id="relato-ajuda">
            Cite o bloco ou apartamento, se souber. Até 2000 caracteres.
          </p>
        </div>

        {erro && (
          <p className="erro" role="alert">
            {erro}
          </p>
        )}

        {!parecidas && (
          <div className="linha-acao">
            <button className="botao" type="submit" disabled={enviando || curto}>
              {enviando ? 'Enviando…' : 'Enviar ocorrência'}
            </button>
            {enviando && (
              <p className="aviso" role="status">
                <span className="pulso" aria-hidden="true" />
                {etapa === 'parecidas' ? 'Procurando chamados parecidos já abertos…' : 'Classificando o relato. Pode levar alguns segundos.'}
              </p>
            )}
          </div>
        )}
      </form>

      {parecidas && (
        <div className="parecidas" role="region" aria-labelledby="t-parecidas">
          <h2 id="t-parecidas">Esse problema pode já ter sido relatado</h2>
          <p className="ajuda">
            Encontramos {parecidas.itens.length === 1 ? 'um chamado em aberto parecido' : `${parecidas.itens.length} chamados em aberto parecidos`} com o seu
            relato. Se for o mesmo problema, não precisa registrar de novo: o síndico já está acompanhando.
          </p>
          <ul className="lista-parecidas">
            {parecidas.itens.map((p) => (
              <li key={p.id}>
                <div>
                  <strong>{p.resumo}</strong>
                  <p className="ajuda">
                    {p.categoria ? CATEGORIAS[p.categoria] : 'Sem categoria'} · {STATUS[p.status]} · aberto em {dataCurta(p.criadaEm)}
                  </p>
                </div>
                <span className="similaridade" title="Quanto o texto se parece com o seu relato">
                  {Math.round(p.similaridade * 100)}% parecido
                </span>
              </li>
            ))}
          </ul>
          <p className="ajuda ia-local">
            Comparação feita pela IA local do condomínio ({parecidas.modelo.replace('ollama:', '')}, no próprio servidor): seu relato não é enviado para
            nenhum serviço na internet.
          </p>
          <div className="linha-acao">
            <button type="button" className="botao botao--sec" onClick={naoRegistrar}>
              É o mesmo problema, não registrar
            </button>
            <button type="button" className="botao" disabled={enviando} onClick={() => void registrar()}>
              {enviando ? 'Enviando…' : 'É outro problema, registrar mesmo assim'}
            </button>
          </div>
        </div>
      )}

      {desistiu && (
        <p className="ok" role="status">
          Combinado, nada foi registrado. Você pode acompanhar o andamento pelo síndico ou pelo mural de comunicados.
        </p>
      )}

      {recibo && (
        <div className="recibo" role="status">
          <h2>Ocorrência registrada</h2>
          {recibo.classificada ? (
            <dl>
              <dt>Resumo</dt>
              <dd>{recibo.resumo}</dd>
              <dt>Categoria</dt>
              <dd>{recibo.categoria ? CATEGORIAS[recibo.categoria] : '—'}</dd>
              <dt>Urgência</dt>
              <dd>
                <Urgencia valor={recibo.urgencia} />
              </dd>
            </dl>
          ) : (
            <p className="ajuda">
              A classificação automática não funcionou desta vez. O síndico vai revisar o relato
              manualmente.
            </p>
          )}
        </div>
      )}
    </section>
  )
}
