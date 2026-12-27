import { AnimatePresence, LazyMotion, MotionConfig } from 'motion/react'
import { lazy, Suspense, useEffect } from 'react'
import { CartBar, TabBar } from './components/Bars'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { Hero } from './components/Hero'
import { Menu } from './components/Menu'
import { Toaster } from './components/Toast'
import { builderProduct, catalog, getProduct } from './data/catalog'
import { droppedOnLoad, useCart } from './lib/cart'
import { fx } from './lib/enter'
import { useLive } from './lib/live'
import { close, useRoute } from './lib/route'
import { toast } from './lib/toast'

/** O motor de animação chega no primeiro toque ou depois que a página assentou, sem disputar a abertura. */
const features = () =>
  new Promise<void>((ready) => {
    if (location.hash.startsWith('#/')) return ready()
    for (const e of ['pointerdown', 'keydown', 'scroll', 'hashchange'] as const) addEventListener(e, () => ready(), { once: true, passive: true })
    setTimeout(ready, 2500)
  }).then(() => import('./lib/motion')).then((m) => { fx.ready = true; return m.default })
const loadConfigurator = () => import('./components/Configurator')
const loadBag = () => import('./components/Bag')
const Configurator = lazy(() => loadConfigurator().then((m) => ({ default: m.Configurator })))
const Bag = lazy(() => loadBag().then((m) => ({ default: m.Bag })))

export function App() {
  const route = useRoute()
  const { lines } = useCart()
  useLive()

  useEffect(() => {
    // Baixa os painéis com o navegador ocioso, para abrirem na hora.
    const run = () => { loadConfigurator(); loadBag() }
    const t = setTimeout(run, 1800)
    if (droppedOnLoad > 0) toast('Alguns itens saíram da sacola porque não estão mais disponíveis.')
    return () => clearTimeout(t)
  }, [])

  const editing = route.name === 'editar' ? lines.find((l) => l.key === route.id) : undefined
  const product =
    route.name === 'monte' ? builderProduct
    : route.name === 'produto' ? getProduct(route.id)
    : editing ? getProduct(editing.productId) : undefined
  const wantsProduct = route.name === 'monte' || route.name === 'produto' || route.name === 'editar'
  const invalid = wantsProduct && (!product || !product.available)
  useEffect(() => { if (invalid) close() }, [invalid])

  return (
    <LazyMotion features={features} strict>
      <MotionConfig reducedMotion="user">
        <a className="skip" href="#cardapio">Pular para o cardápio</a>
        {catalog.demo && <p className="demo-flag">Massa de teste: nomes e preços fictícios, não publicar.</p>}
        <Header />
        <main>
          <Hero />
          <Menu />
        </main>
        <Footer />
        <CartBar />
        <TabBar />
        {/* cada painel tem o próprio Suspense: num só, o carregamento de um travava a saída do outro */}
        <AnimatePresence>
          {product?.available && <Suspense key={editing?.key ?? product.id} fallback={null}><Configurator product={product} line={editing} size={route.name === 'monte' ? route.size : undefined} /></Suspense>}
          {(route.name === 'sacola' || route.name === 'pedido') && <Suspense key="bag" fallback={null}><Bag view={route.name} /></Suspense>}
        </AnimatePresence>
        <Toaster />
      </MotionConfig>
    </LazyMotion>
  )
}
