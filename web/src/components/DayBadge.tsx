import { dayTypeInfo, type DayType } from '../domain/program'

/** Tinted circle with the day's initial; the native app shows an SF Symbol here. */
export function DayBadge({ dayType, size = 44 }: { dayType: DayType; size?: number }) {
  const { name, color } = dayTypeInfo[dayType]
  return (
    <span
      class="day-badge"
      aria-hidden="true"
      style={{ width: size, height: size, color, background: `color-mix(in srgb, ${color} 18%, transparent)`, fontSize: size * 0.42 }}
    >
      {name[0]}
    </span>
  )
}
