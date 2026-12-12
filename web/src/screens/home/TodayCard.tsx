/** Port of TodaySessionCard: the Home hero. Today's plan, lit by the day's colour, with Start or Resume. */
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

const PREVIEW = 3

export function TodayCard({ dayType, sessions, onStart }: Props) {
  const info = dayTypeInfo[dayType]
  const exercises = exercisesFor(dayType)
  const training = dayType === 'push' || dayType === 'pull' || dayType === 'legs'
  const done = completedToday(sessions, dayType)
  const last = lastSessionDate(sessions, dayType)
  const draft = loadDraft()
  const resuming = resumableDraft(draft)?.dayType === dayType
  const more = exercises.length - PREVIEW

  return (
    <article class={`today-card${done ? ' is-done' : ''}`} style={{ '--tint': info.color }} aria-labelledby="today-name">
      <header class="today-header">
        <div class="grow">
          <div class="today-eyebrow">
            <span class="today-pip" aria-hidden="true" />
            Today
          </div>
          <h2 class="today-name" id="today-name">
            {info.name}
          </h2>
          <p class="today-description">{info.description}</p>
        </div>
        {done && (
          <span class="today-done" role="img" aria-label="Done today">
            <Icon name="check" size={24} />
          </span>
        )}
      </header>

      {training && (
        <div class="today-preview">
          <ol class="today-list">
            {exercises.slice(0, PREVIEW).map((e, i) => (
              <li key={e.id}>
                <span class="today-index number" aria-hidden="true">
                  {i + 1}
                </span>
                <span class="grow ellipsis">{e.name}</span>
                <span class="today-reps number">{repRangeText(e)}</span>
              </li>
            ))}
          </ol>
          {(more > 0 || last) && (
            <div class="today-footnote">
              <span>{more > 0 ? `+${more} more exercise${more === 1 ? '' : 's'}` : ''}</span>
              <span>{last ? `Last ${info.name.toLowerCase()} ${relativeTime(last)}` : ''}</span>
            </div>
          )}
        </div>
      )}

      {dayType !== 'rest' && (
        <button type="button" class={`button today-start${done && !resuming ? ' secondary' : ''}`} onClick={onStart}>
          <Icon name={resuming ? 'resume' : done ? 'check' : 'play'} size={18} />
          {startTitle(dayType, info.name, draft, done)}
        </button>
      )}
    </article>
  )
}
