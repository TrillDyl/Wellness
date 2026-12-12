/** Rest countdown shown after a set is checked off. Port of RestTimerBar. */
import { useEffect, useState } from 'preact/hooks'
import { formatClock } from '../../domain/format'
import { Icon } from '../../icons'
import { chime } from './chime'

interface Props {
  endDate: Date
  totalSeconds: number
  tint: string
  onChange: (endDate: Date | undefined) => void
}

export function RestTimer({ endDate, totalSeconds, tint, onChange }: Props) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [])

  const remaining = Math.max(0, (endDate.getTime() - now) / 1000)
  const finished = remaining === 0

  // Chime once when rest ends while the app is open, then clear the bar after 8 seconds.
  useEffect(() => {
    if (!finished) return
    if (endDate.getTime() > Date.now() - 2000) chime()
    const id = setTimeout(() => onChange(undefined), 8000)
    return () => clearTimeout(id)
  }, [finished, endDate.getTime()])

  const adjust = (seconds: number) => onChange(new Date(Math.max(Date.now(), endDate.getTime() + seconds * 1000)))
  const fraction = totalSeconds > 0 ? Math.min(1, remaining / totalSeconds) : 0

  return (
    <div class={`rest-timer${finished ? ' finished' : ''}`} role="timer" aria-live="polite" style={{ '--tint': tint }}>
      <span class="rest-ring" aria-hidden="true">
        <svg class="rest-ring-svg" viewBox="0 0 48 48">
          <circle cx="24" cy="24" r="21" class="lift-ring-track" />
          <circle
            cx="24"
            cy="24"
            r="21"
            class="rest-ring-fill"
            pathLength={100}
            stroke-dasharray="100 100"
            stroke-dashoffset={finished ? 0 : (100 - fraction * 100).toFixed(2)}
            transform="rotate(-90 24 24)"
          />
        </svg>
        <Icon name={finished ? 'check' : 'timer'} size={18} />
      </span>
      <div class="rest-text">
        <span class="rest-label">{finished ? 'Rest done — go' : 'Rest'}</span>
        <span class="number rest-time">{formatClock(remaining)}</span>
      </div>
      <span class="spacer" />
      <div class="rest-actions">
        <button type="button" class="rest-adjust number" aria-label="Subtract 15 seconds" onClick={() => adjust(-15)}>
          −15
        </button>
        <button type="button" class="rest-adjust number" aria-label="Add 15 seconds" onClick={() => adjust(15)}>
          +15
        </button>
        <button type="button" class="rest-skip" aria-label="Skip rest" onClick={() => onChange(undefined)}>
          {finished ? <Icon name="close" size={18} /> : 'Skip'}
        </button>
      </div>
    </div>
  )
}
