import { useEffect, useRef, useState, type FormEvent, type HTMLAttributes } from 'react'
import { catalog, getProduct, onlyDrinks } from '../data/catalog'
import { cart, lineUnitPrice, useCart } from '../lib/cart'
import { feeRange, lineDetails, maskPhone, missingForMinimum, orderText, validate, whatsappUrl, type Errors, type OrderForm } from '../lib/checkout'
import { storeStatus } from '../lib/hours'
import { formatBRL } from '../lib/pricing'
import { recheck } from '../lib/live'
import { close, go } from '../lib/route'
import { toast } from '../lib/toast'

const { units, payments, officialUrl, cashbackPercent } = catalog.store
const DRAFT = 'soares:contato'

// Guardado só nesta aba (sessionStorage): some quando a pessoa fecha o navegador.
function draft(): OrderForm {
  const u = units[0]
  const base: OrderForm = { mode: u && !u.delivery ? 'retirada' : 'entrega', unitId: u?.id ?? '', name: '', phone: '', street: '', number: '', district: '', complement: '', payment: '', change: '' }
  try { return { ...base, ...JSON.parse(sessionStorage.getItem(DRAFT) ?? '{}') } } catch { return base }
}

function Summary({ form }: { form?: OrderForm }) {
  const { lines, subtotal } = useCart()
  const unit = units.find((u) => u.id === form?.unitId)
  const fee = form?.mode === 'entrega' ? unit?.deliveryFee ?? null : 0
  return (
    <section className="summary" aria-label="Resumo do pedido">
      <h3>Resumo</h3>
      <ul>{lines.map((l) => (
        <li key={l.key}><span><b>{l.qty}x {getProduct(l.productId)?.name}</b>{lineDetails(l).map((d) => <small key={d}>{d}</small>)}{l.note && <small>Obs.: {l.note}</small>}</span><span>{formatBRL(lineUnitPrice(l) * l.qty)}</span></li>
      ))}</ul>
      <p className="sum"><span>Subtotal</span><span>{formatBRL(subtotal)}</span></p>
      {form?.mode === 'entrega' && <p className="sum"><span>Entrega</span><span>{fee === null ? (unit ? feeRange(unit) : 'A confirmar pela loja') : fee === 0 ? 'Grátis' : formatBRL(fee)}</span></p>}
      <p className="sum total"><span>Total{fee === null && ' sem entrega'}</span><span>{formatBRL(subtotal + (fee ?? 0))}</span></p>
    </section>
  )
}

/** Sem WhatsApp cadastrado: não há como enviar daqui, então a compra termina no canal oficial. */
function OfficialChannel() {
  const { lines } = useCart()
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    const text = lines.map((l) => [`${l.qty}x ${getProduct(l.productId)?.name}`, ...lineDetails(l), l.note && `Obs.: ${l.note}`].filter(Boolean).join('\n  ')).join('\n')
    try { await navigator.clipboard.writeText(text); setCopied(true) } catch { toast('Não foi possível copiar. O resumo continua aqui na tela.') }
  }
  return (
    <>
      <div className="bag-body">
        <p className="notice">O pedido é concluído no canal oficial da loja. Sua sacola não vai junto: copie o resumo e refaça as escolhas por lá.</p>
        <Summary />
      </div>
      <div className="bag-foot">
        <button className="btn btn-ghost grow" onClick={copy}>{copied ? 'Resumo copiado' : 'Copiar resumo'}</button>
        <a className="btn btn-green grow" href={officialUrl} target="_blank" rel="noopener">Abrir canal oficial</a>
      </div>
    </>
  )
}

export function Checkout() {
  const { lines, subtotal } = useCart()
  const [f, setF] = useState(draft)
  const [errors, setErrors] = useState<Errors>({})
  const [sent, setSent] = useState(false)
  // A sacola pode estar aberta há horas: confere os preços antes de escrever o pedido.
  const before = useRef(subtotal)
  useEffect(() => { void recheck() }, [])
  useEffect(() => {
    if (subtotal !== before.current) toast('A loja atualizou os preços. Confira o total.')
    before.current = subtotal
  }, [subtotal])
  const unit = units.find((u) => u.id === f.unitId)
  if (!unit?.whatsapp) return <OfficialChannel />

  const status = storeStatus(unit)
  const missing = missingForMinimum(unit, subtotal, f.mode)
  const drinksOnly = f.mode === 'entrega' && onlyDrinks(lines.map((l) => l.productId))
  const tiers = unit.deliveryTiers ?? []
  const eta = f.mode === 'entrega' ? (tiers.length ? [tiers[0].minutes[0], tiers.at(-1)!.minutes[1]] : null) : unit.pickupMinutes
  const set = (k: keyof OrderForm, v: string) => {
    const next = { ...f, [k]: v } as OrderForm
    setF(next)
    if (errors[k]) setErrors({ ...errors, [k]: undefined })
    try { sessionStorage.setItem(DRAFT, JSON.stringify(next)) } catch { /* segue sem rascunho */ }
  }
  const field = (k: keyof OrderForm, label: string, extra: HTMLAttributes<HTMLInputElement> & { autoComplete?: string; type?: string } = {}) => (
    <div className={`field f-${k}`}>
      <label htmlFor={`f-${k}`}>{label}</label>
      <input id={`f-${k}`} value={f[k]} onChange={(e) => set(k, k === 'phone' ? maskPhone(e.target.value) : e.target.value)} aria-invalid={!!errors[k]} aria-describedby={errors[k] ? `e-${k}` : undefined} {...extra} />
      {errors[k] && <small className="field-error" id={`e-${k}`}>{errors[k]}</small>}
    </div>
  )
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (missing || drinksOnly) return
    const errs = validate(f, payments.length > 0)
    setErrors(errs)
    const first = Object.keys(errs)[0]
    if (first) return document.getElementById(`f-${first}`)?.focus()
    window.open(whatsappUrl(unit.whatsapp!, orderText(lines, f, unit)), '_blank', 'noopener')
    setSent(true)
  }

  if (sent)
    return (
      <div className="bag-empty">
        <h3>Falta enviar no WhatsApp</h3>
        <p>Abrimos a conversa com o pedido escrito. Ele só chega à loja depois que você tocar em enviar, e só vale quando a loja responder confirmando.</p>
        <a className="btn btn-purple" href={whatsappUrl(unit.whatsapp, orderText(lines, f, unit))} target="_blank" rel="noopener">Abrir a conversa de novo</a>
        <button className="btn btn-ghost" onClick={() => setSent(false)}>Alterar o pedido</button>
        <button className="link" onClick={() => { cart.clear(); close() }}>Já enviei, esvaziar a sacola</button>
      </div>
    )

  return (
    <form className="checkout" onSubmit={submit} noValidate>
      <div className="bag-body">
        {status && !status.open && <p className="notice">A loja está fechada agora. {status.text}.</p>}
        {units.length > 1 && (
          <label className="field"><span>Unidade</span>
            <select value={f.unitId} onChange={(e) => set('unitId', e.target.value)}>{units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
          </label>
        )}
        {unit.delivery && unit.pickup && (
          <fieldset className="seg"><legend className="sr">Como você quer receber</legend>
            {(['entrega', 'retirada'] as const).map((k) => <label key={k} className={f.mode === k ? 'is-on' : ''}><input type="radio" name="mode" checked={f.mode === k} onChange={() => set('mode', k)} />{k === 'entrega' ? 'Entrega' : 'Retirar na loja'}</label>)}
          </fieldset>
        )}
        {f.mode === 'retirada' && unit.address && <p className="notice">Retire em {unit.address}.</p>}
        {eta && <p className="eta">{f.mode === 'entrega' ? 'Entrega' : 'Pronto'} em {eta[0]} a {eta[1]} minutos, segundo a loja.</p>}
        <div className="fields">
          {field('name', 'Nome', { autoComplete: 'name' })}
          {field('phone', 'Telefone com DDD', { autoComplete: 'tel-national', inputMode: 'tel', type: 'tel' })}
          {f.mode === 'entrega' && <>
            {field('street', 'Rua', { autoComplete: 'address-line1' })}
            {field('number', 'Número')}
            {field('district', 'Bairro', { autoComplete: 'address-level3' })}
            {field('complement', 'Complemento (opcional)', { autoComplete: 'address-line2' })}
          </>}
        </div>
        {payments.length > 0 && (
          <fieldset className="pay"><legend>Pagamento na entrega ou retirada</legend>
            {payments.map((x, i) => <label key={x} className={f.payment === x ? 'is-on' : ''}><input id={i ? undefined : 'f-payment'} type="radio" name="pay" checked={f.payment === x} onChange={() => set('payment', x)} />{x}</label>)}
            {errors.payment && <small className="field-error">{errors.payment}</small>}
          </fieldset>
        )}
        {/dinheiro/i.test(f.payment) && field('change', 'Troco para quanto? (opcional)', { inputMode: 'decimal' })}
        <Summary form={f} />
        <p className="alt-channel">Prefere pagar online? <a href={officialUrl} target="_blank" rel="noopener">Peça pelo canal oficial</a>{cashbackPercent ? `, que anuncia ${cashbackPercent}% de cashback` : ''}. A sacola daqui não é levada para lá.</p>
      </div>
      <div className="bag-foot">
        {drinksOnly
          ? <><p className="notice" role="status">A loja não entrega pedidos só de bebidas. Inclua um açaí ou escolha retirar.</p>
              <button type="button" className="btn btn-green grow" onClick={close}>Escolher um açaí</button></>
          : missing > 0
          ? <><p className="notice" role="status">Faltam {formatBRL(missing)} para o pedido mínimo de {formatBRL(unit.minOrder!)} na entrega.</p>
              <button type="button" className="btn btn-green grow" onClick={() => go('sacola')}>Adicionar mais itens</button></>
          : <button className="btn btn-green grow" type="submit">Enviar pedido pelo WhatsApp</button>}
      </div>
    </form>
  )
}
