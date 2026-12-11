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
  const day = asDayType(session.dayType)
  const records = personalRecords(session, history)
  const sets = setCount(session)
  const save = (next: WorkoutSession) => void updateSession(db(), next)

  const removeSet = (log: ExerciseLog, setId: string) => {
    // Removing the workout's only remaining set would empty the session, so ask first.
    if (sets === 1) setConfirmDelete(true)
    else save(deleteSet(session, log.id, setId))
  }

  const removeWorkout = async () => {
    setConfirmDelete(false)
    await deleteSession(db(), session.id)
    onBack()
  }

  return (
    <section class="screen">
      <header class="nav-row">
        <button type="button" class="back" onClick={onBack}>
          ‹ {backLabel}
        </button>
        <strong>{session.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</strong>
        <button type="button" class="back" style={{ fontWeight: editing ? 700 : 400 }} onClick={() => setEditing(!editing)}>
          {editing ? 'Done' : 'Edit'}
        </button>
      </header>

      <div class="detail-header">
        <DayBadge dayType={day} size={56} />
        <div>
          <div class="hero">{dayTypeInfo[day].name}</div>
          <div class="muted small">
            {session.date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
          </div>
        </div>
      </div>

      <div class="tiles">
        <Tile title="Volume" value={formatVolume(volume(session))} unit="lb" />
        <Tile title="Sets" value={String(sets)} />
        <Tile title="PRs" value={String(records.size)} tint={records.size > 0 ? 'var(--warning)' : undefined} />
      </div>

      {[...session.exercises]
        .sort((a, b) => a.order - b.order)
        .map((log) => {
          const exercise = exerciseById(log.exerciseId)
          const isPR = records.has(log.exerciseId)
          const best = bestEstimatedMax(log)
          return (
            <div class={`card${isPR ? ' pr-card' : ''}`} key={log.id}>
              <div class="row card-heading">
                <strong>{exercise?.name ?? log.exerciseId}</strong>
                {isPR && <span class="pr-label">🏆 PR</span>}
              </div>
              {sortedSets(log).map((set) =>
                editing ? (
                  <div class="edit-set" key={set.id}>
                    <button type="button" class="remove-set" aria-label={`Delete set ${set.setNumber}`} onClick={() => removeSet(log, set.id)}>
                      −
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
                  <div class="set-line number" key={set.id}>
                    <span class="tertiary">{set.setNumber}</span>
                    {formatWeight(set.weight)} lb × {set.reps}
                  </div>
                ),
              )}
              {editing && (
                <button type="button" class="chip-button" onClick={() => save(addSet(session, log.id))}>
                  + Add Set
                </button>
              )}
              {!editing && best > 0 && <div class="muted small">Best est. 1RM {formatWeight(best)} lb</div>}
            </div>
          )
        })}

      {editing && (
        <button type="button" class="button full destructive" onClick={() => setConfirmDelete(true)}>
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

function Tile({ title, value, unit, tint }: { title: string; value: string; unit?: string; tint?: string }) {
  return (
    <div class="card tile">
      <span class="muted small">{title}</span>
      <span>
        <span class="metric number" style={{ color: tint }}>
          {value}
        </span>
        {unit && <span class="small tertiary"> {unit}</span>}
      </span>
    </div>
  )
}
