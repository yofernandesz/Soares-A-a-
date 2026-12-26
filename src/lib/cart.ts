import { useSyncExternalStore } from 'react'
import { catalog, getProduct, groupsOf } from '../data/catalog'
import type { CartLine, OptionGroup, Product, Selections } from '../types'
import { isValid, unitPrice } from './pricing'

const KEY = catalog.demo ? 'soares:sacola:demo' : 'soares:sacola:v1'
const TTL = 1000 * 60 * 60 * 24 * 3 // 3 dias
export const MAX_QTY = 30

/** Descarta o que não existe mais no catálogo, está esgotado ou ficou fora das regras. */
export function sanitize(
  lines: unknown,
  find: (id: string) => Product | undefined = getProduct,
  groups: (p: Product) => OptionGroup[] = groupsOf,
): CartLine[] {
  if (!Array.isArray(lines)) return []
  return lines.filter((l): l is CartLine => {
    const p = l && typeof l === 'object' && find(l.productId)
    if (!p || !p.available || typeof l.key !== 'string' || typeof l.note !== 'string') return false
    if (!Number.isInteger(l.qty) || l.qty < 1 || l.qty > MAX_QTY || !l.selections) return false
    const gs = groups(p)
    const known = Object.entries(l.selections as Selections).every(([gid, opts]) => {
      const g = gs.find((x) => x.id === gid)
      return !!g && Object.entries(opts).every(([oid, q]) => {
        const o = g.options.find((x) => x.id === oid)
        return !!o && o.available !== false && Number.isInteger(q) && q > 0 && q <= (o.max ?? 1)
      })
    })
    return known && isValid(gs, l.selections)
  })
}

export let droppedOnLoad = 0
function load(): CartLine[] {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (!saved || Date.now() - saved.at > TTL) return []
    const ok = sanitize(saved.lines)
    droppedOnLoad = saved.lines.length - ok.length
    return ok
  } catch {
    return []
  }
}

let lines: CartLine[] = typeof localStorage === 'undefined' ? [] : load()
const listeners = new Set<() => void>()

function commit(next: CartLine[]) {
  lines = next
  try {
    localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), lines }))
  } catch {
    /* navegação privada: a sacola vale só para esta visita */
  }
  listeners.forEach((l) => l())
}

if (typeof window !== 'undefined')
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) {
      lines = load()
      listeners.forEach((l) => l())
    }
  })

const signature = (l: Omit<CartLine, 'key' | 'qty'>) =>
  JSON.stringify([
    l.productId,
    l.note.trim(),
    Object.entries(l.selections)
      .flatMap(([g, o]) => Object.entries(o).map(([id, q]) => `${g}/${id}/${q}`))
      .sort(),
  ])

export const cart = {
  add(item: Omit<CartLine, 'key'>) {
    const same = lines.find((l) => signature(l) === signature(item))
    if (same) cart.setQty(same.key, same.qty + item.qty)
    else commit([...lines, { ...item, key: `${Date.now().toString(36)}${lines.length}` }])
  },
  replace(key: string, item: Omit<CartLine, 'key'>) {
    commit(lines.map((l) => (l.key === key ? { ...item, key } : l)))
  },
  setQty(key: string, qty: number) {
    commit(
      qty < 1
        ? lines.filter((l) => l.key !== key)
        : lines.map((l) => (l.key === key ? { ...l, qty: Math.min(qty, MAX_QTY) } : l)),
    )
  },
  restore(line: CartLine, index: number) {
    commit(lines.toSpliced(index, 0, line))
  },
  clear: () => commit([]),
  get: () => lines,
}

export const lineUnitPrice = (l: CartLine) => {
  const p = getProduct(l.productId)
  return p ? unitPrice(p, groupsOf(p), l.selections) : 0
}
export const subtotalOf = (ls: CartLine[]) => ls.reduce((s, l) => s + lineUnitPrice(l) * l.qty, 0)
/** Economia real: preço cheio cadastrado menos preço promocional. */
export const savingsOf = (ls: CartLine[]) =>
  ls.reduce((s, l) => {
    const p = getProduct(l.productId)
    return s + (p?.originalPrice ? Math.max(0, p.originalPrice - p.price) * l.qty : 0)
  }, 0)

export function useCart() {
  const ls = useSyncExternalStore((cb) => (listeners.add(cb), () => listeners.delete(cb)), () => lines)
  return { lines: ls, count: ls.reduce((n, l) => n + l.qty, 0), subtotal: subtotalOf(ls), savings: savingsOf(ls) }
}
