/** Port of HistoryView and SessionRowView: every saved workout by month, with PR counts. */
import { useState } from 'preact/hooks'
import { DayBadge } from '../../components/DayBadge'
import { db } from '../../data/db'
import { useLive } from '../../data/useLive'
import { formatVolume } from '../../domain/format'
import { prCounts, setCount, volume } from '../../domain/history'
import type { ID, WorkoutSession } from '../../domain/models'
import { asDayType, dayTypeInfo } from '../../domain/program'
import { sessionsByMonth } from '../../domain/sessionEdit'
import { SessionDetail } from './SessionDetail'

export function HistoryScreen() {
  const sessions = useLive(() => db().sessions.toArray())
  const [openId, setOpenId] = useState<ID>()

  const open = openId ? sessions?.find((s) => s.id === openId) : undefined
  if (open && sessions) return <SessionDetail session={open} history={sessions} onBack={() => setOpenId(undefined)} />

  const counts = prCounts(sessions ?? [])

  return (
    <section class="screen">
      <h1>History</h1>
      <div class="card">
        <h2 class="card-title">Sessions</h2>
        {sessions && sessions.length === 0 && (
          <div class="empty">
            <strong>No workouts yet</strong>
            <span class="muted small">Finished workouts show up here.</span>
          </div>
        )}
        {sessionsByMonth(sessions ?? []).map((group) => (
          <div key={group.month.getTime()}>
            <div class="month-header">{group.month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</div>
            {group.sessions.map((s) => (
              <SessionRow key={s.id} session={s} prs={counts.get(s.id) ?? 0} onOpen={() => setOpenId(s.id)} />
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}

function SessionRow({ session, prs, onOpen }: { session: WorkoutSession; prs: number; onOpen: () => void }) {
  const day = asDayType(session.dayType)
  const sets = setCount(session)
  return (
    <button type="button" class="session-row" onClick={onOpen}>
      <DayBadge dayType={day} size={44} />
      <span class="grow">
        <span class="session-title">
          <strong>{dayTypeInfo[day].name}</strong>
          {prs > 0 && (
            <span class="pr-chip">
              🏆 {prs} PR{prs === 1 ? '' : 's'}
            </span>
          )}
        </span>
        <span class="muted small">{session.date.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</span>
      </span>
      <span class="session-numbers">
        <span class="number">{formatVolume(volume(session))} lb</span>
        <span class="small tertiary">
          {sets} {sets === 1 ? 'set' : 'sets'}
        </span>
      </span>
      <span class="chevron" aria-hidden="true">
        ›
      </span>
    </button>
  )
}
