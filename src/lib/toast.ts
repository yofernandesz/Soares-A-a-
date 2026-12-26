interface T { id: number; text: string; action?: { label: string; run: () => void } }
let current: T | null = null
const subs = new Set<() => void>()
const set = (t: T | null) => { current = t; subs.forEach((s) => s()) }

export const toast = (text: string, action?: T['action']) => set({ id: Date.now(), text, action })
export const clearToast = () => set(null)
export const toastStore = { subscribe: (cb: () => void) => (subs.add(cb), () => { subs.delete(cb) }), get: () => current }
