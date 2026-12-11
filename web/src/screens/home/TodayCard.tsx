/** Port of TodaySessionCard: today's plan on the day's colour, with Start or Resume. */
import { relativeTime } from '../../domain/format'
import { completedToday, lastSessionDate, startTitle } from '../../domain/home'
import type { WorkoutSession } from '../../domain/models'
import { dayTypeInfo, exercisesFor, repRangeText, type DayType } from '../../domain/program'
import { resumableDraft } from '../../domain/workout'
import { loadDraft } from '../../domain/workoutDraft'
import { Icon } from '../../icons'

interface Props {
  dayType: DayType
  sessions: WorkoutSession[]
  onStart: () => void
}

export function TodayCard({ dayType, sessions, onStart }: Props) {
  const info = dayTypeInfo[dayType]
  const exercises = exercisesFor(dayType)
  const training = dayType === 'push' || dayType === 'pull' || dayType === 'legs'
  const done = completedToday(sessions, dayType)
  const last = lastSessionDate(sessions, dayType)
  const draft = loadDraft()
  const resuming = resumableDraft(draft)?.dayType === dayType

  return (
    <div class="today-card" style={{ '--tint': info.color }}>
      <div class="today-header">
        <div>
          <div class="today-eyebrow">TODAY</div>
          <div class="today-name">{info.name}</div>
          <div class="today-description">{info.description}</div>
        </div>
        {done && (
          <span class="today-done" aria-label="Done today">
            <Icon name="check" size={28} />
          </span>
        )}
      </div>

      {training && (
        <div class="today-preview">
          {exercises.slice(0, 3).map((e) => (
            <div class="row" key={e.id}>
              <span class="ellipsis">{e.name}</span>
              <span class="number">{repRangeText(e)}</span>
            </div>
          ))}
          <div class="row today-footnote">
            <span>{exercises.length > 3 ? `+${exercises.length - 3} more` : ''}</span>
            <span>{last ? `Last: ${relativeTime(last)}` : ''}</span>
          </div>
        </div>
      )}

      {dayType !== 'rest' && (
        <button type="button" class="button today-start" onClick={onStart}>
          <Icon name={resuming ? 'resume' : done ? 'check' : 'play'} size={18} />
          {startTitle(dayType, info.name, draft, done)}
        </button>
      )}
    </div>
  )
}
