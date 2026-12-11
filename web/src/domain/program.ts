/** Port of Data/Program: day types, the exercise catalog and your program edits. */

export const DAY_TYPES = ['push', 'pull', 'legs', 'recovery', 'rest'] as const
export type DayType = (typeof DAY_TYPES)[number]

export function isDayType(value: string): value is DayType {
  return (DAY_TYPES as readonly string[]).includes(value)
}

export const dayTypeInfo: Record<DayType, { name: string; description: string; color: string }> = {
  push: { name: 'Push', description: 'Chest, Shoulders, Triceps', color: 'var(--push)' },
  pull: { name: 'Pull', description: 'Back, Traps, Biceps', color: 'var(--pull)' },
  legs: { name: 'Legs', description: 'Quads, Hams, Glutes, Calves', color: 'var(--legs)' },
  recovery: { name: 'Recovery', description: 'Mobility, Cardio, Stretching', color: 'var(--recovery)' },
  rest: { name: 'Rest', description: 'Full rest - recover and grow', color: 'var(--rest)' },
}

/** `weekday` is JavaScript's `Date.getDay()`: 0 = Sunday … 6 = Saturday. */
export function scheduledDayType(weekday: number): DayType {
  const week: DayType[] = ['rest', 'push', 'pull', 'legs', 'push', 'pull', 'recovery']
  return week[weekday] ?? 'rest'
}

export function scheduledToday(now = new Date()): DayType {
  return scheduledDayType(now.getDay())
}

// MARK: Exercises

export interface ExerciseDefinition {
  readonly id: string
  readonly name: string
  readonly category: DayType
  readonly defaultSets: number
  readonly repRangeMin: number
  readonly repRangeMax: number
  readonly weightIncrement: number
  readonly notes: string
  /** Set from the program editor; undefined means use the default for the rep range. */
  readonly restOverride?: number
}

export function repRangeText(exercise: ExerciseDefinition): string {
  return `${exercise.defaultSets}×${exercise.repRangeMin}-${exercise.repRangeMax}`
}

/** Heavy compounds (bottom of range ≤ 5 reps) default to 3 min, everything else 2 min. */
export function defaultRestSeconds(exercise: ExerciseDefinition): number {
  return exercise.repRangeMin <= 5 ? 180 : 120
}

export function restSeconds(exercise: ExerciseDefinition): number {
  return exercise.restOverride ?? defaultRestSeconds(exercise)
}

type Def = Omit<ExerciseDefinition, 'category'>
const define = (category: DayType, defs: Def[]): ExerciseDefinition[] => defs.map((d) => ({ ...d, category }))

export const defaultPush = define('push', [
  { id: 'flat-bench', name: 'Barbell Flat Bench', defaultSets: 3, repRangeMin: 4, repRangeMax: 6, weightIncrement: 5, notes: 'Sternocostal chest — compound' },
  { id: 'pec-deck', name: 'Pec Deck / Cable Fly', defaultSets: 2, repRangeMin: 6, repRangeMax: 8, weightIncrement: 2.5, notes: 'Chest isolation — adduction' },
  { id: 'inc-press', name: 'Incline Tucked Press', defaultSets: 2, repRangeMin: 5, repRangeMax: 8, weightIncrement: 5, notes: 'Clavicular chest — flexion' },
  { id: 'lat-raise', name: 'Lateral Raise', defaultSets: 3, repRangeMin: 6, repRangeMax: 10, weightIncrement: 2.5, notes: 'Side delts — stable variation' },
  { id: 'pushdown', name: 'Cable Tricep Pushdown', defaultSets: 2, repRangeMin: 6, repRangeMax: 8, weightIncrement: 2.5, notes: 'Lateral/medial heads — load heavy' },
  { id: 'oh-tri', name: 'Overhead Tricep Ext', defaultSets: 2, repRangeMin: 6, repRangeMax: 10, weightIncrement: 2.5, notes: 'Long head — biarticular' },
])

export const defaultPull = define('pull', [
  { id: 'lat-pd', name: 'Lat Pulldown (Frontal)', defaultSets: 3, repRangeMin: 5, repRangeMax: 8, weightIncrement: 5, notes: 'Lats — shoulder adduction' },
  { id: 'lat-row', name: 'Chest Supported Row', defaultSets: 3, repRangeMin: 5, repRangeMax: 8, weightIncrement: 5, notes: 'Lats — shoulder extension' },
  { id: 'smith-shrug', name: 'Smith Machine Shrug', defaultSets: 3, repRangeMin: 6, repRangeMax: 8, weightIncrement: 10, notes: 'Upper traps — pause at the top' },
  { id: 'rev-pec', name: 'Reverse Pec Deck', defaultSets: 2, repRangeMin: 8, repRangeMax: 10, weightIncrement: 2.5, notes: 'Rear delts' },
  { id: 'preacher', name: 'Preacher Curl', defaultSets: 2, repRangeMin: 6, repRangeMax: 8, weightIncrement: 2.5, notes: 'Biceps brachii — supinated' },
  { id: 'hammer', name: 'Hammer / Neutral Curl', defaultSets: 2, repRangeMin: 6, repRangeMax: 10, weightIncrement: 2.5, notes: 'Brachialis — neutral grip' },
])

export const defaultLegs = define('legs', [
  { id: 'hack-squat', name: 'Leg Press', defaultSets: 3, repRangeMin: 5, repRangeMax: 8, weightIncrement: 10, notes: 'Quads — big 3' },
  { id: 'leg-ext', name: 'Leg Extension', defaultSets: 3, repRangeMin: 6, repRangeMax: 10, weightIncrement: 5, notes: 'Quads — rectus femoris, big 3' },
  { id: 'ham-curl', name: 'Seated Hamstring Curl', defaultSets: 3, repRangeMin: 6, repRangeMax: 10, weightIncrement: 5, notes: 'Hamstrings — knee flexion, big 3' },
  { id: 'sldl', name: 'SLDL / RDL', defaultSets: 2, repRangeMin: 5, repRangeMax: 8, weightIncrement: 5, notes: 'Hams + erectors — hip extension' },
  { id: 'hip-thrust', name: 'Hip Thrust', defaultSets: 2, repRangeMin: 6, repRangeMax: 8, weightIncrement: 10, notes: 'Glutes — shortened position' },
  { id: 'calf', name: 'Calf Raise (Straight Leg)', defaultSets: 3, repRangeMin: 6, repRangeMax: 10, weightIncrement: 5, notes: 'Gastroc — emphasize bottom ROM' },
])

/** No longer programmed, but kept so logged history still resolves names. */
export const retiredExercises: ExerciseDefinition[] = [
  { id: 'kelso', name: 'Kelso Shrug / CS Row', category: 'pull', defaultSets: 2, repRangeMin: 5, repRangeMax: 10, weightIncrement: 5, notes: 'Retired' },
  { id: 'uh-tri', name: 'Underhead Tricep Ext', category: 'push', defaultSets: 2, repRangeMin: 8, repRangeMax: 12, weightIncrement: 2.5, notes: 'Retired' },
  { id: 'adductor', name: 'Adductor Machine', category: 'legs', defaultSets: 2, repRangeMin: 8, repRangeMax: 12, weightIncrement: 5, notes: 'Retired' },
]

// MARK: Program edits

/** Your edits to one exercise's programming. Unset fields keep the default. */
export interface ExerciseSettings {
  sets?: number
  repMin?: number
  repMax?: number
  increment?: number
  restSeconds?: number
}

export type Overrides = Record<string, ExerciseSettings>

export function isEmptySettings(settings: ExerciseSettings): boolean {
  return (
    settings.sets == null &&
    settings.repMin == null &&
    settings.repMax == null &&
    settings.increment == null &&
    settings.restSeconds == null
  )
}

export type KeyValueStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export const OVERRIDES_KEY = 'programOverrides'

function defaultStore(): KeyValueStore | undefined {
  return typeof localStorage === 'undefined' ? undefined : localStorage
}

export function loadOverrides(store: KeyValueStore | undefined = defaultStore()): Overrides {
  const raw = store?.getItem(OVERRIDES_KEY)
  if (!raw) return {}
  try {
    const value: unknown = JSON.parse(raw)
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Overrides) : {}
  } catch {
    return {}
  }
}

export function saveOverrides(overrides: Overrides, store: KeyValueStore | undefined = defaultStore()): void {
  const trimmed = Object.fromEntries(Object.entries(overrides).filter(([, s]) => !isEmptySettings(s)))
  if (Object.keys(trimmed).length === 0) store?.removeItem(OVERRIDES_KEY)
  else store?.setItem(OVERRIDES_KEY, JSON.stringify(trimmed))
}

export function applySettings(settings: ExerciseSettings | undefined, exercise: ExerciseDefinition): ExerciseDefinition {
  if (!settings) return exercise
  const repRangeMin = settings.repMin ?? exercise.repRangeMin
  return {
    ...exercise,
    defaultSets: settings.sets ?? exercise.defaultSets,
    repRangeMin,
    repRangeMax: Math.max(settings.repMax ?? exercise.repRangeMax, repRangeMin),
    weightIncrement: settings.increment ?? exercise.weightIncrement,
    restOverride: settings.restSeconds,
  }
}

export function applyOverrides(exercises: ExerciseDefinition[], overrides: Overrides = loadOverrides()): ExerciseDefinition[] {
  return exercises.map((exercise) => applySettings(overrides[exercise.id], exercise))
}

// MARK: Program with your edits applied

export function exercisesFor(dayType: DayType, overrides: Overrides = loadOverrides()): ExerciseDefinition[] {
  switch (dayType) {
    case 'push':
      return applyOverrides(defaultPush, overrides)
    case 'pull':
      return applyOverrides(defaultPull, overrides)
    case 'legs':
      return applyOverrides(defaultLegs, overrides)
    case 'recovery':
    case 'rest':
      return []
  }
}

export function allExercises(overrides: Overrides = loadOverrides()): ExerciseDefinition[] {
  return applyOverrides([...defaultPush, ...defaultPull, ...defaultLegs], overrides)
}

export function defaultExercise(id: string): ExerciseDefinition | undefined {
  return [...defaultPush, ...defaultPull, ...defaultLegs].find((e) => e.id === id)
}

export function exerciseById(id: string, overrides: Overrides = loadOverrides()): ExerciseDefinition | undefined {
  return allExercises(overrides).find((e) => e.id === id) ?? retiredExercises.find((e) => e.id === id)
}

/** Reads a stored day type, falling back to push like the native app's `?? .push`. */
export function asDayType(value: string): DayType {
  return value in dayTypeInfo ? (value as DayType) : 'push'
}
