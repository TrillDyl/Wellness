/** Rest countdown shown after a set is checked off. Port of RestTimerBar. */
import { useEffect, useState } from 'preact/hooks'
import { formatClock } from '../../domain/format'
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
  const fraction = totalSeconds > 0 ? remaining / totalSeconds : 0
  const color = finished ? 'var(--success)' : tint

  return (
    <div class="rest-timer" role="timer" aria-live="polite">
      <svg class="ring" viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="18" cy="18" r="15" class="ring-track" />
        <circle
          cx="18"
          cy="18"
          r="15"
          stroke={color}
          stroke-dasharray={`${(fraction * 94.25).toFixed(2)} 94.25`}
          transform="rotate(-90 18 18)"
        />
      </svg>
      <div class="rest-text">
        <span class="muted small">{finished ? 'Rest done — go' : 'Rest'}</span>
        <span class="number metric" style={{ color: finished ? 'var(--success)' : undefined }}>
          {formatClock(remaining)}
        </span>
      </div>
      <span class="spacer" />
      <button type="button" aria-label="Subtract 15 seconds" onClick={() => adjust(-15)}>
        −15
      </button>
      <button type="button" aria-label="Add 15 seconds" onClick={() => adjust(15)}>
        +15
      </button>
      <button type="button" aria-label="Skip rest" onClick={() => onChange(undefined)}>
        ✕
      </button>
    </div>
  )
}
