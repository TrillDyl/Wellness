/** Ports of WeekAtAGlanceView, DailyChecklistView and QuickStatsRow. */
import { completedTaskIds, toggleTask } from '../../data/actions'
import { db } from '../../data/db'
import { useLive } from '../../data/useLive'
import { dailyTasks } from '../../domain/checklists'
import { formatWeight } from '../../domain/format'
import { canOpenDay } from '../../domain/diary'
import { latestBodyweight, sessionsThisWeek, weekDays } from '../../domain/home'
import type { WellnessEntry, WorkoutSession } from '../../domain/models'
import { dayTypeInfo, type DayType } from '../../domain/program'
import { Icon, isIconName, type IconName } from '../../icons'
import { useOpenDay } from '../diary/DaySheet'

export function WeekAtAGlance({ sessions, noteDates }: { sessions: WorkoutSession[]; noteDates: Date[] }) {
  const openDay = useOpenDay()
  const days = weekDays(sessions, noteDates)
  const doneCount = days.filter((d) => d.isDone).length

  return (
    <section class="card week-card" aria-labelledby="week-title">
      <div class="home-card-head">
        <h2 class="eyebrow" id="week-title">
          This week
        </h2>
        <span class="small muted">
          <span class="number">{doneCount}</span> of 7 days trained
        </span>
      </div>
      <div class="week">
        {days.map((d) => {
          const info = dayTypeInfo[d.dayType]
          const state = d.isDone ? 'done' : d.isToday ? 'today' : d.isPast ? 'past' : 'future'
          return (
            <button
              type="button"
              class={`week-day plain pressable is-${state}${d.isToday ? ' today' : ''}`}
              style={{ '--tint': info.color }}
              key={d.date.getTime()}
              disabled={!canOpenDay(d.date)}
              onClick={() => openDay(d.date)}
              aria-label={`${d.label}, ${info.name}${d.isDone ? ', done' : ''}${d.hasNote ? ', has note' : ''}${d.isToday ? ', today' : ''}`}
            >
              <span class="week-label" aria-hidden="true">
                {d.label}
              </span>
              <span class="week-cell" aria-hidden="true">
                {d.isDone ? <Icon name="check" size={16} /> : info.name[0]}
              </span>
              <span class={`week-dot${d.hasNote ? ' on' : ''}`} aria-hidden="true" />
            </button>
          )
        })}
      </div>
    </section>
  )
}

export function DailyChecklist({ dayType }: { dayType: DayType }) {
  const done = useLive(() => completedTaskIds(db())) ?? new Set<string>()
  const tasks = dailyTasks(dayType)
  const count = tasks.filter((t) => done.has(t.id)).length
  const all = tasks.length > 0 && count === tasks.length
  const progress = tasks.length ? count / tasks.length : 0

  return (
    <section class={`card checklist${all ? ' all' : ''}`} aria-labelledby="checklist-title">
      <div class="home-card-head">
        <h2 class="card-title" id="checklist-title">
          Daily checklist
        </h2>
        <span class="checklist-count number" aria-label={`${count} of ${tasks.length} done`}>
          {count}
          <span class="checklist-of">/{tasks.length}</span>
        </span>
      </div>
      <div class="checklist-bar" aria-hidden="true">
        <span style={{ transform: `scaleX(${progress})` }} />
      </div>

      <div class="checklist-rows">
        {tasks.map((t) => {
          const checked = done.has(t.id)
          const icon: IconName = isIconName(t.icon) ? t.icon : 'check'
          return (
            <button
              key={t.id}
              type="button"
              class={`check-row plain${checked ? ' checked' : ''}`}
              aria-pressed={checked}
              onClick={() => void toggleTask(db(), t.id)}
            >
              <span class="check-box" aria-hidden="true">
                {checked && <Icon name="check" size={16} />}
              </span>
              <span class="grow check-label">{t.label}</span>
              <span class="check-icon" aria-hidden="true">
                <Icon name={icon} size={20} />
              </span>
            </button>
          )
        })}
      </div>

      {all && (
        <div class="all-done" role="status">
          <span class="all-done-star">
            <Icon name="star" size={16} />
          </span>
          All done today. Great work.
        </div>
      )}
    </section>
  )
}

export function QuickStats({ sessions, wellness }: { sessions: WorkoutSession[]; wellness: WellnessEntry[] }) {
  const weight = latestBodyweight(wellness)
  const stats: { title: string; value: string; unit?: string; icon: IconName }[] = [
    { title: 'Workouts', value: String(sessions.length), unit: 'total', icon: 'flame' },
    { title: 'This week', value: String(sessionsThisWeek(sessions)), unit: 'sessions', icon: 'calendar' },
    { title: 'Weight', value: weight === undefined ? '--' : formatWeight(weight), unit: weight === undefined ? undefined : 'lb', icon: 'scale' },
  ]
  return (
    <ul class="quick-stats" aria-label="Quick stats">
      {stats.map((s) => (
        <li class="stat" key={s.title}>
          <span class="stat-title">
            <Icon name={s.icon} size={14} />
            <span class="ellipsis">{s.title}</span>
          </span>
          <span class="stat-value number">
            {s.value}
            {s.unit && <span class="quick-unit">{s.unit}</span>}
          </span>
        </li>
      ))}
    </ul>
  )
}
