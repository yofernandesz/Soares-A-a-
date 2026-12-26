import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { ArrowLeft, Plus } from 'lucide-react'
import { catalog, getProduct } from '../data/catalog'
import { cart, lineUnitPrice, MAX_QTY, useCart } from '../lib/cart'
import { lineDetails } from '../lib/checkout'
import { formatBRL } from '../lib/pricing'
import { close, go, scrollToId } from '../lib/route'
import type { CartLine } from '../types'
import { Art } from './Art'
import { Money, Stepper } from './bits'
import { Checkout } from './Checkout'
import { Sheet } from './Sheet'
import { toast } from '../lib/toast'

function Line({ line, index }: { line: CartLine; index: number }) {
  const p = getProduct(line.productId)!
  const setQty = (n: number) => {
    cart.setQty(line.key, n)
    if (n < 1) toast(`${p.name} saiu da sacola.`, { label: 'Desfazer', run: () => cart.restore(line, index) })
  }
  return (
    <m.li layout="position" className="line" initial={false} exit={{ opacity: 0, x: 60 }} transition={{ duration: 0.22 }}>
      <div className="line-art"><Art product={p} /></div>
      <div className="line-main">
        <h3>{p.name}</h3>
        {lineDetails(line).map((d) => <p key={d}>{d}</p>)}
        {line.note && <p>Obs.: {line.note}</p>}
        <div className="line-foot">
          <Stepper value={line.qty} max={MAX_QTY} onChange={setQty} label={p.name} trash />
          <button className="link" onClick={() => go(`editar/${line.key}`)} aria-label={`Editar ${p.name}`}>Editar</button>
          <Money value={lineUnitPrice(line) * line.qty} />
        </div>
      </div>
    </m.li>
  )
}

function Suggestions({ lines }: { lines: CartLine[] }) {
  const ids = new Set(catalog.categories.filter((c) => c.suggest).map((c) => c.id))
  const has = new Set(lines.map((l) => l.productId))
  const items = catalog.products.filter((p) => ids.has(p.categoryId) && p.available && !has.has(p.id)).slice(0, 6)
  if (!items.length) return null
  return (
    <section className="suggest" aria-labelledby="h-sug">
      <h3 id="h-sug">Para acompanhar</h3>
      <ul>
        {items.map((p) => (
          <li key={p.id}>
            <button aria-label={`Adicionar ${p.name}, ${formatBRL(p.price)}`} onClick={() => (p.groups.length ? go(`produto/${encodeURIComponent(p.id)}`) : cart.add({ productId: p.id, selections: {}, qty: 1, note: '' }))}>
              <span className="suggest-art"><Art product={p} /><Plus size={16} aria-hidden="true" /></span>
              <b>{p.name}</b><span>{formatBRL(p.price)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function Bag({ view }: { view: 'sacola' | 'pedido' }) {
  const { lines, subtotal, savings, count } = useCart()
  const checkout = view === 'pedido' && count > 0
  return (
    <Sheet label={checkout ? 'Finalizar pedido' : 'Sacola'} variant="side" onClose={close}>
      <div className="bag-head">
        {checkout && <button className="round" onClick={() => go('sacola')} aria-label="Voltar para a sacola"><ArrowLeft size={20} /></button>}
        <h2>{checkout ? 'Finalizar pedido' : 'Sua sacola'}</h2>
      </div>
      {checkout ? <Checkout /> : count === 0 ? (
        <div className="bag-empty">
          <h3>Sua sacola está vazia</h3>
          <p>Escolha um produto do cardápio e ele aparece aqui.</p>
          <button className="btn btn-purple" onClick={() => { close(); setTimeout(() => scrollToId('cardapio'), 80) }}>Ver cardápio</button>
        </div>
      ) : (
        <>
          <div className="bag-body">
            <ul className="lines"><AnimatePresence initial={false}>{lines.map((l, i) => <Line key={l.key} line={l} index={i} />)}</AnimatePresence></ul>
            <Suggestions lines={lines} />
          </div>
          <div className="bag-foot">
            {savings > 0 && <p className="sum save"><span>Você economiza</span><span>{formatBRL(savings)}</span></p>}
            <p className="sum"><span>Subtotal</span><Money value={subtotal} /></p>
            <button className="btn btn-green grow" onClick={() => go('pedido')}>Continuar</button>
          </div>
        </>
      )}
    </Sheet>
  )
}
