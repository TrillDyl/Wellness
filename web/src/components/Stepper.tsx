/** − [field] + in one rounded container, each button a full 44pt tap target. Port of StepperShell. */
import { useEffect, useState } from 'preact/hooks'

interface Props {
  value: number
  onChange: (value: number) => void
  step: number
  min?: number
  max?: number
  /** Integers only (reps) or one decimal place (weight). */
  integer?: boolean
  /** What screen readers call it, e.g. "Set 1 weight". */
  name: string
  dimmed?: boolean
}

const show = (value: number, integer: boolean) => (integer || Number.isInteger(value) ? String(Math.round(value)) : value.toFixed(1))

export function Stepper({ value, onChange, step, min = 0, max = 9999, integer = false, name, dimmed = false }: Props) {
  const [text, setText] = useState(show(value, integer))
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    if (!editing) setText(show(value, integer))
  }, [value, editing, integer])

  const clamp = (n: number) => Math.min(max, Math.max(min, integer ? Math.round(n) : Math.round(n * 10) / 10))

  const commit = () => {
    setEditing(false)
    const parsed = Number.parseFloat(text.replace(',', '.'))
    if (Number.isFinite(parsed)) onChange(clamp(parsed))
    else setText(show(value, integer))
  }

  return (
    <div class={`stepper${dimmed ? ' dimmed' : ''}`}>
      <button type="button" aria-label={`Decrease ${name}`} onClick={() => onChange(clamp(value - step))}>
        −
      </button>
      <input
        class="number"
        type="text"
        inputMode={integer ? 'numeric' : 'decimal'}
        aria-label={name}
        value={text}
        onFocus={(e) => {
          setEditing(true)
          e.currentTarget.select()
        }}
        onInput={(e) => setText(e.currentTarget.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
      <button type="button" aria-label={`Increase ${name}`} onClick={() => onChange(clamp(value + step))}>
        +
      </button>
    </div>
  )
}
