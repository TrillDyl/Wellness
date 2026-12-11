import 'fake-indexeddb/auto'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { makeExerciseLog, makeSession, makeSet } from '../domain/models'
import { completedTaskIds, deleteDose, deleteSession, logDose, saveWeighIn, saveWorkout, toggleTask, updateSession } from './actions'
import { WellnessDB } from './db'

let db: WellnessDB
beforeEach(async () => {
  db = new WellnessDB(`test-${crypto.randomUUID()}`)
  await db.open()
})
afterEach(() => db.delete())

const now = new Date(2026, 11, 11, 18, 30)

function session() {
  const s = makeSession(now, 'pull')
  s.completedAt = now
  const log = makeExerciseLog('lat-pd', 0)
  log.sets.push(makeSet(1, 150, 7))
  s.exercises.push(log)
  return s
}

test('saving a workout ticks the workout item once', async () => {
  await saveWorkout(db, session(), now)
  await saveWorkout(db, session(), now)
  expect(await db.sessions.count()).toBe(2)
  expect(await db.tasks.count()).toBe(1)
  expect(await completedTaskIds(db, now)).toEqual(new Set(['workout']))
})

test('toggling a checklist item adds then removes it for that day only', async () => {
  expect(await toggleTask(db, 'rec-catcow', now)).toBe(true)
  expect(await completedTaskIds(db, new Date(2026, 11, 11, 7))).toEqual(new Set(['rec-catcow']))
  expect(await completedTaskIds(db, new Date(2026, 11, 12))).toEqual(new Set())
  expect(await toggleTask(db, 'rec-catcow', now)).toBe(false)
  expect(await db.tasks.count()).toBe(0)
})

test('logging a dose adds one per day and can be deleted', async () => {
  expect(await logDose(db, now, now)).toBe(true)
  expect(await logDose(db, new Date(2026, 11, 11, 7), now)).toBe(false)
  expect(await logDose(db, new Date(2026, 11, 4), now)).toBe(true)
  const doses = await db.doses.toArray()
  expect(doses).toHaveLength(2)
  await deleteDose(db, doses[0].id)
  expect(await db.doses.count()).toBe(1)
})

test('an edited session is saved over the stored one and can be deleted', async () => {
  const s = session()
  await db.sessions.add(s)
  await updateSession(db, { ...s, exercises: [] })
  expect((await db.sessions.get(s.id))?.exercises).toEqual([])
  expect(await db.sessions.count()).toBe(1)
  await deleteSession(db, s.id)
  expect(await db.sessions.count()).toBe(0)
})

test('a weigh-in is one entry per day, updated in place, and ticks check-in once', async () => {
  await saveWeighIn(db, 158.4, now)
  await saveWeighIn(db, 158.2, new Date(2026, 11, 11, 7))
  const entries = await db.wellness.toArray()
  expect(entries.map((e) => e.bodyweight)).toEqual([158.2])
  expect(await completedTaskIds(db, now)).toEqual(new Set(['checkin']))
  expect(await db.tasks.count()).toBe(1)
})
