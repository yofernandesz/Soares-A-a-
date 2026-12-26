import { memo, useId } from 'react'
import { ACAI, type Composition, type Sprite } from '../lib/visuals'

/* Copo ilustrado: camadas e coberturas reagem às escolhas. É desenho, não promessa de foto. */

const S: Record<Sprite, React.ReactNode> = {
  morango: (
    <g>
      <path d="M0 21C-15 13-19-4-11-13-5-18 5-18 11-13 19-4 15 13 0 21Z" fill="#D3202F" />
      <path d="M0 15C-9 9-12-3-7-9-3-12 3-12 7-9 12-3 9 9 0 15Z" fill="#F2707A" />
      <path d="M0 9C-4 5-5-2-3-6-1-8 1-8 3-6 5-2 4 5 0 9Z" fill="#FFE1DC" />
      <path d="M-11-13C-7-20 7-20 11-13 6-11 3-14 0-10-3-14-6-11-11-13Z" fill="#6FA32B" />
    </g>
  ),
  banana: (
    <g>
      <ellipse rx="18" ry="15" cy="2.5" fill="#D9B24F" />
      <ellipse rx="18" ry="15" fill="#FBE7A6" />
      <ellipse rx="13" ry="10.5" fill="#FFF3C9" />
      {[0, 120, 240].map((a) => <ellipse key={a} cx="0" cy="-4" rx="1.6" ry="2.6" fill="#A9823A" transform={`rotate(${a})`} />)}
    </g>
  ),
  kiwi: (
    <g>
      <circle r="17" fill="#8A6A35" /><circle r="15" fill="#8FBF35" /><circle r="5" fill="#F1F5CF" />
      {Array.from({ length: 10 }, (_, i) => <ellipse key={i} cy="-8.5" rx="1" ry="2" fill="#1D2410" transform={`rotate(${i * 36})`} />)}
    </g>
  ),
  uva: <g><circle r="13" fill="#7FA83A" /><circle r="13" fill="#B9D86A" opacity=".55" cx="-2" cy="-2" /><ellipse cx="-4" cy="-6" rx="4" ry="2.4" fill="#fff" opacity=".7" transform="rotate(-30)" /></g>,
  mirtilo: <g><circle r="10" fill="#2F3C7E" /><circle r="4" cy="-3" fill="#1D2656" /><ellipse cx="-4" cy="-5" rx="2.6" ry="1.6" fill="#AFC0F0" opacity=".8" /></g>,
  manga: <g><rect x="-12" y="-9" width="24" height="20" rx="5" fill="#E98B12" /><rect x="-12" y="-12" width="24" height="17" rx="5" fill="#FDB833" /></g>,
  abacaxi: <g><path d="M-14 10 0-14 14 10Q0 16-14 10Z" fill="#F0B72B" strokeLinejoin="round" /><path d="M-8 6 0-9 8 6Q0 10-8 6Z" fill="#FFE07A" /></g>,
  cereja: <g><path d="M1-10C3-24 10-30 16-32" stroke="#5C7A25" strokeWidth="2.4" fill="none" strokeLinecap="round" /><circle r="12" fill="#A80F2A" /><ellipse cx="-4" cy="-5" rx="4" ry="2.4" fill="#fff" opacity=".65" /></g>,
  maca: <g><path d="M-16 6C-14-12 4-20 16-12 12 4 0 14-16 6Z" fill="#C6282F" /><path d="M-13 6C-9-8 4-15 14-10 9 3-1 11-13 6Z" fill="#FFF4DB" /></g>,
  gotas: <g fill="#3E1E11"><path d="M-9 6Q-15 6-13 0L-9-7-5 0Q-3 6-9 6ZM5 0Q-1 0 1-6L5-13 9-6Q11 0 5 0ZM6 12Q0 12 2 6L6-1 10 6Q12 12 6 12Z" /></g>,
  granola: (
    <g>
      <path d="M-14 4Q-16-7-5-8 6-13 13-4 17 6 6 9-6 13-14 4Z" fill="#B7793A" />
      <ellipse cx="-6" cy="-1" rx="6" ry="4" fill="#E3B26B" transform="rotate(-20)" /><ellipse cx="5" cy="2" rx="6" ry="3.6" fill="#EFC98A" transform="rotate(30)" /><circle cx="3" cy="-5" r="2.6" fill="#7A4718" />
    </g>
  ),
  amendoim: <g fill="#D8A45C"><circle cx="-7" cy="2" r="6" /><circle cx="3" cy="-3" r="5.4" fill="#E8BE80" /><circle cx="8" cy="5" r="4.4" /><circle cx="-1" cy="8" r="4" fill="#C08A41" /></g>,
  coco: <g fill="#fff"><rect x="-13" y="-3" width="20" height="4" rx="2" transform="rotate(20)" /><rect x="-6" y="0" width="20" height="4" rx="2" transform="rotate(-35)" fill="#F6EFE4" /><rect x="-10" y="4" width="16" height="4" rx="2" transform="rotate(-5)" /></g>,
  cookie: (
    <g>
      <ellipse rx="17" ry="14" cy="4" fill="#1A1110" /><ellipse rx="17" ry="14" cy="1.5" fill="#FFF7EA" /><ellipse rx="17" ry="14" cy="-2" fill="#2E1D1A" />
      <ellipse rx="11" ry="8.6" cy="-2" fill="none" stroke="#54393A" strokeWidth="1.8" strokeDasharray="3 2.4" />
    </g>
  ),
  wafer: (
    <g transform="rotate(14)">
      <rect x="-9" y="-52" width="18" height="76" rx="3.5" fill="#5B2E17" /><rect x="-9" y="-52" width="7" height="76" rx="3.5" fill="#7C4526" />
      <path d="M-9-34H9M-9-16H9M-9 2H9" stroke="#3E1D0D" strokeWidth="1.6" />
    </g>
  ),
  bolinha: <g><circle cx="-6" cy="2" r="8" fill="#6B3A1C" /><circle cx="7" cy="-1" r="8" fill="#8A5128" /><circle cx="5" cy="-4" r="2.4" fill="#C58D5C" /></g>,
  confete: (
    <g>
      {([[-10, -2, '#E23B3B'], [2, -7, '#F6C12D'], [10, 3, '#3C9BE0'], [-3, 6, '#49B04B']] as const).map(([x, y, c]) => (
        <g key={c} transform={`translate(${x} ${y})`}><ellipse rx="7" ry="5.6" fill={c} /><ellipse cx="-2" cy="-2" rx="2.4" ry="1.3" fill="#fff" opacity=".65" /></g>
      ))}
    </g>
  ),
  marshmallow: <g><rect x="-11" y="-9" width="22" height="19" rx="6" fill="#F6DDE4" /><ellipse cy="-6" rx="11" ry="5" fill="#FFF6F8" /></g>,
  po: <g fill="#FFFBF0"><ellipse rx="24" ry="7" opacity=".55" />{[-18, -9, 0, 8, 17].map((x, i) => <circle key={x} cx={x} cy={(i % 2) * 6 - 4} r={2.6} />)}</g>,
  jujuba: <g><rect x="-10" y="-8" width="20" height="17" rx="7" fill="#E0489A" /><ellipse cx="-3" cy="-4" rx="4" ry="2" fill="#fff" opacity=".6" /></g>,
  chantilly: <g><path d="M-26 12Q-30-2-16-4-16-16-2-17 2-28 8-19 22-17 19-5 31-2 26 12 0 20-26 12Z" fill="#FFFDF6" /><path d="M-20 5Q0 12 20 4M-11-6Q2 0 14-7" stroke="#EADFCB" strokeWidth="3" fill="none" strokeLinecap="round" /></g>,
  quadrado: <g transform="rotate(-12)"><rect x="-12" y="-9" width="24" height="21" rx="4" fill="#3A1A0E" /><rect x="-12" y="-12" width="24" height="19" rx="4" fill="#6A3519" /><path d="M0-12V7M-12-3H12" stroke="#4A210F" strokeWidth="1.6" /></g>,
  generico: <g><circle r="9" fill="#EBD9F7" /><circle cx="-3" cy="-3" r="3" fill="#fff" /></g>,
}

export const SpriteIcon = memo(({ sprite }: { sprite: Sprite }) => (
  <svg viewBox={sprite === 'wafer' ? '-40 -56 80 84' : sprite === 'chantilly' || sprite === 'po' ? '-32 -32 64 64' : '-24 -26 48 48'} aria-hidden="true">{S[sprite]}</svg>
))

// de trás para a frente
const SLOTS: [number, number, number][] = [
  [122, 72, -12], [178, 72, 14], [150, 62, 4],
  [96, 96, -20], [204, 96, 18], [134, 92, 8], [170, 92, -10],
  [76, 120, -26], [224, 120, 24], [112, 118, 10], [188, 118, -14], [150, 114, 0],
]
const TOP = 132
const BOTTOM = 402
const wall = (y: number) => 112 - ((y - TOP) / (BOTTOM - TOP)) * 34 // meia-largura do copo na altura y

function layerPath(y: number, i: number) {
  const w = 150
  const a = i % 2 ? 13 : -11
  return `M${150 - w} ${y}C70 ${y - a * 1.7} 112 ${y + a * 2} 150 ${y + a * 0.3}S222 ${y - a * 1.5} ${150 + w} ${y + a}V420H${150 - w}Z`
}

interface Props { comp: Composition; scale?: number; animate?: boolean; title?: string; bowl?: boolean }

export const Cup = memo(function Cup({ comp, scale = 1, animate, title, bowl }: Props) {
  const id = useId()
  const n = comp.layers.length
  const top = comp.layers[n - 1]
  // cremes entram como faixas mais finas que o açaí
  const weights = comp.layers.map((c) => (n > 1 && c !== ACAI ? 0.62 : 1))
  const unit = (BOTTOM - TOP + 6) / weights.reduce((a, b) => a + b, 0)
  const tops = weights.map((_, i) => BOTTOM - unit * weights.slice(0, i + 1).reduce((a, b) => a + b, 0))
  // Metade dos espaços repete os ingredientes; "wafer" fica atrás.
  const order = [...comp.sprites].sort((a, b) => Number(b === 'wafer') - Number(a === 'wafer'))
  const placed = order.length
    ? SLOTS.map((s, i) => ({ s, sprite: order[i < order.length ? i : (i * 5 + 1) % order.length] }))
        .filter(({ sprite }, i) => (sprite !== 'wafer' && sprite !== 'chantilly') || i < order.length)
        .filter((_, i) => order.length > 1 || i % 2 === 0 || i > 6)
    : []
  return (
    <svg
      className={`cup ${animate ? 'cup-live' : ''}`} viewBox={bowl ? '0 0 300 300' : '0 0 300 420'}
      role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}
    >
      <defs>
        <clipPath id={`${id}c`}><path d={`M38 ${TOP}Q150 ${TOP + 26} 262 ${TOP}L228 388Q226 402 208 403H92Q74 402 72 388Z`} /></clipPath>
        <linearGradient id={`${id}s`} x1="0" x2="1">
          <stop offset="0" stopColor="#12001f" stopOpacity=".42" /><stop offset=".2" stopColor="#fff" stopOpacity=".2" />
          <stop offset=".34" stopColor="#fff" stopOpacity="0" /><stop offset=".74" stopColor="#12001f" stopOpacity="0" />
          <stop offset="1" stopColor="#12001f" stopOpacity=".5" />
        </linearGradient>
        <radialGradient id={`${id}m`} cx=".36" cy=".16" r=".95">
          <stop offset="0" stopColor="#fff" stopOpacity=".34" /><stop offset=".4" stopColor="#fff" stopOpacity=".04" />
          <stop offset="1" stopColor="#12001f" stopOpacity=".45" />
        </radialGradient>
      </defs>
      <g style={{ transform: `scale(${scale})`, transformOrigin: '150px 403px', transition: 'transform .42s cubic-bezier(.2,.8,.2,1)' }}>
        {!bowl && <g clipPath={`url(#${id}c)`}>
          {/* de cima para baixo: cada camada cobre a parte inferior da anterior */}
          {comp.layers.map((c, i) => ({ c, i })).reverse().map(({ c, i }) => (
            <g key={`${i}-${c}`} className="cup-layer" style={{ animationDelay: `${i * 90}ms` }}>
              <path d={layerPath(i === n - 1 ? TOP - 24 : tops[i], i)} fill={c} />
              {i < n - 1 && <path d={layerPath(tops[i], i).split('V')[0]} fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="3" />}
            </g>
          ))}
          <rect x="30" y="100" width="240" height="320" fill={`url(#${id}s)`} />
        </g>}
        {/* cremosidade acima da borda */}
        <path d={`M40 ${TOP}C36 104 62 100 74 86 88 60 118 62 136 48 158 34 184 50 196 64 220 66 230 84 236 98 260 104 264 118 260 ${TOP} 230 158 70 158 40 ${TOP}Z`} fill={top} />
        <path d={`M40 ${TOP}C36 104 62 100 74 86 88 60 118 62 136 48 158 34 184 50 196 64 220 66 230 84 236 98 260 104 264 118 260 ${TOP} 230 158 70 158 40 ${TOP}Z`} fill={`url(#${id}m)`} />
        <path d="M84 98Q124 76 160 84T224 104M112 68Q144 52 180 66" fill="none" stroke="#fff" strokeOpacity=".16" strokeWidth="5" strokeLinecap="round" />
        {comp.drizzles.map((c, i) => (
          <g key={c} className="cup-drop" fill="none" stroke={c} strokeLinecap="round" strokeLinejoin="round" transform={i ? 'translate(300 6) scale(-1 1)' : undefined}>
            <path d="M58 112Q84 74 104 92T142 62Q160 50 166 74T206 78Q226 86 240 116" strokeWidth="10" />
            {!bowl && <path d="M92 118V154M176 122V176M226 112V140" strokeWidth="9" />}
            <path d="M66 104Q86 78 102 88" stroke="#fff" strokeOpacity=".45" strokeWidth="2.6" />
          </g>
        ))}
        {placed.map(({ s: [x, y, r], sprite }, i) => (
          <g key={`${i}-${sprite}`} transform={`translate(${x} ${y}) rotate(${sprite === 'wafer' || sprite === 'chantilly' || sprite === 'cereja' ? r / 3 : r}) scale(1.22)`}>
            <g className="cup-drop" style={{ animationDelay: `${120 + i * 28}ms` }}>
              <ellipse cy="13" rx="16" ry="5" fill="#12001f" opacity=".24" />{S[sprite]}
            </g>
          </g>
        ))}
        {bowl ? (
          <>
            <path d="M22 128Q150 176 278 128C276 206 246 262 196 282H104C54 262 24 206 22 128Z" fill="#FFFDF8" />
            <path d="M23 142Q150 190 277 142 275 160 270 174 150 216 30 174 25 160 23 142Z" fill="#6A1BB5" opacity=".16" />
            <path d="M196 282C240 264 270 218 276 156 252 236 180 264 104 282Z" fill="#6A1BB5" opacity=".13" />
          </>
        ) : (
          <>
            <path d={`M36 ${TOP}Q150 ${TOP + 28} 264 ${TOP}L229 389Q227 405 208 406H92Q73 405 71 389Z`} fill="#fff" fillOpacity=".06" stroke="#fff" strokeOpacity=".5" strokeWidth="2.5" />
            <path d={`M34 ${TOP - 3}Q150 ${TOP + 28} 266 ${TOP - 3}`} fill="none" stroke="#fff" strokeOpacity=".85" strokeWidth="5" strokeLinecap="round" />
            <path d={`M${150 - wall(170) + 12} 172L${150 - wall(370) + 11} 366`} stroke="#fff" strokeOpacity=".5" strokeWidth="8" strokeLinecap="round" />
            <path d={`M${150 + wall(190) - 14} 200L${150 + wall(300) - 12} 296`} stroke="#fff" strokeOpacity=".22" strokeWidth="5" strokeLinecap="round" />
          </>
        )}
      </g>
    </svg>
  )
})
