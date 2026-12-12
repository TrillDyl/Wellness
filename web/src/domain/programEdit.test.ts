import { expect, test } from 'vitest'
import { applySettings, defaultExercise, type KeyValueStore } from './program'
import { isEdited, loadReminders, minutesToTime, resetExercise, saveReminder, setSetting, timeToMinutes, totalSets } from './programEdit'

const bench = defaultExercise('flat-bench')!

test('setting a field stores it; setting it back to the default clears the edit', () => {
  let o = setSetting({}, bench, 'sets', 4)
  expect(o).toEqual({ 'flat-bench': { sets: 4 } })
  expect(isEdited(o, 'flat-bench')).toBe(true)
  o = setSetting(o, bench, 'restSeconds', 150)
  expect(applySettings(o['flat-bench'], bench)).toMatchObject({ defaultSets: 4, restOverride: 150 })
  o = setSetting(o, bench, 'sets', 3)
  expect(o).toEqual({ 'flat-bench': { restSeconds: 150 } })
  o = setSetting(o, bench, 'restSeconds', 180)
  expect(o).toEqual({})
  expect(isEdited(o, 'flat-bench')).toBe(false)
})

test('resetting an exercise leaves the others edited', () => {
  const lat = defaultExercise('lat-pd')!
  const o = setSetting(setSetting({}, bench, 'repMax', 7), lat, 'increment', 2.5)
  expect(resetExercise(o, 'flat-bench')).toEqual({ 'lat-pd': { increment: 2.5 } })
})

test('total sets adds up the day', () => {
  expect(totalSets([bench, applySettings({ sets: 5 }, bench)])).toBe(8)
})

function memoryStore(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>()
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) }
}

test('reminders default to on at 6:30 and 9:00 and round-trip through storage', () => {
  const store = memoryStore()
  expect(loadReminders(store)).toEqual({ weighIn: { enabled: true, minutes: 390 }, dose: { enabled: true, minutes: 540 } })
  saveReminder('dose', { enabled: false, minutes: 20 * 60 + 15 }, store)
  expect(store.data.get('doseReminderEnabled')).toBe('false')
  expect(loadReminders(store).dose).toEqual({ enabled: false, minutes: 1215 })
  store.setItem('weighInReminderMinutes', 'junk')
  expect(loadReminders(store).weighIn.minutes).toBe(390)
})

test('times convert to and from the time input format', () => {
  expect(minutesToTime(390)).toBe('06:30')
  expect(minutesToTime(0)).toBe('00:00')
  expect(timeToMinutes('21:05')).toBe(1265)
  expect(timeToMinutes('07:45:00')).toBe(465)
  expect(timeToMinutes('')).toBeUndefined()
  expect(timeToMinutes('25:00')).toBeUndefined()
})
