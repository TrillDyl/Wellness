/** A workout in progress. Port of ActiveWorkoutView. */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { ActionSheet, type SheetAction } from '../../components/ActionSheet'
import { saveWorkout } from '../../data/actions'
import { db } from '../../data/db'
import { formatClock, relativeTime } from '../../domain/format'
import { newestFirst } from '../../domain/history'
import type { WorkoutSession } from '../../domain/models'
import { dayTypeInfo, exercisesFor, restSeconds, type DayType } from '../../domain/program'
import { buildSession, freshStates, isComplete, recommendations, restoreStates, setTotals } from '../../domain/workout'
import { loadDraft, saveDraft, type ExerciseState } from '../../domain/workoutDraft'
import { Icon } from '../../icons'
import { unlockAudio } from './chime'
import { ExerciseCard } from './ExerciseCard'
import { RestTimer } from './RestTimer'

interface Props {
  dayType: DayType
  sessions: WorkoutSession[]
  /** Called once the session is saved, before this screen closes itself. */
  onSaved: () => void
  onClose: () => void
}

type Sheet = 'leave' | 'finish' | 'nothing' | undefined

export function ActiveWorkout({ dayType, sessions, onSaved, onClose }: Props) {
  const info = dayTypeInfo[dayType]
  const exercises = useMemo(() => exercisesFor(dayType), [dayType])
  const recs = useMemo(() => recommendations(exercises, sessions), [exercises, sessions])
  const lastSession = useMemo(() => newestFirst(sessions).find((s) => s.dayType === dayType), [sessions, dayType])

  // Restore once, on open; later history changes don't reset what you've entered.
  const initial = useRef<{ fresh: ExerciseState[]; states: ExerciseState[]; startedAt: Date; restEnd?: Date; restTotal: number }>(undefined)
  if (!initial.current) {
    const fresh = freshStates(exercises, recs)
    const draft = loadDraft()
    const usable = draft && draft.dayType === dayType ? draft : undefined
    const states = restoreStates(fresh, draft, dayType)
    const restored = states !== fresh && states.some((s, i) => s !== fresh[i])
    initial.current = {
      fresh,
      states,
      startedAt: restored && usable ? usable.startedAt : new Date(),
      restEnd: restored && usable?.restEndDate && usable.restEndDate > new Date() ? usable.restEndDate : undefined,
      restTotal: restored && usable ? usable.restTotal : 120,
    }
  }
  const { fresh, startedAt } = initial.current

  const [states, setStates] = useState(initial.current.states)
  const [expanded, setExpanded] = useState(() => {
    const firstOpen = Math.max(0, initial.current!.states.findIndex((s) => !isComplete(s)))
    return initial.current!.states.map((_, i) => i === firstOpen)
  })
  const [restEnd, setRestEnd] = useState(initial.current.restEnd)
  const [restTotal, setRestTotal] = useState(initial.current.restTotal)
  const [sheet, setSheet] = useState<Sheet>()
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  // Save a draft on every change so closing the app never loses sets.
  useEffect(() => {
    if (saving) return
    saveDraft({ dayType, startedAt, exercises: states, restEndDate: restEnd, restTotal })
  }, [states, restEnd, restTotal, saving])

  const { done, total } = setTotals(states)
  const hasUnsavedWork = done > 0 || JSON.stringify(states) !== JSON.stringify(fresh)

  const setCompleted = (index: number, state: ExerciseState) => {
    unlockAudio()
    const seconds = restSeconds(exercises[index])
    setRestTotal(seconds)
    setRestEnd(new Date(Date.now() + seconds * 1000))
    // Exercise finished: fold it up and open the next one still to do.
    if (isComplete(state)) {
      const next = states.findIndex((s, j) => j > index && !isComplete(s))
      setExpanded((e) => e.map((open, j) => (j === index ? false : j === next ? true : open)))
    }
  }

  const close = (discard: boolean) => {
    if (discard) saveDraft(undefined)
    onClose()
  }

  const finish = async (checkedOnly: boolean) => {
    if (saving) return
    setSheet(undefined)
    const session = buildSession(dayType, exercises, states, checkedOnly)
    if (!session) {
      setSheet('nothing')
      return
    }
    setSaving(true)
    await saveWorkout(db(), session)
    saveDraft(undefined)
    setRestEnd(undefined)
    setSuccess(true)
    onSaved()
    setTimeout(onClose, 1500)
  }

  const unchecked = total - done
  const finishActions: SheetAction[] = [
    ...(done > 0 ? [{ label: 'Save Checked Sets Only', onSelect: () => void finish(true) }] : []),
    { label: 'Save All Entered Sets', onSelect: () => void finish(false) },
  ]

  const elapsed = formatClock((now - startedAt.getTime()) / 1000)
  const allDone = done === total && total > 0
  const fraction = total ? done / total : 0
  const exercisesDone = states.filter(isComplete).length

  return (
    <div class="overlay-screen workout-screen" role="dialog" aria-modal="true" aria-label={`${info.name} workout`} style={{ '--tint': info.color }}>
      <header class="overlay-bar workout-bar">
        <button type="button" class="icon-button workout-close" aria-label="Close" onClick={() => (hasUnsavedWork ? setSheet('leave') : close(true))}>
          <Icon name="close" size={20} />
        </button>
        <strong class="workout-title">
          <span class="day-dot" aria-hidden="true" />
          {info.name}
        </strong>
        <span class="workout-clock" aria-label={`${elapsed} elapsed`}>
          <Icon name="clock" size={14} />
          <span class="number">{elapsed}</span>
        </span>
      </header>

      <div class="overlay-content workout-content">
        <section class={`progress-header${allDone ? ' complete' : ''}`} aria-label="Progress">
          <div class="progress-figures">
            <div>
              <div class="progress-count number">
                <span>{done}</span>
                <span class="progress-total">/{total}</span>
              </div>
              <div class="muted small">sets done</div>
            </div>
            <div class="progress-side">
              <div class="number metric-small">
                {exercisesDone}/{exercises.length}
              </div>
              <div class="tertiary small">exercises</div>
            </div>
          </div>
          <div class="progress-bar" aria-hidden="true">
            <span style={{ transform: `scaleX(${fraction})` }} />
          </div>
          {lastSession && (
            <p class="progress-last tertiary small">
              Last {info.name.toLowerCase()} session {relativeTime(lastSession.date)}
            </p>
          )}
        </section>

        {exercises.map((exercise, index) => (
          <ExerciseCard
            key={exercise.id}
            exercise={exercise}
            recommendation={recs[index]}
            state={states[index]}
            expanded={expanded[index]}
            onToggleExpanded={() => setExpanded((e) => e.map((open, j) => (j === index ? !open : open)))}
            onChange={(state) => setStates((all) => all.map((s, j) => (j === index ? state : s)))}
            onSetCompleted={(state) => setCompleted(index, state)}
          />
        ))}
      </div>

      <footer class={`workout-footer${restEnd ? ' resting' : ''}`}>
        {restEnd && <RestTimer endDate={restEnd} totalSeconds={restTotal} tint={info.color} onChange={setRestEnd} />}
        <button
          type="button"
          class={`button prominent full finish${allDone ? ' complete' : ''}`}
          disabled={saving}
          onClick={() => (done === total ? void finish(true) : setSheet('finish'))}
        >
          <Icon name="check" size={20} />
          Finish Workout
          {!allDone && (
            <span class="finish-count number" aria-hidden="true">
              {done}/{total}
            </span>
          )}
        </button>
      </footer>

      {sheet === 'leave' && (
        <ActionSheet
          title="Leave this workout?"
          message="Your sets are saved as a draft. You can pick up where you left off from the Workout tab."
          actions={[
            { label: 'Save for Later', onSelect: () => close(false) },
            { label: 'Discard Workout', destructive: true, onSelect: () => close(true) },
          ]}
          cancelLabel="Keep Going"
          onCancel={() => setSheet(undefined)}
        />
      )}
      {sheet === 'finish' && (
        <ActionSheet
          title={`${unchecked} set${unchecked === 1 ? '' : 's'} not checked off`}
          message="Unchecked sets with no weight are never saved."
          actions={finishActions}
          cancelLabel="Keep Going"
          onCancel={() => setSheet(undefined)}
        />
      )}
      {sheet === 'nothing' && (
        <ActionSheet title="Nothing to save" message="Check off a set or enter a weight first." actions={[]} cancelLabel="OK" onCancel={() => setSheet(undefined)} />
      )}

      {success && (
        <div class="success-overlay" role="status">
          <div class="success-card">
            <div class="success-check">
              <Icon name="check" size={44} />
            </div>
            <strong class="success-title">Workout Complete!</strong>
            <span class="muted">{info.name}</span>
            <span class="success-stats">
              <span>
                <strong class="number">{done}</strong>
                <span class="tertiary small">sets checked</span>
              </span>
              <span>
                <strong class="number">{elapsed}</strong>
                <span class="tertiary small">time</span>
              </span>
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
