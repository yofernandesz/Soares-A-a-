import * as m from 'motion/react-m'
import { Search, X } from 'lucide-react'
import { Fragment, useDeferredValue, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { builderProduct, catalog, groupsOf, sizesOf } from '../data/catalog'
import { formatBRL } from '../lib/pricing'
import { go, scrollToId } from '../lib/route'
import { search } from '../lib/search'
import type { Category, Product } from '../types'
import { Art } from './Art'
import { Cup } from './Cup'
import { heroComp } from './Hero'
import { ProductCard } from './ProductCard'

const inCategory = (id: string) =>
  catalog.products.filter((p) => p.categoryId === id).sort((a, b) => Number(b.available) - Number(a.available))
const cats = catalog.categories.map((c) => ({ c, items: inCategory(c.id) })).filter((x) => x.items.length)

/** Revela a seção uma única vez, quando ela entra na tela. */
function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current!
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { el.classList.add('in'); io.disconnect() }
    }, { rootMargin: '0px 0px -8% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return ref
}

/** "Monte seu açaí": os copos lado a lado, em proporção de volume. Tocar em um já abre naquele tamanho. */
function Lineup({ category, product }: { category: Category; product: Product }) {
  const ref = useReveal<HTMLElement>()
  const items = sizesOf(product)
  const max = Math.max(...items.map((s) => s.volumeMl ?? 0)) || 1
  return (
    <section ref={ref} id={`cat-${category.id}`} className="sizes reveal" aria-labelledby={`h-${category.id}`}>
      <div className="wrap sizes-in">
        <div className="sizes-copy">
          <h2 id={`h-${category.id}`}>{category.name}</h2>
          <p>{category.description ?? 'Comece pelo tamanho. Depois vêm a base e os complementos.'}</p>
        </div>
        <ul className="sizes-row">
          {items.map((s, i) => (
            <li key={s.id} style={{ '--i': i } as CSSProperties}>
              <button disabled={!s.available} onClick={() => go(s.path)} aria-label={`Montar ${product.name.toLowerCase().includes(s.label) ? '' : 'copo de '}${s.label}, ${formatBRL(s.price)}${s.available ? '' : ', esgotado'}`}>
                {/* volume cresce com o cubo da medida */}
                <span className="sizes-art" style={{ width: `${s.volumeMl ? 100 * Math.cbrt(s.volumeMl / max) : 90}%` }}>
                  {product.cutout ? <img src={product.cutout} alt="" width="479" height="852" loading="lazy" decoding="async" /> : <Cup comp={heroComp} />}
                </span>
                <b>{s.label}</b>
                <span>{s.available ? formatBRL(s.price) : 'Esgotado'}</span>
              </button>
            </li>
          ))}
        </ul>
        {!product.cutout && <p className="sizes-note">Copos ilustrativos. Os complementos são escolhidos por você.</p>}
      </div>
    </section>
  )
}

/** Um produto só, vendido em vários tamanhos: uma foto grande e a lista de preços. */
function SizeMenu({ category: c, items }: { category: Category; items: Product[] }) {
  const ref = useReveal<HTMLElement>()
  return (
    <section ref={ref} id={`cat-${c.id}`} className="section wrap reveal size-menu" aria-labelledby={`h-${c.id}`}>
      <div className="size-photo card-media"><Art product={items[0]} sizes="(min-width: 860px) 560px, 92vw" /></div>
      <div className="size-side">
        <div className="section-head"><h2 id={`h-${c.id}`}>{c.name}</h2>{c.description && <p>{c.description}</p>}</div>
        <ul>
          {sizesOf(items[0]).map((s) => (
            <li key={s.id}>
              <button disabled={!s.available} onClick={() => go(s.path)}>
                <b><span className="sr">Escolher </span>{s.label}</b><small>{s.description}</small>
                <span className="price">{s.full && <s><span className="sr">De </span>{formatBRL(s.full)}</s>}<b>{s.available ? formatBRL(s.price) : 'Esgotado'}</b></span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Section({ category: c, items }: { category: Category; items: Product[] }) {
  const ref = useReveal<HTMLElement>()
  const [showAll, setShowAll] = useState(false)
  const ready = items.filter((p) => p.available)
  const out = items.length - ready.length
  const layout = c.layout === 'tamanhos' ? 'grade' : c.layout ?? 'grade'
  return (
    <section ref={ref} id={`cat-${c.id}`} className={`section wrap reveal section-${layout}`} aria-labelledby={`h-${c.id}`}>
      <div className="section-head"><h2 id={`h-${c.id}`}>{c.name}</h2>{c.description && <p>{c.description}</p>}</div>
      <ul className={`list list-${layout}`}>{(showAll || out < 2 || !ready.length ? items : ready).map((p, i) => <ProductCard key={p.id} product={p} layout={layout} i={i} />)}</ul>
      {out > 1 && ready.length > 0 && (
        <button className="btn btn-ghost more" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
          {showAll ? 'Ocultar esgotados' : `Ver ${out} esgotados`}
        </button>
      )}
    </section>
  )
}

export function Menu() {
  const [q, setQ] = useState('')
  const query = useDeferredValue(q)
  const hits = useMemo(() => search(catalog.products, groupsOf, query), [query])
  const searching = query.trim() !== ''
  const [active, setActive] = useState(cats[0]?.c.id)
  const rail = useRef<HTMLDivElement>(null)
  const lock = useRef(0) // enquanto a rolagem do clique não termina, o observador não troca a categoria

  useEffect(() => {
    if (searching) return
    const io = new IntersectionObserver((es) => {
      if (Date.now() < lock.current) return
      const e = es.find((x) => x.isIntersecting)
      if (e) setActive(e.target.id ? e.target.id.slice(4) : cats[0].c.id) // o hero não tem id
    }, { rootMargin: '-25% 0px -70% 0px' })
    cats.forEach(({ c }) => { const el = document.getElementById(`cat-${c.id}`); if (el) io.observe(el) })
    const hero = document.querySelector('.hero')
    if (hero) io.observe(hero)
    return () => io.disconnect()
  }, [searching])

  useEffect(() => {
    const r = rail.current
    const el = r?.querySelector<HTMLElement>('[aria-current=true]')
    if (r && el) r.scrollTo({ left: el.offsetLeft - (r.clientWidth - el.offsetWidth) / 2, behavior: 'smooth' })
  }, [active])

  if (!cats.length)
    return (
      <section id="cardapio" className="wrap empty-menu">
        <h2>Cardápio em atualização</h2>
        <p>Os produtos e preços ainda não foram publicados aqui. Enquanto isso, veja o cardápio completo e faça seu pedido no canal oficial.</p>
        <a className="btn btn-purple" href={catalog.store.officialUrl} target="_blank" rel="noopener">Abrir canal oficial</a>
      </section>
    )

  const pick = (id: string) => {
    lock.current = Date.now() + 2500
    addEventListener('scrollend', () => { lock.current = Date.now() + 100 }, { once: true })
    setQ('')
    setActive(id)
    requestAnimationFrame(() => scrollToId(`cat-${id}`))
  }
  return (
    <div id="cardapio" className="menu">
      <div className="menu-bar">
        <div className="wrap menu-bar-in">
          <div className="search">
            <Search size={18} aria-hidden="true" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar sabor ou ingrediente" aria-label="Buscar por produto ou ingrediente" enterKeyHint="search" autoComplete="off" />
            {q && <button onClick={() => setQ('')} aria-label="Limpar busca"><X size={18} /></button>}
          </div>
          <nav className="rail" ref={rail} aria-label="Categorias">
            {cats.map(({ c }) => (
              <button key={c.id} aria-current={!searching && active === c.id} onClick={() => pick(c.id)}>
                {!searching && active === c.id && <m.span layoutId="pill" className="pill" transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }} />}
                <span>{c.name}</span>
              </button>
            ))}
          </nav>
        </div>
      </div>
      {searching ? (
        <section className="section wrap results" aria-labelledby="h-busca">
          <div className="section-head">
            <h2 id="h-busca" role="status">{hits.length === 0 ? 'Nada encontrado' : `${hits.length} ${hits.length === 1 ? 'resultado' : 'resultados'}`}</h2>
            {hits.length === 0 && <p>Não há produto ou ingrediente com “{query.trim()}”. Tente outra palavra ou veja o cardápio inteiro.</p>}
          </div>
          {hits.length === 0
            ? <button className="btn btn-purple" onClick={() => setQ('')}>Ver cardápio inteiro</button>
            : <ul className="list list-grade">{hits.map(({ product, via }, i) => <ProductCard key={product.id} product={product} via={via} layout="grade" i={i} />)}</ul>}
        </section>
      ) : cats.map(({ c, items }) => {
        if (c.layout === 'tamanhos' && sizesOf(items[0]).length > 1) return <SizeMenu key={c.id} category={c} items={items} />
        if (!builderProduct || !items.includes(builderProduct)) return <Section key={c.id} category={c} items={items} />
        const rest = items.filter((p) => p !== builderProduct && !(p.family && p.family === builderProduct!.family))
        return (
          <Fragment key={c.id}>
            <Lineup category={c} product={builderProduct} />
            {rest.length > 0 && <Section category={{ ...c, id: `${c.id}-mais`, name: 'Também dá para montar', description: undefined }} items={rest} />}
          </Fragment>
        )
      })}
    </div>
  )
}
