// Ajustes editoriais aplicados sobre o cardápio da Brendi. Nada aqui cria preço, produto ou regra:
// só organiza categorias, limpa textos e diz como enquadrar cada foto.

export const categorias = [
  { id: 'promocoes', de: 'tDZhDCjggTxXV4lHq5Rg', name: 'Promoção do dia', layout: 'vitrine', soDisponiveis: true },
  { id: 'mais-pedidos', de: 'f6BppCHQ2HH8dHNNFggu', name: 'Mais pedidos do Soares' },
  { id: 'monte', de: '8oQkmnpaNAaZY6cvntH5', name: 'Monte seu açaí', description: 'Comece pelo tamanho. Frutas, cremes, cereais e caldas entram como adicionais, cada um com seu preço.', layout: 'vitrine' },
  { id: 'complementos', de: 'VtDIV9AO6PgKqwLbpYjc', name: 'Copo com complementos', description: 'Fruta, cobertura, leite condensado e dois acompanhamentos já no preço.', layout: 'tamanhos' },
  { id: 'tentacoes', de: 'Zjmhle7HNBKOPxTl7c5v', name: 'Tentações' },
  { id: 'compartilhar', de: 'bIiwkrPXkjQy4PWd0x1T', name: 'Para compartilhar', layout: 'vitrine' },
  { id: 'gelados', name: 'Sorvetes, vitaminas e milk-shakes' },
  { id: 'bebidas', de: 'DRSJk1iNTtPJqigHfQm9', name: 'Bebidas', description: 'A loja não entrega pedidos só de bebidas.', layout: 'lista', suggest: true, onlyWithFood: true },
]

// Produtos que mudam de seção em relação à Brendi.
const gelado = { cat: 'gelados' }

export const produtos = {
  // Monte
  AHhhHqzex9oz30x8sq6u: { name: 'Copo de açaí', description: 'Açaí puro com os adicionais que você escolher.', builder: true, family: undefined, cutout: 'copo-acai' },
  QH97IlplkQoyaAKj6pj6: { name: 'Sorvete com açaí', description: 'Dois sabores de massa no mesmo copo, com os adicionais que você quiser.', builder: true },
  mRaOp2JUj3XkNze4iYhl: { name: 'Monte sua marmita', art: 'tigela', description: 'Açaí ou sorvete com os adicionais que você ama. Média com 500 g de massa, grande com 800 g, fora os adicionais. A loja sugere pelo menos 4 acompanhamentos.' },
  // Copo com complementos: quatro tamanhos do mesmo produto
  UE4dDBU5Dp36d4MG5mR0: { name: 'Copo com complementos 300 ml', sizeLabel: '300 ml', volumeMl: 300, family: 'complementos', builder: true, description: '1 fruta, 1 cobertura, 2 acompanhamentos e leite condensado' },
  '2mWOO74os09594VhxzkA': { name: 'Copo com complementos 400 ml', sizeLabel: '400 ml', volumeMl: 400, family: 'complementos', builder: true, description: '1 fruta, 1 cobertura, 2 acompanhamentos e leite condensado', fotoDe: 'UE4dDBU5Dp36d4MG5mR0' },
  kSirDaYnIasu3cdKSj0k: { name: 'Copo com complementos 500 ml', sizeLabel: '500 ml', volumeMl: 500, family: 'complementos', builder: true, description: '2 frutas, 1 cobertura, 2 acompanhamentos e leite condensado', fotoDe: 'UE4dDBU5Dp36d4MG5mR0' },
  Uhzvk14PfvIgPiZt70iU: { name: 'Copo com complementos 700 ml', sizeLabel: '700 ml', volumeMl: 700, family: 'complementos', builder: true, description: '2 frutas, 1 cobertura, 2 acompanhamentos e leite condensado', fotoDe: 'UE4dDBU5Dp36d4MG5mR0' },
  // Gelados
  ey1DnLPsgTqmgTTvKsmt: { ...gelado, name: 'Sorvete trufado', description: 'Escolha o sorvete, a cobertura, o creme e o confete.' },
  '9aZFumlfqgy2OSPDh5Jv': { ...gelado, name: 'Vitamina de açaí', description: 'Açaí natural batido com leite em pó, leite integral e uma fruta. No copo ou na garrafa.' },
  ZSJDjQtiq24cwYCvlY57: { ...gelado, description: 'Açaí natural ou o seu sabor de sorvete, batido com leite integral.' },
  // Mais pedidos
  Vgi4vlX6vAU9frLI2ESO: { combo: '33pnGj0wUQmf4gN40Hu2', description: 'Açaí, leite em pó e leite condensado nas camadas. Morango, banana e granola na finalização.' },
  hOjJi1ADmk4cLuuxRv5H: { name: 'KitKat', description: 'Açaí, creme de avelã, leite em pó, leite condensado e KitKat.', combo: '01LLJNhE1oBtjRGadFaB' },
  '58URPmZzc6ggEpWgVxNY': { description: 'Açaí natural com 2 complementos, 1 fruta e 1 creme. Leite condensado opcional.' },
  '71NF8Lb48fbaqY0K9GMf': { description: 'Açaí, leite em pó e leite condensado. Morango, banana e granola só na finalização.' },
  // Tentações
  TsktV40FzSfa30LxUnkh: { cutout: 'perfeicao', description: 'Camadas de açaí natural, leite condensado, creme de ninho e uva verde.' },
  D7DvkMTiMM2BazjsoIlG: { combo: 'UUyPkX1bvT8P9E9ICnRX' },
  AXOvOfGQeUlZyzoh3rrw: { combo: 'jDjsrmqPOcllZ8mbPEd2', description: 'Açaí, creme de avelã, Ovomaltine, leite em pó, leite condensado e uma fruta.' },
  Y4sHSJE2TQJkF3mmqqVQ: { name: 'ChocoPower', combo: 'UDAANcFI8Aq0XZKIYW73', description: 'Açaí, creme de avelã, Choco Power Ball, leite condensado e cobertura de chocolate.' },
  s1O9yfZtbm8tJSCdUpFp: { name: 'Delícia de banana', crop: [0.05, 0.085, 0.965, 1] },
  KMxnDR65TxxwUzVAPwyP: { description: 'Nutella original nas laterais e na finalização. Leite em pó e uma fruta nas camadas.' },
  oWPiauKjlitwfqwfIMKD: { name: 'Açaí Paçoquita' },
  jO3FAzJ74Sxter9ZHH66: { description: 'Camadas de açaí, creme de ninho, leite condensado, leite em pó e Sucrilhos.' },
  Xd7TcSxcplO5gRmjnzj9: { description: 'Açaí natural, leite condensado, leite em pó, creme de ninho, creme de morango, Sucrilhos e morango.' },
  wsCKDSLU4nR0n1NYDhkk: { description: 'Açaí cremoso, cobertura de chocolate, leite em pó, creme de avelã e Choco Power Ball.' },
  gxLNoU6dnyJZCyos4YrY: { name: 'Açaí Prestígio' },
  pirRhgGkfKhtDFZIbPU0: { name: 'Delícia de morango' },
  Mdqb01kChMy1Opdhu4xc: { name: 'Delícia de confete' },
  // Compartilhar
  jDjsrmqPOcllZ8mbPEd2: { name: 'Dois Ovomaltine de 500 ml', art: 'combo', description: 'Açaí natural, creme de avelã, leite em pó, Ovomaltine, leite condensado e uma fruta por copo.' },
  '33pnGj0wUQmf4gN40Hu2': { name: 'Dois Tradicionais de 500 ml', art: 'combo', description: 'Açaí natural, leite em pó e leite condensado. Granola, morango e banana na finalização.' },
  UDAANcFI8Aq0XZKIYW73: { name: 'Dois ChocoPower de 500 ml', art: 'combo', realce: true, description: 'Açaí natural, leite condensado, calda de chocolate, Choco Power Ball e creme de avelã.' },
  RomrR4VXk10iAiZ4AzXL: { description: 'Açaí ou sorvete com leite em pó e leite condensado. Peso aproximado: média 700 g, grande 1 kg.', art: 'tigela' },
  '01LLJNhE1oBtjRGadFaB': { name: 'Dois KitKat de 500 ml', art: 'combo', description: 'Açaí natural, leite em pó, leite condensado, creme de avelã e KitKat.' },
  UUyPkX1bvT8P9E9ICnRX: { name: 'Dois Amendoim de 500 ml', art: 'combo', realce: true, description: 'Açaí natural cremoso, creme de amendoim, leite em pó e amendoim triturado.' },
  j4zZNdwc8pEkzUYL6ZgS: { name: 'Marmita de açaí com frutas, média', description: 'Açaí natural, leite em pó, leite condensado, maçã, kiwi, banana, manga e uva verde.' },
  Jc7LVvmyD9iB70rmsrfK: { name: 'Kit self-service', description: 'Pote de 1 litro de açaí natural e seis potinhos de 140 ml para cada um montar o seu em casa.' },
  MFD4x3XwhzoiLy96BBVV: { description: 'Açaí ou sorvete com leite condensado, 5 acompanhamentos e cobertura opcional. Peso aproximado de 1,1 kg.' },
  jThq2Cv3zZQyAPf04qSD: { description: 'Banana, maçã, morango, uva verde, uva roxa, kiwi e manga. Granola, mel e leite condensado opcionais.' },
  kQnWNmzhXAiWESK5scOE: { name: 'Tradicional Família 1,5 litro', description: 'Quatro camadas de leite em pó e de leite condensado. Granola, morango e banana na finalização.' },
  // Promoções
  // A foto da loja traz "R$ 26,90" impresso, valor diferente do cardápio; usamos só o recorte dos copos.
  ISMsqitlwMfe72YxmBBq: { name: 'Duas vitaminas de açaí de 300 ml', art: 'combo', semFoto: true, cutout: 'vitamina-dupla', description: 'Dois copos de açaí natural batido com leite em pó e uma fruta. Leite condensado opcional.' },
  c35GXR0AQ56lF5xOf61q: { name: 'Dois Tradicionais de 700 ml', art: 'combo', description: 'Açaí cremoso, leite em pó e leite condensado nas camadas. Granola, morango e banana na finalização.' },
  // Bebidas
  rRxIU9LV6WiAJ0nvHl1e: { description: 'Geladinha', art: 'bebida' }, Tnvqj3s0VxKTFr2PYnBk: { name: 'Água com gás', description: 'Geladinha', art: 'bebida' },
  TObZ1Rz0GPAVPxLXlBWb: { name: 'Coca-Cola lata', description: '', art: 'bebida' }, lT6yazchMSKoV1Ca68sa: { name: 'Fanta lata', description: '', art: 'bebida' }, kS1f4771oVInqJsrW3Sb: { name: 'Sprite lata', description: '', art: 'bebida' },
}

// Nome original (sem acento, minúsculo) → [nome na tela, tipo]
export const grupos = [
  [/colher/, 'Colher', 'detalhe'],
  [/tamanho/, 'Tamanho', 'tamanho'],
  [/2 sabores da massa/, 'Escolha 2 sabores de massa', 'base'],
  [/base da sua vitamina/, 'Base da vitamina', 'base'],
  [/sorvete favorito/, 'Sabor do sorvete', 'base'],
  [/sabor do seu milk/, 'Sabor do milk-shake', 'base'],
  [/massa|sabores|massas|masas/, 'Sabor da massa', 'base'],
  [/leite condensado/, 'Leite condensado'],
  [/calda no seu milk/, 'Calda', 'cobertura'],
  [/turbinar com creme/, 'Creme na vitamina', 'creme'],
  [/turbinar sua vitamina/, 'Turbine a vitamina'],
  [/2 frutas.*1 para cada/, 'Frutas, uma por copo', 'fruta'],
  [/frutas? ?!*$|frutas? \(|fruta/, null, 'fruta'],
  [/acompanhamentos/, 'Acompanhamentos'],
  [/cremes para 1 litro/, 'Cremes para potes de 1 e 1,5 litro', 'creme'],
  [/gostaria de creme/, 'Creme', 'creme'],
  [/creme/, 'Cremes', 'creme'],
  [/cereal/, 'Cereais', 'cereal'],
  [/diversos/, 'Diversos', 'outro'],
  [/chocolate/, 'Chocolates', 'chocolate'],
  [/que tal um confete/, 'Confete', 'chocolate'],
  [/confetes|colorido/, 'Confetes e granulados', 'chocolate'],
  [/cobertura/, 'Cobertura', 'cobertura'],
  [/caldas?/, 'Caldas', 'cobertura'],
]

export const correcoes = [
  [/\b([35])oo\b/gi, '$100'], [/\b7og\b/gi, '70 g'], [/(\d+) ?gramas\b/gi, '$1 g'], [/(\d+) ?g\b/g, '$1 g'], [/(\d+) ?ml\b/gi, '$1 ml'],
  [/amemdoim/gi, 'amendoim'], [/cokies/gi, 'cookies'], [/Cobetura/g, 'Cobertura'], [/\bMaça\b/g, 'Maçã'], [/\bAgua\b/g, 'Água'],
  [/Unicornio/g, 'Unicórnio'], [/Paçoquita triturada/g, 'Paçoquita triturada'], [/Choco ?Power ?(ball|bool)?/gi, 'Choco Power Ball'],
  [/\bKit ?kat\b/gi, 'KitKat'], [/!+/g, ''], [/\s+,/g, ','], [/,(?=\S)(?!\d)/g, ', '], [/\s{2,}/g, ' '],
]

export const notas = [
  [/tres camadas no copo\/1 camada pote/, 'No copo, dividido em três camadas. No pote de 1 ou 1,5 litro, uma camada. Na marmita, só na finalização.'],
  [/tres camadas no copo\/duas camadas pote/, 'No copo, dividido em três camadas. No pote de 1 ou 1,5 litro, duas. Na marmita, só na finalização.'],
  [/tres camadas (no|do) copo 300/, 'Dividido em três camadas do copo.'],
  [/2 camadas do pote/, 'Porção de 120 g, em duas camadas do pote.'],
  [/nas camadas do copo.*marmita/, 'Dividido nas camadas do copo. Na marmita, só na finalização.'],
  [/nas 3 camadas do copo/, 'Dividido nas três camadas do copo.'],
]
