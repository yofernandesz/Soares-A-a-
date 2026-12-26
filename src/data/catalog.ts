import raw from '#catalogo'
import type { Catalog, OptionGroup, Product } from '../types'

export const catalog = raw as Catalog

const products = new Map(catalog.products.map((p) => [p.id, p]))
const groups = new Map(catalog.groups.map((g) => [g.id, g]))

export const getProduct = (id: string) => products.get(id)
export const groupsOf = (p: Product, src: Map<string, OptionGroup> = groups) =>
  p.groups.flatMap((id) => src.get(id) ?? [])
export const familyOf = (p: Product) =>
  p.family ? catalog.products.filter((x) => x.family === p.family) : [p]
const builder = catalog.builderProductId ? getProduct(catalog.builderProductId) : undefined
export const builderProduct = builder?.available ? builder : undefined

export interface Size { id: string; label: string; price: number; full?: number; volumeMl?: number; available: boolean; description?: string; path: string }

/** Tamanhos de um produto, venham eles de produtos irmãos ou de um grupo "Tamanho". */
export function sizesOf(p: Product): Size[] {
  const family = familyOf(p)
  if (family.length > 1)
    return family.map((x) => ({ id: x.id, label: x.sizeLabel ?? x.name, price: x.price, full: x.originalPrice, volumeMl: x.volumeMl, available: x.available, description: x.description, path: `produto/${encodeURIComponent(x.id)}` }))
  const g = groupsOf(p).find((x) => x.kind === 'tamanho')
  return (g?.options ?? []).map((o) => ({ id: o.id, label: o.name, price: p.price + o.price, volumeMl: o.volumeMl, available: o.available !== false, path: `monte/${o.id}` }))
}

/** Verdadeiro quando a sacola só tem itens que a loja não entrega sozinhos (bebidas). */
const foodless = new Set(catalog.categories.filter((c) => c.onlyWithFood).map((c) => c.id))
export const onlyDrinks = (ids: string[]) => ids.length > 0 && ids.every((id) => foodless.has(getProduct(id)?.categoryId ?? ''))
