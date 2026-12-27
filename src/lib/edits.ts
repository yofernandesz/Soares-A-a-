import type { Catalog } from '../types'

/**
 * Edições feitas no painel. Ficam fora do catálogo importado e são aplicadas por cima dele.
 * Chaves: `p:produto:descricao|observacao|preco|precoCheio`, `g:grupo:observacao`, `o:grupo:opcao`.
 * Textos são strings; valores são inteiros em centavos (em precoCheio, 0 = sem promoção).
 */
export type Edits = Record<string, string | number>
export const MAX_TEXT = 400
export const MAX_PRICE = 100_000 // R$ 1.000,00

interface Target { type: 'text' | 'money'; min: number; get: () => string | number; set: (v: string | number) => void }

/** Tudo o que o painel pode alterar. O que não está aqui não é editável, venha de onde vier. */
export function targetsOf(c: Catalog): Map<string, Target> {
  const t = new Map<string, Target>()
  const text = (key: string, get: () => string | undefined, set: (v?: string) => void) =>
    t.set(key, { type: 'text', min: 0, get: () => get() ?? '', set: (v) => set((v as string).trim() || undefined) })
  for (const p of c.products) {
    text(`p:${p.id}:descricao`, () => p.description, (v) => { p.description = v })
    text(`p:${p.id}:observacao`, () => p.notice, (v) => { p.notice = v?.replace(/\.$/, '') })
    if (p.price === 0) continue // o valor vem do tamanho escolhido
    t.set(`p:${p.id}:preco`, { type: 'money', min: 1, get: () => p.price, set: (v) => { p.price = v as number } })
    t.set(`p:${p.id}:precoCheio`, { type: 'money', min: 0, get: () => p.originalPrice ?? 0, set: (v) => { p.originalPrice = (v as number) || undefined } })
  }
  for (const g of c.groups) {
    text(`g:${g.id}:observacao`, () => g.note, (v) => { g.note = v })
    // grupo obrigatório em que toda opção tem preço é o que define o valor do produto: não pode zerar
    const min = g.min > 0 && g.options.every((o) => o.price > 0) ? 1 : 0
    for (const o of g.options) t.set(`o:${g.id}:${o.id}`, { type: 'money', min, get: () => o.price, set: (v) => { o.price = v as number } })
  }
  return t
}

export const isAllowed = (t: Target | undefined, v: unknown): v is string | number =>
  !!t && (t.type === 'text'
    ? typeof v === 'string' && v.length <= MAX_TEXT
    : typeof v === 'number' && Number.isInteger(v) && v >= t.min && v <= MAX_PRICE)

/** Mantém o catálogo original na memória e escreve por cima só o que for válido. */
export function editable(c: Catalog) {
  const targets = targetsOf(c)
  const base: ReadonlyMap<string, string | number> = new Map([...targets].map(([k, t]) => [k, t.get()]))
  return {
    targets, base,
    apply(edits: Edits) {
      for (const [k, t] of targets) t.set(isAllowed(t, edits[k]) ? edits[k] : base.get(k)!)
      // "de/por" só existe quando o preço cheio é mesmo maior
      for (const p of c.products) if (p.originalPrice !== undefined && p.originalPrice <= p.price) p.originalPrice = undefined
    },
  }
}

/** Aceita "12,5", "12,50", "R$ 1.234,50" e "12.50". Devolve centavos, ou null se não der para entender. */
export function parseBRL(s: string): number | null {
  let n = s.replace(/R\$|\s/g, '')
  if (n.includes(',')) n = n.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')
  return /^\d{1,6}(\.\d{1,2})?$/.test(n) ? Math.round(parseFloat(n) * 100) : null
}
export const toInput = (cents: number) => (cents / 100).toFixed(2).replace('.', ',')
