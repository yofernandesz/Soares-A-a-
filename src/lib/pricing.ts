import type { OptionGroup, Product, Selections } from '../types'

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
export const formatBRL = (c: number) => brl.format(c / 100)

export const countIn = (sel: Selections, groupId: string) =>
  Object.values(sel[groupId] ?? {}).reduce((a, b) => a + b, 0)

export function unitPrice(p: Product, groups: OptionGroup[], sel: Selections) {
  let total = p.price
  for (const g of groups)
    for (const o of g.options) total += o.price * (sel[g.id]?.[o.id] ?? 0)
  return total
}

/** Preço muda conforme uma escolha obrigatória? */
export const priceVaries = (groups: OptionGroup[]) =>
  groups.some((g) => g.min > 0 && new Set(g.options.filter((o) => o.available !== false).map((o) => o.price)).size > 1)

/** Menor preço possível: base + opções obrigatórias mais baratas. */
export function startingPrice(p: Product, groups: OptionGroup[]) {
  let total = p.price
  for (const g of groups) {
    let need = g.min
    const opts = g.options.filter((o) => o.available !== false).sort((a, b) => a.price - b.price)
    for (const o of opts) {
      const n = Math.min(need, o.max ?? 1)
      total += n * o.price
      need -= n
      if (need <= 0) break
    }
  }
  return total
}

/** Altera a quantidade respeitando máximos. Em grupos de escolha única, troca a opção. */
export function setOption(sel: Selections, g: OptionGroup, optionId: string, qty: number): Selections {
  const o = g.options.find((x) => x.id === optionId)
  if (!o || o.available === false) return sel
  const current = { ...(sel[g.id] ?? {}) }
  if (g.max === 1 && qty > 0) return { ...sel, [g.id]: { [optionId]: 1 } }
  const others = countIn(sel, g.id) - (current[optionId] ?? 0)
  const next = Math.max(0, Math.min(qty, o.max ?? 1, g.max - others))
  if (next === 0) delete current[optionId]
  else current[optionId] = next
  return { ...sel, [g.id]: current }
}

export const missingIn = (g: OptionGroup, sel: Selections) => Math.max(0, g.min - countIn(sel, g.id))
export const isValid = (groups: OptionGroup[], sel: Selections) =>
  groups.every((g) => missingIn(g, sel) === 0 && countIn(sel, g.id) <= g.max)

/** Ao trocar de tamanho, mantém as escolhas que também existem no novo produto (pelo nome). */
export function carrySelections(from: OptionGroup[], to: OptionGroup[], sel: Selections): Selections {
  const key = (s: string) => s.trim().toLowerCase()
  let out: Selections = {}
  for (const g of to) {
    const src = from.find((x) => x.id === g.id) ?? from.find((x) => key(x.name) === key(g.name)) ?? from.find((x) => x.kind && x.kind === g.kind)
    if (!src) continue
    for (const o of src.options) {
      const qty = sel[src.id]?.[o.id] ?? 0
      const match = qty && g.options.find((x) => key(x.name) === key(o.name))
      if (match) out = setOption(out, g, match.id, qty)
    }
  }
  return out
}

/** Pré-seleciona grupos obrigatórios de opção única. */
export function initialSelections(groups: OptionGroup[]): Selections {
  let sel: Selections = {}
  for (const g of groups) {
    const opts = g.options.filter((o) => o.available !== false)
    if (g.min === 1 && g.max === 1 && opts.length === 1) sel = setOption(sel, g, opts[0].id, 1)
  }
  return sel
}
