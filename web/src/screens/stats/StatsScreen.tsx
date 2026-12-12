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
import { DeltaChip } from './DeltaChip'

const shortDate = (d: Date) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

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
  // Scrubbing compares the point under the finger with the first session; otherwise the latest does.
  const change = summary && shown && scrub !== undefined ? shown.estimatedMax - points[0].estimatedMax : summary?.change

  return (
    <div class="card strength-card">
      <div class="strength-head">
        <h2 class="eyebrow label-icon strength-eyebrow">
          <Icon name="trophy" size={14} />
          Strength
        </h2>
        {exercises.length > 0 && (
          <label class="picker-wrap">
            <select class="picker" aria-label="Exercise" value={exerciseId} onChange={(e) => setPicked(e.currentTarget.value)}>
              {exercises.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
            <Icon name="chevron-down" size={16} />
          </label>
        )}
      </div>
      {!summary || !shown ? (
        <div class="empty chart-empty">
          <span class="chart-empty-icon">
            <Icon name="chart" size={24} />
          </span>
          <strong>No lifts logged yet</strong>
          <span class="muted small center">Finish a workout with weights entered to see your estimated 1-rep max here.</span>
        </div>
      ) : (
        <>
          <div class="chart-summary" aria-live="polite">
            <div class="summary-main">
              <div class="small muted summary-label">
                {scrub === undefined ? 'Best est. 1RM' : `Est. 1RM · ${shortDate(shown.date)}`}
                {shown.isPR && (
                  <span class="summary-pr">
                    <Icon name="trophy" size={11} />
                    PR
                  </span>
                )}
              </div>
              <div class="summary-value" key={`${shown.date.getTime()}-${shown.estimatedMax}`}>
                <span class="hero number">{formatWeight(shown.estimatedMax)}</span>
                <span class="stat-unit">lb</span>
              </div>
              <div class="small muted number">
                Best set {formatWeight(shown.bestWeight)} lb × {shown.bestReps}
                {scrub === undefined && ` · ${shortDate(shown.date)}`}
              </div>
            </div>
            {points.length > 1 && change !== undefined && (
              <div class="summary-side">
                <DeltaChip change={change} tone={change >= 0 ? 'good' : 'bad'} />
                <div class="small tertiary">since {shortDate(points[0].date)}</div>
              </div>
            )}
          </div>
          <LineChart
            points={points.map((p) => ({ date: p.date, value: p.estimatedMax, emphasis: p.isPR }))}
            color="var(--warning)"
            height={200}
            label="Estimated one rep max over time"
            area
            formatValue={(v) => formatWeight(v)}
            describe={(p) => {
              const point = points.find((x) => x.date === p.date)!
              return [`${formatWeight(p.value)} lb est. 1RM`, `${formatWeight(point.bestWeight)} × ${point.bestReps} · ${shortDate(p.date)}${point.isPR ? ' · PR' : ''}`]
            }}
            onSelect={setScrub}
            tooltip={false}
          />
          <div class="chart-foot small tertiary">
            {points.length} {points.length === 1 ? 'session' : 'sessions'} · diamonds mark PRs · drag to scrub
          </div>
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
    <div class={`card weigh-in${saved ? ' just-saved' : ''}`}>
      <div class="weigh-in-head">
        <span class="weigh-in-icon">
          <Icon name="scale" size={20} />
        </span>
        <div class="grow">
          <h2 class="card-title">Morning Weigh-In</h2>
          <div class="muted small">Fasted, after the bathroom, before food or water.</div>
        </div>
        {logged && (
          <span class="logged-chip">
            <Icon name="check" size={13} />
            Logged
          </span>
        )}
      </div>
      <div class="weigh-in-stepper">
        <Stepper value={weight} step={0.2} max={999} name="Bodyweight" onChange={setWeight} />
        <span class="stat-unit">lb</span>
      </div>
      <button type="button" class={`button full weigh-in-save ${saved ? 'saved' : 'prominent-accent'}`} disabled={saved || !(weight > 0)} onClick={() => void save()}>
        {saved ? (
          <>
            <span class="save-check">
              <Icon name="check" size={18} />
            </span>
            Saved
          </>
        ) : logged ? (
          'Update Weight'
        ) : (
          'Log Weight'
        )}
      </button>
    </div>
  )
}

function BodyweightCard({ entries, notes }: { entries: WellnessEntry[]; notes: DiaryEntry[] }) {
  return (
    <div class="card bodyweight-card">
      <h2 class="eyebrow bodyweight-eyebrow">Bodyweight</h2>
      <BodyweightChart entries={entries} notes={notes} height={180} summary />
    </div>
  )
}
