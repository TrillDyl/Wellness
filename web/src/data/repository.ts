/** Whole-store operations: load everything, import, export, reset, and backup bookkeeping. */
import {
  backupFileName,
  encodeExport,
  importSummary,
  parseExport,
  planImport,
  snapshot,
  type ImportResult,
} from '../domain/exportData'
import type { AppData, DiaryEntry } from '../domain/models'
import { loadOverrides, saveOverrides, type KeyValueStore } from '../domain/program'
import type { WellnessDB } from './db'

/** Everything in the store. Pass `withPhotos: false` when only IDs and dates are needed. */
export async function loadAll(db: WellnessDB, { withPhotos = true } = {}): Promise<AppData> {
  return db.transaction('r', [db.sessions, db.wellness, db.tasks, db.diary, db.photos, db.doses], async () => {
    const [sessions, wellness, tasks, notes, doses] = await Promise.all([
      db.sessions.toArray(),
      db.wellness.toArray(),
      db.tasks.toArray(),
      db.diary.toArray(),
      db.doses.toArray(),
    ])
    let diary: DiaryEntry[] = notes
    if (withPhotos) {
      const photos = new Map((await db.photos.toArray()).map((p) => [p.id, p.bytes]))
      diary = notes.map((n) => (photos.has(n.id) ? { ...n, photo: photos.get(n.id) } : n))
    }
    return { sessions, wellness, tasks, diary, doses }
  })
}

export interface StoreCounts {
  sessions: number
  weighIns: number
  notes: number
  doses: number
}

export async function counts(db: WellnessDB): Promise<StoreCounts> {
  const [sessions, weighIns, notes, doses] = await Promise.all([
    db.sessions.count(),
    db.wellness.count(),
    db.diary.count(),
    db.doses.count(),
  ])
  return { sessions, weighIns, notes, doses }
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export function describeCounts(c: StoreCounts, separator: string): string {
  return [plural(c.sessions, 'workout'), plural(c.weighIns, 'weigh-in'), plural(c.notes, 'note'), plural(c.doses, 'dose')].join(separator)
}

export function isEmpty(c: StoreCounts): boolean {
  return c.sessions + c.weighIns + c.notes + c.doses === 0
}

/**
 * Adds records from an export file, skipping anything already here, so importing the same
 * file twice changes nothing. All-or-nothing: a failure part way leaves the store untouched.
 */
export async function importFile(db: WellnessDB, text: string, store?: KeyValueStore): Promise<ImportResult & { summary: string }> {
  const imported = parseExport(text)
  const plan = await db.transaction('rw', [db.sessions, db.wellness, db.tasks, db.diary, db.photos, db.doses], async () => {
    const existing = await loadAll(db, { withPhotos: false })
    const plan = planImport(existing, imported, loadOverrides(store))
    const { sessions, wellness, tasks, diary, doses } = plan.additions
    await db.sessions.bulkAdd(sessions)
    await db.wellness.bulkAdd(wellness)
    await db.tasks.bulkAdd(tasks)
    await db.diary.bulkAdd(diary.map(({ photo: _photo, ...note }) => note))
    await db.photos.bulkAdd(diary.filter((n) => n.photo).map((n) => ({ id: n.id, bytes: n.photo! })))
    await db.doses.bulkAdd(doses)
    return plan
  })
  if (plan.overrides) saveOverrides(plan.overrides, store)
  return { ...plan.result, summary: importSummary(plan.result) }
}

export interface ExportedFile {
  name: string
  text: string
}

export async function exportFile(db: WellnessDB, store?: KeyValueStore, now = new Date()): Promise<ExportedFile> {
  const data = await loadAll(db)
  return { name: backupFileName(now), text: encodeExport(snapshot(data, loadOverrides(store), now)) }
}

/** Deletes every workout, weigh-in, checklist tick, note, photo and dose. Program edits stay. */
export async function resetAll(db: WellnessDB): Promise<void> {
  await db.transaction('rw', [db.sessions, db.wellness, db.tasks, db.diary, db.photos, db.doses], async () => {
    await Promise.all([db.sessions.clear(), db.wellness.clear(), db.tasks.clear(), db.diary.clear(), db.photos.clear(), db.doses.clear()])
  })
}

// MARK: Backups

/**
 * The web app can't write files silently the way the iOS app writes to Files, so backups
 * are a download you make; this remembers when, so Home can nudge you after a week.
 */
export const LAST_BACKUP_KEY = 'lastBackupAt'
export const BACKUP_NUDGE_DAYS = 7

export function lastBackup(store: KeyValueStore = localStorage): Date | undefined {
  const raw = store.getItem(LAST_BACKUP_KEY)
  return raw ? new Date(raw) : undefined
}

export function markBackedUp(store: KeyValueStore = localStorage, now = new Date()): void {
  store.setItem(LAST_BACKUP_KEY, now.toISOString())
}

export function backupIsDue(last: Date | undefined, now = new Date()): boolean {
  return !last || now.getTime() - last.getTime() > BACKUP_NUDGE_DAYS * 86_400_000
}

/**
 * Asks the browser not to clear this site's storage under pressure. Safari grants it to
 * apps added to the Home Screen; elsewhere it may be refused, which is why backups matter.
 */
export async function requestPersistence(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false
  } catch {
    return false
  }
}
