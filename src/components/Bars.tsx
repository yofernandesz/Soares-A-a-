import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { CupSoda, House, ShoppingBag, UtensilsCrossed, Users } from 'lucide-react'
import { builderProduct, catalog } from '../data/catalog'
import { useCart } from '../lib/cart'
import { enter } from '../lib/enter'
import { go, scrollToId } from '../lib/route'
import { Money } from './bits'

/** Barra de compra do celular: só aparece com itens na sacola. */
export function CartBar() {
  const { count, subtotal } = useCart()
  return (
    <AnimatePresence>
      {count > 0 && (
        <m.button className="cart-bar" onClick={() => go('sacola')} initial={enter({ y: 80, opacity: 0 })} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}>
          <b key={count} className="badge">{count}</b><span>Ver sacola</span><Money value={subtotal} />
        </m.button>
      )}
    </AnimatePresence>
  )
}

export function TabBar() {
  return (
    <nav className="tabs" aria-label="Atalhos">
      <button onClick={() => scrollTo({ top: 0, behavior: 'smooth' })}><House size={21} />Início</button>
      <button onClick={() => scrollToId('cardapio')}><UtensilsCrossed size={21} />Cardápio</button>
      {builderProduct && <button className="tab-main" onClick={() => go('monte')}><span><CupSoda size={23} /></span>Monte</button>}
      {catalog.combosCategoryId && <button onClick={() => scrollToId(`cat-${catalog.combosCategoryId}`)}><Users size={21} />Combos</button>}
      <button onClick={() => go('sacola')}><ShoppingBag size={21} />Sacola</button>
    </nav>
  )
}
