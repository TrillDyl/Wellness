/** The editing half of ExerciseSettingsView and ReminderSettingsCard, without the screen. */
import {
  defaultRestSeconds,
  isEmptySettings,
  type ExerciseDefinition,
  type ExerciseSettings,
  type KeyValueStore,
  type Overrides,
} from './program'

export type SettingKey = keyof ExerciseSettings

/** What a field shows when you haven't changed it. */
export function defaultFor(base: ExerciseDefinition, key: SettingKey): number {
  switch (key) {
    case 'sets':
      return base.defaultSets
    case 'repMin':
      return base.repRangeMin
    case 'repMax':
      return base.repRangeMax
    case 'increment':
      return base.weightIncrement
    case 'restSeconds':
      return defaultRestSeconds(base)
  }
}

/**
 * Sets one field of one exercise. Setting it back to the default clears the edit, and an
 * exercise left with no edits drops out, so "Edited" marks only real changes.
 */
export function setSetting(overrides: Overrides, base: ExerciseDefinition, key: SettingKey, value: number): Overrides {
  const entry: ExerciseSettings = { ...overrides[base.id] }
  if (value === defaultFor(base, key)) delete entry[key]
  else entry[key] = value
  const next = { ...overrides }
  if (isEmptySettings(entry)) delete next[base.id]
  else next[base.id] = entry
  return next
}

export function resetExercise(overrides: Overrides, id: string): Overrides {
  const next = { ...overrides }
  delete next[id]
  return next
}

export function isEdited(overrides: Overrides, id: string): boolean {
  const entry = overrides[id]
  return entry !== undefined && !isEmptySettings(entry)
}

export function totalSets(exercises: ExerciseDefinition[]): number {
  return exercises.reduce((sum, e) => sum + e.defaultSets, 0)
}

// MARK: Reminders

export interface ReminderSetting {
  enabled: boolean
  /** Minutes after midnight. */
  minutes: number
}

export interface ReminderSettings {
  weighIn: ReminderSetting
  dose: ReminderSetting
}

/** Same keys and defaults as the iOS app's UserDefaults: on, 6:30 and 9:00. */
const reminderKeys = {
  weighIn: { enabled: 'weighInReminderEnabled', minutes: 'weighInReminderMinutes', defaultMinutes: 6 * 60 + 30 },
  dose: { enabled: 'doseReminderEnabled', minutes: 'doseReminderMinutes', defaultMinutes: 9 * 60 },
} as const

function defaultStore(): KeyValueStore | undefined {
  return typeof localStorage === 'undefined' ? undefined : localStorage
}

export function loadReminders(store: KeyValueStore | undefined = defaultStore()): ReminderSettings {
  const read = (which: keyof ReminderSettings): ReminderSetting => {
    const keys = reminderKeys[which]
    const minutes = Number.parseInt(store?.getItem(keys.minutes) ?? '', 10)
    return {
      enabled: store?.getItem(keys.enabled) !== 'false',
      minutes: Number.isInteger(minutes) && minutes >= 0 && minutes < 24 * 60 ? minutes : keys.defaultMinutes,
    }
  }
  return { weighIn: read('weighIn'), dose: read('dose') }
}

export function saveReminder(which: keyof ReminderSettings, setting: ReminderSetting, store: KeyValueStore | undefined = defaultStore()): void {
  const keys = reminderKeys[which]
  store?.setItem(keys.enabled, String(setting.enabled))
  store?.setItem(keys.minutes, String(setting.minutes))
}

/** 390 → "06:30", the value an `<input type="time">` takes. */
export function minutesToTime(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
}

/** "06:30" → 390; undefined for anything else. */
export function timeToMinutes(value: string): number | undefined {
  const match = /^(\d{1,2}):(\d{2})/.exec(value)
  if (!match) return undefined
  const [h, m] = [Number(match[1]), Number(match[2])]
  return h < 24 && m < 60 ? h * 60 + m : undefined
}
