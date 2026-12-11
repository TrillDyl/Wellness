// Port of WellnessTests/DataImportTests.swift, plus checks against the native file format.
import { describe, expect, test } from 'vitest'
import { startOfDay, toISO } from './dates'
import { emptyAppData, makeDiaryEntry, newID, type AppData } from './models'
import {
  applyPlan,
  encodeExport,
  parseExport,
  planImport,
  snapshot,
  type ExportFile,
  type ImportResult,
} from './exportData'

const day = startOfDay(new Date(1_800_000_000 * 1000))

function sampleExport(): string {
  const file: ExportFile = {
    version: 4,
    exportDate: toISO(day),
    workoutSessions: [
      {
        id: newID(), date: toISO(day), dayType: 'push', completedAt: toISO(day),
        exercises: [{ id: newID(), exerciseId: 'flat-bench', order: 0, sets: [{ id: newID(), setNumber: 1, weight: 185, reps: 5 }] }],
      },
    ],
    wellnessEntries: [{ id: newID(), date: toISO(day), sleep: 0, bodyweight: 159, water: 0, energy: 0, mood: 0 }],
    dailyTaskCompletions: [{ id: newID(), date: toISO(day), taskId: 'workout' }],
  }
  return encodeExport(file)
}

function importInto(data: AppData, text: string): { data: AppData; result: ImportResult } {
  const plan = planImport(data, parseExport(text), {})
  return { data: applyPlan(data, plan), result: plan.result }
}

const counts = (r: ImportResult) => ({
  newSessions: r.newSessions, skippedSessions: r.skippedSessions, newWeighIns: r.newWeighIns, skippedWeighIns: r.skippedWeighIns,
})

describe('DataImport', () => {
  test('importing the same file twice adds nothing the second time', () => {
    const text = sampleExport()

    const first = importInto(emptyAppData(), text)
    expect(counts(first.result)).toEqual({ newSessions: 1, skippedSessions: 0, newWeighIns: 1, skippedWeighIns: 0 })

    const second = importInto(first.data, text)
    expect(counts(second.result)).toEqual({ newSessions: 0, skippedSessions: 1, newWeighIns: 0, skippedWeighIns: 1 })

    expect(second.data.sessions).toHaveLength(1)
    expect(second.data.sessions[0].exercises.flatMap((e) => e.sets)).toHaveLength(1)
    expect(second.data.wellness).toHaveLength(1)
    expect(second.data.tasks).toHaveLength(1)
  })

  test('export round-trips through import', () => {
    const source = importInto(emptyAppData(), sampleExport()).data
    const exported = encodeExport(snapshot(source, {}))

    const target = importInto(emptyAppData(), exported)
    expect(target.result.newSessions).toBe(1)
    const set = target.data.sessions[0].exercises[0].sets[0]
    expect(set.weight).toBe(185)
    expect(set.reps).toBe(5)
  })

  test('diary notes round-trip and keep one per day', () => {
    const source = emptyAppData()
    source.diary.push(makeDiaryEntry(day, 'Felt strong on bench', new Uint8Array([1, 2, 3])))
    const exported = encodeExport(snapshot(source, {}))

    const withNote = emptyAppData()
    withNote.diary.push(makeDiaryEntry(day, 'Already here'))
    const kept = importInto(withNote, exported)
    expect(kept.result.newNotes).toBe(0)
    expect(kept.data.diary.map((n) => n.text)).toEqual(['Already here'])

    const restored = importInto(emptyAppData(), exported)
    expect(restored.result.newNotes).toBe(1)
    expect(restored.data.diary[0].text).toBe('Felt strong on bench')
    expect(restored.data.diary[0].photo).toEqual(new Uint8Array([1, 2, 3]))
  })
})

describe('native export format', () => {
  // Shaped like a file written by the iOS app: uppercase UUIDs, whole-second UTC dates,
  // base64 photo, missing optionals, and an older file with no diary or doses.
  const nativeFile = `{
    "dailyTaskCompletions" : [ { "date" : "2026-10-26T04:00:00Z", "id" : "0B3E8F0A-1C2D-4E5F-8A9B-0C1D2E3F4A5B", "taskId" : "walk" } ],
    "diaryEntries" : [ { "date" : "2026-10-26T04:00:00Z", "id" : "9F1C4A2E-0000-4000-8000-000000000001", "photo" : "AQID", "text" : "Bench felt good", "updatedAt" : "2026-10-26T21:14:09Z" } ],
    "exportDate" : "2026-10-27T12:00:00Z",
    "medicationDoses" : [ { "date" : "2026-10-26T04:00:00Z", "id" : "9F1C4A2E-0000-4000-8000-000000000002", "loggedAt" : "2026-10-26T13:02:44Z" } ],
    "programOverrides" : { "flat-bench" : { "sets" : 4 } },
    "version" : 4,
    "wellnessEntries" : [ { "bodyweight" : 158.6, "date" : "2026-10-26T04:00:00Z", "energy" : 0, "id" : "9F1C4A2E-0000-4000-8000-000000000003", "mood" : 0, "sleep" : 0, "water" : 0 } ],
    "workoutSessions" : [ { "date" : "2026-10-26T04:00:00Z", "dayType" : "push", "exercises" : [ { "exerciseId" : "flat-bench", "id" : "9F1C4A2E-0000-4000-8000-000000000004", "order" : 0, "sets" : [ { "id" : "9F1C4A2E-0000-4000-8000-000000000005", "reps" : 5, "setNumber" : 1, "weight" : 185 } ] } ], "id" : "9F1C4A2E-0000-4000-8000-000000000006" } ]
  }`

  test('reads a file written by the iOS app', () => {
    const data = parseExport(nativeFile)
    expect(data.sessions[0].completedAt).toBeUndefined()
    expect(data.sessions[0].date.toISOString()).toBe('2026-10-26T04:00:00.000Z')
    expect(data.diary[0].photo).toEqual(new Uint8Array([1, 2, 3]))
    expect(data.wellness[0].bodyweight).toBe(158.6)
    expect(data.programOverrides).toEqual({ 'flat-bench': { sets: 4 } })
  })

  test('reads an older file without diary or doses', () => {
    const old = { version: 1, exportDate: '2026-01-01T00:00:00Z', workoutSessions: [], wellnessEntries: [], dailyTaskCompletions: [] }
    const data = parseExport(JSON.stringify(old))
    expect(data.diary).toEqual([])
    expect(data.doses).toEqual([])
  })

  test('writes whole-second UTC dates and leaves out absent optionals', () => {
    const data = parseExport(nativeFile)
    const text = encodeExport(snapshot(data, {}, new Date('2026-10-27T12:00:00.123Z')))
    const file = JSON.parse(text) as ExportFile
    expect(file.exportDate).toBe('2026-10-27T12:00:00Z')
    expect(file.workoutSessions[0]).not.toHaveProperty('completedAt')
    expect(file.diaryEntries?.[0].photo).toBe('AQID')
    expect(file.workoutSessions[0].id).toBe('9F1C4A2E-0000-4000-8000-000000000006')
  })

  test('local program edits win over imported ones', () => {
    const plan = planImport(emptyAppData(), parseExport(nativeFile), { 'flat-bench': { sets: 5 }, 'calf': { repMax: 12 } })
    expect(plan.overrides).toEqual({ 'flat-bench': { sets: 5 }, 'calf': { repMax: 12 } })
  })
})
