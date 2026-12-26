import { describe, expect, it } from 'vitest'
import demo from './catalogo.demo.json'
import type { Catalog, CartLine, OptionGroup, Product, Unit } from '../src/types'
import { sanitize } from '../src/lib/cart'
import { maskPhone, missingForMinimum, validate, whatsappUrl, type OrderForm } from '../src/lib/checkout'
import { storeStatus } from '../src/lib/hours'
import { carrySelections, countIn, initialSelections, isValid, setOption, startingPrice, unitPrice } from '../src/lib/pricing'
import { parse } from '../src/lib/route'
import { search } from '../src/lib/search'
import { compose, sections, visualOf } from '../src/lib/visuals'

const c = demo as unknown as Catalog
const find = (id: string) => c.products.find((p) => p.id === id)
const groups = (p: Product) => p.groups.map((id) => c.groups.find((g) => g.id === id)!)
const g = (id: string) => c.groups.find((x) => x.id === id)!

describe('preços e limites', () => {
  it('soma adicionais por quantidade', () => {
    const p = find('m300')!
    const sel = { base: { cupua: 1 }, extra: { xmor: 3 } }
    expect(unitPrice(p, groups(p), sel)).toBe(1111 + 100 + 3 * 222)
  })
  it('não passa do máximo do grupo nem da opção', () => {
    let s = {}
    for (const o of ['morango', 'banana', 'uva', 'granola']) s = setOption(s, g('comp3'), o, 1)
    expect(countIn(s, 'comp3')).toBe(3)
    expect(setOption({}, g('extra'), 'xmor', 9)).toEqual({ extra: { xmor: 3 } })
  })
  it('troca em escolha única e ignora opção esgotada', () => {
    const s = setOption({ base: { acai: 1 } }, g('base'), 'cupua', 1)
    expect(s).toEqual({ base: { cupua: 1 } })
    expect(setOption({}, g('comp3'), 'kiwi', 1)).toEqual({})
  })
  it('exige grupos obrigatórios', () => {
    expect(isValid(groups(find('k1')!), { c1: { morango: 1 } })).toBe(false)
    expect(isValid(groups(find('k1')!), { c1: { morango: 1 }, c2: { banana: 1 } })).toBe(true)
  })
  it('preço inicial inclui o obrigatório mais barato', () => {
    const paid: OptionGroup = { id: 'x', name: '', min: 2, max: 3, options: [{ id: 'a', name: 'a', price: 500 }, { id: 'b', name: 'b', price: 200, max: 1 }, { id: 'c', name: 'c', price: 100, available: false }] }
    expect(startingPrice(find('b1')!, [paid])).toBe(222 + 700)
  })
  it('ao trocar de tamanho mantém escolhas e corta o excedente', () => {
    const big = groups(find('m700')!)
    let s = setOption(initialSelections(big), big[0], 'acai', 1)
    for (const o of ['morango', 'banana', 'uva', 'ninho', 'oreo']) s = setOption(s, big[1], o, 1)
    const small = carrySelections(big, groups(find('m300')!), s)
    expect(small).toEqual({ base: { acai: 1 }, comp3: { morango: 1, banana: 1, uva: 1 } })
  })
})

describe('sacola salva', () => {
  const ok: CartLine = { key: 'k', productId: 'm300', selections: { base: { acai: 1 } }, qty: 2, note: '' }
  const run = (l: unknown) => sanitize([l], find, groups).length
  it('aceita item válido', () => expect(run(ok)).toBe(1))
  it.each([
    ['produto removido', { ...ok, productId: 'sumiu' }], ['produto esgotado', { ...ok, productId: 'b3', selections: {} }],
    ['sem obrigatório', { ...ok, selections: {} }], ['opção esgotada', { ...ok, selections: { base: { acai: 1 }, comp3: { kiwi: 1 } } }],
    ['quantidade inválida', { ...ok, qty: -3 }], ['quantidade fracionada', { ...ok, qty: 0.5 }], ['lixo', null],
    ['acima do limite', { ...ok, selections: { base: { acai: 1 }, extra: { xmor: 99 } } }],
  ])('descarta: %s', (_, l) => expect(run(l)).toBe(0))
})

describe('busca', () => {
  const q = (t: string) => search(c.products, groups, t).map((h) => h.product.id)
  it('ignora acento e maiúscula', () => expect(q('ACAI teste 300')[0]).toBe('m300'))
  it('acha por ingrediente e por opção', () => {
    expect(q('paçoca')).toContain('c4p')
    expect(search(c.products, groups, 'wafer').find((h) => h.product.id === 'm300')?.via).toBe('Wafer')
  })
  it('esgotado vai para o fim; vazio não busca', () => {
    expect(q('coco').at(-1)).toBe('c3p')
    expect(q('  ')).toEqual([])
    expect(q('pizza')).toEqual([])
  })
})

describe('horário', () => {
  const u = (hours: Unit['hours']) => ({ hours } as Unit)
  it('atravessa a meia-noite no fuso de São Paulo', () => {
    const fri = u([{ day: 5, open: '14:00', close: '01:00' }])
    expect(storeStatus(fri, new Date('2026-01-03T03:30:00Z'))?.open).toBe(true) // sáb 00:30
    expect(storeStatus(fri, new Date('2026-01-03T04:30:00Z'))?.open).toBe(false) // sáb 01:30
  })
  it('diz quando abre e não inventa horário', () => {
    expect(storeStatus(u([{ day: 6, open: '14:00', close: '22:00' }]), new Date('2026-01-02T15:00:00Z'))?.text).toBe('Abre amanhã às 14:00')
    expect(storeStatus(u([]))).toBeNull()
  })
})

describe('checkout', () => {
  const f: OrderForm = { mode: 'entrega', unitId: 'u1', name: 'Ana', phone: '(11) 99999-9999', street: 'Rua A', number: '1', district: 'Centro', complement: '', payment: 'Pix', change: '' }
  it('valida entrega e dispensa endereço na retirada', () => {
    expect(validate(f, true)).toEqual({})
    expect(Object.keys(validate({ ...f, street: '', number: '' }, true))).toEqual(['street', 'number'])
    expect(validate({ ...f, mode: 'retirada', street: '', number: '', district: '' }, true)).toEqual({})
  })
  it('pedido mínimo vale só para entrega', () => {
    const u = { minOrder: 2000 } as Unit
    expect(missingForMinimum(u, 1500, 'entrega')).toBe(500)
    expect(missingForMinimum(u, 1500, 'retirada')).toBe(0)
  })
  it('máscara e link', () => {
    expect(maskPhone('11999998888')).toBe('(11) 99999-8888')
    expect(maskPhone('1133334444')).toBe('(11) 3333-4444')
    expect(whatsappUrl('+55 11 9', 'a & b')).toBe('https://wa.me/55119?text=a%20%26%20b')
  })
})

describe('ilustração e rotas', () => {
  it('classifica por nome', () => {
    expect(visualOf('Morango').kind).toBe('fruta')
    expect(visualOf('Creme de Ninho').kind).toBe('creme')
    expect(visualOf('Leite Ninho').sprite).toBe('po')
    expect(visualOf('Calda de Chocolate').drizzle).toBe('#3A1A0E')
    expect(sections(g('comp5')).length).toBeGreaterThan(3)
  })
  it('creme vira camada', () => expect(compose(groups(find('m300')!), { comp3: { ninho: 1 } }).layers).toHaveLength(3))
  it('lê o hash', () => {
    expect(parse('#/produto/a%20b')).toEqual({ name: 'produto', id: 'a b' })
    expect(parse('#cardapio')).toEqual({ name: 'home' })
  })
})
