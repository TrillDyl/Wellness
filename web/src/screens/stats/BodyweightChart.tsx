/**
 * Port of BodyweightTrendChart (plus BodyweightCard's numbers when `summary` is set). The y-axis
 * hugs the data so half-pound changes show; days with a diary note get a ringed point.
 */
import { LineChart } from '../../components/LineChart'
import { isSameDay } from '../../domain/dates'
import { formatWeight } from '../../domain/format'
import type { DiaryEntry, WellnessEntry } from '../../domain/models'
import { bodyweightSummary, weightPoints } from '../../domain/stats'
import { useOpenDay } from '../diary/DaySheet'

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
          <div>
            <div class="hero number">{formatWeight(numbers.latest.weight)} lb</div>
            <div class="muted small">{shortDate(numbers.latest.date)}</div>
          </div>
          <div class="right">
            <div class="muted small">Since {shortDate(numbers.first.date)}</div>
            <div class="metric number">
              {change >= 0 ? '+' : '−'}
              {formatWeight(Math.abs(change))} lb
            </div>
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
      {summary && <div class="small tertiary chart-foot">{points.length} weigh-ins</div>}
    </>
  )
}
