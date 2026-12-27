import { MAX_PRICE, MAX_TEXT, parseBRL, toInput, type editable, type Edits } from '../lib/edits'

type Ed = Pick<ReturnType<typeof editable>, 'targets' | 'base'>
/** O que foi digitado e ainda não foi salvo. */
export type Draft = Record<string, string>

export const current = (ed: Ed, edits: Edits, k: string) => edits[k] ?? ed.base.get(k)!
export const show = (ed: Ed, k: string, v: string | number) =>
  ed.targets.get(k)!.type === 'text' ? String(v) : k.endsWith(':precoCheio') && v === 0 ? '' : toInput(v as number)

/** Converte o texto digitado. `error` explica o que corrigir. */
export function read(ed: Ed, k: string, raw: string): { value: string | number; error?: string } {
  const t = ed.targets.get(k)!
  if (t.type === 'text') return { value: raw.trim(), error: raw.trim().length > MAX_TEXT ? `Use até ${MAX_TEXT} caracteres.` : undefined }
  if (k.endsWith(':precoCheio') && raw.trim() === '') return { value: 0 }
  const v = parseBRL(raw)
  if (v === null) return { value: 0, error: 'Digite um valor como 12,50.' }
  if (v < t.min) return { value: v, error: 'O valor não pode ser zero.' }
  if (v > MAX_PRICE) return { value: v, error: 'O máximo é R$ 1.000,00.' }
  return { value: v }
}

/** Reúne o que mudou de verdade e os erros, já conferindo a regra do "de/por". */
export function review(ed: Ed, edits: Edits, draft: Draft) {
  const changes: Record<string, string | number | undefined> = {}
  const errors: Record<string, string> = {}
  const value = (k: string) => (k in draft ? read(ed, k, draft[k]).value : current(ed, edits, k))
  for (const [k, raw] of Object.entries(draft)) {
    const { value: v, error } = read(ed, k, raw)
    if (error) errors[k] = error
    if (v === current(ed, edits, k) && !error) continue
    changes[k] = v === ed.base.get(k) ? undefined : v
  }
  for (const k of Object.keys(changes)) {
    const m = k.match(/^(p:.+):preco(Cheio)?$/)
    if (!m) continue
    const full = `${m[1]}:precoCheio`
    const f = value(full) as number
    if (f !== 0 && f <= (value(`${m[1]}:preco`) as number)) errors[full] ??= 'Precisa ser maior que o valor atual. Deixe vazio se não houver promoção.'
  }
  return { changes, errors }
}
