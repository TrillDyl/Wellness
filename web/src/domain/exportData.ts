/**
 * Port of DataExportManager. The JSON format is the iOS app's version-4 export, so a file
 * exported from the native app imports here unchanged, and the reverse.
 *
 * Wire format: dates are ISO-8601 in UTC without fractional seconds, photos are base64,
 * and absent optionals are left out (as Swift's JSONEncoder does).
 */
import { fromISO, startOfDay, toISO } from './dates'
import { DOSE_NAME } from './doseSchedule'
import {
  sortedSets,
  type AppData,
  type DailyTaskCompletion,
  type DiaryEntry,
  type MedicationDose,
  type WellnessEntry,
  type WorkoutSession,
} from './models'
import type { Overrides } from './program'

export const EXPORT_VERSION = 4

// MARK: Wire types

export interface ExportSetLog { id: string; setNumber: number; weight: number; reps: number }
export interface ExportExerciseLog { id: string; exerciseId: string; order: number; sets: ExportSetLog[] }
export interface ExportWorkoutSession { id: string; date: string; dayType: string; completedAt?: string; exercises: ExportExerciseLog[] }
export interface ExportWellnessEntry { id: string; date: string; sleep: number; bodyweight: number; water: number; energy: number; mood: number }
export interface ExportDailyTask { id: string; date: string; taskId: string }
export interface ExportDiaryEntry { id: string; date: string; text: string; updatedAt: string; photo?: string }
export interface ExportMedicationDose { id: string; date: string; loggedAt: string }

export interface ExportFile {
  version: number
  exportDate: string
  workoutSessions: ExportWorkoutSession[]
  wellnessEntries: ExportWellnessEntry[]
  dailyTaskCompletions: ExportDailyTask[]
  /** Added in version 2. */
  programOverrides?: Overrides
  /** Added in version 3. */
  diaryEntries?: ExportDiaryEntry[]
  /** Added in version 4. */
  medicationDoses?: ExportMedicationDose[]
}

// MARK: Base64 (Swift encodes `Data` as base64)

export function toBase64(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  }
  return btoa(binary)
}

export function fromBase64(value: string): Uint8Array {
  const binary = atob(value)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

// MARK: Export

const byDate = <T extends { date: Date }>(items: T[]) => [...items].sort((a, b) => a.date.getTime() - b.date.getTime())

export function snapshot(data: AppData, overrides: Overrides, now = new Date()): ExportFile {
  return {
    version: EXPORT_VERSION,
    exportDate: toISO(now),
    workoutSessions: byDate(data.sessions).map((session) => ({
      id: session.id,
      date: toISO(session.date),
      dayType: session.dayType,
      ...(session.completedAt && { completedAt: toISO(session.completedAt) }),
      exercises: [...session.exercises]
        .sort((a, b) => a.order - b.order)
        .map((log) => ({
          id: log.id,
          exerciseId: log.exerciseId,
          order: log.order,
          sets: sortedSets(log).map(({ id, setNumber, weight, reps }) => ({ id, setNumber, weight, reps })),
        })),
    })),
    wellnessEntries: byDate(data.wellness).map((e) => ({
      id: e.id,
      date: toISO(e.date),
      sleep: e.sleep,
      bodyweight: e.bodyweight,
      water: e.water,
      energy: e.energy,
      mood: e.mood,
    })),
    dailyTaskCompletions: byDate(data.tasks).map((t) => ({ id: t.id, date: toISO(t.date), taskId: t.taskId })),
    programOverrides: overrides,
    diaryEntries: byDate(data.diary).map((n) => ({
      id: n.id,
      date: toISO(n.date),
      text: n.text,
      updatedAt: toISO(n.updatedAt),
      ...(n.photo && { photo: toBase64(n.photo) }),
    })),
    medicationDoses: byDate(data.doses).map((d) => ({ id: d.id, date: toISO(d.date), loggedAt: toISO(d.loggedAt) })),
  }
}

/** Pretty-printed with sorted keys, like the native export. */
export function encodeExport(file: ExportFile): string {
  return JSON.stringify(sortKeys(file), null, 2)
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys)
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, sortKeys((value as Record<string, unknown>)[key])]),
    )
  }
  return value
}

export function backupFileName(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `ppl-backup-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`
}

// MARK: Import

export interface ImportedData extends AppData {
  programOverrides?: Overrides
}

/** Parses an export file into app records, keeping every ID and timestamp. */
export function parseExport(text: string): ImportedData {
  const file = JSON.parse(text) as ExportFile
  if (!file || !Array.isArray(file.workoutSessions) || !Array.isArray(file.wellnessEntries)) {
    throw new Error("This doesn't look like a Wellness export.")
  }
  return {
    sessions: file.workoutSessions.map((s) => ({
      id: s.id,
      date: fromISO(s.date),
      dayType: s.dayType,
      completedAt: s.completedAt ? fromISO(s.completedAt) : undefined,
      exercises: s.exercises.map((log) => ({ ...log, sets: log.sets.map((set) => ({ ...set })) })),
    })),
    wellness: file.wellnessEntries.map((e) => ({ ...e, date: fromISO(e.date) })),
    tasks: (file.dailyTaskCompletions ?? []).map((t) => ({ ...t, date: fromISO(t.date) })),
    diary: (file.diaryEntries ?? []).map((n) => ({
      id: n.id,
      date: fromISO(n.date),
      text: n.text,
      updatedAt: fromISO(n.updatedAt),
      photo: n.photo ? fromBase64(n.photo) : undefined,
    })),
    doses: (file.medicationDoses ?? []).map((d) => ({ id: d.id, date: fromISO(d.date), loggedAt: fromISO(d.loggedAt) })),
    programOverrides: file.programOverrides,
  }
}

export interface ImportResult {
  newSessions: number
  skippedSessions: number
  newWeighIns: number
  skippedWeighIns: number
  newNotes: number
  newDoses: number
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export function importSummary(r: ImportResult): string {
  const parts = [`Imported ${plural(r.newSessions, 'workout')} and ${plural(r.newWeighIns, 'weigh-in')}.`]
  if (r.newNotes > 0) parts.push(`Added ${plural(r.newNotes, 'diary note')}.`)
  if (r.newDoses > 0) parts.push(`Added ${r.newDoses} ${DOSE_NAME} dose${r.newDoses === 1 ? '' : 's'}.`)
  const skipped = r.skippedSessions + r.skippedWeighIns
  if (skipped > 0) parts.push(`Skipped ${skipped} already in the app.`)
  return parts.join(' ')
}

export interface MergePlan {
  /** Records to add; nothing already stored is changed. */
  additions: AppData
  /** Program edits to save, or undefined to leave them alone. */
  overrides?: Overrides
  result: ImportResult
}

/**
 * Works out what an import adds, skipping anything already in the app (matched by ID,
 * or by day for weigh-ins, notes and doses), so importing the same file twice changes nothing.
 */
export function planImport(existing: AppData, imported: ImportedData, localOverrides: Overrides): MergePlan {
  const result: ImportResult = { newSessions: 0, skippedSessions: 0, newWeighIns: 0, skippedWeighIns: 0, newNotes: 0, newDoses: 0 }
  const additions: AppData = { sessions: [], wellness: [], tasks: [], diary: [], doses: [] }
  const dayKey = (date: Date) => startOfDay(date).getTime()

  const sessionIDs = new Set(existing.sessions.map((s) => s.id))
  for (const session of imported.sessions) {
    if (sessionIDs.has(session.id)) {
      result.skippedSessions += 1
      continue
    }
    const added: WorkoutSession = { ...session, date: startOfDay(session.date) }
    additions.sessions.push(added)
    sessionIDs.add(added.id)
    result.newSessions += 1
  }

  const wellnessIDs = new Set(existing.wellness.map((e) => e.id))
  const wellnessDays = new Set(existing.wellness.map((e) => dayKey(e.date)))
  for (const entry of imported.wellness) {
    const day = dayKey(entry.date)
    if (wellnessIDs.has(entry.id) || wellnessDays.has(day)) {
      result.skippedWeighIns += 1
      continue
    }
    const added: WellnessEntry = { ...entry, date: new Date(day) }
    additions.wellness.push(added)
    wellnessIDs.add(added.id)
    wellnessDays.add(day)
    result.newWeighIns += 1
  }

  const taskKeys = new Set(existing.tasks.map((t) => `${dayKey(t.date)}|${t.taskId}`))
  for (const task of imported.tasks) {
    const key = `${dayKey(task.date)}|${task.taskId}`
    if (taskKeys.has(key)) continue
    taskKeys.add(key)
    const added: DailyTaskCompletion = { ...task, date: startOfDay(task.date) }
    additions.tasks.push(added)
  }

  // One note per day: a day that already has a note here keeps it.
  const diaryIDs = new Set(existing.diary.map((n) => n.id))
  const diaryDays = new Set(existing.diary.map((n) => dayKey(n.date)))
  for (const note of imported.diary) {
    const day = dayKey(note.date)
    if (diaryIDs.has(note.id) || diaryDays.has(day)) continue
    const added: DiaryEntry = { ...note, date: new Date(day) }
    additions.diary.push(added)
    diaryIDs.add(added.id)
    diaryDays.add(day)
    result.newNotes += 1
  }

  // One dose per day, same as logging in the app.
  const doseIDs = new Set(existing.doses.map((d) => d.id))
  const doseDays = new Set(existing.doses.map((d) => dayKey(d.date)))
  for (const dose of imported.doses) {
    const day = dayKey(dose.date)
    if (doseIDs.has(dose.id) || doseDays.has(day)) continue
    const added: MedicationDose = { ...dose, date: new Date(day) }
    additions.doses.push(added)
    doseIDs.add(added.id)
    doseDays.add(day)
    result.newDoses += 1
  }

  // Program edits on this device win; the import only fills in exercises you haven't edited.
  const incoming = imported.programOverrides
  const overrides = incoming && Object.keys(incoming).length > 0 ? { ...incoming, ...localOverrides } : undefined

  return { additions, overrides, result }
}

/** Applies a plan to an in-memory copy. The database layer does the same against IndexedDB. */
export function applyPlan(existing: AppData, plan: MergePlan): AppData {
  return {
    sessions: [...existing.sessions, ...plan.additions.sessions],
    wellness: [...existing.wellness, ...plan.additions.wellness],
    tasks: [...existing.tasks, ...plan.additions.tasks],
    diary: [...existing.diary, ...plan.additions.diary],
    doses: [...existing.doses, ...plan.additions.doses],
  }
}
