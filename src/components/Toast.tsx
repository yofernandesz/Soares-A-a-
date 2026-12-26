import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { enter } from '../lib/enter'
import { clearToast, toastStore } from '../lib/toast'
import { useEffect, useSyncExternalStore } from 'react'

export function Toaster() {
  const t = useSyncExternalStore(toastStore.subscribe, toastStore.get)
  useEffect(() => {
    if (!t) return
    const x = setTimeout(() => clearToast(), t.action ? 6000 : 3500)
    return () => clearTimeout(x)
  }, [t])
  return (
    <div className="toaster" role="status" aria-live="polite">
      <AnimatePresence>
        {t && (
          <m.div key={t.id} className="toast" initial={enter({ opacity: 0, y: 16 })} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.2 }}>
            <span>{t.text}</span>
            {t.action && <button onClick={() => { t.action!.run(); clearToast() }}>{t.action.label}</button>}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}
