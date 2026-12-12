/** One exercise in an active workout. Port of ExerciseCardView and SetInputRow. */
import { Stepper } from '../../components/Stepper'
import { formatClock, formatWeight } from '../../domain/format'
import type { LoggedSet, OverloadRecommendation } from '../../domain/overload'
import { repRangeText, restSeconds, type ExerciseDefinition } from '../../domain/program'
import { isComplete } from '../../domain/workout'
import { Icon, type IconName } from '../../icons'
import type { ExerciseState } from '../../domain/workoutDraft'

interface Props {
  exercise: ExerciseDefinition
  recommendation: OverloadRecommendation
  state: ExerciseState
  expanded: boolean
  onToggleExpanded: () => void
  onChange: (state: ExerciseState) => void
  onSetCompleted: (state: ExerciseState) => void
}

const statusStyle: Record<OverloadRecommendation['status'], { tone: string; icon: IconName }> = {
  new: { tone: 'new', icon: 'sparkle' },
  up: { tone: 'up', icon: 'trend-up' },
  mixed: { tone: 'up', icon: 'trend-up' },
  hold: { tone: 'hold', icon: 'target' },
  down: { tone: 'down', icon: 'trend-down' },
}

function lastSetsText(sets: LoggedSet[]): string {
  if (new Set(sets.map((s) => s.weight)).size === 1) {
    return `Last ${formatWeight(sets[0].weight)} × ${sets.map((s) => s.reps).join(',')}`
  }
  return `Last ${sets.map((s) => `${formatWeight(s.weight)}×${s.reps}`).join(' ')}`
}

export function ExerciseCard({ exercise, recommendation, state, expanded, onToggleExpanded, onChange, onSetCompleted }: Props) {
  const doneCount = state.done.filter(Boolean).length
  const allDone = isComplete(state)
  const status = statusStyle[recommendation.status]

  const update = (i: number, change: Partial<{ weight: number; reps: number; done: boolean }>) => {
    const next: ExerciseState = {
      ...state,
      weights: state.weights.map((w, j) => (j === i && change.weight !== undefined ? change.weight : w)),
      reps: state.reps.map((r, j) => (j === i && change.reps !== undefined ? change.reps : r)),
      done: state.done.map((d, j) => (j === i && change.done !== undefined ? change.done : d)),
    }
    onChange(next)
    if (change.done) onSetCompleted(next)
  }

  const addSet = () =>
    onChange({
      ...state,
      weights: [...state.weights, state.weights.at(-1) ?? 0],
      reps: [...state.reps, state.reps.at(-1) ?? exercise.repRangeMin],
      done: [...state.done, false],
    })

  const removeSet = () =>
    onChange({ ...state, weights: state.weights.slice(0, -1), reps: state.reps.slice(0, -1), done: state.done.slice(0, -1) })

  const progress = state.done.length ? doneCount / state.done.length : 0
  const bodyId = `exercise-${exercise.id}-sets`

  return (
    <div class={`card lift-card${allDone ? ' is-done' : ''}${expanded ? ' expanded' : ''}`}>
      <button type="button" class="exercise-header" aria-expanded={expanded} aria-controls={bodyId} onClick={onToggleExpanded}>
        <span class="progress-ring" aria-label={`${doneCount} of ${state.done.length} sets done`}>
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <circle cx="20" cy="20" r="17" class="lift-ring-track" />
            <circle
              cx="20"
              cy="20"
              r="17"
              class="lift-ring-fill"
              pathLength={100}
              stroke-dasharray="100 100"
              stroke-dashoffset={(100 - progress * 100).toFixed(1)}
              stroke-opacity={progress > 0 ? 1 : 0}
              transform="rotate(-90 20 20)"
            />
          </svg>
          {allDone ? (
            <span class="ring-check">
              <Icon name="check" size={18} />
            </span>
          ) : (
            <span class="number">
              {doneCount}/{state.done.length}
            </span>
          )}
        </span>
        <span class="exercise-title">
          <strong>{exercise.name}</strong>
          <span class="exercise-meta">
            <span class="number rep-range">{repRangeText(exercise)}</span>
            {recommendation.lastSets && recommendation.lastSets.length > 0 && (
              <span class="tertiary small number ellipsis">{lastSetsText(recommendation.lastSets)}</span>
            )}
          </span>
          <span class={`exercise-hint tone-${status.tone}`}>
            <Icon name={status.icon} size={14} />
            <span>{recommendation.note}</span>
          </span>
        </span>
        <span class={`exercise-chevron${expanded ? ' open' : ''}`} aria-hidden="true">
          <Icon name="chevron-down" size={18} />
        </span>
      </button>

      <div class="exercise-collapse" id={bodyId} inert={!expanded}>
        <div class="exercise-body">
          {exercise.notes && <p class="exercise-notes muted small">{exercise.notes}</p>}
          <div class="set-columns" aria-hidden="true">
            <span>Set</span>
            <span>Weight · lb</span>
            <span>Reps</span>
          </div>
          {state.weights.map((weight, i) => {
            const done = state.done[i]
            const target = recommendation.targets[i]
            const weightUp = target?.status === 'up' && !done
            const previous = recommendation.lastSets?.[i]?.weight
            const increase = weightUp && previous !== undefined && target.weight > previous ? target.weight - previous : undefined
            return (
              <div class={`set-row${done ? ' done' : ''}`} key={i}>
                <button
                  type="button"
                  class={`set-check${done ? ' done' : ''}`}
                  aria-label={done ? `Set ${i + 1} complete` : `Complete set ${i + 1}`}
                  aria-pressed={done}
                  onClick={() => update(i, { done: !done })}
                >
                  {done ? (
                    <span class="set-check-icon">
                      <Icon name="check" size={22} />
                    </span>
                  ) : (
                    <span class="number">{i + 1}</span>
                  )}
                </button>
                <span class={`weight-cell${weightUp ? ' up' : ''}`}>
                  <Stepper value={weight} step={exercise.weightIncrement} name={`Set ${i + 1} weight`} dimmed={done} onChange={(w) => update(i, { weight: w })} />
                  {weightUp && (
                    <span class="weight-up" role="img" aria-label="Weight increased">
                      <Icon name="trend-up" size={11} />
                      {increase !== undefined && <span class="number">+{formatWeight(increase)}</span>}
                    </span>
                  )}
                </span>
                <Stepper value={state.reps[i]} step={1} min={1} integer name={`Set ${i + 1} reps`} dimmed={done} onChange={(r) => update(i, { reps: r })} />
              </div>
            )
          })}
          <div class="set-actions">
            <button type="button" class="chip-button set-add" onClick={addSet}>
              <Icon name="plus" size={14} />
              Add Set
            </button>
            {state.weights.length > 1 && (
              <button type="button" class="chip-button set-remove" onClick={removeSet}>
                <Icon name="minus" size={14} />
                Remove Set
              </button>
            )}
            <span class="spacer" />
            <span class="rest-note tertiary small">
              <Icon name="timer" size={14} />
              <span class="number">{formatClock(restSeconds(exercise))}</span> rest
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
