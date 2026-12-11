/**
 * Double progression with per-set targets:
 * - hit the top of the rep range → add one increment, reset to the bottom
 * - overshoot the range → jump to the weight your estimated 1RM supports at the bottom
 * - land 2+ reps under the bottom → drop one increment
 * - otherwise → same weight, one more rep
 */
import { formatWeight } from './format'
import type { ExerciseDefinition } from './program'

/** A set as the engine sees it: plain values, so targets can be computed and tested alone. */
export interface LoggedSet {
  weight: number
  reps: number
}

export type SetStatus = 'new' | 'up' | 'hold' | 'down'
export type OverloadStatus = 'new' | 'up' | 'hold' | 'mixed' | 'down'

export interface SetTarget {
  setNumber: number
  weight: number
  reps: number
  status: SetStatus
}

export interface OverloadRecommendation {
  status: OverloadStatus
  note: string
  targets: SetTarget[]
  lastSets?: LoggedSet[]
}

export function calculate(exercise: ExerciseDefinition, lastSets: LoggedSet[] | undefined): OverloadRecommendation {
  const setCount = Math.max(exercise.defaultSets, 1)

  if (!lastSets || lastSets.length === 0 || !lastSets.some((s) => s.weight > 0)) {
    return {
      status: 'new',
      note: 'First session — find your working weight',
      targets: Array.from({ length: setCount }, (_, i) => ({
        setNumber: i + 1,
        weight: 0,
        reps: exercise.repRangeMin,
        status: 'new' as const,
      })),
    }
  }

  // The program decides how many sets; extra rows repeat the last logged set's target.
  const perSet = lastSets.map((set) => targetFor(set, exercise))
  const targets = Array.from({ length: setCount }, (_, index) => {
    const source = perSet[Math.min(index, perSet.length - 1)]
    return { setNumber: index + 1, ...source }
  })

  const [status, note] = summary(targets, lastSets, exercise)
  return { status, note, targets, lastSets }
}

function targetFor(last: LoggedSet, exercise: ExerciseDefinition): Omit<SetTarget, 'setNumber'> {
  const lo = exercise.repRangeMin
  const hi = exercise.repRangeMax
  const inc = exercise.weightIncrement

  if (last.reps > hi && last.weight > 0) {
    return { weight: rebaselinedWeight(last.weight, last.reps, lo, inc), reps: lo, status: 'up' }
  }
  if (last.reps >= hi) {
    return { weight: last.weight + inc, reps: lo, status: 'up' }
  }
  if (last.reps <= lo - 2 && last.weight > inc) {
    return { weight: last.weight - inc, reps: lo, status: 'down' }
  }
  return { weight: last.weight, reps: Math.max(Math.min(last.reps + 1, hi), lo), status: 'hold' }
}

function summary(targets: SetTarget[], lastSets: LoggedSet[], exercise: ExerciseDefinition): [OverloadStatus, string] {
  const inc = formatWeight(exercise.weightIncrement)
  const range = `${exercise.repRangeMin}-${exercise.repRangeMax}`
  const ups = targets.filter((t) => t.status === 'up')
  const downs = targets.filter((t) => t.status === 'down')
  const rebaselined = lastSets.some((s) => s.reps > exercise.repRangeMax && s.weight > 0)

  if (rebaselined) {
    return [ups.length === targets.length ? 'up' : 'mixed', `Above the ${range} range — weight set from your estimated max`]
  }
  if (downs.length > 0 && ups.length === 0) {
    return ['down', `-${inc}lb on ${setList(downs)} — get back into the ${range} range`]
  }
  if (ups.length === targets.length) {
    return ['up', `+${inc}lb — hit ${exercise.repRangeMax} reps on all sets!`]
  }
  if (ups.length > 0) {
    return ['mixed', `+${inc}lb on ${setList(ups)} — beat the rest`]
  }
  const reps = new Set(lastSets.map((s) => s.reps))
  return ['hold', reps.size === 1 ? `Same weight — beat ${[...reps][0]} reps per set` : "Same weights — beat each set's reps"]
}

/** Epley formula. A single rep is the weight itself. */
export function estimatedOneRepMax(weight: number, reps: number): number {
  return reps <= 1 ? weight : weight * (1 + reps / 30)
}

/**
 * Epley estimated 1RM, converted back to a working weight for `targetReps`,
 * rounded down to the exercise's increment and never below a normal +1 increment.
 */
export function rebaselinedWeight(lastWeight: number, lastReps: number, targetReps: number, increment: number): number {
  const estimatedMax = estimatedOneRepMax(lastWeight, lastReps)
  const raw = estimatedMax / (1 + targetReps / 30)
  const rounded = Math.floor(raw / increment) * increment
  return Math.max(rounded, lastWeight + increment)
}

function setList(targets: SetTarget[]): string {
  return targets.map((t) => `S${t.setNumber}`).join(', ')
}
