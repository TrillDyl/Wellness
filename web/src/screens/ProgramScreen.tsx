/** Port of ProgramView: schedule, exercise settings, reminders and backups. Opened from the gear on Home. */
import { useState } from 'preact/hooks'
import { DayBadge } from '../components/DayBadge'
import { recoveryItems } from '../domain/checklists'
import { formatClock, formatWeight } from '../domain/format'
import { dayTypeInfo, exercisesFor, loadOverrides, repRangeText, restSeconds, saveOverrides, scheduledDayType, type DayType, type Overrides } from '../domain/program'
import { isEdited, totalSets } from '../domain/programEdit'
import { Icon } from '../icons'
import { DataCard } from './DataCard'
import { ExerciseSettings } from './program/ExerciseSettings'
import { ReminderCard } from './program/ReminderCard'

const trainingDays: DayType[] = ['push', 'pull', 'legs']

const wellnessItems = [
  'Walk 15-20 min daily (post-meal ideal)',
  'Zone 2 cardio 120-150 min/week total',
  'Protein: 0.7-1.0g per lb bodyweight',
  'Creatine 3-5g, Vitamin D, Omega-3, Magnesium',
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
    <section class="screen">
      <button type="button" class="back" onClick={onBack}>
        ‹ Home
      </button>
      <h1>Program</h1>

      <ScheduleCard />
      {trainingDays.map((day) => (
        <ProgramCard key={day} day={day} overrides={overrides} onEdit={setEditing} />
      ))}
      <ReminderCard />

      <div class="card">
        <h2 class="card-title" style={{ color: dayTypeInfo.recovery.color }}>
          Daily Finisher
        </h2>
        {recoveryItems.map((item, i) => (
          <div class="finisher-ref" key={item.id}>
            <span class="number muted small finisher-index">{i + 1}.</span>
            <span>
              <span class="small-strong">{item.name}</span>
              <span class="small tertiary block">{item.detail}</span>
            </span>
          </div>
        ))}
      </div>

      <div class="card">
        <h2 class="card-title">Daily Wellness</h2>
        <ul class="bullets">
          {wellnessItems.map((item) => (
            <li key={item} class="muted small">
              {item}
            </li>
          ))}
        </ul>
      </div>

      <DataCard />
    </section>
  )
}

function ScheduleCard() {
  // Monday first, from the same schedule the app uses.
  const weekdays = [1, 2, 3, 4, 5, 6, 0]
  return (
    <div class="card">
      <h2 class="card-title">Weekly Schedule</h2>
      {weekdays.map((weekday) => {
        const day = scheduledDayType(weekday)
        const name = new Date(2024, 0, 7 + weekday).toLocaleDateString(undefined, { weekday: 'long' })
        return (
          <div class="schedule-row" key={weekday}>
            <span class="muted small schedule-day">{name}</span>
            <span class="small-strong" style={{ color: dayTypeInfo[day].color }}>
              {dayTypeInfo[day].name}
            </span>
          </div>
        )
      })}
    </div>
  )
}

function ProgramCard({ day, overrides, onEdit }: { day: DayType; overrides: Overrides; onEdit: (id: string) => void }) {
  const info = dayTypeInfo[day]
  const exercises = exercisesFor(day, overrides)
  return (
    <div class="card">
      <div class="program-head">
        <DayBadge dayType={day} size={44} />
        <div>
          <div class="card-title-lg">{info.name}</div>
          <div class="muted small">
            {exercises.length} exercises · {totalSets(exercises)} sets · {info.description}
          </div>
        </div>
      </div>
      {exercises.map((e, i) => (
        <button type="button" class="plain program-row" key={e.id} onClick={() => onEdit(e.id)} aria-description="Edit sets, reps, weight step, and rest">
          <span class="program-index number" style={{ color: info.color, background: `color-mix(in srgb, ${info.color} 14%, transparent)` }}>
            {i + 1}
          </span>
          <span class="grow program-text">
            <span class="small-strong">
              {e.name}
              {isEdited(overrides, e.id) && (
                <span class="edited-mark" style={{ color: info.color }} aria-label="Edited">
                  <Icon name="pencil" size={14} />
                </span>
              )}
            </span>
            <span class="small tertiary">{e.notes}</span>
          </span>
          <span class="program-numbers">
            <span class="number">{repRangeText(e)}</span>
            <span class="small tertiary">
              +{formatWeight(e.weightIncrement)} lb · {formatClock(restSeconds(e))}
            </span>
          </span>
          <span class="chevron" aria-hidden="true">
            ›
          </span>
        </button>
      ))}
    </div>
  )
}
