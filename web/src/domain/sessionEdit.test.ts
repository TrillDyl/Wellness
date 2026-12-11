import { expect, test } from 'vitest'
import { makeExerciseLog, makeSession, makeSet, type WorkoutSession } from './models'
import { addSet, deleteSet, sessionsByMonth, updateSet } from './sessionEdit'

function session(day: Date, sets: [number, number][] = [[150, 6], [150, 6], [150, 5]]): WorkoutSession {
  const s = makeSession(day, 'pull')
  const log = makeExerciseLog('lat-pd', 0)
  sets.forEach(([w, r], i) => log.sets.push(makeSet(i + 1, w, r)))
  s.exercises.push(log)
  return s
}

test('sessions group by month, newest first', () => {
  const a = session(new Date(2026, 10, 28))
  const b = session(new Date(2026, 11, 2))
  const c = session(new Date(2026, 11, 9))
  const groups = sessionsByMonth([a, c, b])
  expect(groups.map((g) => g.month)).toEqual([new Date(2026, 11, 1), new Date(2026, 10, 1)])
  expect(groups[0].sessions.map((s) => s.id)).toEqual([c.id, b.id])
  expect(groups[1].sessions.map((s) => s.id)).toEqual([a.id])
})

test('editing a set changes only that set and leaves the original alone', () => {
  const s = session(new Date(2026, 11, 9))
  const log = s.exercises[0]
  const edited = updateSet(s, log.id, log.sets[1].id, { weight: 155 })
  expect(edited.exercises[0].sets.map((x) => x.weight)).toEqual([150, 155, 150])
  expect(s.exercises[0].sets[1].weight).toBe(150)
})

test('deleting a set renumbers the rest; the last set removes the exercise', () => {
  const s = session(new Date(2026, 11, 9))
  const log = s.exercises[0]
  const one = deleteSet(s, log.id, log.sets[0].id)
  expect(one.exercises[0].sets.map((x) => [x.setNumber, x.reps])).toEqual([[1, 6], [2, 5]])
  const solo = session(new Date(2026, 11, 9), [[150, 6]])
  expect(deleteSet(solo, solo.exercises[0].id, solo.exercises[0].sets[0].id).exercises).toEqual([])
})

test('adding a set copies the last one', () => {
  const s = session(new Date(2026, 11, 9))
  const added = addSet(s, s.exercises[0].id)
  expect(added.exercises[0].sets.map((x) => [x.setNumber, x.weight, x.reps])).toEqual([[1, 150, 6], [2, 150, 6], [3, 150, 5], [4, 150, 5]])
})
