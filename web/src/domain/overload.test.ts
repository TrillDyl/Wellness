// Port of WellnessTests/ProgressiveOverloadEngineTests.swift
import { describe, expect, test } from 'vitest'
import { calculate, estimatedOneRepMax, rebaselinedWeight, type LoggedSet } from './overload'
import type { ExerciseDefinition } from './program'

/** 3×5-8, +5 lb — like lat pulldown. */
const exercise: ExerciseDefinition = {
  id: 'test', name: 'Test Lift', category: 'pull', defaultSets: 3,
  repRangeMin: 5, repRangeMax: 8, weightIncrement: 5, notes: '',
}

const sets = (...pairs: [number, number][]): LoggedSet[] => pairs.map(([weight, reps]) => ({ weight, reps }))

describe('ProgressiveOverloadEngine', () => {
  test('first session asks for working weight', () => {
    const rec = calculate(exercise, undefined)
    expect(rec.status).toBe('new')
    expect(rec.targets).toHaveLength(3)
    expect(rec.targets.every((t) => t.weight === 0 && t.reps === 5)).toBe(true)
  })

  test('all-zero-weight history counts as new', () => {
    expect(calculate(exercise, sets([0, 8], [0, 8])).status).toBe('new')
  })

  test('hitting top of range adds increment and resets reps', () => {
    const rec = calculate(exercise, sets([100, 8], [100, 8], [100, 8]))
    expect(rec.status).toBe('up')
    expect(rec.targets.map((t) => t.weight)).toEqual([105, 105, 105])
    expect(rec.targets.map((t) => t.reps)).toEqual([5, 5, 5])
  })

  test('inside range holds weight and adds a rep', () => {
    const rec = calculate(exercise, sets([100, 6], [100, 5], [100, 7]))
    expect(rec.status).toBe('hold')
    expect(rec.targets.map((t) => t.weight)).toEqual([100, 100, 100])
    expect(rec.targets.map((t) => t.reps)).toEqual([7, 6, 8])
  })

  test('each set progresses independently', () => {
    const rec = calculate(exercise, sets([100, 8], [100, 6], [100, 6]))
    expect(rec.status).toBe('mixed')
    expect(rec.targets[0]).toEqual({ setNumber: 1, weight: 105, reps: 5, status: 'up' })
    expect(rec.targets[1]).toEqual({ setNumber: 2, weight: 100, reps: 7, status: 'hold' })
  })

  test('overshoot jumps to estimated max weight', () => {
    // 143×10 → est. 1RM 190.7 → at 5 reps ≈ 163.4 → rounded down to 160.
    const rec = calculate(exercise, sets([143, 10], [143, 10], [143, 10]))
    expect(rec.targets.map((t) => t.weight)).toEqual([160, 160, 160])
    expect(rec.targets.map((t) => t.reps)).toEqual([5, 5, 5])
    expect(rec.note).toContain('estimated max')
  })

  test('overshoot never suggests less than one increment', () => {
    expect(rebaselinedWeight(25, 11, 6, 2.5)).toBe(27.5)
  })

  test('falling well below range drops one increment', () => {
    const rec = calculate(exercise, sets([150, 3], [150, 3], [150, 3]))
    expect(rec.status).toBe('down')
    expect(rec.targets.map((t) => t.weight)).toEqual([145, 145, 145])
    expect(rec.targets.map((t) => t.reps)).toEqual([5, 5, 5])
  })

  test('one rep under range holds at bottom of range', () => {
    const rec = calculate(exercise, sets([150, 4], [150, 4], [150, 4]))
    expect(rec.status).toBe('hold')
    expect(rec.targets.map((t) => t.weight)).toEqual([150, 150, 150])
    expect(rec.targets.map((t) => t.reps)).toEqual([5, 5, 5])
  })

  test('set count follows program, not last session', () => {
    const fewer = calculate(exercise, sets([100, 6], [100, 6]))
    expect(fewer.targets).toHaveLength(3)
    expect(fewer.targets[2]).toEqual({ setNumber: 3, weight: 100, reps: 7, status: 'hold' })

    const more = calculate(exercise, sets([100, 6], [100, 6], [100, 6], [100, 6], [100, 6]))
    expect(more.targets).toHaveLength(3)
  })

  test('Epley estimate', () => {
    expect(estimatedOneRepMax(100, 1)).toBe(100)
    expect(estimatedOneRepMax(145, 9)).toBeCloseTo(188.5, 3)
  })
})
