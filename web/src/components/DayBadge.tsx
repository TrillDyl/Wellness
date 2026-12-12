import { dayTypeInfo, type DayType } from '../domain/program'

/**
 * The day's initial on a soft, lit disc of its colour. Preact 11 adds no "px" to numbers, so
 * sizes are strings.
 */
export function DayBadge({ dayType, size = 44 }: { dayType: DayType; size?: number }) {
  const { name, color } = dayTypeInfo[dayType]
  return (
    <span
      class="day-badge"
      aria-hidden="true"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        color,
        background: `radial-gradient(circle at 30% 25%, color-mix(in srgb, ${color} 34%, transparent), color-mix(in srgb, ${color} 12%, transparent) 70%)`,
        boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${color} 30%, transparent)`,
        fontSize: `${size * 0.42}px`,
      }}
    >
      {name[0]}
    </span>
  )
}
