// Port of WellnessTests/ProgramAndHistoryTests.swift.
// AppExpiryTests is not ported: the web app has no signing profile to expire.
import { describe, expect, test } from 'vitest'
import { startOfDay } from './dates'
import { lastSets, newestFirst, personalRecords, prCounts } from './history'
import { makeExerciseLog, makeSession, makeSet, type WorkoutSession } from './models'
import { applySettings, loadOverrides, restSeconds, saveOverrides, type ExerciseDefinition, type KeyValueStore } from './program'
import { decodeDraft, encodeDraft, hasProgress, isStale, type WorkoutDraft } from './workoutDraft'

describe('ProgramOverrides', () => {
  const base: ExerciseDefinition = {
    id: 'flat-bench', name: 'Bench', category: 'push', defaultSets: 3,
    repRangeMin: 4, repRangeMax: 6, weightIncrement: 5, notes: '',
  }

  test('empty settings keep defaults', () => {
    expect(applySettings(undefined, base)).toEqual(base)
    expect(restSeconds(applySettings({}, base))).toBe(180)
  })

  test('settings override fields', () => {
    const edited = applySettings({ sets: 4, repMin: 5, repMax: 8, increment: 2.5, restSeconds: 150 }, base)
    expect(edited.defaultSets).toBe(4)
    expect(edited.repRangeMin).toBe(5)
    expect(edited.repRangeMax).toBe(8)
    expect(edited.weightIncrement).toBe(2.5)
    expect(restSeconds(edited)).toBe(150)
  })

  test('rep max never below rep min', () => {
    expect(applySettings({ repMin: 8, repMax: 6 }, base).repRangeMax).toBe(8)
  })

  test('round-trips through storage', () => {
    const map = new Map<string, string>()
    const store: KeyValueStore = {
      getItem: (k) => map.get(k) ?? null,
      setItem: (k, v) => void map.set(k, v),
      removeItem: (k) => void map.delete(k),
    }
    saveOverrides({ 'flat-bench': { sets: 5 }, empty: {} }, store)
    expect(loadOverrides(store)).toEqual({ 'flat-bench': { sets: 5 } })
  })
})

describe('ExerciseHistory', () => {
  function session(dayType: string, date: Date, completed: Date, lifts: Record<string, [number, number][]>): WorkoutSession {
    const s = makeSession(date, dayType)
    s.completedAt = completed
    Object.keys(lifts)
      .sort()
      .forEach((id, order) => {
        const log = makeExerciseLog(id, order)
        lifts[id].forEach(([weight, reps], i) => log.sets.push(makeSet(i + 1, weight, reps)))
        s.exercises.push(log)
      })
    return s
  }

  test('finds exercise from an older session when skipped last time', () => {
    const older = new Date(1_000_000 * 1000)
    const newer = new Date(2_000_000 * 1000)
    const history = newestFirst([
      session('pull', older, older, { hammer: [[35, 8]] }),
      session('pull', newer, newer, { 'lat-pd': [[150, 6]] }),
    ])
    expect(lastSets('hammer', history)).toEqual([{ weight: 35, reps: 8 }])
    expect(lastSets('lat-pd', history)).toEqual([{ weight: 150, reps: 6 }])
    expect(lastSets('preacher', history)).toBeUndefined()
  })

  test('same-day sessions order by finish time', () => {
    const day = startOfDay(new Date())
    const first = session('push', day, new Date(day.getTime() + 3_600_000), { 'flat-bench': [[185, 5]] })
    const second = session('push', day, new Date(day.getTime() + 5_400_000), { 'flat-bench': [[190, 4]] })
    const history = newestFirst([first, second])
    expect(history[0]).toBe(second)
    expect(lastSets('flat-bench', history)).toEqual([{ weight: 190, reps: 4 }])
  })
})

describe('WorkoutDraft', () => {
  test('round-trips and reports progress', () => {
    const draft: WorkoutDraft = {
      dayType: 'pull', startedAt: new Date(),
      exercises: [{ exerciseId: 'lat-pd', weights: [150], reps: [5], done: [true] }],
      restTotal: 180,
    }
    const decoded = decodeDraft(encodeDraft(draft))
    expect(decoded).toEqual(draft)
    expect(hasProgress(decoded!)).toBe(true)
    expect(isStale(decoded!)).toBe(false)
  })

  test('old drafts are stale', () => {
    const draft: WorkoutDraft = { dayType: 'push', startedAt: new Date(Date.now() - 13 * 3_600_000), exercises: [], restTotal: 120 }
    expect(isStale(draft)).toBe(true)
    expect(hasProgress(draft)).toBe(false)
  })
})

describe('WorkoutStats', () => {
  test('PR counts match per-session calculation', () => {
    const sessions = [100, 110, 105, 120].map((weight, index) => {
      const date = new Date((index + 1) * 86_400 * 7 * 1000)
      const s = makeSession(date, 'push')
      s.completedAt = date
      const log = makeExerciseLog('flat-bench', 0)
      log.sets.push(makeSet(1, weight, 5))
      s.exercises.push(log)
      return s
    })
    const counts = prCounts(sessions)
    expect(sessions.map((s) => counts.get(s.id) ?? -1)).toEqual([0, 1, 0, 1])
    for (const s of sessions) {
      expect(counts.get(s.id)).toBe(personalRecords(s, sessions).size)
    }
  })
})
