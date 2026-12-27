import { describe, expect, it } from 'vitest'
import oficial from '../src/data/catalogo.json'
import { review } from '../src/admin/form'
import { editable, parseBRL, targetsOf, toInput } from '../src/lib/edits'
import type { Catalog } from '../src/types'

const novo = () => structuredClone(oficial) as unknown as Catalog
const comPreco = () => { const c = novo(); const p = c.products.find((x) => x.price > 0 && x.originalPrice)!; return { c, p } }

describe('edições do painel', () => {
  it('sem edições o catálogo fica idêntico ao importado', () => {
    const c = novo(); editable(c).apply({})
    expect(JSON.parse(JSON.stringify(c))).toEqual(oficial)
  })
  it('aplica e desfaz sem perder o original', () => {
    const c = novo(), ed = editable(c), p = c.products[0]
    ed.apply({ [`p:${p.id}:descricao`]: 'Nova', [`p:${p.id}:observacao`]: 'Sem banana.' })
    expect([p.description, p.notice]).toEqual(['Nova', 'Sem banana'])
    ed.apply({}); expect(JSON.parse(JSON.stringify(c))).toEqual(oficial)
  })
  it('ignora chave desconhecida e valor inválido', () => {
    const { c, p } = comPreco(); const ed = editable(c), k = `p:${p.id}:preco`, antes = p.price
    for (const v of [-1, 0, 1.5, NaN, 1e9, '10', null, {}]) { ed.apply({ [k]: v as number, 'p:nao-existe:preco': 1, [`p:${p.id}:available`]: 1, __proto__: 1 } as never); expect(p.price).toBe(antes) }
  })
  it('preço cheio menor que o atual não vira promoção', () => {
    const { c, p } = comPreco(); editable(c).apply({ [`p:${p.id}:preco`]: p.originalPrice! + 100 })
    expect(p.originalPrice).toBeUndefined()
  })
  it('só textos e valores são editáveis', () => {
    expect([...targetsOf(novo()).keys()].filter((k) => !/^(p:[^:]+:(descricao|observacao|preco|precoCheio)|g:[^:]+:observacao|o:[^:]+:[^:]+)$/.test(k))).toEqual([])
  })
  it('tamanho não pode custar zero', () => {
    const c = novo(), ed = editable(c), g = c.groups.find((x) => x.kind === 'tamanho')!, k = `o:${g.id}:${g.options[0].id}`
    expect(review(ed, {}, { [k]: '0' }).errors[k]).toMatch(/zero/)
  })
  it('entende valores em real', () => {
    expect(['12,50', '12,5', 'R$ 1.234,50', '12.50', '7', ' 0,05 ', '19,99'].map(parseBRL)).toEqual([1250, 1250, 123450, 1250, 700, 5, 1999])
    expect(['', 'abc', '1.234', '12,505', '-3', '1,2,3'].map(parseBRL)).toEqual([null, null, null, null, null, null])
    for (let i = 0; i < 20000; i += 7) expect(parseBRL(toInput(i))).toBe(i)
  })
  it('voltar ao original apaga a edição e o de/por é conferido', () => {
    const { c, p } = comPreco(); const ed = editable(c), k = `p:${p.id}:preco`, orig = p.price
    expect(review(ed, { [k]: 5000 }, { [k]: toInput(orig) }).changes).toEqual({ [k]: undefined })
    expect(review(ed, {}, { [k]: toInput(p.originalPrice! + 1) }).errors).toHaveProperty([`p:${p.id}:precoCheio`])
    expect(review(ed, {}, { [k]: toInput(orig) }).changes).toEqual({})
  })
})
