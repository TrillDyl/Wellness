/**
 * Port of BodyweightTrendChart (plus BodyweightCard's numbers when `summary` is set). The y-axis
 * hugs the data so half-pound changes show; days with a diary note get a ringed point.
 */
import { Icon } from '../../icons'
import { LineChart } from '../../components/LineChart'
import { isSameDay } from '../../domain/dates'
import { formatWeight } from '../../domain/format'
import type { DiaryEntry, WellnessEntry } from '../../domain/models'
import { bodyweightSummary, weightPoints } from '../../domain/stats'
import { useOpenDay } from '../diary/DaySheet'
import { DeltaChip } from './DeltaChip'

const shortDate = (d: Date) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

interface Props {
  entries: WellnessEntry[]
  notes: DiaryEntry[]
  height: number
  summary?: boolean
}

export function BodyweightChart({ entries, notes, height, summary = false }: Props) {
  const openDay = useOpenDay()
  const points = weightPoints(entries)
  const numbers = bodyweightSummary(points)

  if (!numbers) {
    return summary ? (
      <div class="empty chart-empty">
        <span class="chart-empty-icon">
          <Icon name="scale" size={24} />
        </span>
        <strong>Not enough weigh-ins</strong>
        <span class="muted small center">Log your weight on two or more mornings to see a trend.</span>
      </div>
    ) : null
  }

  const weights = points.map((p) => p.weight)
  const change = numbers.change

  return (
    <>
      {summary && (
        <div class="chart-summary">
          <div class="summary-main">
            <div class="small muted summary-label">Latest · {shortDate(numbers.latest.date)}</div>
            <div class="summary-value">
              <span class="hero number">{formatWeight(numbers.latest.weight)}</span>
              <span class="stat-unit">lb</span>
            </div>
          </div>
          <div class="summary-side">
            <DeltaChip change={change} tone="neutral" />
            <div class="small tertiary">since {shortDate(numbers.first.date)}</div>
          </div>
        </div>
      )}
      <LineChart
        points={points.map((p) => ({ date: p.date, value: p.weight, ring: notes.some((n) => isSameDay(n.date, p.date)) }))}
        color="var(--accent)"
        height={height}
        label="Bodyweight trend"
        area
        domain={[Math.min(...weights) - 1, Math.max(...weights) + 1]}
        formatValue={(v) => formatWeight(v)}
        onActivate={(i) => openDay(points[i].date)}
        describe={(p) => [`${formatWeight(p.value)} lb`, `${shortDate(p.date)}${p.ring ? ' · has a note' : ''}`]}
      />
      {summary && (
        <div class="small tertiary chart-foot">
          {points.length} weigh-ins · rings mark diary notes · tap a day to open it
        </div>
      )}
    </>
  )
}
