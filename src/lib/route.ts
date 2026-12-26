import { useSyncExternalStore } from 'react'
import { clearToast } from './toast'

/** Painéis vivem no hash, então o botão "voltar" do celular fecha o painel em vez de sair do site. */
export type Route =
  | { name: 'home' }
  | { name: 'monte'; size?: string }
  | { name: 'produto'; id: string }
  | { name: 'editar'; id: string }
  | { name: 'sacola' }
  | { name: 'pedido' }

export function parse(hash: string): Route {
  const [, name, id] = hash.match(/^#\/([a-z]+)(?:\/(.+))?$/) ?? []
  if (name === 'monte') return { name, ...(id && { size: decodeURIComponent(id) }) }
  if (name === 'sacola' || name === 'pedido') return { name }
  if ((name === 'produto' || name === 'editar') && id) return { name, id: decodeURIComponent(id) }
  return { name: 'home' }
}

let depth = 0 // painéis que nós empilhamos nesta visita
const subs = new Set<() => void>()
const emit = () => subs.forEach((s) => s())

if (typeof window !== 'undefined')
  window.addEventListener('popstate', () => {
    depth = history.state?.depth ?? 0
    emit()
  })

export function go(path: string) {
  clearToast() // um aviso antigo não deve cobrir o painel que está abrindo
  const inPanel = parse(location.hash).name !== 'home'
  if (inPanel) history.replaceState({ depth }, '', `#/${path}`)
  else history.pushState({ depth: ++depth }, '', `#/${path}`)
  emit()
}

export function close() {
  if (depth > 0) history.back()
  else {
    history.replaceState(null, '', location.pathname + location.search)
    emit()
  }
}

let last = { hash: '', route: { name: 'home' } as Route }
const snapshot = () => {
  if (location.hash !== last.hash) last = { hash: location.hash, route: parse(location.hash) }
  return last.route
}
export const useRoute = () => useSyncExternalStore((cb) => (subs.add(cb), () => subs.delete(cb)), snapshot)

export function scrollToId(id: string) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  document.getElementById(id)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
}
