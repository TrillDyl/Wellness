import 'fake-indexeddb/auto'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { makeExerciseLog, makeSession, makeSet } from '../domain/models'
import { completedTaskIds, deleteDose, deleteSession, logDose, saveNoteText, saveWeighIn, saveWorkout, setNotePhoto, toggleTask, updateSession } from './actions'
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

test('typing a note keeps one entry per day and removes it when emptied', async () => {
  const morning = new Date(2026, 11, 11, 7)
  await saveNoteText(db, morning, 'F', morning)
  await saveNoteText(db, morning, 'Felt strong', now)
  await saveNoteText(db, new Date(2026, 11, 11, 21), 'Felt strong', new Date(2026, 11, 11, 22))
  const notes = await db.diary.toArray()
  expect(notes).toHaveLength(1)
  expect(notes[0].text).toBe('Felt strong')
  expect(notes[0].date).toEqual(new Date(2026, 11, 11))
  expect(notes[0].updatedAt).toEqual(now)
  await saveNoteText(db, now, '  ', now)
  expect(await db.diary.count()).toBe(0)
  await saveNoteText(db, now, '   ', now)
  expect(await db.diary.count()).toBe(0)
})

test('a photo keeps an otherwise empty note, and removing it removes the note', async () => {
  const bytes = new Uint8Array([1, 2, 3])
  await setNotePhoto(db, now, bytes, '', now)
  const [note] = await db.diary.toArray()
  expect(note.text).toBe('')
  expect((await db.photos.get(note.id))?.bytes).toEqual(bytes)
  await saveNoteText(db, now, '', now)
  expect(await db.diary.count()).toBe(1)
  await setNotePhoto(db, now, new Uint8Array([9]), '', now)
  expect(await db.photos.count()).toBe(1)
  await setNotePhoto(db, now, undefined, '', now)
  expect(await db.diary.count()).toBe(0)
  expect(await db.photos.count()).toBe(0)
})

test('removing the photo keeps a note that has text', async () => {
  await saveNoteText(db, now, 'Legs day', now)
  await setNotePhoto(db, now, new Uint8Array([1]), 'ignored', now)
  await setNotePhoto(db, now, undefined, '', now)
  const notes = await db.diary.toArray()
  expect(notes.map((n) => n.text)).toEqual(['Legs day'])
  expect(await db.photos.count()).toBe(0)
})
