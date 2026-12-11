/**
 * What the Home cards show, without the UI: ports of the computed properties in
 * TodaySessionCard, DoseCard, DoseHistorySheet, WeekAtAGlanceView and QuickStatsRow.
 */
import { addDays, daysBetween, isSameDay, startOfDay } from './dates'
import { DOSE_INTERVAL_DAYS, nextDue, type DoseStatus } from './doseSchedule'
import type { MedicationDose, WellnessEntry, WorkoutSession } from './models'
import { scheduledDayType, type DayType } from './program'
import type { WorkoutDraft } from './workoutDraft'
import { resumableDraft, setTotals } from './workout'

// MARK: Week

/** Monday-first, like the native app's week. */
export function weekStart(now = new Date()): Date {
  const today = startOfDay(now)
  return addDays(today, -((today.getDay() + 6) % 7))
}

export interface WeekDay {
  date: Date
  label: string
  dayType: DayType
  isToday: boolean
  isPast: boolean
  isDone: boolean
  hasNote: boolean
}

const LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

export function weekDays(sessions: WorkoutSession[], noteDates: Date[], now = new Date()): WeekDay[] {
  const today = startOfDay(now)
  const start = weekStart(now)
  return LABELS.map((label, i) => {
    const date = addDays(start, i)
    return {
      date,
      label,
      dayType: scheduledDayType(date.getDay()),
      isToday: isSameDay(date, today),
      isPast: date < today,
      isDone: sessions.some((s) => isSameDay(s.date, date)),
      hasNote: noteDates.some((d) => isSameDay(d, date)),
    }
  })
}

// MARK: Quick stats

export function sessionsThisWeek(sessions: WorkoutSession[], now = new Date()): number {
  const start = weekStart(now)
  return sessions.filter((s) => s.date >= start).length
}

/** The newest weigh-in, if it has a weight. Mirrors QuickStatsRow, which shows "--" otherwise. */
export function latestBodyweight(entries: WellnessEntry[]): number | undefined {
  const latest = entries.reduce<WellnessEntry | undefined>((a, e) => (!a || e.date > a.date ? e : a), undefined)
  return latest && latest.bodyweight > 0 ? latest.bodyweight : undefined
}

// MARK: Today card

export function completedToday(sessions: WorkoutSession[], dayType: DayType, now = new Date()): boolean {
  const today = startOfDay(now)
  return sessions.some((s) => s.dayType === dayType && isSameDay(s.date, today) && s.completedAt !== undefined)
}

/** The most recent session of this day type before today. */
export function lastSessionDate(sessions: WorkoutSession[], dayType: DayType, now = new Date()): Date | undefined {
  const today = startOfDay(now)
  return sessions
    .filter((s) => s.dayType === dayType && s.date < today)
    .reduce<Date | undefined>((a, s) => (!a || s.date > a ? s.date : a), undefined)
}

export function startTitle(dayType: DayType, name: string, draft: WorkoutDraft | undefined, done: boolean, now = new Date()): string {
  const resumable = resumableDraft(draft, now)
  if (resumable && resumable.dayType === dayType) {
    const totals = setTotals(resumable.exercises)
    return `Resume ${name} · ${totals.done}/${totals.total} sets`
  }
  // The finisher ticks checklist items rather than saving a session.
  if (dayType === 'recovery') return 'Start Daily Finisher'
  return done ? 'Completed — start another' : `Start ${name}`
}

// MARK: Dose

export function newestDose(doses: MedicationDose[]): Date | undefined {
  return doses.reduce<Date | undefined>((a, d) => (!a || d.date > a ? d.date : a), undefined)
}

/** Fills up over the week, so a full ring means it's time. */
export function doseProgress(status: DoseStatus): number {
  switch (status.kind) {
    case 'notStarted':
      return 0
    case 'dueIn':
      return (DOSE_INTERVAL_DAYS - status.days) / DOSE_INTERVAL_DAYS
    default:
      return 1
  }
}

export function doseHeadline(status: DoseStatus): string {
  switch (status.kind) {
    case 'notStarted':
      return 'Not started'
    case 'dueIn':
      return status.days === 1 ? 'Tomorrow' : `${status.days} days`
    case 'dueToday':
      return 'Due today'
    case 'overdue':
      return `${status.days} day${status.days === 1 ? '' : 's'} overdue`
  }
}

const shortDate = (d: Date) => d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })

export function doseDetail(status: DoseStatus, lastDose: Date | undefined): string {
  if (!lastDose) return `Mark your dose to start the ${DOSE_INTERVAL_DAYS}-day countdown.`
  const due = shortDate(nextDue(lastDose))
  const last = shortDate(lastDose)
  return status.kind === 'overdue' ? `Was due ${due} · last taken ${last}` : `Next dose ${due} · last taken ${last}`
}

export function doseTint(status: DoseStatus): string {
  switch (status.kind) {
    case 'notStarted':
      return 'var(--text-secondary)'
    case 'dueIn':
      return status.days === 1 ? 'var(--warning)' : 'var(--success)'
    case 'dueToday':
      return 'var(--warning)'
    case 'overdue':
      return 'var(--accent)'
  }
}

/** Newest first, each with the days since the dose before it. */
export function doseHistory(doses: MedicationDose[]): { dose: MedicationDose; gap?: number; late: boolean }[] {
  const sorted = [...doses].sort((a, b) => b.date.getTime() - a.date.getTime())
  return sorted.map((dose, i) => {
    const previous = sorted[i + 1]
    const gap = previous ? daysBetween(previous.date, dose.date) : undefined
    return { dose, gap, late: gap !== undefined && gap > DOSE_INTERVAL_DAYS }
  })
}
