import { getProduct, groupsOf } from '../data/catalog'
import type { CartLine, Unit } from '../types'
import { lineUnitPrice, subtotalOf } from './cart'
import { formatBRL } from './pricing'

export interface OrderForm {
  mode: 'entrega' | 'retirada'
  unitId: string
  name: string
  phone: string
  street: string
  number: string
  district: string
  complement: string
  payment: string
  change: string
}

export type Errors = Partial<Record<keyof OrderForm, string>>

export const maskPhone = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 11)
  if (d.length <= 2) return d
  const cut = d.length > 10 ? 7 : 6
  return `(${d.slice(0, 2)}) ${d.slice(2, cut)}${d.length > cut ? `-${d.slice(cut)}` : ''}`
}

export function validate(f: OrderForm, requirePayment: boolean): Errors {
  const e: Errors = {}
  if (f.name.trim().length < 2) e.name = 'Informe seu nome.'
  if (f.phone.replace(/\D/g, '').length < 10) e.phone = 'Informe o telefone com DDD.'
  if (f.mode === 'entrega') {
    if (!f.street.trim()) e.street = 'Informe a rua.'
    if (!f.number.trim()) e.number = 'Informe o número ou "s/n".'
    if (!f.district.trim()) e.district = 'Informe o bairro.'
  }
  if (requirePayment && !f.payment) e.payment = 'Escolha a forma de pagamento.'
  return e
}

const dist = (m: number) => (m < 1000 ? `${m} m` : `${(m / 1000).toLocaleString('pt-BR')} km`)
const fee = (c: number) => (c === 0 ? 'grátis' : formatBRL(c))

/** Junta faixas vizinhas de mesma taxa: "de 500 m a 3 km: R$ 3,00". */
export function tierLines(u: Unit): string[] {
  const out: { from: number; to: number; fee: number }[] = []
  for (const t of u.deliveryTiers ?? []) {
    const last = out.at(-1)
    if (last && last.fee === t.fee) last.to = t.upTo
    else out.push({ from: last?.to ?? 0, to: t.upTo, fee: t.fee })
  }
  return out.map((t) => `${t.from ? `de ${dist(t.from)} a ${dist(t.to)}` : `até ${dist(t.to)}`}: ${fee(t.fee)}`)
}
export function feeRange(u: Unit) {
  const fees = (u.deliveryTiers ?? []).map((t) => t.fee)
  return fees.length ? `${fee(Math.min(...fees)).replace('grátis', 'Grátis')} a ${formatBRL(Math.max(...fees))}, conforme a distância` : 'A confirmar pela loja'
}

export const missingForMinimum = (unit: Unit | undefined, subtotal: number, mode: OrderForm['mode']) =>
  mode === 'entrega' && unit?.minOrder ? Math.max(0, unit.minOrder - subtotal) : 0

export function lineDetails(l: CartLine): string[] {
  const p = getProduct(l.productId)
  if (!p) return []
  return groupsOf(p).flatMap((g) => {
    const picks = g.options
      .filter((o) => l.selections[g.id]?.[o.id])
      .map((o) => (l.selections[g.id][o.id] > 1 ? `${l.selections[g.id][o.id]}x ${o.name}` : o.name))
    return picks.length ? [`${g.name}: ${picks.join(', ')}`] : []
  })
}

export function orderText(lines: CartLine[], f: OrderForm, unit?: Unit) {
  const sub = subtotalOf(lines)
  const taxa = f.mode === 'entrega' ? unit?.deliveryFee ?? null : 0
  const out = [
    '*Pedido pelo cardápio digital*',
    unit ? `Unidade: ${unit.name}` : '',
    '',
    ...lines.flatMap((l) => [
      `*${l.qty}x ${getProduct(l.productId)?.name}* (${formatBRL(lineUnitPrice(l) * l.qty)})`,
      ...lineDetails(l).map((d) => `  ${d}`),
      l.note.trim() ? `  Obs.: ${l.note.trim()}` : '',
    ]),
    '',
    `Subtotal: ${formatBRL(sub)}`,
    f.mode === 'entrega' ? `Entrega: ${taxa === null ? 'a confirmar pela loja' : formatBRL(taxa)}` : 'Retirada na loja',
    `*Total: ${formatBRL(sub + (taxa ?? 0))}${taxa === null ? ' + entrega' : ''}*`,
    '',
    `Nome: ${f.name.trim()}`,
    `Telefone: ${f.phone}`,
    f.mode === 'entrega'
      ? `Endereço: ${f.street.trim()}, ${f.number.trim()}${f.complement.trim() ? `, ${f.complement.trim()}` : ''}, ${f.district.trim()}`
      : '',
    f.payment ? `Pagamento: ${f.payment}${f.change.trim() ? ` (troco para ${f.change.trim()})` : ''}` : '',
  ]
  return out.filter((x, i) => x !== '' || out[i - 1] !== '').join('\n').trim()
}

export const whatsappUrl = (number: string, text: string) =>
  `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`
