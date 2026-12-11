/**
 * On-device storage (IndexedDB through Dexie), the web counterpart of the SwiftData store.
 * Diary photos live in their own table, like SwiftData's external storage, so reading the
 * diary list never loads image bytes.
 */
import Dexie, { type EntityTable } from 'dexie'
import type { DailyTaskCompletion, DiaryEntry, ID, MedicationDose, WellnessEntry, WorkoutSession } from '../domain/models'

export type StoredDiaryEntry = Omit<DiaryEntry, 'photo'>

export interface StoredPhoto {
  /** Same as the diary entry's ID. */
  id: ID
  bytes: Uint8Array
}

export class WellnessDB extends Dexie {
  sessions!: EntityTable<WorkoutSession, 'id'>
  wellness!: EntityTable<WellnessEntry, 'id'>
  tasks!: EntityTable<DailyTaskCompletion, 'id'>
  diary!: EntityTable<StoredDiaryEntry, 'id'>
  photos!: EntityTable<StoredPhoto, 'id'>
  doses!: EntityTable<MedicationDose, 'id'>

  constructor(name = 'wellness') {
    super(name)
    this.version(1).stores({
      sessions: 'id, date',
      wellness: 'id, date',
      tasks: 'id, date, [date+taskId]',
      diary: 'id, date',
      photos: 'id',
      doses: 'id, date',
    })
  }
}

let shared: WellnessDB | undefined

/** The app's database, opened on first use. */
export function db(): WellnessDB {
  shared ??= new WellnessDB()
  return shared
}
