import { useState } from 'preact/hooks'
import { db } from '../data/db'
import { backupIsDue, counts, describeCounts, isEmpty, lastBackup } from '../data/repository'
import { useLive } from '../data/useLive'
import { dailyTasks } from '../domain/checklists'
import { dayTypeInfo, exercisesFor, repRangeText, scheduledToday, type DayType } from '../domain/program'
import { Icon } from '../icons'
import { ProgramScreen } from './ProgramScreen'

function greeting(now = new Date()): string {
  const hour = now.getHours()
  if (hour >= 5 && hour < 12) return 'Good morning'
  if (hour >= 12 && hour < 17) return 'Good afternoon'
  return 'Good evening'
}

/** Temporary Home: today's plan from the ported logic, plus the gear into Program. */
export function HomeScreen({ onStart }: { onStart: (day: DayType) => void }) {
  const [showProgram, setShowProgram] = useState(false)
  const stored = useLive(() => counts(db()))

  if (showProgram) return <ProgramScreen onBack={() => setShowProgram(false)} />

  const today = scheduledToday()
  const info = dayTypeInfo[today]
  const exercises = exercisesFor(today)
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

      <div class="card">
        <div style={{ color: info.color, fontWeight: 700, fontSize: 22 }}>{info.name}</div>
        <div class="muted">{info.description}</div>
        {today !== 'rest' && (
          <button type="button" class="button prominent" style={{ background: info.color, color: '#fff', width: '100%', marginTop: 12 }} onClick={() => onStart(today)}>
            {today === 'recovery' ? 'Start Daily Finisher' : `Start ${info.name} Workout`}
          </button>
        )}
      </div>
      {exercises.length > 0 && (
        <div class="card">
          {exercises.map((e) => (
            <div class="row" key={e.id}>
              <span>{e.name}</span>
              <span class="number muted">{repRangeText(e)}</span>
            </div>
          ))}
        </div>
      )}
      <div class="card">
        {dailyTasks(today).map((t) => (
          <div class="row" key={t.id}>
            {t.label}
          </div>
        ))}
      </div>
      {stored && !isEmpty(stored) && (
        <p class="muted small number">
          On this device: {describeCounts(stored, ', ')}.
        </p>
      )}
    </section>
  )
}
