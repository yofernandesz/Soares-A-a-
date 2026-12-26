/** Todos os valores em dinheiro são inteiros em centavos. `null` = não confirmado pela loja. */
export type Centavos = number

export type OptionKind =
  | 'tamanho' | 'base' | 'fruta' | 'creme' | 'chocolate' | 'cereal' | 'cobertura' | 'outro'
  /** Perguntas de entrega, como colher. Aparecem no resumo. */
  | 'detalhe'

export interface Option {
  id: string
  name: string
  description?: string
  price: Centavos
  /** Máximo de unidades desta opção. Padrão: 1. */
  max?: number
  available?: boolean
  image?: string
  volumeMl?: number
}

export interface OptionGroup {
  id: string
  name: string
  min: number
  max: number
  /** Sem `kind`, cada opção é classificada pelo nome (ver lib/visuals.ts). */
  kind?: OptionKind
  note?: string
  options: Option[]
}

export type ArtKind = 'copo' | 'combo' | 'tigela' | 'shake' | 'bebida'

export interface Product {
  id: string
  categoryId: string
  name: string
  description?: string
  price: Centavos
  /** Preço cheio, só quando houver promoção real em vigor. */
  originalPrice?: Centavos
  available: boolean
  /** Base do arquivo: `fotos/x` serve `fotos/x-400.webp` e `fotos/x-800.webp`. */
  image?: string
  /** Recorte com fundo transparente. */
  cutout?: string
  groups: string[]
  volumeMl?: number
  /** Produtos da mesma família aparecem como "tamanhos" um do outro no configurador. */
  family?: string
  sizeLabel?: string
  art?: ArtKind
  /** Mostra o copo ilustrado reagindo às escolhas, em vez da foto. */
  builder?: boolean
  serves?: number
  /** Aviso da loja, como ingrediente em falta. */
  notice?: string
  /** Está na lista de mais pedidos da plataforma de pedidos. */
  topSeller?: boolean
  /** Combo que sai mais barato que dois avulsos. */
  comboId?: string
}

export interface Category {
  id: string
  name: string
  description?: string
  layout?: 'vitrine' | 'grade' | 'lista' | 'tamanhos'
  /** Produtos sugeridos na sacola. */
  suggest?: boolean
  /** A loja não entrega pedidos só com itens desta categoria. */
  onlyWithFood?: boolean
}

export interface Hours { day: number; open: string; close: string }

export interface Unit {
  id: string
  name: string
  address?: string
  /** Só dígitos, com DDI: 5511999999999. Sem número, o pedido segue pelo canal oficial. */
  whatsapp?: string
  hours: Hours[]
  timezone?: string
  delivery: boolean
  pickup: boolean
  minOrder: Centavos | null
  /** Taxa única. Se varia por distância, fica `null` e valem as faixas. */
  deliveryFee: Centavos | null
  deliveryTiers?: { upTo: number; fee: Centavos; minutes: [number, number] }[]
  pickupMinutes?: [number, number]
}

export interface Catalog {
  demo?: boolean
  updatedAt: string | null
  store: {
    name: string
    officialUrl: string
    instagram?: string
    cashbackPercent?: number
    payments: string[]
    units: Unit[]
  }
  /** Produto que abre em "Monte seu açaí". */
  builderProductId?: string
  heroProductId?: string
  combosCategoryId?: string
  categories: Category[]
  products: Product[]
  groups: OptionGroup[]
}

/** grupo → opção → quantidade */
export type Selections = Record<string, Record<string, number>>

export interface CartLine {
  key: string
  productId: string
  selections: Selections
  qty: number
  note: string
}
