/** Diary helpers: the pieces of DiaryView and DaySheet that don't touch the screen or the store. */
import { isSameDay, startOfDay } from './dates'
import type { DiaryEntry, WellnessEntry, WorkoutSession } from './models'

export interface DiaryMonth<T> {
  month: Date
  entries: T[]
}

/** Entries before today, grouped by month, newest month and newest day first. */
export function earlierByMonth<T extends { date: Date }>(entries: T[], now = new Date()): DiaryMonth<T>[] {
  const today = startOfDay(now).getTime()
  const groups = new Map<number, DiaryMonth<T>>()
  const earlier = entries.filter((e) => e.date.getTime() < today).sort((a, b) => b.date.getTime() - a.date.getTime())
  for (const entry of earlier) {
    const month = new Date(entry.date.getFullYear(), entry.date.getMonth(), 1)
    const key = month.getTime()
    if (!groups.has(key)) groups.set(key, { month, entries: [] })
    groups.get(key)!.entries.push(entry)
  }
  return [...groups.values()].sort((a, b) => b.month.getTime() - a.month.getTime())
}

/** Bodyweight by start-of-day time. The first weigh-in stored for a day wins. */
export function weightByDay(wellness: WellnessEntry[]): Map<number, number> {
  const map = new Map<number, number>()
  for (const w of wellness) {
    if (w.bodyweight <= 0) continue
    const key = startOfDay(w.date).getTime()
    if (!map.has(key)) map.set(key, w.bodyweight)
  }
  return map
}

/** What a list row shows: the text, or "Photo" for a photo-only entry. */
export function notePreview(entry: Pick<DiaryEntry, 'text'>): string {
  return entry.text.trim() === '' ? 'Photo' : entry.text
}

/** An entry with no words and no photo is removed rather than kept empty. */
export function isBlankNote(text: string, hasPhoto: boolean): boolean {
  return text.trim() === '' && !hasPhoto
}

/** What the day sheet shows beside the note. */
export function dayLinks(day: Date, wellness: WellnessEntry[], sessions: WorkoutSession[]) {
  const weighIn = wellness.find((w) => w.bodyweight > 0 && isSameDay(w.date, day))
  const workouts = sessions.filter((s) => isSameDay(s.date, day)).sort((a, b) => a.date.getTime() - b.date.getTime())
  return { weight: weighIn?.bodyweight, workouts }
}

/** Whether `day` can be opened from the week strip: today or earlier. */
export function canOpenDay(day: Date, now = new Date()): boolean {
  return startOfDay(day).getTime() <= startOfDay(now).getTime()
}
