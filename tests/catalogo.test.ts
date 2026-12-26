// Confere o catálogo antes de publicar: `npm run validar`.
import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import demo from './catalogo.demo.json'
import oficial from '../src/data/catalogo.json'
import type { Catalog } from '../src/types'

describe.each([['oficial', oficial], ['teste', demo]])('catálogo %s', (nome, raw) => {
  const c = raw as unknown as Catalog
  const dup = (xs: { id: string }[]) => xs.map((x) => x.id).filter((id, i, a) => a.indexOf(id) !== i)
  it('não repete identificadores', () => {
    expect([...dup(c.categories), ...dup(c.products), ...dup(c.groups), ...c.groups.flatMap((g) => dup(g.options))]).toEqual([])
  })
  it('todo produto aponta para categoria e grupos existentes', () => {
    const cats = new Set(c.categories.map((x) => x.id)); const gs = new Set(c.groups.map((x) => x.id))
    expect(c.products.filter((p) => !cats.has(p.categoryId) || p.groups.some((g) => !gs.has(g))).map((p) => p.id)).toEqual([])
  })
  it('preços são centavos inteiros e promoção é menor que o preço cheio', () => {
    const cents = (n: number) => Number.isInteger(n) && n >= 0
    expect(c.products.filter((p) => !cents(p.price) || (p.originalPrice !== undefined && !(p.originalPrice > p.price))).map((p) => p.id)).toEqual([])
    expect(c.groups.flatMap((g) => g.options).filter((o) => !cents(o.price)).map((o) => o.id)).toEqual([])
  })
  it('limites dos grupos são possíveis de cumprir', () => {
    expect(c.groups.filter((g) => g.min > g.max || g.max < 1 || g.options.reduce((n, o) => n + (o.max ?? 1), 0) < g.min).map((g) => g.id)).toEqual([])
  })
  it('imagens locais existem', () => {
    const imgs = [...c.products.flatMap((p) => [p.image && `${p.image}-400.webp`, p.image && `${p.image}-800.webp`, p.cutout, p.cutout?.replace('.webp', '.avif')]), ...c.groups.flatMap((g) => g.options.map((o) => o.image))]
    expect(imgs.filter((i) => i && !i.startsWith('http') && !existsSync(`public/${i.replace(/^\.?\//, '')}`))).toEqual([])
  })
  it('só a massa de teste é marcada como demo', () => expect(!!c.demo).toBe(nome === 'teste'))
})
