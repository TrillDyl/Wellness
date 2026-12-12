/** The Workout tab: pick a day, resume a draft, or open the finisher. Port of WorkoutView. */
import { useEffect, useRef, useState } from 'preact/hooks'
import { ActionSheet } from '../../components/ActionSheet'
import { DayBadge } from '../../components/DayBadge'
import { Icon } from '../../icons'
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
  const draftDone = draftSets.filter(Boolean).length
  const todayInfo = dayTypeInfo[today]
  // Today's day is the hero, unless a draft is waiting: then resuming is the one big thing.
  const hero = !draft && choices.includes(today) ? today : undefined
  const others = choices.filter((type) => type !== hero)
  const lastDate = (type: DayType) => byNewest.find((s) => s.dayType === type)?.date
  const shortDate = (date: Date) => date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })

  return (
    <section class="screen workout-picker">
      <header class="picker-header">
        <span class="eyebrow">Workout</span>
        <h1>Start Workout</h1>
        <p class="picker-today">
          <span class="day-dot" style={{ '--tint': todayInfo.color }} aria-hidden="true" />
          Today's schedule: <strong>{todayInfo.name}</strong>
        </p>
      </header>

      {draft && (
        <button
          type="button"
          class="day-hero resume pressable"
          style={{ '--tint': dayTypeInfo[draft.dayType].color }}
          onClick={() => setActive(draft.dayType)}
        >
          <span class="day-hero-top">
            <span class="eyebrow day-hero-eyebrow">In progress</span>
            <span class="tertiary small">started {relativeTime(draft.startedAt)}</span>
          </span>
          <span class="day-hero-main">
            <DayBadge dayType={draft.dayType} size={56} />
            <span class="day-text">
              <strong class="day-hero-name">Unfinished {dayTypeInfo[draft.dayType].name}</strong>
              <span class="muted small">
                <span class="number">
                  {draftDone}/{draftSets.length}
                </span>{' '}
                sets done
              </span>
            </span>
          </span>
          <span class="day-hero-bar" aria-hidden="true">
            <span style={{ transform: `scaleX(${draftSets.length ? draftDone / draftSets.length : 0})` }} />
          </span>
          <span class="day-hero-cta">
            <Icon name="resume" size={18} />
            Resume
          </span>
        </button>
      )}

      {hero && (
        <button type="button" class="day-hero today pressable" style={{ '--tint': dayTypeInfo[hero].color }} onClick={() => start(hero)}>
          <span class="day-hero-top">
            <span class="eyebrow day-hero-eyebrow">Today</span>
            {lastDate(hero) && <span class="tertiary small">Last: {shortDate(lastDate(hero)!)}</span>}
          </span>
          <span class="day-hero-main">
            <DayBadge dayType={hero} size={56} />
            <span class="day-text">
              <strong class="day-hero-name">{dayTypeInfo[hero].name}</strong>
              <span class="muted small">{dayTypeInfo[hero].description}</span>
            </span>
          </span>
          <span class="day-hero-cta">
            <Icon name="play" size={16} />
            {hero === 'recovery' ? 'Open Finisher' : `Start ${dayTypeInfo[hero].name}`}
          </span>
        </button>
      )}

      <h2 class="section-header">{draft || hero ? 'Other days' : 'Choose a day'}</h2>
      <div class="day-list">
        {others.map((type) => {
          const info = dayTypeInfo[type]
          const isToday = type === today
          const last = lastDate(type)
          return (
            <button
              key={type}
              type="button"
              class={`day-choice${isToday ? ' today' : ''}`}
              style={{ '--tint': info.color }}
              onClick={() => start(type)}
            >
              <DayBadge dayType={type} size={44} />
              <span class="day-text">
                <span class="day-name">
                  <strong>{info.name}</strong>
                  {isToday && <span class="today-chip">Today</span>}
                </span>
                <span class="muted small ellipsis">{info.description}</span>
                {last && <span class="tertiary small">Last: {shortDate(last)}</span>}
              </span>
              <span class="day-go" aria-hidden="true">
                <Icon name="chevron-right" size={18} />
              </span>
            </button>
          )
        })}
      </div>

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
