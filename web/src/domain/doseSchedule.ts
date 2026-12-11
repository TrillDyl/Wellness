/**
 * Weekly Dupixent countdown. The next dose is always counted from the day the last one was
 * marked, so a late dose pushes the whole schedule back rather than leaving you "behind".
 */
import { addDays, daysBetween, startOfDay } from './dates'

export const DOSE_NAME = 'Dupixent'
export const DOSE_INTERVAL_DAYS = 7

export type DoseStatus =
  | { kind: 'notStarted' }
  | { kind: 'dueIn'; days: number }
  | { kind: 'dueToday' }
  | { kind: 'overdue'; days: number }

export function nextDue(lastDose: Date): Date {
  return addDays(startOfDay(lastDose), DOSE_INTERVAL_DAYS)
}

export function doseStatus(lastDose: Date | undefined, today = new Date()): DoseStatus {
  if (!lastDose) return { kind: 'notStarted' }
  const days = daysBetween(today, nextDue(lastDose))
  if (days > 0) return { kind: 'dueIn', days }
  if (days === 0) return { kind: 'dueToday' }
  return { kind: 'overdue', days: -days }
}
