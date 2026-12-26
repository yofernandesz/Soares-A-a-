import { memo, useMemo, useState } from 'react'
import { composeFromText } from '../lib/visuals'
import type { Product } from '../types'
import { Cup } from './Cup'

const Drink = () => (
  <svg viewBox="0 0 300 420" className="cup" aria-hidden="true">
    <path d="M168 20 156 150" stroke="#A7DF36" strokeWidth="12" strokeLinecap="round" />
    <path d="M76 110H224L206 384Q204 402 186 402H114Q96 402 94 384Z" fill="#fff" fillOpacity=".34" stroke="#fff" strokeWidth="3" />
    <path d="M83 176Q116 164 150 176T219 176L206 382Q204 396 186 396H114Q98 396 96 382Z" fill="#B98BE0" opacity=".75" />
    {[[110, 190, 12], [152, 206, -14], [126, 246, 24]].map(([x, y, r]) => <rect key={y} x={x} y={y} width="38" height="36" rx="8" fill="#fff" opacity=".6" transform={`rotate(${r} ${x + 19} ${y + 18})`} />)}
    <path d="M102 196 112 360" stroke="#fff" strokeOpacity=".7" strokeWidth="7" strokeLinecap="round" />
  </svg>
)

/** Foto real quando existe; caso contrário, ilustração do tipo de produto. */
export const Art = memo(function Art({ product, eager, sizes }: { product: Product; eager?: boolean; sizes?: string }) {
  const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading')
  const comp = useMemo(() => composeFromText(`${product.name}, ${product.description ?? ''}`, product.art === 'shake' ? '#F3D9E6' : undefined), [product])
  if (product.image && state !== 'error')
    return (
      <img
        className={`photo ${state === 'ok' ? 'is-ready' : ''}`} src={`${product.image}-800.webp`} srcSet={`${product.image}-400.webp 400w, ${product.image}-800.webp 800w`}
        sizes={sizes ?? '(min-width: 860px) 300px, 46vw'} alt={product.name} width="800" height="800"
        loading={eager ? 'eager' : 'lazy'} decoding="async" onLoad={() => setState('ok')} onError={() => setState('error')}
        ref={(el) => { if (el?.complete && el.naturalWidth) setState('ok') }}
      />
    )
  if (product.cutout) return <img className="cutout" src={product.cutout} alt={product.name} width="873" height="521" loading={eager ? 'eager' : 'lazy'} decoding="async" />
  const kind = product.art ?? 'copo'
  return (
    <span className={`art art-${kind}`} role="img" aria-label={`Ilustração: ${product.name}`}>
      {kind === 'bebida' ? <Drink /> : kind === 'tigela' ? <Cup comp={comp} bowl /> : kind === 'combo' ? (
        <><Cup comp={comp} /><Cup comp={{ ...comp, sprites: [...comp.sprites].reverse() }} /></>
      ) : <Cup comp={comp} scale={product.volumeMl ? Math.min(1, 0.8 + product.volumeMl / 3500) : 1} />}
    </span>
  )
})

