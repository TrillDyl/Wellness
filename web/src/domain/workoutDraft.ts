/**
 * Snapshot of an in-progress workout, saved on every change so it survives the page being
 * closed. Kept out of the database so unfinished sessions never reach History, PRs or the
 * overload engine.
 */
import type { DayType, KeyValueStore } from './program'

export const DRAFT_KEY = 'workoutDraft'
const STALE_AFTER_MS = 12 * 60 * 60 * 1000

export interface ExerciseState {
  exerciseId: string
  weights: number[]
  reps: number[]
  done: boolean[]
}

export interface WorkoutDraft {
  dayType: DayType
  startedAt: Date
  exercises: ExerciseState[]
  restEndDate?: Date
  restTotal: number
}

export function hasProgress(draft: WorkoutDraft): boolean {
  return draft.exercises.some((e) => e.done.includes(true))
}

/** Drafts older than 12 hours are treated as abandoned. */
export function isStale(draft: WorkoutDraft, now = new Date()): boolean {
  return now.getTime() - draft.startedAt.getTime() > STALE_AFTER_MS
}

export function encodeDraft(draft: WorkoutDraft): string {
  return JSON.stringify(draft)
}

export function decodeDraft(raw: string | null | undefined): WorkoutDraft | undefined {
  if (!raw) return undefined
  try {
    const value = JSON.parse(raw)
    return {
      ...value,
      startedAt: new Date(value.startedAt),
      restEndDate: value.restEndDate ? new Date(value.restEndDate) : undefined,
    }
  } catch {
    return undefined
  }
}

export function loadDraft(store: KeyValueStore = localStorage): WorkoutDraft | undefined {
  return decodeDraft(store.getItem(DRAFT_KEY))
}

export function saveDraft(draft: WorkoutDraft | undefined, store: KeyValueStore = localStorage): void {
  if (draft) store.setItem(DRAFT_KEY, encodeDraft(draft))
  else store.removeItem(DRAFT_KEY)
}
