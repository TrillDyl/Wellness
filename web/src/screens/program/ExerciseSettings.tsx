/** Port of ExerciseSettingsView: one exercise's sets, rep range, weight step and rest. Saved immediately. */
import { formatClock, formatWeight } from '../../domain/format'
import { applySettings, defaultExercise, defaultRestSeconds, repRangeText, restSeconds, type Overrides } from '../../domain/program'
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

  return (
    <section class="screen">
      <header class="nav-row">
        <button type="button" class="back" onClick={onBack}>
          ‹ Program
        </button>
        <strong class="ellipsis">{current.name}</strong>
        <span class="bar-button" />
      </header>

      <div class="card">
        <div class="row">
          <span>Exercise</span>
          <span class="muted">{current.name}</span>
        </div>
        <p class="muted small settings-notes">{current.notes}</p>
      </div>

      <h2 class="section-header">VOLUME</h2>
      <div class="card list-card">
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

      <h2 class="section-header">PROGRESSION</h2>
      <div class="card list-card">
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

      <div class="card list-card">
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

      {isEdited(overrides, exerciseId) && (
        <button type="button" class="card plain reset-row" onClick={() => onChange(resetExercise(overrides, exerciseId))}>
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

/** A form row like SwiftUI's Stepper: label and value, then − and +. */
function FormStepper({ label, value, display, min, max, step, onChange }: StepperProps) {
  const shown = display ?? String(value)
  const move = (delta: number) => onChange(Math.min(max, Math.max(min, Math.round((value + delta) * 10) / 10)))
  return (
    <div class="row list-row form-stepper">
      <span class="grow">{label}</span>
      <span class="number muted" aria-live="polite">
        {shown}
      </span>
      <span class="form-stepper-buttons">
        <button type="button" aria-label={`Decrease ${label}, now ${shown}`} disabled={value <= min} onClick={() => move(-step)}>
          −
        </button>
        <button type="button" aria-label={`Increase ${label}, now ${shown}`} disabled={value >= max} onClick={() => move(step)}>
          +
        </button>
      </span>
    </div>
  )
}
