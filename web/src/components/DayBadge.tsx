import { dayTypeInfo, type DayType } from '../domain/program'

/** Preact 11 adds no "px" to numbers, so sizes are strings. Tinted circle with the day's initial; the native app shows an SF Symbol here. */
export function DayBadge({ dayType, size = 44 }: { dayType: DayType; size?: number }) {
  const { name, color } = dayTypeInfo[dayType]
  return (
    <span
      class="day-badge"
      aria-hidden="true"
      style={{ width: `${size}px`, height: `${size}px`, color, background: `color-mix(in srgb, ${color} 18%, transparent)`, fontSize: `${size * 0.42}px` }}
    >
      {name[0]}
    </span>
  )
}
