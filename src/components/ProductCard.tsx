import { Plus } from 'lucide-react'
import type { CSSProperties } from 'react'
import { groupsOf } from '../data/catalog'
import { formatBRL, priceVaries, startingPrice } from '../lib/pricing'
import { go } from '../lib/route'
import type { Product } from '../types'
import { Art } from './Art'

export function Price({ product: p }: { product: Product }) {
  const gs = groupsOf(p)
  const from = startingPrice(p, gs)
  if (from === 0) return <span className="price" />
  return (
    <span className="price">
      {p.originalPrice && <s><span className="sr">De </span>{formatBRL(p.originalPrice + from - p.price)}</s>}
      {priceVaries(gs) && <small>a partir de </small>}
      <b>{formatBRL(from)}</b>
    </span>
  )
}

type Layout = 'vitrine' | 'grade' | 'lista'
export function ProductCard({ product: p, layout, i, via }: { product: Product; layout: Layout; i: number; via?: string }) {
  const off = p.originalPrice ? p.originalPrice - p.price : 0
  return (
    <li className={`card card-${layout} ${p.available ? '' : 'is-out'}`} style={{ '--i': i % 8 } as CSSProperties}>
      <div className="card-media">
        <Art product={p} sizes={layout === 'vitrine' ? '(min-width: 860px) 300px, 84vw' : layout === 'lista' ? '80px' : undefined} />
        {!p.available ? <span className="flag flag-out">Esgotado</span>
          : off > 0 ? <span className="flag">Economize {formatBRL(off)}</span>
          : p.topSeller && <span className="flag flag-top">Entre os mais pedidos</span>}
      </div>
      <div className="card-body">
        <h3>{p.name}</h3>
        {p.description && <p>{p.description}</p>}
        {p.serves && layout === 'vitrine' && <p className="serves">Serve {p.serves} pessoas</p>}
        {p.notice && <p className="note">{p.notice}</p>}
        {via && <p className="via">Tem {via.toLowerCase()} entre as opções</p>}
        <div className="card-foot">
          <Price product={p} />
          <button className="pick" disabled={!p.available} onClick={() => go(`produto/${encodeURIComponent(p.id)}`)} aria-label={p.available ? `Escolher ${p.name}` : `${p.name}, esgotado`}>
            {p.available ? <><span>Escolher</span><Plus size={20} aria-hidden="true" /></> : <span className="show">Esgotado</span>}
          </button>
        </div>
      </div>
    </li>
  )
}
