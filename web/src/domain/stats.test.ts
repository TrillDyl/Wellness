import { expect, test } from 'vitest'
import { makeExerciseLog, makeSession, makeSet, makeWellnessEntry } from './models'
import { allExercises } from './program'
import { bodyweightSummary, initialWeighIn, loggedExercises, niceTicks, strengthPoints, strengthSummary, weightPoints } from './stats'

function session(day: number, exerciseId: string, sets: [number, number][]) {
  const s = makeSession(new Date(2026, 11, day), 'pull')
  s.completedAt = new Date(2026, 11, day, 18)
  const log = makeExerciseLog(exerciseId, 0)
  sets.forEach(([w, r], i) => log.sets.push(makeSet(i + 1, w, r)))
  s.exercises.push(log)
  return s
}

test('logged exercises follow program order and need a weighted set', () => {
  const sessions = [session(1, 'lat-row', [[100, 6]]), session(2, 'lat-pd', [[150, 6]]), session(3, 'preacher', [[0, 8]])]
  expect(loggedExercises(sessions, allExercises({})).map((e) => e.id)).toEqual(['lat-pd', 'lat-row'])
})

test('strength points take each session best and mark new highs', () => {
  const sessions = [
    session(8, 'lat-pd', [[150, 7], [155, 5]]),
    session(1, 'lat-pd', [[150, 6], [150, 6]]),
    session(4, 'lat-pd', [[145, 6]]),
    session(5, 'lat-row', [[100, 6]]),
  ]
  const points = strengthPoints(sessions, 'lat-pd')
  expect(points.map((p) => p.date.getDate())).toEqual([1, 4, 8])
  expect(points.map((p) => p.isPR)).toEqual([true, false, true])
  expect(points[2]).toMatchObject({ bestWeight: 150, bestReps: 7 })
  const summary = strengthSummary(points)!
  expect(summary.best.date.getDate()).toBe(8)
  expect(summary.change).toBeCloseTo(points[2].estimatedMax - points[0].estimatedMax)
  expect(strengthSummary([])).toBeUndefined()
})

test('bodyweight summary needs two weigh-ins and ignores empty ones', () => {
  const entries = [makeWellnessEntry(new Date(2026, 11, 9), 158.1), makeWellnessEntry(new Date(2026, 11, 1), 158.9), makeWellnessEntry(new Date(2026, 11, 5), 0)]
  const points = weightPoints(entries)
  expect(points.map((p) => p.weight)).toEqual([158.9, 158.1])
  expect(bodyweightSummary(points)?.change).toBeCloseTo(-0.8)
  expect(bodyweightSummary(points.slice(0, 1))).toBeUndefined()
})

test('the weigh-in starts at today, then the latest, then 159', () => {
  const now = new Date(2026, 11, 11, 7)
  expect(initialWeighIn([], now)).toBe(159)
  const older = makeWellnessEntry(new Date(2026, 11, 9), 158.1)
  expect(initialWeighIn([older], now)).toBe(158.1)
  expect(initialWeighIn([older, makeWellnessEntry(now, 157.6)], now)).toBe(157.6)
})

test('nice ticks land on round numbers', () => {
  expect(niceTicks(157.1, 160.9)).toEqual([158, 159, 160])
  expect(niceTicks(157.4, 159.2)).toEqual([158, 159])
  expect(niceTicks(180, 230)).toEqual([180, 200, 220])
  expect(niceTicks(5, 5)).toEqual([5])
})
