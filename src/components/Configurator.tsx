import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { Check } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { familyOf, getProduct, groupsOf, sizesOf } from '../data/catalog'
import { cart, MAX_QTY } from '../lib/cart'
import { carrySelections, countIn, formatBRL, initialSelections, isValid, missingIn, setOption, startingPrice, unitPrice } from '../lib/pricing'
import { enter } from '../lib/enter'
import { close, go } from '../lib/route'
import { compose, KIND_LABEL, sections, visualOf } from '../lib/visuals'
import type { CartLine, Option, OptionGroup, Product, Selections } from '../types'
import { Art } from './Art'
import { Money, Stepper } from './bits'
import { Cup, SpriteIcon } from './Cup'
import { Sheet } from './Sheet'
import { toast } from '../lib/toast'

type Step = { id: string; label: string; groups: OptionGroup[]; sizes?: Product[] }

function buildSteps(p: Product, groups: OptionGroup[]): Step[] {
  const family = familyOf(p)
  const size = groups.filter((g) => g.kind === 'tamanho')
  const base = groups.filter((g) => g.kind === 'base')
  const rest = groups.filter((g) => !['tamanho', 'base', 'detalhe'].includes(g.kind ?? ''))
  const extrasOnly = rest.every((g) => g.min === 0)
  return [
    ...(family.length > 1 || size.length ? [{ id: 'tamanho', label: 'Tamanho', groups: size, sizes: family.length > 1 ? family : undefined }] : []),
    ...(base.length ? [{ id: 'base', label: p.builder ? 'Base' : 'Sabor', groups: base }] : []),
    ...(rest.length ? [{ id: 'complementos', label: extrasOnly ? 'Adicionais' : 'Complementos', groups: rest }] : []),
    { id: 'resumo', label: 'Resumo', groups: groups.filter((g) => g.kind === 'detalhe') },
  ]
}

function OptionTile({ g, o, sel, onSet, onBlocked }: { g: OptionGroup; o: Option; sel: Selections; onSet: (id: string, q: number) => void; onBlocked: () => void }) {
  const qty = sel[g.id]?.[o.id] ?? 0
  const out = o.available === false
  const single = g.min === 1 && g.max === 1
  const full = !single && g.max > 1 && countIn(sel, g.id) >= g.max
  const multi = (o.max ?? 1) > 1
  const v = visualOf(o.name)
  const icon = o.image ? <img src={o.image} alt="" loading="lazy" decoding="async" width="48" height="48" />
    : v.sprite && v.sprite !== 'generico' ? <SpriteIcon sprite={v.sprite} />
    : v.layer || v.drizzle ? <i style={{ background: v.layer ?? v.drizzle }} /> : null
  return (
    <div className={`opt ${qty ? 'is-on' : ''} ${out ? 'is-out' : full && !qty ? 'is-full' : ''}`}>
      <label>
        <input
          type={single ? 'radio' : 'checkbox'} name={g.id} checked={qty > 0} disabled={out}
          onChange={() => { if (qty && !single) onSet(o.id, 0); else if (full) onBlocked(); else onSet(o.id, 1) }}
        />
        {icon && <span className={`opt-icon ${v.sprite && ['po', 'coco', 'chantilly', 'marshmallow'].includes(v.sprite) ? 'is-pale' : ''}`}>{icon}</span>}
        <span className="opt-text">
          <b>{o.name}</b>
          {o.description && <small>{o.description}</small>}
          {(out || o.price > 0) && <small className="opt-price">{out ? 'Esgotado' : `+ ${formatBRL(o.price)}`}</small>}
        </span>
        {!(multi && qty > 0) && <span className="tick" aria-hidden="true">{qty > 0 && <Check size={15} strokeWidth={3.2} />}</span>}
      </label>
      {multi && qty > 0 && <Stepper value={qty} label={o.name} canAdd={!full && qty < (o.max ?? 1)} onChange={(n) => onSet(o.id, n)} />}
    </div>
  )
}

function Group({ g, sel, set, alert, base = 0 }: { g: OptionGroup; base?: number; sel: Selections; set: (g: OptionGroup, id: string, q: number) => void; alert: number }) {
  const [blocked, setBlocked] = useState(0)
  const n = countIn(sel, g.id)
  const miss = missingIn(g, sel)
  const rule = g.min === g.max ? `Escolha ${g.max}` : g.min > 0 ? `Escolha de ${g.min} a ${g.max}` : `Até ${g.max}`
  if (g.kind === 'tamanho')
    return (
      <fieldset className="group" id={`g-${g.id}`}>
        <legend><span className="group-name">Escolha seu tamanho</span></legend>
        {alert > 0 && miss > 0 && <p className="field-error" role="alert">Escolha um tamanho para continuar.</p>}
        <div className="size-opts">
          {g.options.map((o) => (
            <label key={o.id} className={`size ${sel[g.id]?.[o.id] ? 'is-on' : ''} ${o.available === false ? 'is-out' : ''}`}>
              <input type="radio" name={g.id} checked={!!sel[g.id]?.[o.id]} disabled={o.available === false} onChange={() => set(g, o.id, 1)} />
              <span><b>{o.name}</b>{o.description && <small>{o.description}</small>}</span>
              <span className="size-price">{o.available === false ? 'Esgotado' : formatBRL(o.price + base)}</span>
            </label>
          ))}
        </div>
      </fieldset>
    )
  return (
    <fieldset className="group" id={`g-${g.id}`}>
      <legend>
        <span className="group-name">{g.name}</span>
        <span className="group-rule">{rule}{g.min === 0 && ', opcional'}</span>
        {g.max > 1 && <span key={`${blocked}-${alert}`} className={`count ${n >= g.max ? 'is-full' : ''} ${(blocked || (alert && miss)) ? 'shake' : ''}`} aria-live="polite">
          <span className="sr">Selecionados: </span>{n} de {g.max}
        </span>}
      </legend>
      {g.note && <p className="group-note">{g.note}</p>}
      {alert > 0 && miss > 0 && <p className="field-error" role="alert">{miss === 1 ? 'Falta escolher 1 opção aqui.' : `Faltam ${miss} opções aqui.`}</p>}
      {blocked > 0 && n >= g.max && g.max > 1 && <p className="hint" role="status">Você já escolheu {g.max}. Retire uma opção para trocar.</p>}
      {sections(g).map((s) => (
        <div key={s.kind ?? 'all'} className="opts-block">
          {s.kind && <h4>{KIND_LABEL[s.kind]}</h4>}
          <div className="opts">
            {s.options.map((o) => <OptionTile key={o.id} g={g} o={o} sel={sel} onSet={(id, q) => { setBlocked(0); set(g, id, q) }} onBlocked={() => setBlocked((x) => x + 1)} />)}
          </div>
        </div>
      ))}
    </fieldset>
  )
}

/** Volume escolhido até agora, para o copo crescer junto com o tamanho. */
function volume(product: Product, groups: OptionGroup[], sel: Selections) {
  const g = groups.find((x) => x.kind === 'tamanho')
  const all = [...familyOf(product).map((p) => p.volumeMl ?? 0), ...(g?.options ?? []).map((o) => o.volumeMl ?? 0)]
  const now = g?.options.find((o) => sel[g.id]?.[o.id])?.volumeMl ?? product.volumeMl
  const max = Math.max(...all)
  return now && max ? Math.cbrt(now / max) : 1
}

function Stage({ product, groups, sel }: { product: Product; groups: OptionGroup[]; sel: Selections }) {
  const own = groups.filter((g) => /\bcopo\s*\d/i.test(g.name))
  const comps = useMemo(
    () => (own.length > 1 ? own.map((g) => compose([g, ...groups.filter((x) => x.kind === 'base')], sel)) : [compose(groups, sel)]),
    [groups, sel],
  )
  if (!product.builder) return <div className={`stage-art ${product.image ? 'stage-photo' : ''}`}><Art product={product} eager sizes="(min-width: 860px) 460px, 100vw" /></div>
  const scale = volume(product, groups, sel)
  return (
    <>
      <div className={`stage-art stage-cups n${comps.length}`}>
        {comps.map((c, i) => <Cup key={i} comp={c} scale={scale} animate />)}
      </div>
      <p className="stage-note">Ilustração das suas escolhas. A montagem real pode variar.</p>
    </>
  )
}

/** Atalhos entre os grupos quando a etapa é longa. */
function Jump({ groups, sel, box }: { groups: OptionGroup[]; sel: Selections; box: RefObject<HTMLDivElement | null> }) {
  if (groups.length < 4) return null
  const to = (id: string, bar: number) => {
    const el = document.getElementById(`g-${id}`)
    const b = box.current
    if (el && b) b.scrollTo({ top: b.scrollTop + el.getBoundingClientRect().top - b.getBoundingClientRect().top - bar - 10, behavior: 'smooth' })
  }
  return (
    <nav className="jump" aria-label="Grupos desta etapa">
      {groups.map((g) => { const n = countIn(sel, g.id); return <button key={g.id} className={n ? 'has' : ''} onClick={(e) => to(g.id, e.currentTarget.parentElement!.offsetHeight)}>{g.name}{n > 0 && <b>{n}</b>}</button> })}
    </nav>
  )
}

/** Economia real: compara dois avulsos de 500 ml com o combo da loja. */
function ComboHint({ product }: { product: Product }) {
  const combo = product.comboId ? getProduct(product.comboId) : undefined
  const one = sizesOf(product).find((s) => s.volumeMl === 500)
  if (!combo?.available || !one || one.price * 2 <= combo.price) return null
  return (
    <button className="combo-hint" onClick={() => go(`produto/${encodeURIComponent(combo.id)}`)}>
      <span><b>Vai dividir? {combo.name} por {formatBRL(combo.price)}</b><small>Dois avulsos de 500 ml sairiam por {formatBRL(one.price * 2)}, sem adicionais.</small></span>
      <span className="combo-save">Economize {formatBRL(one.price * 2 - combo.price)}</span>
    </button>
  )
}

export function Configurator({ product: initial, line, size }: { product: Product; line?: CartLine; size?: string }) {
  const [pid, setPid] = useState(initial.id)
  const product = getProduct(pid)!
  const groups = useMemo(() => groupsOf(product), [product])
  const steps = useMemo(() => buildSteps(product, groups), [product, groups])
  const [sel, setSel] = useState<Selections>(() => {
    if (line) return line.selections
    const first = initialSelections(groups)
    const g = groups.find((x) => x.kind === 'tamanho')
    return g && size ? setOption(first, g, size, 1) : first
  })
  const [[at, dir], setAt] = useState<[number, number]>([line ? steps.length - 1 : 0, 1])
  const [qty, setQty] = useState(line?.qty ?? 1)
  const [note, setNote] = useState(line?.note ?? '')
  const [alert, setAlert] = useState(0)
  const body = useRef<HTMLDivElement>(null)
  const step = steps[Math.min(at, steps.length - 1)]
  const last = step.id === 'resumo'
  const picked = groups.filter((g) => g.kind !== 'detalhe' && countIn(sel, g.id) > 0)
  const missingSize = groups.some((g) => g.kind === 'tamanho' && missingIn(g, sel) > 0)
  const total = unitPrice(product, groups, sel) * qty

  const moved = useRef(false)
  useEffect(() => {
    body.current?.scrollTo({ top: 0 })
    if (moved.current) body.current?.focus({ preventScroll: true })
    moved.current = true
  }, [at])

  const goTo = (i: number) => { setAlert(0); setAt([i, i > at ? 1 : -1]) }
  /** Só avança se as etapas anteriores estiverem completas; senão mostra o que falta. */
  const advance = (target: number) => {
    const bad = steps.slice(0, target).findIndex((s) => s.groups.some((g) => missingIn(g, sel) > 0))
    if ((bad === -1 || target <= at) && target < steps.length) return goTo(target)
    if (bad !== at) setAt([bad, bad > at ? 1 : -1])
    setAlert((x) => x + 1)
    const g = steps[bad].groups.find((x) => missingIn(x, sel) > 0)!
    setTimeout(() => document.getElementById(`g-${g.id}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 60)
  }
  const changeSize = (p: Product) => {
    if (p.id === pid) return
    const next = groupsOf(p)
    const carried = carrySelections(groups, next, sel)
    const before = groups.reduce((n, g) => n + countIn(sel, g.id), 0)
    const after = next.reduce((n, g) => n + countIn(carried, g.id), 0)
    if (after < before) toast('Este tamanho aceita menos opções. Confira os complementos.')
    setSel({ ...initialSelections(next), ...carried })
    setPid(p.id)
  }
  const submit = () => {
    if (!isValid(groups, sel)) return advance(steps.length)
    const item = { productId: pid, selections: sel, qty, note: note.trim() }
    if (line) { cart.replace(line.key, item); go('sacola'); toast('Item atualizado na sacola.') }
    else { cart.add(item); close(); toast(`${product.name} está na sacola.`, { label: 'Ver sacola', run: () => go('sacola') }) }
  }

  return (
    <Sheet label={steps.length > 1 ? `Montar ${product.name}` : product.name} variant="center" onClose={() => (line ? go('sacola') : close())}>
      <div className={`cfg ${last ? 'is-last' : ''} ${steps.length === 1 ? 'is-simple' : ''}`}>
        <div className="stage"><Stage product={product} groups={groups} sel={sel} /></div>
        <div className="cfg-main">
          {steps.length > 1 && (
            <ol className="steps" aria-label="Etapas">
              {steps.map((s, i) => (
                <li key={s.id}>
                  <button aria-current={i === at ? 'step' : undefined} className={i < at ? 'is-done' : ''} onClick={() => advance(i)}>
                    <span className="dot">{i < at ? <Check size={13} strokeWidth={3.4} /> : i + 1}</span><span className="step-label">{s.label}</span>
                  </button>
                </li>
              ))}
            </ol>
          )}
          <div className="cfg-body" ref={body} tabIndex={-1}>
            <AnimatePresence mode="popLayout" initial={false} custom={dir}>
              <m.div key={step.id} initial={enter({ opacity: 0, x: dir * 36 })} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -36 }} transition={{ duration: 0.24, ease: [0.2, 0.8, 0.2, 1] }}>
                {step.sizes && (
                  <fieldset className="group">
                    <legend><span className="group-name">Escolha seu tamanho</span></legend>
                    <div className="size-opts">
                      {step.sizes.map((p) => (
                        <label key={p.id} className={`size ${p.id === pid ? 'is-on' : ''} ${p.available ? '' : 'is-out'}`}>
                          <input type="radio" name="tamanho" checked={p.id === pid} disabled={!p.available} onChange={() => changeSize(p)} />
                          <span><b>{p.sizeLabel ?? p.name}</b>{p.description ? <small>{p.description}</small> : limitText(p)}</span>
                          <span className="size-price">{p.originalPrice && <s>{formatBRL(p.originalPrice)}</s>}{p.available ? formatBRL(p.price) : 'Esgotado'}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}
                {!last && <Jump groups={step.groups} sel={sel} box={body} />}
                {!last && step.id === 'tamanho' && product.notice && <p className="notice">{product.notice}.</p>}
                {!last && step.groups.map((g) => <Group key={g.id} g={g} base={product.price} sel={sel} alert={alert} set={(gr, id, q) => { setAlert(0); setSel((s) => setOption(s, gr, id, q)) }} />)}
                {last && (
                  <div className="review">
                    <h2>{product.name}</h2>
                    {product.description && <p className="review-desc">{product.description}</p>}
                    {product.notice && <p className="notice">{product.notice}.</p>}
                    {!line && <ComboHint product={product} />}
                    {step.groups.map((g) => <Group key={g.id} g={g} sel={sel} alert={alert} set={(gr, id, q) => { setAlert(0); setSel((s) => setOption(s, gr, id, q)) }} />)}
                    {picked.length > 0 && (
                      <dl>
                        {picked.map((g) => {
                          const picks = g.options.filter((o) => sel[g.id]?.[o.id])
                          return (
                            <div key={g.id}>
                              <dt>{g.name}<button onClick={() => goTo(steps.findIndex((s) => s.groups.includes(g)))} aria-label={`Alterar ${g.name}`}>Alterar</button></dt>
                              {picks.map((o) => {
                                const n = sel[g.id][o.id]
                                return <dd key={o.id}><span>{n > 1 && `${n}x `}{o.name}</span>{o.price > 0 && <span>{g.kind !== 'tamanho' && '+ '}{formatBRL(o.price * n)}</span>}</dd>
                              })}
                            </div>
                          )
                        })}
                      </dl>
                    )}
                    <label className="field">
                      <span>Observações</span>
                      <textarea value={note} maxLength={140} rows={2} onChange={(e) => setNote(e.target.value)} placeholder="Ex.: morango separado" />
                      <small>{140 - note.length} caracteres restantes</small>
                    </label>
                  </div>
                )}
              </m.div>
            </AnimatePresence>
          </div>
          <div className="cfg-foot">
            {last ? <Stepper value={qty} min={1} max={MAX_QTY} onChange={setQty} label={product.name} />
              : <div className="foot-total"><small>{missingSize ? 'A partir de' : 'Total'}</small><Money value={missingSize ? startingPrice(product, groups) : total} /></div>}
            {last
              ? <button className="btn btn-green grow" onClick={submit}><span>{line ? 'Salvar' : 'Adicionar'}</span><Money value={total} /></button>
              : <>
                  {at > 0 && <button className="btn btn-ghost" onClick={() => goTo(at - 1)}>Voltar</button>}
                  <button className="btn btn-green grow" onClick={() => advance(at + 1)}>Continuar</button>
                </>}
          </div>
        </div>
      </div>
    </Sheet>
  )
}

/** Mostra quantos complementos o tamanho aceita, direto da regra cadastrada. */
function limitText(p: Product) {
  const g = groupsOf(p).find((x) => x.kind !== 'base' && x.kind !== 'tamanho' && x.options.some((o) => o.price === 0))
  return g ? <small>Até {g.max} {g.name.toLowerCase()}</small> : null
}

