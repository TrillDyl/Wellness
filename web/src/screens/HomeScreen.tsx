import { useState } from 'preact/hooks'
import { db } from '../data/db'
import { backupIsDue, counts, isEmpty, lastBackup } from '../data/repository'
import { useLive } from '../data/useLive'
import { scheduledToday, type DayType } from '../domain/program'
import { weightPoints } from '../domain/stats'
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
      <header class="home-header">
        <div>
          <h1>{greeting()}</h1>
          <p class="muted">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        </div>
        <button type="button" class="icon-button" aria-label="Program and data" onClick={() => setShowProgram(true)}>
          <Icon name="gear" />
        </button>
      </header>

      {stored && isEmpty(stored) && (
        <button type="button" class="card banner" onClick={() => setShowProgram(true)}>
          <strong>Bring over your history</strong>
          <span class="muted small">In the iPhone app, use Export Data, then tap here and choose Import Data.</span>
        </button>
      )}
      {nudge && (
        <button type="button" class="card banner warning-banner" onClick={() => setShowProgram(true)}>
          <strong>Time for a backup</strong>
          <span class="muted small">
            {lastBackup()
              ? "It's been over a week since your last export. Tap to save one."
              : "Nothing on this device has been exported yet. Tap to save a copy."}
          </span>
        </button>
      )}

      <TodayCard dayType={today} sessions={data?.sessions ?? []} onStart={() => onStart(today)} />
      <DoseCard doses={data?.doses ?? []} />
      <WeekAtAGlance sessions={data?.sessions ?? []} noteDates={data?.noteDates ?? []} />
      <DailyChecklist dayType={today} />
      <QuickStats sessions={data?.sessions ?? []} wellness={data?.wellness ?? []} />
      {data && weightPoints(data.wellness).length >= 3 && (
        <div class="card">
          <h2 class="card-title">Bodyweight Trend</h2>
          <BodyweightChart entries={data.wellness} notes={data.diary} height={140} />
        </div>
      )}
    </section>
  )
}
