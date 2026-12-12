/**
 * Dev-only sample data, for designing and screenshotting screens. Open the dev server with
 * `?seed` to replace everything on this device with six weeks of realistic training.
 * Never bundled into production: main.tsx imports it only when `import.meta.env.DEV`.
 */
import { db } from '../data/db'
import { markBackedUp, resetAll } from '../data/repository'
import { addDays, startOfDay } from '../domain/dates'
import { makeDiaryEntry, makeDose, makeExerciseLog, makeSession, makeSet, makeTaskCompletion, makeWellnessEntry } from '../domain/models'
import { exercisesFor, scheduledDayType } from '../domain/program'

/** Deterministic noise so every seed looks the same. */
function noise(i: number): number {
  const x = Math.sin(i * 12.9898) * 43758.5453
  return x - Math.floor(x)
}

const startWeights: Record<string, number> = {
  'flat-bench': 175, 'pec-deck': 120, 'inc-press': 140, 'lat-raise': 20, pushdown: 55, 'oh-tri': 45,
  'lat-pd': 140, 'lat-row': 130, 'smith-shrug': 185, 'rev-pec': 90, preacher: 55, hammer: 30,
  'hack-squat': 320, 'leg-ext': 140, 'ham-curl': 110, sldl: 185, 'hip-thrust': 225, calf: 160,
}

async function photo(hue: number): Promise<Uint8Array> {
  const canvas = new OffscreenCanvas(1200, 900)
  const g = canvas.getContext('2d')!
  const grad = g.createLinearGradient(0, 0, 1200, 900)
  grad.addColorStop(0, `hsl(${hue} 70% 55%)`)
  grad.addColorStop(1, `hsl(${hue + 60} 60% 25%)`)
  g.fillStyle = grad
  g.fillRect(0, 0, 1200, 900)
  g.fillStyle = 'rgb(255 255 255 / 0.15)'
  for (let i = 0; i < 6; i++) {
    g.beginPath()
    g.arc(200 + i * 170, 450 + Math.sin(i) * 200, 120 + i * 10, 0, Math.PI * 2)
    g.fill()
  }
  const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.8 })
  return new Uint8Array(await blob.arrayBuffer())
}

export async function seed(now = new Date()): Promise<void> {
  const d = db()
  await resetAll(d)
  localStorage.clear()
  markBackedUp(localStorage, now)
  const today = startOfDay(now)

  // Six weeks of push/pull/legs on the schedule, ending yesterday, with a few missed days.
  const sessions = []
  for (let back = 42; back >= 1; back--) {
    const day = addDays(today, -back)
    const type = scheduledDayType(day.getDay())
    if (type === 'recovery' || type === 'rest' || noise(back) < 0.12) continue
    const session = makeSession(day, type)
    session.completedAt = new Date(day.getTime() + 18 * 3600_000)
    const week = Math.floor((42 - back) / 7)
    exercisesFor(type, {}).forEach((ex, order) => {
      const log = makeExerciseLog(ex.id, order)
      const base = (startWeights[ex.id] ?? 50) + week * ex.weightIncrement
      for (let s = 1; s <= ex.defaultSets; s++) {
        const reps = ex.repRangeMin + Math.floor(noise(back * 10 + order * 3 + s) * (ex.repRangeMax - ex.repRangeMin + 1))
        log.sets.push(makeSet(s, base, Math.min(reps, ex.repRangeMax)))
      }
      session.exercises.push(log)
    })
    sessions.push(session)
  }
  await d.sessions.bulkAdd(sessions)

  // Morning weigh-ins drifting down from ~162 to ~158.
  const weights = []
  for (let back = 40; back >= 0; back--) {
    if (noise(back + 100) < 0.25 && back !== 0) continue
    const trend = 158.2 + back * 0.095
    weights.push(makeWellnessEntry(addDays(today, -back), Math.round((trend + (noise(back + 7) - 0.5) * 1.2) * 10) / 10))
  }
  await d.wellness.bulkAdd(weights)

  const notes: [number, string, number?][] = [
    [1, 'Legs felt strong. Leg press moved easy at the top of the range, so it goes up next week.', 210],
    [3, 'Slept badly, still hit every set on bench. Shoulder felt fine.'],
    [6, 'Long walk by the water, 50 minutes.', 30],
    [9, 'Pull day. Lat pulldown PR. Grip gave out on the last set of rows.'],
    [16, 'Deload-ish week, kept it light and focused on form.'],
    [24, 'First week at 3×5-8 on pulldowns. Good pump.'],
  ]
  for (const [back, text, hue] of notes) {
    const day = addDays(today, -back)
    const entry = makeDiaryEntry(day, text, undefined, new Date(day.getTime() + 20 * 3600_000))
    await d.diary.add(entry)
    if (hue !== undefined) await d.photos.add({ id: entry.id, bytes: await photo(hue) })
  }

  await d.doses.bulkAdd([24, 17, 10, 3].map((back) => makeDose(addDays(today, -back), addDays(today, -back))))
  await d.tasks.bulkAdd(['checkin', 'walk'].map((id) => makeTaskCompletion(today, id)))
}
