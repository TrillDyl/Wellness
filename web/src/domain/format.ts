const upToOneDecimal = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })
const oneDecimal = new Intl.NumberFormat('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })

/** 185 → "185", 27.5 → "27.5". */
export function formatWeight(value: number): string {
  return upToOneDecimal.format(value)
}

/** 9,850 → "9,850", 12,345 → "12.3k". */
export function formatVolume(value: number): string {
  return value >= 10_000 ? `${oneDecimal.format(value / 1000)}k` : whole.format(value)
}

const relative = new Intl.RelativeTimeFormat('en-US', { numeric: 'auto' })

/** "today", "yesterday", "3 days ago", "20 minutes ago": like Swift's `.relative(presentation: .named)`. */
export function relativeTime(date: Date, now = new Date()): string {
  const seconds = Math.round((date.getTime() - now.getTime()) / 1000)
  const abs = Math.abs(seconds)
  if (abs < 60) return 'just now'
  if (abs < 3600) return relative.format(Math.round(seconds / 60), 'minute')
  if (abs < 86_400) return relative.format(Math.round(seconds / 3600), 'hour')
  if (abs < 7 * 86_400) return relative.format(Math.round(seconds / 86_400), 'day')
  if (abs < 30 * 86_400) return relative.format(Math.round(seconds / (7 * 86_400)), 'week')
  return relative.format(Math.round(seconds / (30 * 86_400)), 'month')
}

/** 150 → "2:30". */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.ceil(totalSeconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = String(s % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`
}
