import { describe, expect, test } from 'vitest'
import { makeExerciseLog, makeSession, makeSet } from './models'
import { exercisesFor } from './program'
import { buildSession, freshStates, nextUpName, recommendations, restoreStates, resumableDraft, setTotals } from './workout'
import type { WorkoutDraft } from './workoutDraft'

const pull = exercisesFor('pull', {})
const now = new Date(2026, 11, 11, 18)

function pastPull() {
  const date = new Date(2026, 11, 4, 18)
  const s = makeSession(date, 'pull')
  s.completedAt = date
  const log = makeExerciseLog('lat-pd', 0)
  ;[6, 6, 6].forEach((reps, i) => log.sets.push(makeSet(i + 1, 150, reps)))
  s.exercises.push(log)
  return s
}

describe('starting a workout', () => {
  test('sets start from the engine targets, unchecked', () => {
    const states = freshStates(pull, recommendations(pull, [pastPull()]))
    expect(states[0]).toEqual({ exerciseId: 'lat-pd', weights: [150, 150, 150], reps: [7, 7, 7], done: [false, false, false] })
    // Never logged: zero weight at the bottom of the range.
    expect(states[1].weights).toEqual([0, 0, 0])
    expect(setTotals(states)).toEqual({ done: 0, total: 15 })
  })

  test('a draft for the same day is restored by exercise ID', () => {
    const fresh = freshStates(pull, recommendations(pull, []))
    const draft: WorkoutDraft = {
      dayType: 'pull',
      startedAt: new Date(now.getTime() - 3_600_000),
      exercises: [{ exerciseId: 'preacher', weights: [40, 40], reps: [8, 7], done: [true, false] }],
      restTotal: 120,
    }
    const states = restoreStates(fresh, draft, 'pull', now)
    expect(states.find((s) => s.exerciseId === 'preacher')?.done).toEqual([true, false])
    expect(states[0]).toEqual(fresh[0])
  })

  test('drafts for another day, or stale ones, are ignored', () => {
    const fresh = freshStates(pull, recommendations(pull, []))
    const draft: WorkoutDraft = {
      dayType: 'push', startedAt: now,
      exercises: [{ exerciseId: 'lat-pd', weights: [1], reps: [1], done: [true] }], restTotal: 120,
    }
    expect(restoreStates(fresh, draft, 'pull', now)).toEqual(fresh)
    const stale = { ...draft, dayType: 'pull' as const, startedAt: new Date(now.getTime() - 13 * 3_600_000) }
    expect(restoreStates(fresh, stale, 'pull', now)).toEqual(fresh)
    expect(resumableDraft(stale, now)).toBeUndefined()
    expect(resumableDraft({ ...stale, startedAt: now }, now)).toBeDefined()
  })

  test('next up is the first exercise with sets left', () => {
    const states = freshStates(pull, recommendations(pull, []))
    states[0].done = states[0].done.map(() => true)
    expect(nextUpName(pull, states)).toBe('Chest Supported Row')
  })
})

describe('finishing a workout', () => {
  const states = () => [
    { exerciseId: 'lat-pd', weights: [150, 150, 150], reps: [7, 6, 0], done: [true, false, true] },
    { exerciseId: 'lat-row', weights: [0, 0, 0], reps: [5, 5, 5], done: [false, false, false] },
    { exerciseId: 'smith-shrug', weights: [225, 225, 225], reps: [8, 8, 8], done: [false, false, false] },
  ]

  test('checked-only keeps checked sets with reps and renumbers them', () => {
    const session = buildSession('pull', pull, states(), true, now)!
    expect(session.exercises).toHaveLength(1)
    expect(session.exercises[0].sets.map((s) => [s.setNumber, s.weight, s.reps])).toEqual([[1, 150, 7]])
    expect(session.completedAt).toEqual(now)
    expect(session.date).toEqual(new Date(2026, 11, 11))
  })

  test('all entered sets adds unchecked sets with a weight, never empty placeholders', () => {
    const session = buildSession('pull', pull, states(), false, now)!
    expect(session.exercises.map((e) => e.exerciseId)).toEqual(['lat-pd', 'smith-shrug'])
    expect(session.exercises[0].sets.map((s) => s.reps)).toEqual([7, 6])
    expect(session.exercises[1].order).toBe(2)
  })

  test('nothing to save returns undefined', () => {
    const empty = states().map((s) => ({ ...s, done: s.done.map(() => false), weights: s.weights.map(() => 0) }))
    expect(buildSession('pull', pull, empty, false, now)).toBeUndefined()
  })
})
