import { Minus, Plus, Trash2 } from 'lucide-react'
import { catalog } from '../data/catalog'
import { formatBRL } from '../lib/pricing'

const hasLogo = !catalog.demo

/** Valor que desliza quando muda. */
export const Money = ({ value, className }: { value: number; className?: string }) => (
  <span className={`money ${className ?? ''}`}><span key={value} className="money-in">{formatBRL(value)}</span></span>
)

interface StepperProps { value: number; onChange: (n: number) => void; label: string; min?: number; max?: number; canAdd?: boolean; trash?: boolean }
export const Stepper = ({ value, onChange, label, min = 0, max = 99, canAdd = true, trash }: StepperProps) => (
  <div className="stepper" role="group" aria-label={`Quantidade: ${label}`}>
    <button type="button" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={trash && value === 1 ? `Remover ${label}` : `Diminuir ${label}`}>
      {trash && value === 1 ? <Trash2 size={17} /> : <Minus size={17} />}
    </button>
    <output key={value} className="pop">{value}</output>
    <button type="button" onClick={() => onChange(value + 1)} disabled={!canAdd || value >= max} aria-label={`Aumentar ${label}`}><Plus size={17} /></button>
  </div>
)

export const Logo = () => (
  <span className="logo">{hasLogo && <img src="fotos/logo.webp" alt="" width="46" height="46" />}<span className="logo-text">Soares<span> Açaí</span></span></span>
)
