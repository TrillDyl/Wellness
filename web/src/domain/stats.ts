/**
 * What the Stats tab shows, without the UI: ports of StrengthProgressView, BodyweightCard,
 * BodyweightTrendChart and StatsView's weigh-in defaults.
 */
import { isSameDay, startOfDay } from './dates'
import { sortDate, type WellnessEntry, type WorkoutSession } from './models'
import { estimatedOneRepMax } from './overload'
import { allExercises, type ExerciseDefinition } from './program'

// MARK: Strength

export interface StrengthPoint {
  date: Date
  estimatedMax: number
  bestWeight: number
  bestReps: number
  /** Beat every earlier session. The first session counts, as in the native chart. */
  isPR: boolean
}

/** Programmed exercises with at least one weighted set logged, in program order. */
export function loggedExercises(sessions: WorkoutSession[], exercises: ExerciseDefinition[] = allExercises()): ExerciseDefinition[] {
  const logged = new Set(sessions.flatMap((s) => s.exercises.filter((e) => e.sets.some((x) => x.weight > 0)).map((e) => e.exerciseId)))
  return exercises.filter((e) => logged.has(e.id))
}

export function strengthPoints(sessions: WorkoutSession[], exerciseId: string): StrengthPoint[] {
  const ordered = [...sessions].sort((a, b) => sortDate(a).getTime() - sortDate(b).getTime())
  let runningBest = 0
  const points: StrengthPoint[] = []
  for (const session of ordered) {
    const log = session.exercises.find((e) => e.exerciseId === exerciseId)
    if (!log) continue
    let best: { weight: number; reps: number; max: number } | undefined
    for (const set of log.sets) {
      if (set.weight <= 0 || set.reps <= 0) continue
      const max = estimatedOneRepMax(set.weight, set.reps)
      if (!best || max > best.max) best = { weight: set.weight, reps: set.reps, max }
    }
    if (!best) continue
    points.push({ date: session.date, estimatedMax: best.max, bestWeight: best.weight, bestReps: best.reps, isPR: best.max > runningBest })
    runningBest = Math.max(runningBest, best.max)
  }
  return points
}

export function strengthSummary(points: StrengthPoint[]): { best: StrengthPoint; change: number } | undefined {
  if (points.length === 0) return undefined
  const best = points.reduce((a, p) => (p.estimatedMax > a.estimatedMax ? p : a))
  return { best, change: points[points.length - 1].estimatedMax - points[0].estimatedMax }
}

// MARK: Bodyweight

export interface WeightPoint {
  date: Date
  weight: number
}

export function weightPoints(entries: WellnessEntry[]): WeightPoint[] {
  return entries
    .filter((e) => e.bodyweight > 0)
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .map((e) => ({ date: e.date, weight: e.bodyweight }))
}

/** Latest weight and the change since the first weigh-in; needs two or more. */
export function bodyweightSummary(points: WeightPoint[]): { latest: WeightPoint; first: WeightPoint; change: number } | undefined {
  if (points.length < 2) return undefined
  const first = points[0]
  const latest = points[points.length - 1]
  return { first, latest, change: latest.weight - first.weight }
}

/** The stepper's starting value: today's weight, else the latest, else 159 like the native app. */
export function initialWeighIn(entries: WellnessEntry[], now = new Date()): number {
  const today = entries.find((e) => isSameDay(e.date, now) && e.bodyweight > 0)
  if (today) return today.bodyweight
  const latest = weightPoints(entries).at(-1)
  return latest?.weight ?? 159
}

export function todayEntry(entries: WellnessEntry[], now = new Date()): WellnessEntry | undefined {
  const day = startOfDay(now)
  return entries.find((e) => isSameDay(e.date, day))
}

// MARK: Axes

/** Round tick values covering lo…hi, as close to `count` of them as a round step allows. */
export function niceTicks(lo: number, hi: number, count = 3): number[] {
  if (!(hi > lo)) return [lo]
  const ticksFor = (step: number) => {
    const ticks: number[] = []
    for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-9; v += step) ticks.push(Math.round(v * 1e6) / 1e6)
    return ticks
  }
  const magnitude = 10 ** Math.floor(Math.log10(hi - lo))
  const steps = [0.1, 0.2, 0.25, 0.5, 1, 2, 2.5, 5, 10].map((m) => m * magnitude)
  let best = ticksFor(steps[steps.length - 1])
  for (const step of steps) {
    const ticks = ticksFor(step)
    // Closest to the target count; on a tie the later, larger step wins (fewer labels).
    if (Math.abs(ticks.length - count) <= Math.abs(best.length - count)) best = ticks
  }
  return best
}
