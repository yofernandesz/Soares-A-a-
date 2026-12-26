import { useDragControls } from 'motion/react'
import * as m from 'motion/react-m'
import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { enter } from '../lib/enter'
import { useMedia } from '../lib/useMedia'
import { Toaster } from './Toast'

interface Props { label: string; variant: 'side' | 'center'; onClose: () => void; children: ReactNode }

/** <dialog> nativo cuida de foco, Esc e conteúdo inerte; Motion cuida da entrada, da saída e do arrasto. */
export function Sheet({ label, variant, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const wide = useMedia('(min-width: 860px)')
  const drag = useDragControls()
  useEffect(() => {
    const d = ref.current!
    const opener = document.activeElement as HTMLElement | null
    d.showModal()
    return () => { d.close(); opener?.focus?.({ preventScroll: true }) }
  }, [])
  const hidden = !wide ? { y: '100%' } : variant === 'side' ? { x: '100%' } : { opacity: 0, y: 28, scale: 0.98 }
  return (
    <dialog ref={ref} className="sheet-root" aria-label={label} onCancel={(e) => { e.preventDefault(); onClose() }}>
      <m.div className="scrim" initial={enter({ opacity: 0 })} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} onClick={onClose} />
      <m.div
        className={`sheet sheet-${variant}`} initial={enter(hidden)} animate={{ x: 0, y: 0, opacity: 1, scale: 1 }} exit={hidden}
        transition={{ duration: 0.36, ease: [0.2, 0.8, 0.2, 1] }}
        drag={wide ? false : 'y'} dragControls={drag} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.9 }}
        onDragEnd={(_, i) => { if (i.offset.y > 120 || i.velocity.y > 600) onClose() }}
      >
        {!wide && <div className="grab" onPointerDown={(e) => drag.start(e)} aria-hidden="true" />}
        <button className="sheet-close" onClick={onClose} aria-label="Fechar"><X size={20} /></button>
        {children}
      </m.div>
      {/* fora do <dialog> o aviso ficaria inerte enquanto o painel está aberto */}
      <Toaster />
    </dialog>
  )
}
