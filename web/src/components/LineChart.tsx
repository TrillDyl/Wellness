/**
 * A one-series time chart in plain SVG, standing in for Swift Charts: a 2px monotone line that
 * draws in on mount, optional area wash, ringed markers, hairline grid with round y ticks on the
 * right, and a crosshair that snaps to the nearest point. A hidden table carries the same numbers for
 * screen readers.
 */
import { useEffect, useRef, useState } from 'preact/hooks'
import { niceTicks } from '../domain/stats'

export interface ChartPoint {
  date: Date
  value: number
  /** Drawn as a larger diamond (PRs). */
  emphasis?: boolean
  /** Gets an outer ring (days with a diary note). */
  ring?: boolean
}

interface Props {
  points: ChartPoint[]
  /** The series colour, a CSS colour or var(). */
  color: string
  height: number
  label: string
  area?: boolean
  /** Fixed y range; otherwise the data's range with a little air. */
  domain?: [number, number]
  formatValue: (value: number) => string
  /** Tooltip lines for a point; the first is shown bold. */
  describe: (point: ChartPoint) => string[]
  /** Called with the point under the crosshair, or undefined when it's cleared. */
  onSelect?: (index: number | undefined) => void
  /** A tap or click on the plot, with the nearest point; the weight chart opens that day. */
  onActivate?: (index: number) => void
  /** Off when the card's own summary already shows the selected point. */
  tooltip?: boolean
}

const PAD = { left: 8, right: 44, top: 14, bottom: 24 }
const shortDate = (d: Date) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

/** Fritsch–Carlson monotone cubic, so the line never overshoots between points. */
function monotonePath(xs: number[], ys: number[]): string {
  const n = xs.length
  if (n === 0) return ''
  if (n === 1) return `M${xs[0]},${ys[0]}`
  const dx = xs.slice(1).map((x, i) => x - xs[i])
  const slope = dx.map((d, i) => (d === 0 ? 0 : (ys[i + 1] - ys[i]) / d))
  const m = xs.map((_, i) => {
    if (i === 0) return slope[0]
    if (i === n - 1) return slope[n - 2]
    return slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2
  })
  for (let i = 0; i < n - 1; i++) {
    if (slope[i] === 0) {
      m[i] = 0
      m[i + 1] = 0
      continue
    }
    const a = m[i] / slope[i]
    const b = m[i + 1] / slope[i]
    const h = a * a + b * b
    if (h > 9) {
      const t = 3 / Math.sqrt(h)
      m[i] = t * a * slope[i]
      m[i + 1] = t * b * slope[i]
    }
  }
  let d = `M${xs[0]},${ys[0]}`
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3
    d += ` C${xs[i] + h},${ys[i] + m[i] * h} ${xs[i + 1] - h},${ys[i + 1] - m[i + 1] * h} ${xs[i + 1]},${ys[i + 1]}`
  }
  return d
}

export function LineChart({ points, color, height, label, area = false, domain, formatValue, describe, onSelect, onActivate, tooltip = true }: Props) {
  const wrap = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(320)
  const [active, setActive] = useState<number>()
  const washId = useRef(`wash-${Math.random().toString(36).slice(2)}`).current

  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(120, entry.contentRect.width)))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // A changed series (another exercise picked) clears the crosshair.
  useEffect(() => {
    setActive(undefined)
    onSelect?.(undefined)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points.length, points[0]?.date.getTime(), points[0]?.value])

  if (points.length === 0) return null

  const values = points.map((p) => p.value)
  const [lo, hi] = domain ?? (() => {
    const min = Math.min(...values)
    const max = Math.max(...values)
    const air = max > min ? (max - min) * 0.1 : Math.max(1, max * 0.02)
    return [min - air, max + air]
  })()
  const t0 = points[0].date.getTime()
  const t1 = points[points.length - 1].date.getTime()
  const plotW = width - PAD.left - PAD.right
  const plotH = height - PAD.top - PAD.bottom
  const x = (d: Date) => (t1 === t0 ? PAD.left + plotW / 2 : PAD.left + ((d.getTime() - t0) / (t1 - t0)) * plotW)
  const y = (v: number) => PAD.top + (1 - (v - lo) / (hi - lo || 1)) * plotH
  const xs = points.map((p) => x(p.date))
  const ys = points.map((p) => y(p.value))
  const line = monotonePath(xs, ys)
  const bottom = PAD.top + plotH
  const yTicks = niceTicks(lo, hi, 3).filter((v) => v >= lo && v <= hi)
  const xTickCount = t1 === t0 ? 1 : Math.min(4, points.length)
  const xTicks = Array.from({ length: xTickCount }, (_, i) => new Date(xTickCount === 1 ? t0 : t0 + ((t1 - t0) * i) / (xTickCount - 1)))

  const select = (index: number | undefined) => {
    setActive(index)
    onSelect?.(index)
  }

  const nearestTo = (e: MouseEvent) => {
    const px = e.clientX - (e.currentTarget as SVGElement).getBoundingClientRect().left
    let nearest = 0
    xs.forEach((value, i) => {
      if (Math.abs(value - px) < Math.abs(xs[nearest] - px)) nearest = i
    })
    return nearest
  }

  const track = (e: PointerEvent) => {
    const nearest = nearestTo(e)
    if (nearest !== active) select(nearest)
  }

  const activePoint = active !== undefined ? points[active] : undefined
  // Beside the crosshair, on whichever side has more room, inside the plot.
  const tipOnLeft = active !== undefined && xs[active] > PAD.left + plotW / 2
  const tipStyle = active === undefined ? {} : tipOnLeft ? { right: `${width - xs[active] + 14}px` } : { left: `${xs[active] + 14}px` }

  // A new series (another exercise picked) re-keys the drawing so its line draws in again.
  const seriesKey = `${points.length}-${t0}-${points[0].value}`
  const lastIndex = points.length - 1
  // Long series get smaller dots, so the line still reads as a line.
  const dot = points.length > 20 ? 3 : 3.5

  return (
    <div class="line-chart" ref={wrap} style={{ height: `${height}px` }}>
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={label}
        onPointerMove={track}
        onPointerDown={track}
        onClick={onActivate && ((e) => onActivate(nearestTo(e)))}
        style={onActivate ? { cursor: 'pointer' } : undefined}
        // Touch keeps the readout after the finger lifts; a mouse clears it on leaving.
        onPointerLeave={(e) => e.pointerType === 'mouse' && select(undefined)}
      >
        <defs>
          <linearGradient id={washId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stop-color={color} stop-opacity="0.28" />
            <stop offset="0.6" stop-color={color} stop-opacity="0.07" />
            <stop offset="1" stop-color={color} stop-opacity="0" />
          </linearGradient>
        </defs>
        {yTicks.map((v) => (
          <g key={v}>
            <line class="chart-grid" x1={PAD.left} x2={PAD.left + plotW} y1={y(v)} y2={y(v)} />
            <text class="chart-axis" x={width - PAD.right + 8} y={y(v)} dy="0.32em">
              {formatValue(v)}
            </text>
          </g>
        ))}
        <line class="chart-baseline" x1={PAD.left} x2={PAD.left + plotW} y1={bottom} y2={bottom} />
        {xTicks.map((d, i) => (
          <text
            key={d.getTime()}
            class="chart-axis"
            x={xTickCount === 1 ? x(d) : PAD.left + (plotW * i) / (xTickCount - 1)}
            y={height - 6}
            text-anchor={xTickCount === 1 ? 'middle' : i === 0 ? 'start' : i === xTickCount - 1 ? 'end' : 'middle'}
          >
            {shortDate(d)}
          </text>
        ))}
        <g class="chart-series" key={seriesKey}>
          {area && points.length > 1 && (
            <path class="chart-wash" d={`${line} L${xs[lastIndex]},${bottom} L${xs[0]},${bottom} Z`} fill={`url(#${washId})`} />
          )}
          {activePoint && <line class="chart-crosshair" x1={xs[active!]} x2={xs[active!]} y1={PAD.top - 4} y2={bottom} />}
          <path
            class="chart-line"
            d={line}
            pathLength={1}
            fill="none"
            stroke={color}
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          {activePoint && (
            <circle class="chart-halo" cx={xs[active!]} cy={ys[active!]} r="11" fill={color} key={`halo-${active}`} />
          )}
          <g class="chart-marks">
            {points.map((p, i) => {
              const big = i === active
              const cls = `chart-mark${big ? ' active' : ''}`
              if (p.emphasis) {
                const s = 5.5
                return (
                  <path
                    key={i}
                    class={cls}
                    d={`M${xs[i]},${ys[i] - s} L${xs[i] + s},${ys[i]} L${xs[i]},${ys[i] + s} L${xs[i] - s},${ys[i]} Z`}
                    fill={color}
                    stroke="var(--surface-1)"
                    stroke-width="2"
                    stroke-linejoin="round"
                  />
                )
              }
              return (
                <g key={i}>
                  {p.ring && <circle class="chart-ring" cx={xs[i]} cy={ys[i]} r="7.5" fill="none" stroke="var(--text-primary)" stroke-width="1.5" />}
                  <circle class={cls} cx={xs[i]} cy={ys[i]} r={i === lastIndex ? dot + 1 : dot} fill={color} stroke="var(--surface-1)" stroke-width="2" />
                </g>
              )
            })}
          </g>
        </g>
      </svg>
      {activePoint && tooltip && (
        <div class="chart-tip" key={active} style={{ ...tipStyle, top: `${PAD.top}px` }}>
          {describe(activePoint).map((line, i) => (i === 0 ? <strong key={i}>{line}</strong> : <span key={i}>{line}</span>))}
        </div>
      )}
      <table class="sr-only">
        <caption>{label}</caption>
        <tbody>
          {points.map((p, i) => (
            <tr key={i}>
              <th scope="row">{shortDate(p.date)}</th>
              <td>{describe(p).join(', ')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
