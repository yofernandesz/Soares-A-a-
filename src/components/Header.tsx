import { ShoppingBag } from 'lucide-react'
import { useEffect, useState } from 'react'
import { builderProduct, catalog } from '../data/catalog'
import { useCart } from '../lib/cart'
import { storeStatus } from '../lib/hours'
import { go, scrollToId } from '../lib/route'
import { Logo } from './bits'

export function Header() {
  const { count } = useCart()
  const [state, setState] = useState('top')
  useEffect(() => {
    let last = scrollY
    let raf = 0
    const on = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const y = scrollY
        if (Math.abs(y - last) < 6 && y > 40) return
        setState(y < 40 ? 'top' : y > last ? 'down' : 'up')
        last = y
      })
    }
    addEventListener('scroll', on, { passive: true })
    return () => removeEventListener('scroll', on)
  }, [])
  useEffect(() => { document.documentElement.dataset.scroll = state }, [state])
  const status = storeStatus(catalog.store.units[0])
  return (
    <header className="header">
      <div className="wrap header-in">
        <button className="logo-btn" onClick={() => scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Soares Açaí, voltar ao início"><Logo /></button>
        <nav className="header-nav" aria-label="Principal">
          <button onClick={() => scrollTo({ top: 0, behavior: 'smooth' })}>Início</button>
          <button onClick={() => scrollToId('cardapio')}>Cardápio</button>
          {builderProduct && <button onClick={() => go('monte')}>Monte seu açaí</button>}
          {catalog.combosCategoryId && <button onClick={() => scrollToId(`cat-${catalog.combosCategoryId}`)}>Combos</button>}
        </nav>
        {status && <button className={`status ${status.open ? 'is-open' : ''}`} onClick={() => scrollToId('loja')}><span>{status.text}</span></button>}
        <button className="bag-btn" onClick={() => go('sacola')} aria-label={`Sacola, ${count} ${count === 1 ? 'item' : 'itens'}`}>
          <ShoppingBag size={20} /><span className="bag-word">Sacola</span>{count > 0 && <b key={count} className="badge">{count}</b>}
        </button>
      </div>
    </header>
  )
}
