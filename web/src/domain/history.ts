/** Port of ExerciseHistory and WorkoutStats: last-time lookups, volume and PRs. */
import { sortDate, sortedSets, type ExerciseLog, type ID, type WorkoutSession } from './models'
import { estimatedOneRepMax, type LoggedSet } from './overload'

/** Newest first. Sessions on the same day are ordered by when they were finished. */
export function newestFirst(sessions: WorkoutSession[]): WorkoutSession[] {
  return [...sessions].sort((a, b) => sortDate(b).getTime() - sortDate(a).getTime())
}

/** Sets from the most recent session that logged this exercise, whatever day type it was. */
export function lastSets(exerciseId: string, sessionsNewestFirst: WorkoutSession[]): LoggedSet[] | undefined {
  for (const session of sessionsNewestFirst) {
    const log = session.exercises.find((e) => e.exerciseId === exerciseId)
    if (log && log.sets.length > 0) {
      return sortedSets(log).map(({ weight, reps }) => ({ weight, reps }))
    }
  }
  return undefined
}

export function volume(session: WorkoutSession): number {
  return session.exercises.reduce((total, log) => total + log.sets.reduce((sum, s) => sum + s.weight * s.reps, 0), 0)
}

export function setCount(session: WorkoutSession): number {
  return session.exercises.reduce((total, log) => total + log.sets.length, 0)
}

export function bestEstimatedMax(log: ExerciseLog): number {
  return log.sets
    .filter((s) => s.weight > 0 && s.reps > 0)
    .reduce((best, s) => Math.max(best, estimatedOneRepMax(s.weight, s.reps)), 0)
}

/**
 * Exercise IDs whose best estimated 1RM in `session` beat every earlier session.
 * A lift's first-ever session doesn't count as a PR.
 */
export function personalRecords(session: WorkoutSession, history: WorkoutSession[]): Set<string> {
  const cutoff = sortDate(session).getTime()
  const earlier = history.filter((s) => sortDate(s).getTime() < cutoff)
  const records = new Set<string>()
  for (const log of session.exercises) {
    const current = bestEstimatedMax(log)
    if (current <= 0) continue
    const previous = earlier
      .flatMap((s) => s.exercises.filter((e) => e.exerciseId === log.exerciseId))
      .map(bestEstimatedMax)
    if (previous.length === 0) continue
    const previousBest = Math.max(...previous)
    if (previousBest > 0 && current > previousBest) records.add(log.exerciseId)
  }
  return records
}

/** PR count for every session in one oldest-to-newest pass (same rules as `personalRecords`). */
export function prCounts(sessions: WorkoutSession[]): Map<ID, number> {
  const best = new Map<string, number>()
  const counts = new Map<ID, number>()
  // Same-day sessions share a start-of-day `date`; finish time keeps them in order.
  const ordered = [...sessions].sort((a, b) => sortDate(a).getTime() - sortDate(b).getTime())
  for (const session of ordered) {
    const sessionBest = new Map<string, number>()
    for (const log of session.exercises) {
      sessionBest.set(log.exerciseId, Math.max(sessionBest.get(log.exerciseId) ?? 0, bestEstimatedMax(log)))
    }
    let count = 0
    for (const [id, value] of sessionBest) {
      if (value <= 0) continue
      const previous = best.get(id)
      if (previous !== undefined && previous > 0 && value > previous) count += 1
      best.set(id, Math.max(previous ?? 0, value))
    }
    counts.set(session.id, count)
  }
  return counts
}
