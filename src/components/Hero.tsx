import { builderProduct, catalog, getProduct, groupsOf } from '../data/catalog'
import { formatBRL, startingPrice } from '../lib/pricing'
import { go, scrollToId } from '../lib/route'
import { ACAI, type Composition } from '../lib/visuals'
import { Cup } from './Cup'

export const heroComp: Composition = {
  layers: [ACAI, '#FCF1DA', ACAI, '#FCF1DA', ACAI],
  sprites: ['wafer', 'morango', 'banana', 'granola'], drizzles: ['#F6E7C4'],
}

export function Hero() {
  const p = catalog.heroProductId ? getProduct(catalog.heroProductId) : undefined
  return (
    <section className="hero" aria-labelledby="titulo">
      <svg className="hero-blob" viewBox="0 0 900 800" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
        <path className="b1" d="M468 66C636 8 822 92 860 262 902 446 792 520 770 640 742 792 566 838 424 768 268 692 128 700 72 540 14 372 128 296 214 236 304 174 330 112 468 66Z" />
        <path className="b2" d="M706 96C776 90 838 142 832 212 826 280 760 282 728 330 700 370 640 352 634 292 628 222 634 102 706 96Z" />
        <path className="b3" d="M166 560C216 540 250 580 236 626 222 670 170 684 138 652 108 620 122 578 166 560Z" />
      </svg>
      <div className="wrap hero-in">
        <div className="hero-copy">
          <h1 id="titulo"><span>Do seu jeito,</span> <span>até a última</span> <span>colherada.</span></h1>
          <p>Escolha seus sabores favoritos e transforme cada camada em uma experiência irresistível.</p>
          <div className="hero-cta">
            {builderProduct
              ? <button className="btn btn-green" onClick={() => go('monte')}>Montar meu açaí</button>
              : <a className="btn btn-green" href={catalog.store.officialUrl} target="_blank" rel="noopener">Pedir no canal oficial</a>}
            <button className="btn btn-line" onClick={() => scrollToId('cardapio')}>Explorar cardápio</button>
          </div>
        </div>
        <div className="hero-stage">
          <div className="hero-shadow" />
          <div className={`hero-float ${p?.cutout ? 'is-photo' : ''}`}>
            {p?.cutout
              ? <picture>
                <source type="image/avif" srcSet={p.cutout.replace('.webp', '.avif')} />
                <img className="hero-cutout" src={p.cutout} alt={`Copo ${p.name}, da Soares Açaí`} width="641" height="951" fetchPriority="high" />
              </picture>
              : <Cup comp={heroComp} animate title="Ilustração de um copo de açaí com creme, morango, banana e granola" />}
          </div>
          {p?.cutout && p.available
            ? <button className="hero-tag" onClick={() => go(`produto/${encodeURIComponent(p.id)}`)}><b>{p.name}</b><span>a partir de {formatBRL(startingPrice(p, groupsOf(p)))}</span></button>
            : !p?.cutout && <small className="hero-note">Imagem ilustrativa</small>}
        </div>
      </div>
      <svg className="drip" viewBox="0 0 1440 150" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 0H1440V52C1404 52 1398 92 1362 92S1322 44 1284 44 1240 66 1204 66 1160 34 1112 34 1064 128 1022 128 978 48 930 48 880 74 838 74 790 30 734 30 676 60 634 60 584 26 530 26 474 104 428 104 384 46 338 46 292 70 250 70 208 36 158 36 112 142 70 142 34 58 0 58Z" />
      </svg>
    </section>
  )
}
