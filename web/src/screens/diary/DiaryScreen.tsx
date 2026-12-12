/** Port of DiaryView: today's entry up top, then every earlier entry by month, as a timeline. */
import { db } from '../../data/db'
import { usePhotoURL } from '../../data/photo'
import { useLive } from '../../data/useLive'
import { startOfDay } from '../../domain/dates'
import { earlierByMonth, notePreview, weightByDay } from '../../domain/diary'
import { formatWeight } from '../../domain/format'
import type { DiaryEntry, WorkoutSession } from '../../domain/models'
import { asDayType, dayTypeInfo } from '../../domain/program'
import { Icon } from '../../icons'
import { useOpenDay } from './DaySheet'

/** The colour of the first workout on each day, so a timeline dot can say what kind of day it was. */
function workoutColorByDay(sessions: WorkoutSession[]): Map<number, string> {
  const map = new Map<number, string>()
  for (const s of [...sessions].sort((a, b) => a.date.getTime() - b.date.getTime())) {
    const key = startOfDay(s.date).getTime()
    if (!map.has(key)) map.set(key, dayTypeInfo[asDayType(s.dayType)].color)
  }
  return map
}

export function DiaryScreen() {
  const openDay = useOpenDay()
  const data = useLive(async () => {
    const d = db()
    const [notes, wellness, sessions] = await Promise.all([d.diary.toArray(), d.wellness.toArray(), d.sessions.toArray()])
    return { notes, weights: weightByDay(wellness), colors: workoutColorByDay(sessions) }
  })
  const today = startOfDay(new Date())
  const todayNote = data?.notes.find((n) => n.date.getTime() === today.getTime())
  const todayWeight = data?.weights.get(today.getTime())
  const months = earlierByMonth(data?.notes ?? [])

  return (
    <section class="screen diary-screen">
      <header class="home-header">
        <h1>Diary</h1>
        <button type="button" class="icon-button" aria-label="Today's entry" onClick={() => openDay(new Date())}>
          <Icon name="pencil" />
        </button>
      </header>

      <div class="card diary-today">
        <div class="diary-today-head">
          <div>
            <div class="eyebrow diary-today-date">{today.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</div>
            <h2 class="diary-today-title">Today</h2>
          </div>
          {todayWeight !== undefined && (
            <span class="diary-weight" aria-label={`Weigh-in ${formatWeight(todayWeight)} lb`}>
              <Icon name="scale" size={16} />
              <span class="number diary-weight-value">{formatWeight(todayWeight)}</span>
              <span class="diary-unit">lb</span>
            </span>
          )}
        </div>
        {todayNote ? (
          <button type="button" class="plain diary-today-entry pressable" aria-description="Opens today's entry" onClick={() => openDay(new Date())}>
            <span class="grow diary-today-text">
              <span class="clamp-4">{notePreview(todayNote)}</span>
              <span class="diary-continue">
                Keep writing
                <span aria-hidden="true">›</span>
              </span>
            </span>
            <Thumb id={todayNote.id} size={84} />
          </button>
        ) : (
          data && (
            <>
              <p class="diary-prompt">How did today go? A line or two is plenty.</p>
              <button type="button" class="button full prominent-accent" onClick={() => openDay(new Date())}>
                <Icon name="pencil" size={20} />
                Write Today's Entry
              </button>
            </>
          )
        )}
      </div>

      <div class="diary-entries">
        <h2 class="section-header diary-section">Earlier entries</h2>
        {data && months.length === 0 && (
          <div class="card empty">
            <Icon name="book" size={28} />
            <strong>No past entries</strong>
            <span class="muted small center">
              Past days show up here. You can also add one by tapping a day in the week strip or a point on the weight chart.
            </span>
          </div>
        )}
        {months.map((group) => (
          <section key={group.month.getTime()} class="diary-month" aria-label={group.month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}>
            <div class="diary-month-head">
              <span class="diary-month-name">{group.month.toLocaleDateString(undefined, { month: 'long' })}</span>
              <span class="number tertiary">{group.month.getFullYear()}</span>
              <span class="diary-month-count tertiary small">
                {group.entries.length} {group.entries.length === 1 ? 'entry' : 'entries'}
              </span>
            </div>
            <ol class="diary-timeline">
              {group.entries.map((entry) => (
                <li key={entry.id}>
                  <DiaryRow
                    entry={entry}
                    weight={data?.weights.get(entry.date.getTime())}
                    color={data?.colors.get(entry.date.getTime())}
                    onOpen={() => openDay(entry.date)}
                  />
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </section>
  )
}

function DiaryRow({ entry, weight, color, onOpen }: { entry: DiaryEntry; weight?: number; color?: string; onOpen: () => void }) {
  const label = entry.date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
  return (
    <button type="button" class="plain diary-row" onClick={onOpen}>
      <span class="sr-only">{label}</span>
      <span class="diary-date" aria-hidden="true">
        <span class="diary-date-day number">{entry.date.getDate()}</span>
        <span class="diary-date-week">{entry.date.toLocaleDateString(undefined, { weekday: 'short' })}</span>
      </span>
      <span class="diary-rail" aria-hidden="true">
        <span class="diary-dot" style={color ? { background: color, boxShadow: `0 0 0 4px color-mix(in srgb, ${color} 18%, transparent)` } : undefined} />
      </span>
      <span class="diary-row-card">
        <span class="grow diary-row-text">
          <span class="diary-row-body clamp-2">{notePreview(entry)}</span>
          {weight !== undefined && (
            <span class="diary-row-weight">
              <Icon name="scale" size={13} />
              <span class="number">{formatWeight(weight)}</span> lb
            </span>
          )}
        </span>
        <Thumb id={entry.id} size={56} />
      </span>
    </button>
  )
}

function Thumb({ id, size }: { id: string; size: number }) {
  const url = usePhotoURL(id)
  if (!url) return null
  return <img class="diary-thumb" src={url} alt="" loading="lazy" decoding="async" style={{ width: `${size}px`, height: `${size}px` }} />
}
