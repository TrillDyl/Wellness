/** Calendar helpers in the device's local time zone, matching Swift's `Calendar.current`. */

const DAY_MS = 86_400_000

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

/** Adds calendar days, keeping the time of day (DST-safe, unlike adding 24h). */
export function addDays(date: Date, days: number): Date {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

/** Whole calendar days from `from` to `to`; negative when `to` is earlier. */
export function daysBetween(from: Date, to: Date): number {
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY_MS)
}

export function isSameDay(a: Date, b: Date): boolean {
  return startOfDay(a).getTime() === startOfDay(b).getTime()
}

/** ISO-8601 in UTC without fractional seconds, the format Swift's `.iso8601` strategy writes. */
export function toISO(date: Date): string {
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z')
}

export function fromISO(value: string): Date {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) throw new Error(`Not an ISO-8601 date: ${value}`)
  return date
}
