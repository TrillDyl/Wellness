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
  return (
    <div class="card week">
      {weekDays(sessions, noteDates).map((d) => {
        const info = dayTypeInfo[d.dayType]
        const tint = info.color
        const fill = d.isDone ? tint : `color-mix(in srgb, ${tint} ${d.isPast ? 6 : 14}%, transparent)`
        return (
          <button
            type="button"
            class={`week-day plain${d.isToday ? ' today' : ''}`}
            key={d.date.getTime()}
            disabled={!canOpenDay(d.date)}
            onClick={() => openDay(d.date)}
            aria-label={`${d.label}, ${info.name}${d.isDone ? ', done' : ''}${d.hasNote ? ', has note' : ''}${d.isToday ? ', today' : ''}`}
          >
            <span class="week-label">{d.label}</span>
            <span
              class="week-cell"
              style={{
                background: fill,
                color: d.isDone ? '#fff' : `color-mix(in srgb, ${tint} ${d.isPast ? 40 : 100}%, transparent)`,
                boxShadow: d.isToday ? `inset 0 0 0 2px ${tint}` : undefined,
              }}
            >
              {d.isDone ? <Icon name="check" size={16} /> : info.name[0]}
            </span>
            <span class="week-dot" style={{ background: d.hasNote ? 'var(--text-secondary)' : 'transparent' }} />
          </button>
        )
      })}
    </div>
  )
}

export function DailyChecklist({ dayType }: { dayType: DayType }) {
  const done = useLive(() => completedTaskIds(db())) ?? new Set<string>()
  const tasks = dailyTasks(dayType)
  const count = tasks.filter((t) => done.has(t.id)).length
  const all = count === tasks.length

  return (
    <div class="card">
      <div class="row card-heading">
        <strong>Daily Checklist</strong>
        <span class="number small" style={{ fontWeight: 600, color: all ? 'var(--success)' : 'var(--text-secondary)' }}>
          {count}/{tasks.length}
        </span>
      </div>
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
              {checked ? '✓' : ''}
            </span>
            <span class="grow">{t.label}</span>
            <span class="check-icon" aria-hidden="true">
              <Icon name={icon} size={20} />
            </span>
          </button>
        )
      })}
      {all && (
        <div class="all-done">
          <span style={{ color: 'var(--warning)' }}>
            <Icon name="star" size={16} />
          </span>
          All done today! Great work.
        </div>
      )}
    </div>
  )
}

export function QuickStats({ sessions, wellness }: { sessions: WorkoutSession[]; wellness: WellnessEntry[] }) {
  const weight = latestBodyweight(wellness)
  const stats: { title: string; value: string; icon: IconName }[] = [
    { title: 'Total Workouts', value: String(sessions.length), icon: 'flame' },
    { title: 'This Week', value: String(sessionsThisWeek(sessions)), icon: 'calendar' },
    { title: 'Bodyweight', value: weight === undefined ? '--' : formatWeight(weight), icon: 'scale' },
  ]
  return (
    <div class="quick-stats">
      {stats.map((s) => (
        <div class="stat" key={s.title}>
          <span style={{ color: 'var(--accent)' }}>
            <Icon name={s.icon} size={18} />
          </span>
          <span class="stat-value number">{s.value}</span>
          <span class="muted small ellipsis">{s.title}</span>
        </div>
      ))}
    </div>
  )
}
