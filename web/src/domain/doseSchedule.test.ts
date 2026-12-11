// Port of WellnessTests/DoseScheduleTests.swift
import { describe, expect, test } from 'vitest'
import { addDays, startOfDay } from './dates'
import { doseStatus, nextDue } from './doseSchedule'
import { emptyAppData, makeDose } from './models'
import { applyPlan, encodeExport, parseExport, planImport, snapshot } from './exportData'

const monday = new Date(2026, 9, 26, 20) // Mon 26 Oct 2026, 8 pm local
const day = (offset: number, from: Date) => addDays(from, offset)

describe('DoseSchedule', () => {
  test('nothing to count from before the first dose', () => {
    expect(doseStatus(undefined, monday)).toEqual({ kind: 'notStarted' })
  })

  test('counts down seven days from the dose', () => {
    expect(doseStatus(monday, monday)).toEqual({ kind: 'dueIn', days: 7 })
    expect(doseStatus(monday, day(4, monday))).toEqual({ kind: 'dueIn', days: 3 })
    // Time of day doesn't matter, only the calendar day.
    const earlyNextMorning = startOfDay(day(1, monday))
    expect(doseStatus(monday, earlyNextMorning)).toEqual({ kind: 'dueIn', days: 6 })
  })

  test('due on the seventh day, then overdue', () => {
    expect(doseStatus(monday, day(7, monday))).toEqual({ kind: 'dueToday' })
    expect(doseStatus(monday, day(8, monday))).toEqual({ kind: 'overdue', days: 1 })
    expect(doseStatus(monday, day(10, monday))).toEqual({ kind: 'overdue', days: 3 })
  })

  test('a late dose restarts the countdown from the day it was marked', () => {
    const lateDose = day(9, monday)
    expect(nextDue(lateDose)).toEqual(startOfDay(day(16, monday)))
    expect(doseStatus(lateDose, lateDose)).toEqual({ kind: 'dueIn', days: 7 })
  })

  test('doses survive export and import once per day', () => {
    const source = emptyAppData()
    source.doses.push(makeDose(monday), makeDose(day(7, monday)))
    const file = encodeExport(snapshot(source, {}))

    const target = emptyAppData()
    target.doses.push(makeDose(monday))
    const plan = planImport(target, parseExport(file), {})

    expect(plan.result.newDoses).toBe(1)
    expect(applyPlan(target, plan).doses).toHaveLength(2)
  })
})
