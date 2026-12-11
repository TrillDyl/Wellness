/** Port of StatsView, StrengthProgressView and BodyweightCard. */
import { useEffect, useState } from 'preact/hooks'
import { Stepper } from '../../components/Stepper'
import { saveWeighIn } from '../../data/actions'
import { db } from '../../data/db'
import { useLive } from '../../data/useLive'
import { formatWeight } from '../../domain/format'
import type { DiaryEntry, WellnessEntry, WorkoutSession } from '../../domain/models'
import { initialWeighIn, loggedExercises, strengthPoints, strengthSummary, todayEntry } from '../../domain/stats'
import { Icon } from '../../icons'
import { BodyweightChart } from './BodyweightChart'
import { LineChart } from '../../components/LineChart'

const shortDate = (d: Date) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
const signed = (n: number) => `${n >= 0 ? '+' : '−'}${formatWeight(Math.abs(n))}`

export function StatsScreen() {
  const data = useLive(async () => {
    const d = db()
    const [sessions, wellness, diary] = await Promise.all([d.sessions.toArray(), d.wellness.toArray(), d.diary.toArray()])
    return { sessions, wellness, diary }
  })

  return (
    <section class="screen">
      <h1>Stats</h1>
      {data && (
        <>
          <StrengthCard sessions={data.sessions} />
          <WeighInCard entries={data.wellness} />
          <BodyweightCard entries={data.wellness} notes={data.diary} />
        </>
      )}
    </section>
  )
}

function StrengthCard({ sessions }: { sessions: WorkoutSession[] }) {
  const exercises = loggedExercises(sessions)
  const [picked, setPicked] = useState<string>()
  const [scrub, setScrub] = useState<number>()
  const exerciseId = picked && exercises.some((e) => e.id === picked) ? picked : exercises[0]?.id
  const points = exerciseId ? strengthPoints(sessions, exerciseId) : []
  const summary = strengthSummary(points)
  const shown = scrub !== undefined ? points[scrub] : summary?.best

  return (
    <div class="card">
      <h2 class="card-title label-icon" style={{ color: 'var(--warning)' }}>
        🏆 Strength
      </h2>
      {exercises.length > 0 && (
        <select class="picker" aria-label="Exercise" value={exerciseId} onChange={(e) => setPicked(e.currentTarget.value)}>
          {exercises.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </select>
      )}
      {!summary || !shown ? (
        <div class="empty chart-empty">
          <strong>No lifts logged yet</strong>
          <span class="muted small center">Finish a workout with weights entered to see your estimated 1-rep max here.</span>
        </div>
      ) : (
        <>
          <div class="chart-summary">
            <div>
              <div class="muted small">{scrub === undefined ? 'Best est. 1RM' : shortDate(shown.date)}</div>
              <div class="hero number">{formatWeight(shown.estimatedMax)} lb</div>
              <div class="muted number">
                {formatWeight(shown.bestWeight)} × {shown.bestReps}
              </div>
            </div>
            {points.length > 1 && (
              <div class="right">
                <div class="muted small">Since first</div>
                <div class="metric number" style={{ color: summary.change >= 0 ? 'var(--success)' : 'var(--warning)' }}>
                  {summary.change >= 0 ? '↗' : '↘'} {signed(summary.change)} lb
                </div>
              </div>
            )}
          </div>
          <LineChart
            points={points.map((p) => ({ date: p.date, value: p.estimatedMax, emphasis: p.isPR }))}
            color="var(--warning)"
            height={200}
            label="Estimated one rep max over time"
            formatValue={(v) => formatWeight(v)}
            describe={(p) => {
              const point = points.find((x) => x.date === p.date)!
              return [`${formatWeight(p.value)} lb est. 1RM`, `${formatWeight(point.bestWeight)} × ${point.bestReps} · ${shortDate(p.date)}${point.isPR ? ' · PR' : ''}`]
            }}
            onSelect={setScrub}
            tooltip={false}
          />
        </>
      )}
    </div>
  )
}

function WeighInCard({ entries }: { entries: WellnessEntry[] }) {
  const logged = todayEntry(entries) !== undefined
  const [weight, setWeight] = useState(() => initialWeighIn(entries))
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (!saved) return
    const timer = setTimeout(() => setSaved(false), 1500)
    return () => clearTimeout(timer)
  }, [saved])

  const save = async () => {
    await saveWeighIn(db(), weight)
    setSaved(true)
  }

  return (
    <div class="card">
      <div class="row weigh-in-head">
        <div>
          <h2 class="card-title label-icon">
            <Icon name="scale" size={20} />
            Morning Weigh-In
          </h2>
          <div class="muted small">Fasted, after the bathroom, before food or water.</div>
        </div>
        {logged && <span class="logged-chip">✓ Logged</span>}
      </div>
      <div class="weigh-in-stepper">
        <Stepper value={weight} step={0.2} max={999} name="Bodyweight" onChange={setWeight} />
        <span class="muted">lb</span>
      </div>
      <button
        type="button"
        class="button prominent full"
        style={{ background: saved ? 'var(--success)' : 'var(--accent)' }}
        disabled={saved || !(weight > 0)}
        onClick={() => void save()}
      >
        {saved ? '✓ Saved' : logged ? 'Update Weight' : 'Log Weight'}
      </button>
    </div>
  )
}

function BodyweightCard({ entries, notes }: { entries: WellnessEntry[]; notes: DiaryEntry[] }) {
  return (
    <div class="card">
      <h2 class="card-title">Bodyweight</h2>
      <BodyweightChart entries={entries} notes={notes} height={180} summary />
    </div>
  )
}
