/** Port of HistoryView and SessionRowView: every saved workout as a timeline by month, with PR counts. */
import { useState } from 'preact/hooks'
import { db } from '../../data/db'
import { useLive } from '../../data/useLive'
import { formatVolume } from '../../domain/format'
import { prCounts, setCount, volume } from '../../domain/history'
import type { ID, WorkoutSession } from '../../domain/models'
import { asDayType, dayTypeInfo } from '../../domain/program'
import { sessionsByMonth } from '../../domain/sessionEdit'
import { Icon } from '../../icons'
import { SessionDetail } from './SessionDetail'

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export function HistoryScreen() {
  const sessions = useLive(() => db().sessions.toArray())
  const [openId, setOpenId] = useState<ID>()

  const open = openId ? sessions?.find((s) => s.id === openId) : undefined
  if (open && sessions) return <SessionDetail session={open} history={sessions} onBack={() => setOpenId(undefined)} />

  const counts = prCounts(sessions ?? [])
  const groups = sessionsByMonth(sessions ?? [])
  const totalPRs = [...counts.values()].reduce((sum, n) => sum + n, 0)
  const oldest = groups.at(-1)?.sessions.at(-1)

  return (
    <section class="screen">
      <h1>History</h1>

      {sessions && sessions.length === 0 && (
        <div class="card empty">
          <span class="history-empty-icon">
            <Icon name="clock" size={26} />
          </span>
          <strong>No workouts yet</strong>
          <span class="muted small">Finished workouts show up here.</span>
        </div>
      )}

      {sessions && sessions.length > 0 && (
        <div class="card history-hero">
          <div>
            <div class="eyebrow">Logged workouts</div>
            <div class="history-hero-number number">{sessions.length}</div>
            {oldest && (
              <div class="muted small">
                since {oldest.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
              </div>
            )}
          </div>
          <div class="history-hero-prs">
            <span class="history-hero-trophy">
              <Icon name="trophy" size={20} />
            </span>
            <span>
              <span class="metric number">{totalPRs}</span>
              <span class="small muted"> {totalPRs === 1 ? 'PR' : 'PRs'}</span>
            </span>
          </div>
        </div>
      )}

      {groups.map((group) => {
        const monthVolume = group.sessions.reduce((sum, s) => sum + volume(s), 0)
        return (
          <section class="history-month" key={group.month.getTime()} aria-label={group.month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}>
            <header class="history-month-head">
              <h2 class="eyebrow">{group.month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2>
              <span class="small tertiary number">
                {plural(group.sessions.length, 'workout')} · {formatVolume(monthVolume)} lb
              </span>
            </header>
            <div class="card history-list">
              {group.sessions.map((s) => (
                <SessionRow key={s.id} session={s} prs={counts.get(s.id) ?? 0} onOpen={() => setOpenId(s.id)} />
              ))}
            </div>
          </section>
        )
      })}
    </section>
  )
}

function SessionRow({ session, prs, onOpen }: { session: WorkoutSession; prs: number; onOpen: () => void }) {
  const day = asDayType(session.dayType)
  const { name, color } = dayTypeInfo[day]
  const sets = setCount(session)
  return (
    <button
      type="button"
      class="session-row pressable"
      style={{ '--day': color }}
      aria-label={`${name}, ${session.date.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}, ${formatVolume(volume(session))} pounds, ${plural(sets, 'set')}${prs > 0 ? `, ${plural(prs, 'PR')}` : ''}`}
      onClick={onOpen}
    >
      <span class="session-date" aria-hidden="true">
        <span class="session-weekday">{session.date.toLocaleDateString(undefined, { weekday: 'short' })}</span>
        <span class="session-day number">{session.date.getDate()}</span>
      </span>
      <span class="session-rail" aria-hidden="true" />
      <span class="session-main" aria-hidden="true">
        <span class="session-title">
          <strong>{name}</strong>
          {prs > 0 && (
            <span class="pr-chip">
              <Icon name="trophy" size={12} />
              {prs} {prs === 1 ? 'PR' : 'PRs'}
            </span>
          )}
        </span>
        <span class="small tertiary">{plural(sets, 'set')}</span>
      </span>
      <span class="session-volume" aria-hidden="true">
        <span class="number">{formatVolume(volume(session))}</span>
        <span class="hist-unit"> lb</span>
      </span>
      <span class="session-chevron" aria-hidden="true">
        <Icon name="chevron-right" size={16} />
      </span>
    </button>
  )
}
