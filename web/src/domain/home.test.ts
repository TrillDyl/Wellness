import { expect, test } from 'vitest'
import { completedToday, doseDetail, doseHeadline, doseHistory, doseProgress, lastSessionDate, latestBodyweight, sessionsThisWeek, startTitle, weekDays, weekStart } from './home'
import { makeDose, makeSession, makeWellnessEntry } from './models'
import type { WorkoutDraft } from './workoutDraft'

// Friday 11 Dec 2026, evening.
const now = new Date(2026, 11, 11, 19)

test('the week starts on Monday, including when today is Sunday', () => {
  expect(weekStart(now)).toEqual(new Date(2026, 11, 7))
  expect(weekStart(new Date(2026, 11, 13, 9))).toEqual(new Date(2026, 11, 7))
  expect(weekStart(new Date(2026, 11, 14, 9))).toEqual(new Date(2026, 11, 14))
})

test('week days follow the schedule and mark done, today and notes', () => {
  const pull = makeSession(new Date(2026, 11, 8), 'pull')
  const lastWeek = makeSession(new Date(2026, 11, 4), 'pull')
  const days = weekDays([pull, lastWeek], [new Date(2026, 11, 9)], now)
  expect(days.map((d) => d.dayType)).toEqual(['push', 'pull', 'legs', 'push', 'pull', 'recovery', 'rest'])
  expect(days.map((d) => d.isDone)).toEqual([false, true, false, false, false, false, false])
  expect(days.findIndex((d) => d.isToday)).toBe(4)
  expect(days.filter((d) => d.isPast)).toHaveLength(4)
  expect(days.findIndex((d) => d.hasNote)).toBe(2)
  expect(sessionsThisWeek([pull, lastWeek], now)).toBe(1)
})

test('today card: done today, last session and start title', () => {
  const today = makeSession(now, 'pull')
  today.completedAt = now
  const earlier = makeSession(new Date(2026, 11, 4), 'pull')
  const older = makeSession(new Date(2026, 10, 27), 'pull')
  expect(completedToday([today], 'pull', now)).toBe(true)
  expect(completedToday([today], 'push', now)).toBe(false)
  expect(lastSessionDate([today, older, earlier], 'pull', now)).toEqual(new Date(2026, 11, 4))
  expect(startTitle('pull', 'Pull', undefined, false, now)).toBe('Start Pull')
  expect(startTitle('pull', 'Pull', undefined, true, now)).toBe('Completed — start another')

  const draft: WorkoutDraft = {
    dayType: 'pull',
    startedAt: new Date(2026, 11, 11, 18),
    restTotal: 0,
    exercises: [{ exerciseId: 'lat-pd', weights: [150, 150], reps: [7, 7], done: [true, false] }],
  }
  expect(startTitle('pull', 'Pull', draft, false, now)).toBe('Resume Pull · 1/2 sets')
  expect(startTitle('push', 'Push', draft, false, now)).toBe('Start Push')
})

test('latest bodyweight is the newest entry with a weight', () => {
  expect(latestBodyweight([])).toBeUndefined()
  expect(latestBodyweight([makeWellnessEntry(new Date(2026, 11, 9), 181.4), makeWellnessEntry(new Date(2026, 11, 2), 183)])).toBe(181.4)
  expect(latestBodyweight([makeWellnessEntry(new Date(2026, 11, 2), 183), makeWellnessEntry(new Date(2026, 11, 9), 0)])).toBeUndefined()
})

test('dose card text and ring', () => {
  expect(doseHeadline({ kind: 'notStarted' })).toBe('Not started')
  expect(doseHeadline({ kind: 'dueIn', days: 1 })).toBe('Tomorrow')
  expect(doseHeadline({ kind: 'dueIn', days: 4 })).toBe('4 days')
  expect(doseHeadline({ kind: 'overdue', days: 1 })).toBe('1 day overdue')
  expect(doseHeadline({ kind: 'overdue', days: 3 })).toBe('3 days overdue')
  expect(doseProgress({ kind: 'dueIn', days: 7 })).toBe(0)
  expect(doseProgress({ kind: 'dueIn', days: 2 })).toBeCloseTo(5 / 7)
  expect(doseProgress({ kind: 'overdue', days: 2 })).toBe(1)
  expect(doseDetail({ kind: 'notStarted' }, undefined)).toBe('Mark your dose to start the 7-day countdown.')
  expect(doseDetail({ kind: 'overdue', days: 1 }, new Date(2026, 11, 3))).toMatch(/^Was due .* · last taken /)
})

test('dose history is newest first with the gap since the previous dose', () => {
  const rows = doseHistory([makeDose(new Date(2026, 10, 26)), makeDose(new Date(2026, 11, 11)), makeDose(new Date(2026, 11, 3))])
  expect(rows.map((r) => r.dose.date.getDate())).toEqual([11, 3, 26])
  expect(rows.map((r) => r.gap)).toEqual([8, 7, undefined])
  expect(rows.map((r) => r.late)).toEqual([true, false, false])
})
