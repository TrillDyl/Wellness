/** Port of DiaryView: today's entry up top, then every earlier entry by month. */
import { db } from '../../data/db'
import { usePhotoURL } from '../../data/photo'
import { useLive } from '../../data/useLive'
import { startOfDay } from '../../domain/dates'
import { earlierByMonth, notePreview, weightByDay } from '../../domain/diary'
import { formatWeight } from '../../domain/format'
import type { DiaryEntry } from '../../domain/models'
import { Icon } from '../../icons'
import { useOpenDay } from './DaySheet'

export function DiaryScreen() {
  const openDay = useOpenDay()
  const data = useLive(async () => {
    const d = db()
    const [notes, wellness] = await Promise.all([d.diary.toArray(), d.wellness.toArray()])
    return { notes, weights: weightByDay(wellness) }
  })
  const today = startOfDay(new Date())
  const todayNote = data?.notes.find((n) => n.date.getTime() === today.getTime())
  const todayWeight = data?.weights.get(today.getTime())
  const months = earlierByMonth(data?.notes ?? [])

  return (
    <section class="screen">
      <header class="home-header">
        <h1>Diary</h1>
        <button type="button" class="icon-button" aria-label="Today's entry" onClick={() => openDay(new Date())}>
          <Icon name="pencil" />
        </button>
      </header>

      <div class="card">
        <div class="row diary-today-head">
          <div>
            <div class="card-title-lg">Today</div>
            <div class="muted small">{today.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</div>
          </div>
          {todayWeight !== undefined && (
            <span class="muted number diary-weight">
              <Icon name="scale" size={16} />
              {formatWeight(todayWeight)} lb
            </span>
          )}
        </div>
        {todayNote ? (
          <button type="button" class="plain diary-today-entry" aria-description="Opens today's entry" onClick={() => openDay(new Date())}>
            <span class="grow clamp-4">{notePreview(todayNote)}</span>
            <Thumb id={todayNote.id} size={72} />
          </button>
        ) : (
          data && (
            <button type="button" class="button full prominent-accent" onClick={() => openDay(new Date())}>
              <Icon name="pencil" size={20} />
              Write Today's Entry
            </button>
          )
        )}
      </div>

      <div class="card">
        <h2 class="card-title">Entries</h2>
        {data && months.length === 0 && (
          <div class="empty">
            <strong>No past entries</strong>
            <span class="muted small center">
              Past days show up here. You can also add one by tapping a day in the week strip or a point on the weight chart.
            </span>
          </div>
        )}
        {months.map((group) => (
          <div key={group.month.getTime()}>
            <div class="month-header">{group.month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</div>
            {group.entries.map((entry) => (
              <DiaryRow key={entry.id} entry={entry} weight={data?.weights.get(entry.date.getTime())} onOpen={() => openDay(entry.date)} />
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}

function DiaryRow({ entry, weight, onOpen }: { entry: DiaryEntry; weight?: number; onOpen: () => void }) {
  return (
    <button type="button" class="plain diary-row" onClick={onOpen}>
      <span class="grow diary-row-text">
        <span class="row">
          <strong class="small-strong">{entry.date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</strong>
          {weight !== undefined && <span class="muted number small">{formatWeight(weight)} lb</span>}
        </span>
        <span class="muted small clamp-2">{notePreview(entry)}</span>
      </span>
      <Thumb id={entry.id} size={44} />
    </button>
  )
}

function Thumb({ id, size }: { id: string; size: number }) {
  const url = usePhotoURL(id)
  if (!url) return null
  return <img class="diary-thumb" src={url} alt="" loading="lazy" decoding="async" style={{ width: `${size}px`, height: `${size}px` }} />
}
