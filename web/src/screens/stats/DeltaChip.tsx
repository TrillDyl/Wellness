/** A signed change with a trend arrow, e.g. ↗ +41.7 lb, tinted by whether the change is good news. */
import { formatWeight } from '../../domain/format'
import { Icon } from '../../icons'

interface Props {
  change: number
  /** good is green, bad is amber, neutral stays quiet (bodyweight, where either way can be the goal). */
  tone: 'good' | 'bad' | 'neutral'
  unit?: string
}

export function DeltaChip({ change, tone, unit = 'lb' }: Props) {
  const up = change >= 0
  return (
    <span class={`delta-chip ${tone}`}>
      <Icon name={up ? 'trend-up' : 'trend-down'} size={15} />
      <span class="number">
        {up ? '+' : '−'}
        {formatWeight(Math.abs(change))}
      </span>
      <span class="delta-unit">{unit}</span>
    </span>
  )
}
