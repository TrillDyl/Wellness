/** The Workout tab: pick a day, resume a draft, or open the finisher. Port of WorkoutView. */
import { useEffect, useRef, useState } from 'preact/hooks'
import { ActionSheet } from '../../components/ActionSheet'
import { DayBadge } from '../../components/DayBadge'
import { completedTaskIds } from '../../data/actions'
import { db } from '../../data/db'
import { useLive } from '../../data/useLive'
import { relativeTime } from '../../domain/format'
import { newestFirst } from '../../domain/history'
import { dayTypeInfo, scheduledToday, type DayType } from '../../domain/program'
import { resumableDraft } from '../../domain/workout'
import { loadDraft, saveDraft } from '../../domain/workoutDraft'
import { ActiveWorkout } from './ActiveWorkout'
import { Finisher, finisherDone } from './Finisher'

const choices: DayType[] = ['push', 'pull', 'legs', 'recovery']

interface Props {
  /** A day chosen elsewhere (Home's Start button) to start straight away. */
  requested?: DayType
  onRequestHandled: () => void
}

export function WorkoutScreen({ requested, onRequestHandled }: Props) {
  const sessions = useLive(() => db().sessions.toArray())
  const doneToday = useLive(() => completedTaskIds(db()))
  const [active, setActive] = useState<DayType>()
  const [showFinisher, setShowFinisher] = useState(false)
  // A ref, not state: the workout closes itself from a timer set before this changes.
  const finisherNext = useRef(false)
  const [pending, setPending] = useState<DayType>()
  const [draftVersion, setDraftVersion] = useState(0)

  const draft = resumableDraft(loadDraft())
  void draftVersion // re-read the draft after a workout closes
  const today = scheduledToday()

  const start = (type: DayType) => {
    if (type === 'rest') return
    if (type === 'recovery') return setShowFinisher(true)
    if (draft && draft.dayType !== type) return setPending(type)
    setActive(type)
  }

  useEffect(() => {
    if (requested && sessions) {
      onRequestHandled()
      start(requested)
    }
  }, [requested, sessions])

  const closeWorkout = () => {
    setActive(undefined)
    setDraftVersion((v) => v + 1)
    // A saved lift rolls straight into the daily finisher, unless it's already done today.
    if (finisherNext.current) {
      finisherNext.current = false
      setShowFinisher(true)
    }
  }

  if (active && sessions) {
    return (
      <ActiveWorkout
        dayType={active}
        sessions={sessions}
        onSaved={() => (finisherNext.current = !finisherDone(doneToday ?? new Set()))}
        onClose={closeWorkout}
      />
    )
  }
  if (showFinisher) return <Finisher onDone={() => setShowFinisher(false)} />

  const byNewest = sessions ? newestFirst(sessions) : []
  const draftSets = draft?.exercises.flatMap((e) => e.done) ?? []

  return (
    <section class="screen">
      <h1>Start Workout</h1>
      <p class="muted" style={{ marginTop: -12 }}>
        Today's schedule: {dayTypeInfo[today].name}
      </p>

      {draft && (
        <button
          type="button"
          class="day-choice resume"
          style={{ '--tint': dayTypeInfo[draft.dayType].color }}
          onClick={() => setActive(draft.dayType)}
        >
          <DayBadge dayType={draft.dayType} />
          <span class="day-text">
            <strong>Unfinished {dayTypeInfo[draft.dayType].name}</strong>
            <span class="muted small">
              {draftSets.filter(Boolean).length}/{draftSets.length} sets · started {relativeTime(draft.startedAt)}
            </span>
          </span>
          <strong style={{ color: dayTypeInfo[draft.dayType].color }}>Resume</strong>
        </button>
      )}

      {choices.map((type) => {
        const info = dayTypeInfo[type]
        const isToday = type === today
        const last = byNewest.find((s) => s.dayType === type)
        return (
          <button key={type} type="button" class={`day-choice${isToday ? ' today' : ''}`} onClick={() => start(type)}>
            <DayBadge dayType={type} size={48} />
            <span class="day-text">
              <span>
                <strong>{info.name}</strong>
                {isToday && <span class="today-chip">Today</span>}
              </span>
              <span class="muted small">{info.description}</span>
              {last && (
                <span class="tertiary small">
                  Last: {last.date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                </span>
              )}
            </span>
            <span aria-hidden="true" style={{ color: isToday ? 'var(--accent)' : 'var(--text-tertiary)' }}>
              ▶
            </span>
          </button>
        )
      })}

      {pending && draft && (
        <ActionSheet
          title={`Discard your unfinished ${dayTypeInfo[draft.dayType].name} workout?`}
          actions={[
            {
              label: `Discard and Start ${dayTypeInfo[pending].name}`,
              destructive: true,
              onSelect: () => {
                saveDraft(undefined)
                setActive(pending)
                setPending(undefined)
              },
            },
          ]}
          onCancel={() => setPending(undefined)}
        />
      )}
    </section>
  )
}
