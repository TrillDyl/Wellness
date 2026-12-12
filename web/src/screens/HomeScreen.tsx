import { useState } from 'preact/hooks'
import { db } from '../data/db'
import { backupIsDue, counts, isEmpty, lastBackup } from '../data/repository'
import { useLive } from '../data/useLive'
import { scheduledToday, type DayType } from '../domain/program'
import { formatWeight } from '../domain/format'
import { bodyweightSummary, weightPoints } from '../domain/stats'
import type { DiaryEntry, WellnessEntry } from '../domain/models'
import { Icon } from '../icons'
import { DoseCard } from './home/DoseCard'
import { DailyChecklist, QuickStats, WeekAtAGlance } from './home/HomeCards'
import { TodayCard } from './home/TodayCard'
import { ProgramScreen } from './ProgramScreen'
import { BodyweightChart } from './stats/BodyweightChart'

function greeting(now = new Date()): string {
  const hour = now.getHours()
  if (hour >= 5 && hour < 12) return 'Good morning'
  if (hour >= 12 && hour < 17) return 'Good afternoon'
  return 'Good evening'
}

type HomeData = { wellness: WellnessEntry[]; diary: DiaryEntry[] }

/** The bodyweight chart under a headline of the latest weight and the change across the range. */
function WeightTrend({ data }: { data: HomeData }) {
  const summary = bodyweightSummary(weightPoints(data.wellness))
  const change = summary?.change ?? 0
  const direction = change > 0.05 ? 'up' : change < -0.05 ? 'down' : 'flat'
  return (
    <section class="card weight-card" aria-labelledby="weight-title">
      <div class="home-card-head weight-head">
        <div>
          <h2 class="eyebrow" id="weight-title">
            Bodyweight trend
          </h2>
          {summary && (
            <div class="weight-latest number">
              {formatWeight(summary.latest.weight)}
              <span class="weight-unit">lb</span>
            </div>
          )}
        </div>
        {summary && (
          <span class={`weight-change is-${direction}`}>
            <span class="number">
              {direction === 'up' ? '+' : direction === 'down' ? '−' : '±'}
              {formatWeight(Math.abs(change))} lb
            </span>
            <span class="weight-since">since {summary.first.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
          </span>
        )}
      </div>
      <BodyweightChart entries={data.wellness} notes={data.diary} height={150} />
    </section>
  )
}

/** Port of HomeView. */
export function HomeScreen({ onStart }: { onStart: (day: DayType) => void }) {
  const [showProgram, setShowProgram] = useState(false)
  const stored = useLive(() => counts(db()))
  const data = useLive(async () => {
    const d = db()
    const [sessions, wellness, doses, diary] = await Promise.all([d.sessions.toArray(), d.wellness.toArray(), d.doses.toArray(), d.diary.toArray()])
    return { sessions, wellness, doses, diary, noteDates: diary.map((n) => n.date) }
  })

  if (showProgram) return <ProgramScreen onBack={() => setShowProgram(false)} />

  const today = scheduledToday()
  const nudge = stored && !isEmpty(stored) && backupIsDue(lastBackup())

  return (
    <section class="screen">
      <header class="home-header home-top">
        <div>
          <p class="eyebrow home-date">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
          <h1>{greeting()}</h1>
        </div>
        <button type="button" class="icon-button" aria-label="Program and data" onClick={() => setShowProgram(true)}>
          <Icon name="gear" />
        </button>
      </header>

      {stored && isEmpty(stored) && (
        <button type="button" class="card banner home-banner" onClick={() => setShowProgram(true)}>
          <span class="home-banner-icon" aria-hidden="true">
            <Icon name="download" size={18} />
          </span>
          <span class="grow">
            <strong class="block">Bring over your history</strong>
            <span class="muted small">In the iPhone app, use Export Data, then tap here and choose Import Data.</span>
          </span>
        </button>
      )}
      {nudge && (
        <button type="button" class="card banner warning-banner home-banner" onClick={() => setShowProgram(true)}>
          <span class="home-banner-icon warning" aria-hidden="true">
            <Icon name="upload" size={18} />
          </span>
          <span class="grow">
            <strong class="block">Time for a backup</strong>
            <span class="muted small">
              {lastBackup()
                ? "It's been over a week since your last export. Tap to save one."
                : 'Nothing on this device has been exported yet. Tap to save a copy.'}
            </span>
          </span>
        </button>
      )}

      <TodayCard dayType={today} sessions={data?.sessions ?? []} onStart={() => onStart(today)} />
      <DoseCard doses={data?.doses ?? []} />
      <WeekAtAGlance sessions={data?.sessions ?? []} noteDates={data?.noteDates ?? []} />
      <DailyChecklist dayType={today} />
      <QuickStats sessions={data?.sessions ?? []} wellness={data?.wellness ?? []} />
      {data && weightPoints(data.wellness).length >= 3 && <WeightTrend data={data} />}
    </section>
  )
}
