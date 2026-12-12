/** Port of SessionDetailView and EditableSetRow: one workout, with sets editable in place. */
import { useState } from 'preact/hooks'
import { ActionSheet } from '../../components/ActionSheet'
import { DayBadge } from '../../components/DayBadge'
import { Stepper } from '../../components/Stepper'
import { deleteSession, updateSession } from '../../data/actions'
import { db } from '../../data/db'
import { formatVolume, formatWeight } from '../../domain/format'
import { bestEstimatedMax, personalRecords, setCount, volume } from '../../domain/history'
import { sortedSets, type ExerciseLog, type WorkoutSession } from '../../domain/models'
import { asDayType, dayTypeInfo, exerciseById } from '../../domain/program'
import { addSet, deleteSet, updateSet } from '../../domain/sessionEdit'
import { Icon } from '../../icons'

interface Props {
  session: WorkoutSession
  history: WorkoutSession[]
  onBack: () => void
  /** What the back button says; History by default. */
  backLabel?: string
}

export function SessionDetail({ session, history, onBack, backLabel = 'History' }: Props) {
  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  // Sets playing their exit animation; they're removed from the session when it ends.
  const [leaving, setLeaving] = useState<Set<string>>(() => new Set())
  const day = asDayType(session.dayType)
  const { name, color } = dayTypeInfo[day]
  const records = personalRecords(session, history)
  const sets = setCount(session)
  const save = (next: WorkoutSession) => void updateSession(db(), next)

  const removeSet = (setId: string) => {
    // Removing the workout's only remaining set would empty the session, so ask first.
    if (sets - leaving.size <= 1) setConfirmDelete(true)
    else setLeaving((prev) => new Set(prev).add(setId))
  }

  const finishRemoving = (log: ExerciseLog, setId: string) => {
    setLeaving((prev) => {
      const next = new Set(prev)
      next.delete(setId)
      return next
    })
    save(deleteSet(session, log.id, setId))
  }

  const removeWorkout = async () => {
    setConfirmDelete(false)
    await deleteSession(db(), session.id)
    onBack()
  }

  return (
    <section class="screen session-detail">
      <header class="nav-row">
        <button type="button" class="back" onClick={onBack}>
          <Icon name="chevron-left" size={20} />
          {backLabel}
        </button>
        <strong class="nav-title">{session.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</strong>
        <button type="button" class={`chip-button edit-toggle${editing ? ' on' : ''}`} aria-pressed={editing} onClick={() => setEditing(!editing)}>
          {editing ? 'Done' : 'Edit'}
        </button>
      </header>

      <div class="card detail-hero" style={{ '--day': color }}>
        <div class="detail-header">
          <DayBadge dayType={day} size={56} />
          <div class="grow">
            <div class="hero">{name}</div>
            <div class="muted small">
              {session.date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
            </div>
          </div>
        </div>
        <div class="tiles">
          <Tile title="Volume" value={formatVolume(volume(session))} unit="lb" />
          <Tile title="Sets" value={String(sets)} />
          <Tile title="PRs" value={String(records.size)} gold={records.size > 0} />
        </div>
      </div>

      {editing && (
        <p class="edit-hint small muted">
          <Icon name="pencil" size={14} />
          Changes save as you go.
        </p>
      )}

      {[...session.exercises]
        .sort((a, b) => a.order - b.order)
        .map((log) => {
          const exercise = exerciseById(log.exerciseId)
          const isPR = records.has(log.exerciseId)
          const best = bestEstimatedMax(log)
          return (
            <div class={`card exercise-card${isPR ? ' pr-card' : ''}`} key={log.id}>
              <div class="exercise-head">
                <h2 class="card-title">{exercise?.name ?? log.exerciseId}</h2>
                {isPR && (
                  <span class="pr-label">
                    <Icon name="trophy" size={14} />
                    PR
                  </span>
                )}
              </div>
              <div class="set-list">
                {editing && (
                  <div class="edit-columns eyebrow" aria-hidden="true">
                    <span>Weight · lb</span>
                    <span>Reps</span>
                  </div>
                )}
                {sortedSets(log).map((set) =>
                  editing ? (
                    <div
                      class={`edit-set${leaving.has(set.id) ? ' leaving' : ''}`}
                      key={set.id}
                      onAnimationEnd={(e) => e.animationName === 'set-out' && finishRemoving(log, set.id)}
                    >
                      <button
                        type="button"
                        class="remove-set"
                        aria-label={`Delete set ${set.setNumber}`}
                        disabled={leaving.has(set.id)}
                        onClick={() => removeSet(set.id)}
                      >
                        <Icon name="minus" size={16} />
                      </button>
                      <Stepper
                        value={set.weight}
                        step={exercise?.weightIncrement ?? 5}
                        name={`Set ${set.setNumber} weight`}
                        onChange={(weight) => save(updateSet(session, log.id, set.id, { weight }))}
                      />
                      <Stepper
                        value={set.reps}
                        step={1}
                        min={1}
                        integer
                        name={`Set ${set.setNumber} reps`}
                        onChange={(reps) => save(updateSet(session, log.id, set.id, { reps }))}
                      />
                    </div>
                  ) : (
                    <div class="set-line" key={set.id}>
                      <span class="set-number number">{set.setNumber}</span>
                      <span class="set-weight number">
                        {formatWeight(set.weight)}
                        <span class="hist-unit"> lb</span>
                      </span>
                      <span class="set-times">×</span>
                      <span class="set-reps number">
                        {set.reps}
                        <span class="hist-unit"> {set.reps === 1 ? 'rep' : 'reps'}</span>
                      </span>
                    </div>
                  ),
                )}
              </div>
              {editing && (
                <button type="button" class="add-set pressable" onClick={() => save(addSet(session, log.id))}>
                  <Icon name="plus" size={16} />
                  Add Set
                </button>
              )}
              {!editing && best > 0 && (
                <div class="exercise-foot">
                  <span class="small tertiary">Best est. 1RM</span>
                  <span class="number exercise-best">
                    {formatWeight(best)}
                    <span class="hist-unit"> lb</span>
                  </span>
                </div>
              )}
            </div>
          )
        })}

      {editing && (
        <button type="button" class="button full destructive delete-workout" onClick={() => setConfirmDelete(true)}>
          <Icon name="trash" size={18} />
          Delete Workout
        </button>
      )}

      {confirmDelete && (
        <ActionSheet
          title="Delete this workout?"
          message="This removes it from History and from future progression targets. It can't be undone."
          actions={[{ label: 'Delete Workout', destructive: true, onSelect: () => void removeWorkout() }]}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </section>
  )
}

function Tile({ title, value, unit, gold = false }: { title: string; value: string; unit?: string; gold?: boolean }) {
  return (
    <div class={`tile${gold ? ' gold' : ''}`}>
      <span class="eyebrow">{title}</span>
      <span class="tile-value">
        {gold && <Icon name="trophy" size={16} />}
        <span class="metric number">{value}</span>
        {unit && <span class="hist-unit"> {unit}</span>}
      </span>
    </div>
  )
}
