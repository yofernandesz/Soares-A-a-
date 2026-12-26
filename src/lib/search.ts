import type { OptionGroup, Product } from '../types'
import { normalize } from './text'

export interface Hit { product: Product; via?: string }

/** Todas as palavras precisam aparecer no nome, na descrição ou em um ingrediente. */
export function search(products: Product[], groupsOf: (p: Product) => OptionGroup[], query: string): Hit[] {
  const words = normalize(query).split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const scored: (Hit & { score: number })[] = []
  for (const product of products) {
    const name = normalize(product.name)
    const desc = normalize(product.description ?? '')
    const options = groupsOf(product).flatMap((g) => g.options).filter((o) => o.available !== false)
    let score = 0
    let via: string | undefined
    const ok = words.every((w) => {
      if (name.includes(w)) return (score += name.startsWith(w) ? 4 : 3)
      if (desc.includes(w)) return (score += 2)
      const o = options.find((x) => normalize(x.name).includes(w))
      if (!o) return false
      via ??= o.name
      return (score += 1)
    })
    if (ok) scored.push({ product, via, score: product.available ? score : score - 10 })
  }
  return scored.sort((a, b) => b.score - a.score).map(({ product, via }) => ({ product, via }))
}
