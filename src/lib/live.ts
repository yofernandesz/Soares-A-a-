import { useSyncExternalStore } from 'react'
import { catalog } from '../data/catalog'
import { editable } from './edits'
import { enabled, fetchEdits, type Snapshot } from './firebase'

/** Traz as edições do painel para o cardápio. Sem conexão, vale a última versão vista neste aparelho. */
const KEY = 'soares:edicoes:v1'
const imported = catalog.updatedAt
const subs = new Set<() => void>()
let version = 0
let last = ''
let checked = 0
let ed: ReturnType<typeof editable> | undefined

function apply(s: Snapshot) {
  const sig = JSON.stringify(s)
  if (sig === last) return
  last = sig
  ;(ed ??= editable(catalog)).apply(s.edits)
  const day = s.at && new Date(s.at).toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' })
  catalog.updatedAt = day && day > (imported ?? '') ? day : imported
  version++
  subs.forEach((f) => f())
}

async function refresh(fresh: boolean) {
  checked = Date.now()
  try {
    const s = await fetchEdits(fresh)
    apply(s)
    try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* navegação privada */ }
  } catch { /* fora do ar: segue com o que já temos */ }
}

/** Resolve quando já dá para mostrar preços: na hora se há cópia local, senão espera um pouco pela rede. */
export async function start() {
  if (!enabled) return
  let cached = false
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Snapshot | null
    if (s?.edits) { apply(s); cached = true }
  } catch { /* cópia inválida */ }
  const net = refresh(false)
  // Quem volta para a aba depois de um tempo recebe os preços atuais.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() - checked > 60_000) void refresh(true)
  })
  if (!cached) await Promise.race([net, new Promise((r) => setTimeout(r, 1200))])
}

export const useLive = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => version)
/** Confere os preços de novo antes de montar o pedido. */
export const recheck = () => (enabled ? Promise.race([refresh(true), new Promise<void>((r) => setTimeout(r, 2500))]) : Promise.resolve())
