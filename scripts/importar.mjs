// Atualiza src/data/catalogo.json e as fotos a partir do cardápio público da loja.
//   npm run importar                      baixa a página
//   npm run importar -- pagina.html       usa uma cópia salva
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'
import { categorias, correcoes, grupos as nomesGrupo, notas, produtos as ajustes } from './ajustes.mjs'

const URL_CARDAPIO = 'https://menu.brendi.com.br/soares-acai'
const root = new URL('..', import.meta.url).pathname
const FOTOS = `${root}public/fotos/`
const avisos = []
const norm = (s) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim()

/** O Nuxt serializa o estado como uma lista de referências; aqui remontamos o objeto. */
function lerNuxt(html) {
  const m = html.match(/<script[^>]*id="__NUXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)
  if (!m) throw new Error('Formato da página mudou: __NUXT_DATA__ não encontrado.')
  const a = JSON.parse(m[1])
  const memo = new Map()
  const r = (i) => {
    if (typeof i !== 'number' || i < 0) return null
    if (memo.has(i)) return memo.get(i)
    const v = a[i]
    if (Array.isArray(v)) {
      if (typeof v[0] === 'string') {
        if (/Reactive|Ref$/.test(v[0])) return r(v[1])
        if (v[0] === 'Date') return v[1]
        return null
      }
      const o = []; memo.set(i, o); v.forEach((x) => o.push(r(x))); return o
    }
    if (v && typeof v === 'object') {
      const o = {}; memo.set(i, o); for (const k in v) o[k] = r(v[k]); return o
    }
    return v
  }
  const menu = r(0)?.data?.['menu-soares-acai']
  if (!menu?.store || !menu.categories?.length) throw new Error('Cardápio vazio ou em outro formato. Nada foi alterado.')
  return { menu, top: Object.values(r(0).data).find((x) => Array.isArray(x?.products))?.products ?? [] }
}

const limpar = (s) => {
  let t = (s ?? '').replace(/\s+/g, ' ').trim()
  for (const [de, para] of correcoes) t = t.replace(de, para)
  t = t.trim().replace(/\s*[.,;]$/, '')
  if (t === t.toUpperCase() && /[A-Z]{4}/.test(t)) t = t.toLowerCase()
  return t.charAt(0).toUpperCase() + t.slice(1)
}
const descrever = (s) => {
  let aviso
  const t = (s ?? '').replace(/^\s*(ESTAMOS SEM[^\n]*)\n?/i, (_, x) => ((aviso = x), '')).replace(/\s+/g, ' ').replace(/ ?[:;][DP)]/g, '').replace(/ ,/g, ',').replace(/,(?=\S)/g, ', ').replace(/ \.$/, '.').trim()
  return { texto: t.charAt(0).toUpperCase() + t.slice(1), aviso: aviso && limpar(aviso.replace(/\s*\/\s*/, ', ')) }
}

const origem = process.argv[2]
const html = origem ? readFileSync(origem, 'utf8') : await fetch(URL_CARDAPIO).then((r) => (r.ok ? r.text() : Promise.reject(new Error(`HTTP ${r.status}`))))
const { menu, top } = lerNuxt(html)
const { store } = menu
mkdirSync(FOTOS, { recursive: true }); mkdirSync(`${root}.cache/fotos`, { recursive: true })

/* ---------- fotos ---------- */
const usadas = new Set()
const fila = []
async function original(chave, caminho) {
  const f = `${root}.cache/fotos/${chave}`
  if (!existsSync(f)) {
    const u = caminho.startsWith('http') ? caminho : `https://firebasestorage.googleapis.com/v0/b/brendi-app.appspot.com/o/${encodeURIComponent(caminho)}?alt=media`
    const r = await fetch(u)
    if (!r.ok) throw new Error(`foto ${chave}: HTTP ${r.status}`)
    writeFileSync(f, Buffer.from(await r.arrayBuffer()))
  }
  return f
}
function fotoProduto(p, aj) {
  if (aj.semFoto) return undefined
  const nome = `p-${aj.fotoDe ?? p.id}`
  if (!aj.fotoDe && !p.picture) return undefined
  if (!aj.fotoDe)
    fila.push(async () => {
      const f = await original(nome, p.picture)
      const meta = await sharp(f).metadata()
      let img = sharp(f).rotate()
      if (aj.crop) {
        const [x0, y0, x1, y1] = aj.crop
        img = img.extract({ left: Math.round(x0 * meta.width), top: Math.round(y0 * meta.height), width: Math.round((x1 - x0) * meta.width), height: Math.round((y1 - y0) * meta.height) })
      }
      if (aj.realce) img = img.gamma(1.25).modulate({ saturation: 1.08 }) // fotos escuras: só luz, nada de retoque no produto
      for (const w of [400, 800]) await img.clone().resize({ width: w, withoutEnlargement: true }).sharpen({ sigma: 0.6 }).webp({ quality: 76 }).toFile(`${FOTOS}${nome}-${w}.webp`)
    })
  usadas.add(`${nome}-400.webp`).add(`${nome}-800.webp`)
  return `fotos/${nome}`
}
const fotosOpcao = new Map()
const chaveOpcao = (t) => norm(limpar(t)).replace(/\b(de|do|da|com)\b|\([^)]*\)|[^a-z0-9 ]/g, '').replace(/\s+/g, '-').replace(/^-|-$/g, '')
const todos = [...Object.values(menu.productsByCategory).flat(), ...menu.missingProducts]
for (const c of todos.flatMap((p) => p.customs).flatMap((g) => g.choices)) {
  const k = chaveOpcao(c.title)
  // a foto cadastrada em "uva roxa" é de ameixas; melhor o desenho
  if (c.picture && !fotosOpcao.has(k) && k !== 'uva-roxa') fotosOpcao.set(k, { id: c.id, picture: c.picture })
}
function fotoOpcao(t) {
  const k = chaveOpcao(t)
  const f = fotosOpcao.get(k)
  if (!f) return undefined
  if (!usadas.has(`o-${k}.webp`))
    fila.push(async () => {
      const arq = await original(`o-${f.id}`, f.picture)
      // frascos e colheradas ficam no centro: aproxima para ler bem em 48 px
      await sharp(arq).rotate().resize(160, 160, { fit: 'cover' }).extract({ left: 20, top: 20, width: 120, height: 120 }).gamma(1.15).webp({ quality: 74 }).toFile(`${FOTOS}o-${k}.webp`)
    })
  usadas.add(`o-${k}.webp`)
  return `fotos/o-${k}.webp`
}

/* ---------- grupos ---------- */
const grupos = new Map()
function grupo(g) {
  if (grupos.has(g.id)) return g.id
  const ativas = g.choices.filter((c) => c.active)
  const n = norm(g.title ?? g.name ?? '')
  const [, nome, kind] = nomesGrupo.find(([re]) => re.test(n)) ?? [null, limpar(g.title ?? g.name)]
  if (!nomesGrupo.some(([re]) => re.test(n))) avisos.push(`grupo sem nome tratado: ${g.title}`)
  const unico = g.type === 'unique'
  const min = unico ? (g.required || g.minChoices ? 1 : 0) : (g.minChoices ?? 0)
  const max = unico ? 1 : (g.maxChoices ?? 1)
  const notaDe = (d) => (d ? notas.find(([re]) => re.test(norm(d)))?.[1] ?? (limpar(d) || undefined) : undefined)
  const contagem = new Map()
  for (const c of ativas) { const d = notaDe(c.description); if (d) contagem.set(d, (contagem.get(d) ?? 0) + 1) }
  const [nota, vezes] = [...contagem].sort((a, b) => b[1] - a[1])[0] ?? []
  const comum = vezes >= 2 ? nota : undefined
  grupos.set(g.id, {
    id: g.id, name: nome ?? (max > 1 ? 'Frutas' : 'Fruta'), min, max, ...(kind && { kind }), ...(comum && { note: comum }),
    options: ativas.map((c) => {
      const promo = c.title.match(/^(MARMITA [^(]+)\(PROMOÇÃO\)\s*De[;:]\s*([\d,]+)\s*Por[;:]\s*([\d,]+)/i)
      const name = limpar(promo ? promo[1] : c.title)
      if (promo && Number(promo[3].replace(',', '')) !== c.extraPrice) avisos.push(`${name}: preço no nome difere do cadastrado`)
      const desc = promo ? `De R$ ${promo[2]} por R$ ${promo[3]}` : notaDe(c.description)
      if (promo && c.description && !norm(c.description).replace(/\s/g, '').includes(promo[3])) avisos.push(`${name}: a descrição na Brendi cita outro valor ("${c.description}")`)
      const ml = kind === 'tamanho' && name.match(/(\d+) ml/)
      const image = kind === 'tamanho' || kind === 'detalhe' ? undefined : fotoOpcao(c.title)
      return {
        id: c.id, name, price: c.extraPrice ?? 0, ...(desc && desc !== comum && { description: desc }),
        ...((c.maxChoices ?? 1) > 1 && max > 1 && { max: Math.min(c.maxChoices, max) }), ...(c.missing && { available: false }), ...(image && { image }), ...(ml && { volumeMl: Number(ml[1]) }),
      }
    }),
  })
  return g.id
}

/* ---------- produtos ---------- */
const faltando = new Set(menu.missingProducts.map((p) => p.id))
const maisPedidos = new Set(top.map((p) => p.id))
const products = []
for (const p of todos) {
  if (!p.active) continue
  const aj = ajustes[p.id] ?? {}
  const origemCat = p.categoryPath.split('/').at(-1)
  const cat = categorias.find((c) => c.id === aj.cat) ?? categorias.find((c) => c.de === origemCat)
  if (!cat) { avisos.push(`produto sem categoria: ${p.name}`); continue }
  const esgotado = p.missing || faltando.has(p.id)
  if (esgotado && cat.soDisponiveis) continue // promoções de outros dias
  const gs = p.customs.filter((g) => {
    if (g.active && g.missing) avisos.push(`${limpar(p.name)}: grupo "${limpar(g.title)}" está marcado como em falta e não aparece`)
    return g.active && !g.missing
  })
  const { texto, aviso } = descrever(p.description)
  const promo = p.currentPrice != null && p.currentPrice < p.price
  const image = fotoProduto(p, aj)
  const cutout = aj.cutout && `fotos/recorte-${aj.cutout}.webp`
  products.push({
    id: p.slug, categoryId: cat.id, name: aj.name ?? limpar(p.name), ...((aj.description ?? texto) && { description: aj.description ?? texto }), ...(aviso && !esgotado && { notice: aviso }),
    price: promo ? p.currentPrice : p.price, ...(promo && { originalPrice: p.price }), available: !esgotado,
    ...(image && { image }), ...(cutout && { cutout }), groups: gs.map(grupo),
    ...(p.servingSize > 1 && { serves: p.servingSize }), ...(maisPedidos.has(p.id) && { topSeller: true }),
    ...Object.fromEntries(['builder', 'family', 'sizeLabel', 'volumeMl', 'art'].filter((k) => aj[k]).map((k) => [k, aj[k]])),
    ...(aj.combo && { _combo: aj.combo }),
  })
}
const slugDe = Object.fromEntries(todos.map((p) => [p.id, p.slug]))
for (const p of products) if (p._combo) { const c = products.find((x) => x.id === slugDe[p._combo] && x.available); delete p._combo; if (c) p.comboId = c.id }

/* ---------- loja ---------- */
const hora = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
const hours = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].flatMap((d, day) => (store.workingHours[d] ?? []).map((h) => ({ day, open: hora(h.start), close: hora(h.end) })))
const pay = store.payment
const bandeiras = (x) => x.banners.filter((b) => b.active).map((b) => b.name[0].toUpperCase() + b.name.slice(1)).join(', ')
const end = store.address
const catalogo = {
  updatedAt: new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }),
  store: {
    name: store.brand.name, officialUrl: URL_CARDAPIO,
    ...(store.cashback?.enabled && { cashbackPercent: store.cashback.percentage }),
    payments: [pay.pix?.enabled && 'Pix', pay.money?.enabled && 'Dinheiro', pay.credit?.enabled && `Crédito (${bandeiras(pay.credit)})`, pay.debit?.enabled && `Débito (${bandeiras(pay.debit)})`].filter(Boolean),
    units: [{
      id: store.id, name: `${store.brand.name} ${store.name}`, address: `${end.street}, ${end.number}, ${end.neighborhood}, ${end.city} - ${end.state}`.replace('Eurico caetano', 'Eurico Caetano'),
      whatsapp: store.phoneNumber, hours, timezone: end.timezone,
      delivery: store.config.delivery.deliveryEnabled, pickup: store.config.delivery.pickupOrder.enabled,
      minOrder: store.minimumOrder ?? null, deliveryFee: null,
      deliveryTiers: store.delivery.map((t) => ({ upTo: t.maxDistance, fee: t.price, minutes: [t.minTime, t.maxTime] })),
      pickupMinutes: [store.config.delivery.pickupOrder.minTime, store.config.delivery.pickupOrder.maxTime],
    }],
  },
  builderProductId: 'copo-de-acai', heroProductId: 'perfeicao', combosCategoryId: 'compartilhar',
  categories: categorias.map(({ de, soDisponiveis, ...c }) => c), products, groups: [...grupos.values()],
}
catalogo.categories = catalogo.categories.filter((c) => products.some((p) => p.categoryId === c.id))
if (!products.some((p) => p.id === catalogo.heroProductId && p.available)) avisos.push('produto do hero não está disponível')

for (const f of readdirSync(`${root}scripts/recortes`)) {
  const nome = `recorte-${f.replace(/^cut-|\.png$/g, '')}.webp`; usadas.add(nome)
  fila.push(() => sharp(`${root}scripts/recortes/${f}`).webp({ quality: 82, alphaQuality: 90 }).toFile(FOTOS + nome))
  const avif = nome.replace('.webp', '.avif'); usadas.add(avif)
  fila.push(() => sharp(`${root}scripts/recortes/${f}`).avif({ quality: 58 }).toFile(FOTOS + avif))
}
fila.push(async () => {
  const f = await original('logo', store.logo)
  const m = Buffer.from('<svg width="1890" height="1890"><circle cx="945" cy="945" r="930"/></svg>')
  const redondo = await sharp(await sharp(f).resize(1890, 1890).composite([{ input: m, blend: 'dest-in' }]).png().toBuffer()).trim().toBuffer()
  await sharp(redondo).resize(160).webp({ quality: 86 }).toFile(`${FOTOS}logo.webp`)
  await sharp(redondo).resize(180).png({ palette: true }).toFile(`${root}public/icone.png`)
})
usadas.add('logo.webp')
await Promise.all(Array.from({ length: 6 }, async () => { for (let t; (t = fila.shift()); ) await t() }))
for (const f of readdirSync(FOTOS)) if (!usadas.has(f)) rmSync(FOTOS + f) // pasta gerada: só remove o que este script criou
writeFileSync(`${root}src/data/catalogo.json`, JSON.stringify(catalogo, null, 1))
console.log(`${products.length} produtos (${products.filter((p) => !p.available).length} esgotados), ${grupos.size} grupos, ${usadas.size} imagens.`)
console.log([...new Set(avisos)].map((a) => `aviso: ${a}`).join('\n'))
