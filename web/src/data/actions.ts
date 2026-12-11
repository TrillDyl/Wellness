/** Everyday writes: saving a workout, ticking checklist items. */
import { startOfDay } from '../domain/dates'
import { isBlankNote } from '../domain/diary'
import { makeDiaryEntry, makeDose, makeTaskCompletion, makeWellnessEntry, type WorkoutSession } from '../domain/models'
import type { WellnessDB } from './db'

/** IDs of the checklist items ticked on `date`. */
export async function completedTaskIds(db: WellnessDB, date = new Date()): Promise<Set<string>> {
  const rows = await db.tasks.where('date').equals(startOfDay(date)).toArray()
  return new Set(rows.map((r) => r.taskId))
}

/** Ticks or unticks one checklist item for the day. */
export async function toggleTask(db: WellnessDB, taskId: string, date = new Date()): Promise<boolean> {
  const day = startOfDay(date)
  return db.transaction('rw', db.tasks, async () => {
    const existing = await db.tasks.where('[date+taskId]').equals([day, taskId]).first()
    if (existing) {
      await db.tasks.delete(existing.id)
      return false
    }
    await db.tasks.add(makeTaskCompletion(day, taskId))
    return true
  })
}

/** Saves a finished session and ticks today's "workout" item if it isn't already. */
export async function saveWorkout(db: WellnessDB, session: WorkoutSession, now = new Date()): Promise<void> {
  const day = startOfDay(now)
  await db.transaction('rw', db.sessions, db.tasks, async () => {
    await db.sessions.add(session)
    const ticked = await db.tasks.where('[date+taskId]').equals([day, 'workout']).count()
    if (ticked === 0) await db.tasks.add(makeTaskCompletion(day, 'workout'))
  })
}

/** Logs a dose for `date`'s day unless one is already there. Returns whether it added one. */
export async function logDose(db: WellnessDB, date = new Date(), now = new Date()): Promise<boolean> {
  const day = startOfDay(date)
  return db.transaction('rw', db.doses, async () => {
    if ((await db.doses.where('date').equals(day).count()) > 0) return false
    await db.doses.add(makeDose(day, now))
    return true
  })
}

export async function deleteDose(db: WellnessDB, id: string): Promise<void> {
  await db.doses.delete(id)
}

/** Saves an edited session over the stored one. */
export async function updateSession(db: WellnessDB, session: WorkoutSession): Promise<void> {
  await db.sessions.put(session)
}

export async function deleteSession(db: WellnessDB, id: string): Promise<void> {
  await db.sessions.delete(id)
}

/** Logs or updates today's weight and ticks today's "checkin" item if it isn't already. */
export async function saveWeighIn(db: WellnessDB, weight: number, now = new Date()): Promise<void> {
  const day = startOfDay(now)
  await db.transaction('rw', db.wellness, db.tasks, async () => {
    const existing = await db.wellness.where('date').equals(day).first()
    if (existing) await db.wellness.update(existing.id, { bodyweight: weight })
    else await db.wellness.add(makeWellnessEntry(day, weight))
    const ticked = await db.tasks.where('[date+taskId]').equals([day, 'checkin']).count()
    if (ticked === 0) await db.tasks.add(makeTaskCompletion(day, 'checkin'))
  })
}

/**
 * Saves the day's note text as it's typed. Keeps one entry per day; an entry left with no text
 * and no photo is removed.
 */
export async function saveNoteText(db: WellnessDB, date: Date, text: string, now = new Date()): Promise<void> {
  const day = startOfDay(date)
  await db.transaction('rw', db.diary, db.photos, async () => {
    const note = await db.diary.where('date').equals(day).first()
    if (note) {
      if (note.text === text) return
      const hasPhoto = (await db.photos.where('id').equals(note.id).count()) > 0
      if (isBlankNote(text, hasPhoto)) await db.diary.delete(note.id)
      else await db.diary.update(note.id, { text, updatedAt: now })
    } else if (!isBlankNote(text, false)) {
      await db.diary.add(makeDiaryEntry(day, text, undefined, now))
    }
  })
}

/** Adds, replaces or (with no bytes) removes the day's photo. `text` is used if the entry is new. */
export async function setNotePhoto(db: WellnessDB, date: Date, photo: Uint8Array | undefined, text = '', now = new Date()): Promise<void> {
  const day = startOfDay(date)
  await db.transaction('rw', db.diary, db.photos, async () => {
    const note = await db.diary.where('date').equals(day).first()
    if (note) {
      if (photo) {
        await db.photos.put({ id: note.id, bytes: photo })
        await db.diary.update(note.id, { updatedAt: now })
      } else {
        await db.photos.delete(note.id)
        if (isBlankNote(note.text, false)) await db.diary.delete(note.id)
        else await db.diary.update(note.id, { updatedAt: now })
      }
    } else if (photo) {
      const { photo: bytes, ...entry } = makeDiaryEntry(day, text, photo, now)
      await db.diary.add(entry)
      await db.photos.add({ id: entry.id, bytes: bytes! })
    }
  })
}
