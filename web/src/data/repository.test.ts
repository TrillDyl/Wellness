import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { startOfDay, toISO } from '../domain/dates'
import type { ExportFile } from '../domain/exportData'
import { loadOverrides, type KeyValueStore } from '../domain/program'
import { WellnessDB } from './db'
import { backupIsDue, counts, exportFile, importFile, loadAll, resetAll } from './repository'

function memoryStore(): KeyValueStore {
  const map = new Map<string, string>()
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, v), removeItem: (k) => void map.delete(k) }
}

const day = startOfDay(new Date(2026, 9, 26))

const file: ExportFile = {
  version: 4,
  exportDate: toISO(day),
  workoutSessions: [
    {
      id: 'S1', date: toISO(day), dayType: 'push', completedAt: toISO(new Date(day.getTime() + 3_600_000)),
      exercises: [{ id: 'E1', exerciseId: 'flat-bench', order: 0, sets: [{ id: 'X1', setNumber: 1, weight: 185, reps: 5 }] }],
    },
  ],
  wellnessEntries: [{ id: 'W1', date: toISO(day), sleep: 0, bodyweight: 158.6, water: 0, energy: 0, mood: 0 }],
  dailyTaskCompletions: [{ id: 'T1', date: toISO(day), taskId: 'walk' }],
  programOverrides: { calf: { repMax: 12 } },
  diaryEntries: [{ id: 'D1', date: toISO(day), text: 'Bench felt good', updatedAt: toISO(day), photo: 'AQID' }],
  medicationDoses: [{ id: 'M1', date: toISO(day), loggedAt: toISO(day) }],
}
const text = JSON.stringify(file)

let db: WellnessDB
let store: KeyValueStore

beforeEach(async () => {
  db = new WellnessDB(`test-${crypto.randomUUID()}`)
  await db.open()
  store = memoryStore()
})

afterEach(async () => {
  await db.delete()
})

describe('repository', () => {
  test('imports an iOS export into the database', async () => {
    const result = await importFile(db, text, store)
    expect(result.summary).toBe('Imported 1 workout and 1 weigh-in. Added 1 diary note. Added 1 Dupixent dose.')
    expect(await counts(db)).toEqual({ sessions: 1, weighIns: 1, notes: 1, doses: 1 })
    expect(loadOverrides(store)).toEqual({ calf: { repMax: 12 } })

    const data = await loadAll(db)
    expect(data.sessions[0].exercises[0].sets[0]).toEqual({ id: 'X1', setNumber: 1, weight: 185, reps: 5 })
    expect(data.sessions[0].date).toBeInstanceOf(Date)
    expect(data.diary[0].photo).toEqual(new Uint8Array([1, 2, 3]))
  })

  test('photos are kept out of the diary table', async () => {
    await importFile(db, text, store)
    expect(await db.diary.get('D1')).not.toHaveProperty('photo')
    expect((await db.photos.get('D1'))?.bytes).toEqual(new Uint8Array([1, 2, 3]))
    expect((await loadAll(db, { withPhotos: false })).diary[0].photo).toBeUndefined()
  })

  test('importing twice adds nothing the second time', async () => {
    await importFile(db, text, store)
    const second = await importFile(db, text, store)
    expect(second.newSessions).toBe(0)
    expect(second.skippedSessions).toBe(1)
    expect(await counts(db)).toEqual({ sessions: 1, weighIns: 1, notes: 1, doses: 1 })
    expect(await db.tasks.count()).toBe(1)
  })

  test('a broken file changes nothing', async () => {
    await expect(importFile(db, '{"nope": true}', store)).rejects.toThrow()
    const bad = JSON.stringify({ ...file, wellnessEntries: [{ ...file.wellnessEntries[0], date: 'not a date' }] })
    await expect(importFile(db, bad, store)).rejects.toThrow()
    expect(await counts(db)).toEqual({ sessions: 0, weighIns: 0, notes: 0, doses: 0 })
  })

  test('export then import into a fresh database restores everything', async () => {
    await importFile(db, text, store)
    const exported = await exportFile(db, store, new Date(2026, 9, 27, 9))
    expect(exported.name).toBe('ppl-backup-2026-10-27.json')

    const fresh = new WellnessDB(`test-${crypto.randomUUID()}`)
    await importFile(fresh, exported.text, memoryStore())
    const before = await loadAll(db)
    const after = await loadAll(fresh)
    expect(after).toEqual(before)
    await fresh.delete()
  })

  test('reset clears every table but keeps program edits', async () => {
    await importFile(db, text, store)
    await resetAll(db)
    expect(await counts(db)).toEqual({ sessions: 0, weighIns: 0, notes: 0, doses: 0 })
    expect(await db.photos.count()).toBe(0)
    expect(await db.tasks.count()).toBe(0)
    expect(loadOverrides(store)).toEqual({ calf: { repMax: 12 } })
  })

  test('backup nudge after a week', () => {
    const now = new Date(2026, 9, 27)
    expect(backupIsDue(undefined, now)).toBe(true)
    expect(backupIsDue(new Date(2026, 9, 21), now)).toBe(false)
    expect(backupIsDue(new Date(2026, 9, 19), now)).toBe(true)
  })
})
