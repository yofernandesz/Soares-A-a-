// Gera a MASSA DE TESTE (tests/catalogo.demo.json). Nomes e preços são fictícios e servem só para
// desenvolver e testar a interface. O site oficial lê src/data/catalogo.json.
import { writeFileSync } from 'node:fs'
const o = (id, name, price = 0, extra = {}) => ({ id, name, price, ...extra })
const comp = (id, min, max) => ({
  id, name: 'Complementos', min, max, options: [
    o('morango', 'Morango'), o('banana', 'Banana'), o('uva', 'Uva'), o('kiwi', 'Kiwi', 0, { available: false }),
    o('ninho', 'Creme de ninho'), o('avela', 'Creme de avelã', 111), o('cupu', 'Creme de cupuaçu'),
    o('oreo', 'Biscoito de chocolate'), o('confete', 'Confete'), o('wafer', 'Wafer', 111),
    o('granola', 'Granola'), o('pacoca', 'Paçoca'), o('cond', 'Leite condensado'), o('calda', 'Calda de chocolate'),
    o('po', 'Leite em pó'), o('coco', 'Coco ralado'),
  ],
})
const p = (id, categoryId, name, price, extra = {}) =>
  ({ id, categoryId, name, price, available: true, groups: [], ...extra })
const cat = {
  demo: true, updatedAt: '2026-01-01',
  store: {
    name: 'Soares Açaí', officialUrl: 'https://menu.brendi.com.br/soares-acai',
    payments: ['Pagamento teste A', 'Dinheiro'],
    units: [
      { id: 'u1', name: 'Unidade de teste', address: 'Endereço de teste, 0', hours: [0,1,2,3,4,5,6].map((day) => ({ day, open: '00:00', close: '23:59' })), delivery: true, pickup: true, minOrder: 2222, deliveryFee: null, whatsapp: '5500000000000' },
    ],
  },
  builderProductId: 'm300', heroProductId: 'm500', combosCategoryId: 'combos',
  categories: [
    { id: 'promos', name: 'Promoções', layout: 'vitrine' },
    { id: 'monte', name: 'Monte seu açaí', description: 'Você escolhe tamanho, base e complementos.' },
    { id: 'copos', name: 'Copos com complementos' },
    { id: 'combos', name: 'Combos para compartilhar', layout: 'vitrine' },
    { id: 'gelados', name: 'Sorvetes e milk-shakes' },
    { id: 'bebidas', name: 'Bebidas', layout: 'lista', suggest: true, onlyWithFood: true },
  ],
  products: [
    p('promo1', 'promos', 'Copo promocional de teste', 1111, { originalPrice: 1333, volumeMl: 400, description: 'Açaí, creme de ninho, morango e leite condensado', groups: ['base'] }),
    p('promo2', 'promos', 'Dupla promocional de teste', 2222, { originalPrice: 2666, art: 'combo', description: 'Dois copos: morango, banana, granola e calda de chocolate', groups: ['c1', 'c2'] }),
    p('m300', 'monte', 'Açaí de teste 300 ml', 1111, { builder: true, family: 'monte', sizeLabel: '300 ml', volumeMl: 300, groups: ['base', 'comp3', 'extra'] }),
    p('m500', 'monte', 'Açaí de teste 500 ml', 1555, { builder: true, family: 'monte', sizeLabel: '500 ml', volumeMl: 500, groups: ['base', 'comp5', 'extra'] }),
    p('m700', 'monte', 'Açaí de teste 700 ml', 1999, { builder: true, family: 'monte', sizeLabel: '700 ml', volumeMl: 700, groups: ['base', 'comp7', 'extra'] }),
    p('c1p', 'copos', 'Copo de teste: morango', 1444, { volumeMl: 400, description: 'Açaí, creme de ninho, morango e leite em pó' }),
    p('c2p', 'copos', 'Copo de teste: chocolate', 1444, { volumeMl: 400, description: 'Açaí, creme de avelã, wafer, confete e calda de chocolate' }),
    p('c3p', 'copos', 'Copo de teste: tropical', 1444, { volumeMl: 400, description: 'Açaí, creme de cupuaçu, manga, kiwi e coco ralado', available: false }),
    p('c4p', 'copos', 'Copo de teste: crocante', 1444, { volumeMl: 400, description: 'Açaí, banana, granola, paçoca e mel' }),
    p('k1', 'combos', 'Combo de teste, dois copos', 2888, { art: 'combo', builder: true, description: 'Dois copos: banana, granola, morango e leite condensado', groups: ['c1', 'c2'] }),
    p('k2', 'combos', 'Tigela de teste, 1 litro', 3333, { art: 'tigela', volumeMl: 1000, description: 'Açaí, morango, banana, confete e granola' }),
    p('g1', 'gelados', 'Milk-shake de teste', 1222, { art: 'shake', description: 'Creme de morango, chantilly e cereja' }),
    p('g2', 'gelados', 'Sorvete de teste', 888, { art: 'tigela', description: 'Sorvete, calda de chocolate e wafer' }),
    p('b1', 'bebidas', 'Água de teste', 222, { art: 'bebida' }),
    p('b2', 'bebidas', 'Refrigerante de teste', 444, { art: 'bebida', description: 'Lata 350 ml' }),
    p('b3', 'bebidas', 'Suco de teste', 555, { art: 'bebida', available: false }),
  ],
  groups: [
    { id: 'base', name: 'Escolha a base', min: 1, max: 1, kind: 'base', options: [o('acai', 'Açaí tradicional'), o('meio', 'Açaí com sorvete', 0, { description: 'Metade de cada' }), o('cupua', 'Creme de cupuaçu', 100)] },
    comp('comp3', 0, 3), comp('comp5', 0, 5), comp('comp7', 0, 7),
    { ...comp('c1', 1, 3), name: 'Complementos do copo 1' }, { ...comp('c2', 1, 3), name: 'Complementos do copo 2' },
    { id: 'extra', name: 'Turbine seu copo', min: 0, max: 6, options: [o('xmor', 'Morango extra', 222, { max: 3 }), o('xavela', 'Creme de avelã extra', 333, { max: 2 }), o('xchan', 'Chantilly', 111)] },
  ],
}
writeFileSync(new URL('../tests/catalogo.demo.json', import.meta.url), JSON.stringify(cat, null, 2))
