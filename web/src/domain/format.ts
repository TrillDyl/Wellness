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
