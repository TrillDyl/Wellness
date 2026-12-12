/** Port of ExerciseSettingsView: one exercise's sets, rep range, weight step and rest. Saved immediately. */
import { formatClock, formatWeight } from '../../domain/format'
import { applySettings, dayTypeInfo, defaultExercise, defaultRestSeconds, repRangeText, restSeconds, type Overrides } from '../../domain/program'
import { Icon } from '../../icons'
import { isEdited, resetExercise, setSetting, type SettingKey } from '../../domain/programEdit'

interface Props {
  exerciseId: string
  overrides: Overrides
  onChange: (overrides: Overrides) => void
  onBack: () => void
}

export function ExerciseSettings({ exerciseId, overrides, onChange, onBack }: Props) {
  const base = defaultExercise(exerciseId)
  if (!base) {
    return (
      <section class="screen">
        <button type="button" class="back" onClick={onBack}>
          ‹ Program
        </button>
        <div class="empty">
          <strong>Exercise not found</strong>
        </div>
      </section>
    )
  }

  const current = applySettings(overrides[exerciseId], base)
  const set = (key: SettingKey, value: number) => onChange(setSetting(overrides, base, key, value))

  const info = dayTypeInfo[base.category]
  const edited = isEdited(overrides, exerciseId)

  return (
    <section class="screen exercise-screen" style={{ '--day': info.color }}>
      <header class="nav-row">
        <button type="button" class="back" onClick={onBack}>
          ‹ Program
        </button>
        <strong class="ellipsis exercise-nav-title">{current.name}</strong>
        <span class="bar-button" />
      </header>

      <div class="card exercise-hero">
        <span class="exercise-day">
          <span class="schedule-dot" style={{ background: info.color }} />
          {info.name} day
          {edited && (
            <span class="edited-mark">
              <Icon name="pencil" size={11} />
              Edited
            </span>
          )}
        </span>
        <h2 class="exercise-name">
          <span class="sr-only">Exercise: </span>
          {current.name}
        </h2>
        <p class="muted small settings-notes">{current.notes}</p>
        <div class="exercise-summary" aria-hidden="true">
          <span>
            <span class="number exercise-big">{current.defaultSets}</span>
            <span class="exercise-unit">sets</span>
          </span>
          <span>
            <span class="number exercise-big">
              {current.repRangeMin}–{current.repRangeMax}
            </span>
            <span class="exercise-unit">reps</span>
          </span>
          <span>
            <span class="number exercise-big">+{formatWeight(current.weightIncrement)}</span>
            <span class="exercise-unit">lb</span>
          </span>
          <span>
            <span class="number exercise-big">{formatClock(restSeconds(current))}</span>
            <span class="exercise-unit">rest</span>
          </span>
        </div>
      </div>

      <h2 class="section-header">Volume</h2>
      <div class="card list-card stepper-card">
        <FormStepper label="Sets" value={current.defaultSets} min={1} max={6} step={1} onChange={(v) => set('sets', v)} />
        <FormStepper label="Rep range low" value={current.repRangeMin} min={1} max={20} step={1} onChange={(v) => set('repMin', v)} />
        <FormStepper
          label="Rep range high"
          value={current.repRangeMax}
          min={current.repRangeMin}
          max={25}
          step={1}
          onChange={(v) => set('repMax', v)}
        />
      </div>
      <p class="muted small section-footer">
        Hit the high end on a set and that set goes up in weight next time. Default: {repRangeText(base)}.
      </p>

      <h2 class="section-header">Progression</h2>
      <div class="card list-card stepper-card">
        <FormStepper
          label="Weight step"
          value={current.weightIncrement}
          display={`${formatWeight(current.weightIncrement)} lb`}
          min={0.5}
          max={25}
          step={0.5}
          onChange={(v) => set('increment', v)}
        />
      </div>
      <p class="muted small section-footer">
        Match the smallest jump your machine or plates allow. Default: {formatWeight(base.weightIncrement)} lb.
      </p>

      <h2 class="section-header">Rest</h2>
      <div class="card list-card stepper-card">
        <FormStepper
          label="Rest"
          value={restSeconds(current)}
          display={formatClock(restSeconds(current))}
          min={30}
          max={300}
          step={15}
          onChange={(v) => set('restSeconds', v)}
        />
      </div>
      <p class="muted small section-footer">
        Starts automatically when you check off a set. Default: {formatClock(defaultRestSeconds(base))}.
      </p>

      {edited && (
        <button type="button" class="button full destructive reset-row" onClick={() => onChange(resetExercise(overrides, exerciseId))}>
          <Icon name="repeat" size={18} />
          Reset to Default
        </button>
      )}
    </section>
  )
}

interface StepperProps {
  label: string
  value: number
  display?: string
  min: number
  max: number
  step: number
  onChange: (value: number) => void
}

/** A form row: label, then − value +, with round buttons and a big tabular value. */
function FormStepper({ label, value, display, min, max, step, onChange }: StepperProps) {
  const shown = display ?? String(value)
  const move = (delta: number) => onChange(Math.min(max, Math.max(min, Math.round((value + delta) * 10) / 10)))
  return (
    <div class="list-row form-stepper">
      <span class="grow form-stepper-label">{label}</span>
      <span class="form-stepper-control">
        <button type="button" class="form-stepper-button" aria-label={`Decrease ${label}, now ${shown}`} disabled={value <= min} onClick={() => move(-step)}>
          <Icon name="minus" size={18} />
        </button>
        <span class="number form-stepper-value" aria-live="polite">
          <span key={shown} class="form-stepper-tick">
            {shown}
          </span>
        </span>
        <button type="button" class="form-stepper-button" aria-label={`Increase ${label}, now ${shown}`} disabled={value >= max} onClick={() => move(step)}>
          <Icon name="plus" size={18} />
        </button>
      </span>
    </div>
  )
}
