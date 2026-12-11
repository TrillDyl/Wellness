/**
 * The rules ActiveWorkoutView and WorkoutView apply, without the UI: starting sets from the
 * overload targets, restoring a draft, and turning the sets you logged into a session.
 */
import { lastSets, newestFirst } from './history'
import { makeExerciseLog, makeSession, makeSet, type WorkoutSession } from './models'
import { calculate, type OverloadRecommendation } from './overload'
import type { DayType, ExerciseDefinition } from './program'
import { hasProgress, isStale, type ExerciseState, type WorkoutDraft } from './workoutDraft'

export function recommendations(exercises: ExerciseDefinition[], sessions: WorkoutSession[]): OverloadRecommendation[] {
  const history = newestFirst(sessions)
  return exercises.map((exercise) => calculate(exercise, lastSets(exercise.id, history)))
}

/** What the sets look like before you touch anything: the engine's targets, nothing checked. */
export function freshStates(exercises: ExerciseDefinition[], recs: OverloadRecommendation[]): ExerciseState[] {
  return exercises.map((exercise, i) => ({
    exerciseId: exercise.id,
    weights: recs[i].targets.map((t) => t.weight),
    reps: recs[i].targets.map((t) => t.reps),
    done: recs[i].targets.map(() => false),
  }))
}

/**
 * Picks up a saved draft for this day. Sets are matched by exercise ID so a program change
 * can't shift them onto the wrong lift; exercises without saved sets start fresh.
 */
export function restoreStates(fresh: ExerciseState[], draft: WorkoutDraft | undefined, dayType: DayType, now = new Date()): ExerciseState[] {
  const usable = draft && draft.dayType === dayType && !isStale(draft, now) ? draft : undefined
  return fresh.map((f) => usable?.exercises.find((e) => e.exerciseId === f.exerciseId) ?? f)
}

/** A draft worth offering to resume: recent, with at least one set checked off. */
export function resumableDraft(draft: WorkoutDraft | undefined, now = new Date()): WorkoutDraft | undefined {
  return draft && !isStale(draft, now) && hasProgress(draft) ? draft : undefined
}

export function setTotals(states: ExerciseState[]): { done: number; total: number } {
  const all = states.flatMap((s) => s.done)
  return { done: all.filter(Boolean).length, total: all.length }
}

export function isComplete(state: ExerciseState): boolean {
  return state.done.length > 0 && state.done.every(Boolean)
}

/** The exercise you'll do after this rest: the first one with sets left. */
export function nextUpName(exercises: ExerciseDefinition[], states: ExerciseState[]): string | undefined {
  const index = states.findIndex((s) => !isComplete(s))
  return index >= 0 ? exercises[index]?.name : undefined
}

/**
 * Turns logged sets into a session. Checked sets always count; unchecked ones only when
 * `checkedOnly` is false, and never empty placeholders (no weight) or zero-rep sets.
 * Returns undefined when nothing would be saved.
 */
export function buildSession(
  dayType: DayType,
  exercises: ExerciseDefinition[],
  states: ExerciseState[],
  checkedOnly: boolean,
  now = new Date(),
): WorkoutSession | undefined {
  const session = makeSession(now, dayType)
  session.completedAt = now
  exercises.forEach((exercise, index) => {
    const state = states[index]
    if (!state) return
    const log = makeExerciseLog(exercise.id, index)
    state.weights.forEach((weight, i) => {
      const reps = state.reps[i]
      const keep = state.done[i] || (!checkedOnly && weight > 0)
      if (keep && reps > 0) log.sets.push(makeSet(log.sets.length + 1, weight, reps))
    })
    if (log.sets.length > 0) session.exercises.push(log)
  })
  return session.exercises.length > 0 ? session : undefined
}
