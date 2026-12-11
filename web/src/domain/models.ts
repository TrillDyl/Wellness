/**
 * Port of the SwiftData models. A session is stored as one record with its exercises and
 * sets nested inside, which is how it is always read and written.
 */
import { startOfDay } from './dates'

export type ID = string

/** Uppercase, like Swift's `UUID().uuidString`, so IDs from both apps look the same. */
export function newID(): ID {
  return crypto.randomUUID().toUpperCase()
}

export interface SetLog {
  id: ID
  setNumber: number
  weight: number
  reps: number
}

export interface ExerciseLog {
  id: ID
  exerciseId: string
  order: number
  sets: SetLog[]
}

export interface WorkoutSession {
  id: ID
  /** Start of day. */
  date: Date
  dayType: string
  completedAt?: Date
  exercises: ExerciseLog[]
}

export interface WellnessEntry {
  id: ID
  /** Start of day. */
  date: Date
  bodyweight: number
  // No longer tracked; kept so older exports round-trip unchanged.
  sleep: number
  water: number
  energy: number
  mood: number
}

export interface DailyTaskCompletion {
  id: ID
  /** Start of day. */
  date: Date
  taskId: string
}

/** One note per day. Weight and workout are looked up by date, not stored here. */
export interface DiaryEntry {
  id: ID
  /** Start of day. */
  date: Date
  text: string
  updatedAt: Date
  /** JPEG bytes, downscaled when picked. */
  photo?: Uint8Array
}

/** One Dupixent injection, stored by day. */
export interface MedicationDose {
  id: ID
  /** Start of day. */
  date: Date
  loggedAt: Date
}

/** Everything the app stores, as one value: what export reads and import merges into. */
export interface AppData {
  sessions: WorkoutSession[]
  wellness: WellnessEntry[]
  tasks: DailyTaskCompletion[]
  diary: DiaryEntry[]
  doses: MedicationDose[]
}

export function emptyAppData(): AppData {
  return { sessions: [], wellness: [], tasks: [], diary: [], doses: [] }
}

// MARK: Constructors (same defaults as the Swift initializers)

export function makeSession(date: Date, dayType: string): WorkoutSession {
  return { id: newID(), date: startOfDay(date), dayType, exercises: [] }
}

export function makeExerciseLog(exerciseId: string, order: number): ExerciseLog {
  return { id: newID(), exerciseId, order, sets: [] }
}

export function makeSet(setNumber: number, weight: number, reps: number): SetLog {
  return { id: newID(), setNumber, weight, reps }
}

export function makeWellnessEntry(date: Date, bodyweight: number): WellnessEntry {
  return { id: newID(), date: startOfDay(date), bodyweight, sleep: 0, water: 0, energy: 0, mood: 0 }
}

export function makeTaskCompletion(date: Date, taskId: string): DailyTaskCompletion {
  return { id: newID(), date: startOfDay(date), taskId }
}

export function makeDiaryEntry(date: Date, text: string, photo?: Uint8Array, now = new Date()): DiaryEntry {
  return { id: newID(), date: startOfDay(date), text, updatedAt: now, photo }
}

export function makeDose(date: Date, now = new Date()): MedicationDose {
  return { id: newID(), date: startOfDay(date), loggedAt: now }
}

// MARK: Derived values

/** `date` is start-of-day, so same-day sessions tie; finish time breaks the tie. */
export function sortDate(session: WorkoutSession): Date {
  return session.completedAt ?? session.date
}

export function sortedSets(log: ExerciseLog): SetLog[] {
  return [...log.sets].sort((a, b) => a.setNumber - b.setNumber)
}
