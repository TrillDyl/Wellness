/**
 * History's grouping and Session Detail's edits, without the UI. Edits return a new session
 * rather than changing the one passed in, so the screen can save it in one write.
 */
import { makeSet, sortedSets, type ExerciseLog, type ID, type SetLog, type WorkoutSession } from './models'
import { newestFirst } from './history'

export interface MonthGroup {
  month: Date
  sessions: WorkoutSession[]
}

/** Newest month first; within a month, newest session first. */
export function sessionsByMonth(sessions: WorkoutSession[]): MonthGroup[] {
  const groups = new Map<number, MonthGroup>()
  for (const session of newestFirst(sessions)) {
    const month = new Date(session.date.getFullYear(), session.date.getMonth(), 1)
    const key = month.getTime()
    if (!groups.has(key)) groups.set(key, { month, sessions: [] })
    groups.get(key)!.sessions.push(session)
  }
  return [...groups.values()].sort((a, b) => b.month.getTime() - a.month.getTime())
}

function mapLog(session: WorkoutSession, logId: ID, change: (log: ExerciseLog) => ExerciseLog | undefined): WorkoutSession {
  const exercises = session.exercises.flatMap((log) => {
    if (log.id !== logId) return [log]
    const next = change(log)
    return next ? [next] : []
  })
  return { ...session, exercises }
}

/** Set numbers stay 1…n so the overload engine lines sets up correctly. */
function renumber(sets: SetLog[]): SetLog[] {
  return sets.map((s, i) => (s.setNumber === i + 1 ? s : { ...s, setNumber: i + 1 }))
}

export function updateSet(session: WorkoutSession, logId: ID, setId: ID, patch: Partial<Pick<SetLog, 'weight' | 'reps'>>): WorkoutSession {
  return mapLog(session, logId, (log) => ({ ...log, sets: log.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)) }))
}

/** Removes a set, renumbering the rest. An exercise left with no sets is removed too. */
export function deleteSet(session: WorkoutSession, logId: ID, setId: ID): WorkoutSession {
  return mapLog(session, logId, (log) => {
    const sets = renumber(sortedSets(log).filter((s) => s.id !== setId))
    return sets.length > 0 ? { ...log, sets } : undefined
  })
}

/** Adds a set copying the last one, or 0 × 5 if there isn't one. */
export function addSet(session: WorkoutSession, logId: ID): WorkoutSession {
  return mapLog(session, logId, (log) => {
    const sets = sortedSets(log)
    const last = sets[sets.length - 1]
    return { ...log, sets: [...sets, makeSet(sets.length + 1, last?.weight ?? 0, last?.reps ?? 5)] }
  })
}
