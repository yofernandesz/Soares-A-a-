import { ArrowLeft, ExternalLink, Eye, EyeOff, LogOut, RotateCcw, Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { catalog, getProduct, groupsOf } from '../data/catalog'
import { editable, MAX_TEXT, type Edits } from '../lib/edits'
import { enabled } from '../lib/firebase'
import { formatBRL, priceVaries, startingPrice } from '../lib/pricing'
import { normalize } from '../lib/text'
import type { OptionGroup, Product } from '../types'
import { load, login, logout, PanelError, resetPassword, resume, save, SessionError } from './api'
import { current, review, show, type Draft } from './form'

const ed = editable(catalog)
const usedBy = new Map(catalog.groups.map((g) => [g.id, catalog.products.filter((p) => p.groups.includes(g.id))]))
const isSize = (g: OptionGroup) => g.min > 0 && g.options.every((o) => (ed.base.get(`o:${g.id}:${o.id}`) as number) > 0)
const keysOf = (p: Product) => {
  const own = [...ed.targets.keys()].filter((k) => k.startsWith(`p:${p.id}:`))
  return [...own, ...p.groups.flatMap((g) => [...ed.targets.keys()].filter((k) => k.startsWith(`g:${g}:`) || k.startsWith(`o:${g}:`)))]
}
const message = (e: unknown) => (e instanceof PanelError ? e.message : 'Algo deu errado. Tente de novo.')
const Brand = () => <span className="logo"><img src="../fotos/logo.webp" alt="" width="42" height="42" /><span className="logo-text">Soares<span> Açaí</span></span></span>

function Login({ notice, onEnter }: { notice: string; onEnter: (email: string) => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(notice)
  const [info, setInfo] = useState('')
  const run = async (f: () => Promise<void>) => {
    setBusy(true); setError(''); setInfo('')
    try { await f() } catch (e) { setError(message(e)) } finally { setBusy(false) }
  }
  const submit = (e: FormEvent) => { e.preventDefault(); void run(async () => onEnter(await login(email.trim(), password))) }
  const forgot = () => {
    if (!email.trim()) { setInfo(''); return setError('Digite seu e-mail acima e toque de novo em "Esqueci a senha".') }
    void run(async () => { await resetPassword(email.trim()); setInfo('Se este e-mail for de um administrador, o link para criar outra senha chega em instantes.') })
  }
  return (
    <main className="login">
      <Brand />
      <form className="login-box" onSubmit={submit}>
        <h1>Painel do cardápio</h1>
        <p>Acesso só para administradores. Os perfis são criados pelo responsável pelo site.</p>
        <div className="field"><label htmlFor="email">E-mail</label><input id="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div className="field"><label htmlFor="senha">Senha</label>
          <div className="with-btn">
            <input id="senha" type={visible ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Esconder senha' : 'Mostrar senha'}>{visible ? <EyeOff size={20} /> : <Eye size={20} />}</button>
          </div>
        </div>
        <div role="alert">{error && <p className="msg-error">{error}</p>}</div>
        <div role="status">{info && <p className="msg-info">{info}</p>}</div>
        <button className="btn btn-green" disabled={busy}>{busy ? 'Aguarde…' : 'Entrar'}</button>
        <button type="button" className="link" onClick={forgot} disabled={busy}>Esqueci a senha</button>
      </form>
      <a className="back-site" href="../">Voltar ao cardápio</a>
    </main>
  )
}

interface Ctx { edits: Edits; draft: Draft; errors: Record<string, string>; set: (k: string, v: string) => void }

function Field({ k, label, hint, long, ctx }: { k: string; label: string; hint?: string; long?: boolean; ctx: Ctx }) {
  const { edits, draft, errors, set } = ctx
  const money = ed.targets.get(k)!.type === 'money'
  const value = draft[k] ?? show(ed, k, current(ed, edits, k))
  const original = show(ed, k, ed.base.get(k)!)
  const id = `c-${k}`
  const described = [errors[k] && `${id}-e`, hint && `${id}-h`].filter(Boolean).join(' ') || undefined
  const props = { id, value, 'aria-invalid': !!errors[k], 'aria-describedby': described, onChange: (e: { target: { value: string } }) => set(k, e.target.value) }
  return (
    <div className={`field ${money ? 'is-money' : ''} ${k in draft ? 'is-dirty' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {money ? <div className="money-in-box"><span aria-hidden="true">R$</span><input {...props} inputMode="decimal" autoComplete="off" /></div>
        : long ? <textarea {...props} rows={4} maxLength={MAX_TEXT} /> : <input {...props} maxLength={MAX_TEXT} />}
      {errors[k] && <small className="field-error" id={`${id}-e`}>{errors[k]}</small>}
      {hint && <small className="hint" id={`${id}-h`}>{hint}</small>}
      {value !== original && (
        <button type="button" className="undo" onClick={() => set(k, original)} aria-label={`Voltar ao original em ${label}: ${original || 'vazio'}`}>
          <RotateCcw size={14} aria-hidden="true" /> Original: {original ? (money ? `R$ ${original}` : original.length > 60 ? `${original.slice(0, 60)}…` : original) : 'vazio'}
        </button>
      )}
    </div>
  )
}

function GroupFields({ g, p, ctx }: { g: OptionGroup; p: Product; ctx: Ctx }) {
  const others = usedBy.get(g.id)!.filter((x) => x.id !== p.id)
  return (
    <>
      {others.length > 0 && (
        <p className="shared">Vale também para {others.length === 1 ? others[0].name : `outros ${others.length} produtos: ${others.slice(0, 3).map((x) => x.name).join(', ')}${others.length > 3 ? '…' : ''}`}.</p>
      )}
      <div className="prices">{g.options.map((o) => <Field key={o.id} k={`o:${g.id}:${o.id}`} label={o.name} ctx={ctx} />)}</div>
      <Field k={`g:${g.id}:observacao`} label={`Observação de "${g.name}"`} ctx={ctx} />
    </>
  )
}

function Editor({ p, ctx }: { p: Product; ctx: Ctx }) {
  const groups = groupsOf(p)
  const sizes = groups.filter(isSize)
  const rest = groups.filter((g) => !isSize(g))
  return (
    <div className="editor">
      <header>
        <a className="round only-mobile" href="#/" aria-label="Voltar para a lista"><ArrowLeft size={20} /></a>
        <h2 tabIndex={-1} id="titulo-produto">{p.name}</h2>
        <a className="see" href={`../#/produto/${encodeURIComponent(p.id)}`} target="_blank" rel="noopener">Ver no site <ExternalLink size={16} aria-hidden="true" /></a>
      </header>
      <section>
        <h3>Textos</h3>
        <Field k={`p:${p.id}:descricao`} label="Descrição" long ctx={ctx} />
        <Field k={`p:${p.id}:observacao`} label="Observação" hint="Aparece em destaque no produto. Exemplo: Estamos sem morango." ctx={ctx} />
      </section>
      <section>
        <h3>{sizes.length ? 'Valores por tamanho' : 'Valor'}</h3>
        {ed.targets.has(`p:${p.id}:preco`) && (
          <div className="prices">
            <Field k={`p:${p.id}:preco`} label="Valor atual" ctx={ctx} />
            <Field k={`p:${p.id}:precoCheio`} label="Valor sem desconto" hint="Só em promoção: aparece riscado no site." ctx={ctx} />
          </div>
        )}
        {sizes.map((g) => <GroupFields key={g.id} g={g} p={p} ctx={ctx} />)}
      </section>
      {rest.length > 0 && (
        <section>
          <h3>Opções e adicionais</h3>
          {rest.map((g) => {
            const bad = g.options.some((o) => ctx.errors[`o:${g.id}:${o.id}`])
            return <details key={g.id} open={bad || undefined}><summary>{g.name}<small>{g.options.length} {g.options.length === 1 ? 'opção' : 'opções'}</small></summary><GroupFields g={g} p={p} ctx={ctx} /></details>
          })}
        </section>
      )}
    </div>
  )
}

const readHash = () => decodeURIComponent(location.hash.replace(/^#\/?/, ''))

function Panel({ email, onExit }: { email: string; onExit: (notice?: string) => void }) {
  const [edits, setEdits] = useState<Edits | null>(null)
  const [draft, setDraft] = useState<Draft>({})
  const [q, setQ] = useState('')
  const [id, setId] = useState(readHash)
  const [busy, setBusy] = useState(false)
  const [fail, setFail] = useState('')
  const [done, setDone] = useState('')
  const list = useRef<HTMLElement>(null)

  const begin = () => {
    setFail('')
    load().then((e) => { ed.apply(e); setEdits(e) }).catch((e) => (e instanceof SessionError ? onExit(e.message) : setFail(message(e))))
  }
  useEffect(begin, [])
  useEffect(() => {
    const f = () => { setId(readHash()); scrollTo(0, 0); requestAnimationFrame(() => document.getElementById('titulo-produto')?.focus({ preventScroll: true })) }
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [])

  const { changes, errors } = useMemo(() => review(ed, edits ?? {}, draft), [edits, draft])
  const n = Object.keys(changes).length
  const nErr = Object.keys(errors).length
  useEffect(() => {
    if (!n) return
    const f = (e: BeforeUnloadEvent) => e.preventDefault()
    addEventListener('beforeunload', f)
    return () => removeEventListener('beforeunload', f)
  }, [n > 0])

  if (!edits) return <main className="wait">{fail ? <><p role="alert">{fail}</p><button className="btn btn-purple" onClick={begin}>Tentar de novo</button></> : <p role="status">Carregando o cardápio…</p>}</main>

  const set = (k: string, v: string) => {
    setDone(''); setFail('')
    setDraft((d) => {
      const next = { ...d, [k]: v }
      if (v === show(ed, k, current(ed, edits, k))) delete next[k]
      return next
    })
  }
  const submit = async () => {
    if (nErr) {
      const k = Object.keys(errors)[0]
      const owner = catalog.products.find((p) => p.id === id && keysOf(p).includes(k)) ?? catalog.products.find((p) => keysOf(p).includes(k))!
      if (owner.id !== id) location.hash = `#/${encodeURIComponent(owner.id)}`
      return void setTimeout(() => document.getElementById(`c-${k}`)?.focus(), 80)
    }
    setBusy(true); setFail('')
    try {
      const s = await save(changes)
      ed.apply(s.edits); setEdits(s.edits); setDraft({})
      setDone('Alterações publicadas. O site já mostra os novos dados.')
    } catch (e) {
      if (e instanceof SessionError) return onExit(e.message)
      setFail(message(e))
    } finally { setBusy(false) }
  }

  const product = getProduct(id)
  const words = normalize(q).split(/\s+/).filter(Boolean)
  const match = (p: Product) => words.every((w) => normalize(`${p.name} ${p.description ?? ''}`).includes(w))
  const cats = catalog.categories.map((c) => ({ c, items: catalog.products.filter((p) => p.categoryId === c.id && match(p)) })).filter((x) => x.items.length)
  const changed = (p: Product) => [`p:${p.id}:`, ...p.groups.filter((g) => usedBy.get(g)!.length === 1).map((g) => `o:${g}:`)]
  const has = (o: object, p: Product) => { const pre = changed(p); return Object.keys(o).some((k) => pre.some((x) => k.startsWith(x))) }

  return (
    <div className={`panel ${product ? 'has-product' : ''}`}>
      <header className="bar">
        <Brand /><span className="bar-title">Painel</span>
        <span className="who">{email}</span>
        <button onClick={() => { if (!n || confirm('Há alterações que não foram salvas. Sair mesmo assim?')) { logout(); onExit() } }}><LogOut size={18} aria-hidden="true" /> Sair</button>
      </header>
      <aside ref={list} aria-label="Produtos">
        <div className="find"><Search size={18} aria-hidden="true" /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar produto" aria-label="Buscar produto" /></div>
        {cats.length === 0 && <p className="none">Nenhum produto com esse nome.</p>}
        {cats.map(({ c, items }) => (
          <section key={c.id}>
            <h2>{c.name}</h2>
            <ul>{items.map((p) => (
              <li key={p.id}>
                <a href={`#/${encodeURIComponent(p.id)}`} aria-current={p.id === id ? 'page' : undefined}>
                  <span><b>{p.name}</b>{p.notice && <small className="obs">{p.notice}</small>}
                    {(has(draft, p) || has(edits, p) || !p.available) && <small>{has(draft, p) ? <em>Não salvo</em> : has(edits, p) ? 'Editado' : ''}{!p.available && ' Esgotado'}</small>}
                  </span>
                  <span className="val">{priceVaries(groupsOf(p)) && <small>a partir de</small>}{formatBRL(startingPrice(p, groupsOf(p)))}</span>
                </a>
              </li>
            ))}</ul>
          </section>
        ))}
      </aside>
      <main>
        {product ? <Editor key={product.id} p={product} ctx={{ edits, draft, errors, set }} />
          : <div className="empty"><h1>Escolha um produto</h1><p>Você pode mudar a descrição, os valores e as observações. O que for salvo aparece no site na hora.</p></div>}
      </main>
      <div className={`save ${n || fail || done ? 'is-on' : ''}`}>
        <p role="status" className={fail ? 'is-bad' : ''}>{fail || (n ? `${n} ${n === 1 ? 'alteração' : 'alterações'} para salvar${nErr ? `, ${nErr} ${nErr === 1 ? 'precisa' : 'precisam'} de correção` : ''}` : done)}</p>
        {n > 0 && <>
          <button className="btn btn-line" disabled={busy} onClick={() => { setDraft({}); setFail('') }}>Descartar</button>
          <button className="btn btn-green" disabled={busy} onClick={submit}>{busy ? 'Salvando…' : 'Salvar'}</button>
        </>}
      </div>
    </div>
  )
}

export function Admin() {
  const [email, setEmail] = useState<string | null>(null)
  const [ready, setReady] = useState(!enabled)
  const [notice, setNotice] = useState('')
  useEffect(() => {
    if (enabled) resume().then(setEmail).catch((e) => setNotice(message(e))).finally(() => setReady(true))
  }, [])
  if (!enabled) return <main className="login"><Brand /><div className="login-box"><h1>Painel ainda não configurado</h1><p>Falta ligar o site ao projeto do Firebase. O passo a passo está em docs/painel.md, no repositório.</p></div><a className="back-site" href="../">Voltar ao cardápio</a></main>
  if (!ready) return <main className="wait"><p role="status">Conferindo seu acesso…</p></main>
  return email ? <Panel email={email} onExit={(m = '') => { setNotice(m); setEmail(null) }} /> : <Login notice={notice} onEnter={(e) => { setNotice(''); setEmail(e) }} />
}
