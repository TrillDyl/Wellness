/** Port of ProgramView: schedule, exercise settings, reminders and backups. Opened from the gear on Home. */
import { useState } from 'preact/hooks'
import { DayBadge } from '../components/DayBadge'
import { recoveryItems } from '../domain/checklists'
import { formatClock, formatWeight } from '../domain/format'
import { dayTypeInfo, exercisesFor, loadOverrides, repRangeText, restSeconds, saveOverrides, scheduledDayType, type DayType, type Overrides } from '../domain/program'
import { isEdited, totalSets } from '../domain/programEdit'
import { Icon, type IconName } from '../icons'
import { DataCard } from './DataCard'
import { ExerciseSettings } from './program/ExerciseSettings'
import { ReminderCard } from './program/ReminderCard'

const trainingDays: DayType[] = ['push', 'pull', 'legs']

const wellnessItems: { text: string; icon: IconName }[] = [
  { text: 'Walk 15-20 min daily (post-meal ideal)', icon: 'walk' },
  { text: 'Zone 2 cardio 120-150 min/week total', icon: 'heart' },
  { text: 'Protein: 0.7-1.0g per lb bodyweight', icon: 'target' },
  { text: 'Creatine 3-5g, Vitamin D, Omega-3, Magnesium', icon: 'sparkle' },
]

export function ProgramScreen({ onBack }: { onBack: () => void }) {
  const [overrides, setOverrides] = useState<Overrides>(() => loadOverrides())
  const [editing, setEditing] = useState<string>()

  const change = (next: Overrides) => {
    saveOverrides(next)
    setOverrides(next)
  }

  if (editing) return <ExerciseSettings exerciseId={editing} overrides={overrides} onChange={change} onBack={() => setEditing(undefined)} />

  return (
    <section class="screen program-screen">
      <button type="button" class="back" onClick={onBack}>
        ‹ Home
      </button>
      <header class="program-title">
        <h1>Program</h1>
        <p class="muted">Your week, your lifts, and your data.</p>
      </header>

      <ScheduleCard />
      <h2 class="section-header">Training days</h2>
      {trainingDays.map((day) => (
        <ProgramCard key={day} day={day} overrides={overrides} onEdit={setEditing} />
      ))}
      <h2 class="section-header">Settings</h2>
      <ReminderCard />

      <h2 class="section-header">Reference</h2>
      <div class="card">
        <div class="ref-head">
          <span class="ref-icon" style={{ color: dayTypeInfo.recovery.color, background: `color-mix(in srgb, ${dayTypeInfo.recovery.color} 14%, transparent)` }}>
            <Icon name="flexibility" size={18} />
          </span>
          <div>
            <h2 class="card-title">Daily Finisher</h2>
            <p class="small tertiary ref-sub">{recoveryItems.length} moves, after every session</p>
          </div>
        </div>
        <ol class="finisher-list">
          {recoveryItems.map((item, i) => (
            <li class="finisher-ref" key={item.id}>
              <span class="number finisher-index" style={{ color: dayTypeInfo.recovery.color }}>
                {i + 1}
              </span>
              <span class="grow small-strong">{item.name}</span>
              <span class="small muted finisher-detail">{item.detail}</span>
            </li>
          ))}
        </ol>
      </div>

      <div class="card">
        <div class="ref-head">
          <span class="ref-icon">
            <Icon name="heart" size={18} />
          </span>
          <div>
            <h2 class="card-title">Daily Wellness</h2>
            <p class="small tertiary ref-sub">The habits around the training</p>
          </div>
        </div>
        <ul class="wellness-list">
          {wellnessItems.map((item) => (
            <li key={item.text}>
              <span class="wellness-icon" aria-hidden="true">
                <Icon name={item.icon} size={16} />
              </span>
              <span class="small">{item.text}</span>
            </li>
          ))}
        </ul>
      </div>

      <h2 class="section-header">Data</h2>
      <DataCard />
    </section>
  )
}

function ScheduleCard() {
  // Monday first, from the same schedule the app uses.
  const weekdays = [1, 2, 3, 4, 5, 6, 0]
  const todayWeekday = new Date().getDay()
  return (
    <div class="card schedule-card">
      <div class="row schedule-head">
        <h2 class="card-title">Weekly Schedule</h2>
        <span class="small tertiary">{weekdays.filter((w) => trainingDays.includes(scheduledDayType(w))).length} lifting days</span>
      </div>
      <ol class="schedule-week">
        {weekdays.map((weekday) => {
          const day = scheduledDayType(weekday)
          const info = dayTypeInfo[day]
          const date = new Date(2024, 0, 7 + weekday)
          const name = date.toLocaleDateString(undefined, { weekday: 'long' })
          const isToday = weekday === todayWeekday
          return (
            <li
              class={`schedule-day${isToday ? ' today' : ''}`}
              key={weekday}
              style={{ '--day': info.color }}
              aria-current={isToday ? 'date' : undefined}
            >
              <span class="sr-only">
                {name}: {info.name}
                {isToday ? ' (today)' : ''}
              </span>
              <span class="schedule-weekday" aria-hidden="true">
                {date.toLocaleDateString(undefined, { weekday: 'short' })}
              </span>
              <span class="schedule-pill" aria-hidden="true">
                {day === 'recovery' ? 'Rec' : info.name}
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

function ProgramCard({ day, overrides, onEdit }: { day: DayType; overrides: Overrides; onEdit: (id: string) => void }) {
  const info = dayTypeInfo[day]
  const exercises = exercisesFor(day, overrides)
  return (
    <div class="card program-card" style={{ '--day': info.color }}>
      <div class="program-head">
        <DayBadge dayType={day} size={44} />
        <div class="grow">
          <h3 class="card-title-lg">{info.name}</h3>
          <div class="muted small">{info.description}</div>
        </div>
        <div class="program-totals">
          <span>
            <span class="number">{exercises.length}</span> exercises
          </span>
          <span>
            <span class="number">{totalSets(exercises)}</span> sets
          </span>
        </div>
      </div>
      <ol class="program-list">
        {exercises.map((e, i) => (
          <li key={e.id}>
            <button type="button" class="plain program-row" onClick={() => onEdit(e.id)} aria-description="Edit sets, reps, weight step, and rest">
              <span class="program-index number">{i + 1}</span>
              <span class="grow program-text">
                <span class="program-name">
                  {e.name}
                  {isEdited(overrides, e.id) && (
                    <span class="edited-mark">
                      <Icon name="pencil" size={11} />
                      Edited
                    </span>
                  )}
                </span>
                <span class="small tertiary">{e.notes}</span>
              </span>
              <span class="program-numbers">
                <span class="number program-scheme">{repRangeText(e)}</span>
                <span class="program-meta number">
                  +{formatWeight(e.weightIncrement)} lb · {formatClock(restSeconds(e))}
                </span>
              </span>
              <span class="chevron" aria-hidden="true">
                ›
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}
