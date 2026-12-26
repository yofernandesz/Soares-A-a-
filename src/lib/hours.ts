import type { Unit } from '../types'

const DAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
const SHORT: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }
const mins = (h: string) => { const [a, b] = h.split(':').map(Number); return a * 60 + b }

/** Situação no fuso da loja. Retorna null se os horários não foram cadastrados. */
export function storeStatus(unit: Unit | undefined, now = new Date()): { open: boolean; text: string } | null {
  if (!unit?.hours.length) return null
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: unit.timezone ?? 'America/Sao_Paulo', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(now).map((p) => [p.type, p.value]),
  )
  const day = SHORT[parts.weekday]
  const t = Number(parts.hour) * 60 + Number(parts.minute)
  for (const h of unit.hours) {
    const o = mins(h.open)
    const c = mins(h.close)
    const overnight = c <= o
    const openNow = overnight
      ? (h.day === day && t >= o) || ((h.day + 1) % 7 === day && t < c)
      : h.day === day && t >= o && t < c
    if (openNow) return { open: true, text: `Aberto até ${h.close}` }
  }
  for (let i = 0; i <= 7; i++) {
    const d = (day + i) % 7
    const next = unit.hours
      .filter((h) => h.day === d && (i > 0 || mins(h.open) > t))
      .sort((a, b) => mins(a.open) - mins(b.open))[0]
    if (next) return { open: false, text: `Abre ${i === 0 ? 'hoje' : i === 1 ? 'amanhã' : DAYS[d]} às ${next.open}` }
  }
  return null
}

/** Agrupa dias seguidos com o mesmo horário: "segunda a sexta, 14:00 às 23:00". */
export function hoursLines(unit: Unit): string[] {
  const byDay = [1, 2, 3, 4, 5, 6, 0].map((d) => ({
    d, label: unit.hours.filter((h) => h.day === d).map((h) => `${h.open} às ${h.close}`).join(' e ') || 'fechado',
  }))
  const runs: { from: number; to: number; label: string }[] = []
  for (const { d, label } of byDay) {
    const last = runs.at(-1)
    if (last && last.label === label) last.to = d
    else runs.push({ from: d, to: d, label })
  }
  return runs.map((r) => `${r.from === r.to ? DAYS[r.from] : `${DAYS[r.from]} a ${DAYS[r.to]}`}: ${r.label}`)
}
