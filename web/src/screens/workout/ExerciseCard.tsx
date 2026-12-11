/** One exercise in an active workout. Port of ExerciseCardView and SetInputRow. */
import { Stepper } from '../../components/Stepper'
import { formatClock, formatWeight } from '../../domain/format'
import type { LoggedSet, OverloadRecommendation } from '../../domain/overload'
import { repRangeText, restSeconds, type ExerciseDefinition } from '../../domain/program'
import { isComplete } from '../../domain/workout'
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

const statusStyle: Record<OverloadRecommendation['status'], { color: string; symbol: string }> = {
  new: { color: 'var(--text-secondary)', symbol: '✦' },
  up: { color: 'var(--success)', symbol: '↗' },
  mixed: { color: 'var(--success)', symbol: '↗' },
  hold: { color: 'var(--warning)', symbol: '=' },
  down: { color: 'var(--warning)', symbol: '↘' },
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

  return (
    <div class={`card exercise-card${allDone ? ' all-done' : ''}`}>
      <button type="button" class="exercise-header" aria-expanded={expanded} onClick={onToggleExpanded}>
        <span class="progress-ring" aria-label={`${doneCount} of ${state.done.length} sets done`}>
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <circle cx="20" cy="20" r="17" class="ring-track" />
            <circle cx="20" cy="20" r="17" stroke="var(--success)" stroke-opacity={progress > 0 ? 1 : 0} stroke-dasharray={`${(progress * 106.8).toFixed(1)} 106.8`} transform="rotate(-90 20 20)" />
          </svg>
          <span class="number">{allDone ? '✓' : `${doneCount}/${state.done.length}`}</span>
        </span>
        <span class="exercise-title">
          <strong>{exercise.name}</strong>
          <span class="exercise-meta">
            <span class="number muted">{repRangeText(exercise)}</span>
            {recommendation.lastSets && recommendation.lastSets.length > 0 && (
              <span class="tertiary small">{lastSetsText(recommendation.lastSets)}</span>
            )}
          </span>
          <span class="small" style={{ color: status.color, fontWeight: 500 }}>
            {status.symbol} {recommendation.note}
          </span>
        </span>
        <span class={`chevron${expanded ? ' open' : ''}`} aria-hidden="true">
          ⌄
        </span>
      </button>

      {expanded && (
        <div class="exercise-body">
          <p class="muted small">{exercise.notes}</p>
          <div class="set-columns" aria-hidden="true">
            <span>SET</span>
            <span>LB</span>
            <span>REPS</span>
          </div>
          {state.weights.map((weight, i) => {
            const done = state.done[i]
            const weightUp = recommendation.targets[i]?.status === 'up' && !done
            return (
              <div class="set-row" key={i}>
                <button
                  type="button"
                  class={`set-check${done ? ' done' : ''}`}
                  aria-label={done ? `Set ${i + 1} complete` : `Complete set ${i + 1}`}
                  aria-pressed={done}
                  onClick={() => update(i, { done: !done })}
                >
                  {done ? '✓' : <span class="number">{i + 1}</span>}
                </button>
                <span class="weight-cell">
                  <Stepper value={weight} step={exercise.weightIncrement} name={`Set ${i + 1} weight`} dimmed={done} onChange={(w) => update(i, { weight: w })} />
                  {weightUp && (
                    <span class="weight-up" aria-label="Weight increased">
                      ↑
                    </span>
                  )}
                </span>
                <Stepper value={state.reps[i]} step={1} min={1} integer name={`Set ${i + 1} reps`} dimmed={done} onChange={(r) => update(i, { reps: r })} />
              </div>
            )
          })}
          <div class="set-actions">
            <button type="button" class="chip-button accent" onClick={addSet}>
              + Add Set
            </button>
            {state.weights.length > 1 && (
              <button type="button" class="chip-button" onClick={removeSet}>
                − Remove Set
              </button>
            )}
            <span class="spacer" />
            <span class="tertiary small number">⏱ {formatClock(restSeconds(exercise))} rest</span>
          </div>
        </div>
      )}
    </div>
  )
}
