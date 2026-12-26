import type { Option, OptionGroup, OptionKind, Selections } from '../types'
import { normalize } from './text'

export type Sprite =
  | 'morango' | 'banana' | 'kiwi' | 'uva' | 'mirtilo' | 'manga' | 'abacaxi' | 'cereja' | 'maca' | 'gotas' | 'granola' | 'amendoim'
  | 'coco' | 'cookie' | 'wafer' | 'bolinha' | 'confete' | 'marshmallow' | 'po' | 'jujuba' | 'chantilly' | 'quadrado' | 'generico'

export interface Visual { kind: OptionKind; sprite?: Sprite; layer?: string; drizzle?: string }

/** A ordem importa: a primeira regra que casar vence. Só afeta desenho e agrupamento, nunca preço ou regra. */
const RULES: [RegExp, Visual][] = [
  [/\bsem\b/, { kind: 'outro' }],
  [/milk-?shake de acai/, { kind: 'base', layer: '#8A4A8C' }],
  [/sorvete.*chocolate/, { kind: 'base', layer: '#7B4B31' }],
  [/sorvete.*morango/, { kind: 'base', layer: '#F2A5BB' }],
  [/sorvete.*unicornio/, { kind: 'base', layer: '#C6B3EE' }],
  [/sorvete.*pistache/, { kind: 'base', layer: '#C4D190' }],
  [/sorvete.*cereja|iogurte com frutas/, { kind: 'base', layer: '#EDB3BF' }],
  [/geleia/, { kind: 'creme', layer: '#A3213F' }],
  [/creme.*amendoim/, { kind: 'creme', layer: '#D6A263' }],
  [/creme.*(bueno)/, { kind: 'creme', layer: '#EBD3AE' }],
  [/calda|cobertura|leite condensado|mel\b|ganache/, { kind: 'cobertura', drizzle: '#F6E7C4' }],
  [/leite (em po|ninho)$|^leite po|^ninho$|^leitinho$/, { kind: 'outro', sprite: 'po' }],
  [/sorvete/, { kind: 'base', layer: '#FBF0DC' }],
  [/cupuacu/, { kind: 'creme', layer: '#F7EDCF' }],
  [/(creme|mousse|recheio|trufa).*(morango)/, { kind: 'creme', layer: '#F3A6B4' }],
  [/(creme|mousse).*(maracuja)/, { kind: 'creme', layer: '#F6C84B' }],
  [/(creme|mousse).*(pistache)/, { kind: 'creme', layer: '#B9C97A' }],
  [/nutella|avela|(creme|mousse).*(chocolate|cacau|ovomaltine|brigadeiro)/, { kind: 'creme', layer: '#4A2415' }],
  [/creme|mousse|doce de leite|ninho/, { kind: 'creme', layer: '#FCF1DA' }],
  [/acai/, { kind: 'base', layer: '#4A1152' }],
  [/morango/, { kind: 'fruta', sprite: 'morango' }],
  [/banana/, { kind: 'fruta', sprite: 'banana' }],
  [/kiwi/, { kind: 'fruta', sprite: 'kiwi' }],
  [/uva/, { kind: 'fruta', sprite: 'uva' }],
  [/mirtilo|blueberry/, { kind: 'fruta', sprite: 'mirtilo' }],
  [/manga/, { kind: 'fruta', sprite: 'manga' }],
  [/maca\b/, { kind: 'fruta', sprite: 'maca' }],
  [/abacaxi/, { kind: 'fruta', sprite: 'abacaxi' }],
  [/cereja/, { kind: 'fruta', sprite: 'cereja' }],
  [/coco/, { kind: 'outro', sprite: 'coco' }],
  [/granola|aveia/, { kind: 'cereal', sprite: 'granola' }],
  [/gotas de/, { kind: 'chocolate', sprite: 'gotas' }],
  [/sucrilhos|farofa/, { kind: 'cereal', sprite: 'granola' }],
  [/flocos|cereal|choco ?bo+l|choco power|nescobo+l/, { kind: 'cereal', sprite: 'bolinha' }],
  [/pacoca|amendoim|castanha|farofa|farinha lactea/, { kind: 'cereal', sprite: 'amendoim' }],
  [/oreo|negresco|cookie|biscoito/, { kind: 'chocolate', sprite: 'cookie' }],
  [/kit ?kat|bis\b|wafer|canudo|twix/, { kind: 'chocolate', sprite: 'wafer' }],
  [/confete|confeti|m&m|disquete|granulado|gotas/, { kind: 'chocolate', sprite: 'confete' }],
  [/ovomaltine/, { kind: 'chocolate', sprite: 'amendoim' }],
  [/chocolate|sonho de valsa|ouro branco|ferrero|brigadeiro|trento|prestigio/, { kind: 'chocolate', sprite: 'quadrado' }],
  [/marshmallow/, { kind: 'outro', sprite: 'marshmallow' }],
  [/jujuba|goma|gelatina|bala|fini|minhoca/, { kind: 'outro', sprite: 'jujuba' }],
  [/chantilly|chantili/, { kind: 'cobertura', sprite: 'chantilly' }],
]

const DRIZZLES: [RegExp, string][] = [
  [/chocolate|ganache|cacau/, '#3A1A0E'], [/morango|frutas verm/, '#C4243B'], [/caramelo|mel\b/, '#C97B1E'],
  [/uva/, '#5B1E63'], [/maracuja/, '#EBA91F'], [/menta|limao/, '#8CBF4B'], [/abacaxi/, '#F0C94A'],
]

export function visualOf(name: string): Visual {
  const n = normalize(name)
  const v = RULES.find(([r]) => r.test(n))?.[1] ?? { kind: 'outro', sprite: 'generico' }
  return v.drizzle ? { ...v, drizzle: DRIZZLES.find(([r]) => r.test(n))?.[1] ?? v.drizzle } : v
}

export const KIND_LABEL: Record<OptionKind, string> = {
  detalhe: 'Detalhes', tamanho: 'Tamanho', base: 'Base', fruta: 'Frutas', creme: 'Cremes', chocolate: 'Chocolates',
  cereal: 'Cereais e crocantes', cobertura: 'Coberturas', outro: 'Outros adicionais',
}
export const KIND_ORDER: OptionKind[] = ['base', 'fruta', 'creme', 'chocolate', 'cereal', 'cobertura', 'outro']

/** Divide um grupo grande e misto em blocos; o limite continua sendo o do grupo. */
export function sections(g: OptionGroup): { kind: OptionKind | null; options: Option[] }[] {
  if (g.kind && g.kind !== 'outro' || g.options.length < 7) return [{ kind: null, options: g.options }]
  const map = new Map<OptionKind, Option[]>()
  for (const o of g.options) {
    const k = visualOf(o.name).kind
    map.set(k, [...(map.get(k) ?? []), o])
  }
  if (map.size < 2) return [{ kind: null, options: g.options }]
  return KIND_ORDER.flatMap((k) => (map.has(k) ? [{ kind: k, options: map.get(k)! }] : []))
}

export const ACAI = '#4A1152'

export interface Composition { layers: string[]; sprites: Sprite[]; drizzles: string[] }


/** Traduz as escolhas em camadas e coberturas para o copo ilustrado. */
export function compose(groups: OptionGroup[], sel: Selections, plain = ACAI): Composition {
  const base: string[] = []
  const creams: string[] = []
  const sprites: Sprite[] = []
  const drizzles: string[] = []
  for (const g of groups)
    for (const o of g.options) {
      if (!sel[g.id]?.[o.id] || g.kind === 'tamanho' || g.kind === 'detalhe') continue
      const v = visualOf(o.name)
      if (v.layer) (g.kind === 'base' || v.kind === 'base' ? base : creams).push(v.layer)
      if (v.sprite && !sprites.includes(v.sprite)) sprites.push(v.sprite)
      if (v.drizzle && !drizzles.includes(v.drizzle)) drizzles.push(v.drizzle)
    }
  const b = base.length ? base : [plain]
  // base, creme, base, creme… terminando sempre em base, no máximo 7 camadas
  const layers = [b[0]]
  creams.slice(0, 3).forEach((c, i) => layers.push(c, b[(i + 1) % b.length]))
  if (!creams.length) layers.push(...b.slice(1, 4))
  return { layers, sprites: sprites.slice(0, 6), drizzles: drizzles.slice(0, 2) }
}

/** Composição sugerida pelo texto do produto, usada nas ilustrações enquanto não há foto. */
export function composeFromText(text: string, plain = ACAI): Composition {
  const parts = text.split(/,|\+|\be\b|\bcom\b|\n|\/|;/i).map((s) => s.trim()).filter(Boolean)
  const g: OptionGroup = {
    id: 'x', name: '', min: 0, max: 99, options: parts.map((p, i) => ({ id: String(i), name: p, price: 0 })),
  }
  const known = Object.fromEntries(parts.flatMap((p, i) => (visualOf(p).sprite === 'generico' ? [] : [[String(i), 1]])))
  return compose([g], { x: known }, plain)
}
