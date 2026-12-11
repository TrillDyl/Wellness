import type { DayType } from './program'

/** `icon` names an icon in the web app's icon set (the native app used SF Symbols). */
export interface DailyTask {
  id: string
  label: string
  icon: string
}

const walk: DailyTask = { id: 'walk', label: 'Walk 15-20 min (post-meal ideal)', icon: 'walk' }
const checkin: DailyTask = { id: 'checkin', label: 'Weigh in (fasted)', icon: 'scale' }

export function dailyTasks(dayType: DayType): DailyTask[] {
  switch (dayType) {
    case 'push':
    case 'pull':
    case 'legs':
      return [{ id: 'workout', label: `Complete ${dayType} workout`, icon: 'dumbbell' }, walk, checkin]
    case 'recovery':
      return [
        { id: 'mobility', label: 'Mobility routine (15 min)', icon: 'flexibility' },
        { id: 'zone2', label: 'Zone 2 cardio (30-45 min)', icon: 'heart' },
        { id: 'hiit', label: 'HIIT finisher (optional)', icon: 'flame' },
        walk,
        checkin,
      ]
    case 'rest':
      return [{ id: 'stretch', label: 'Light stretching / foam roll', icon: 'cooldown' }, walk, checkin]
  }
}

export interface RecoveryItem {
  id: string
  name: string
  detail: string
}

/**
 * Daily finisher: Tone and Tighten's 7-minute posture routine (youtu.be/s5I4X2MOyb8),
 * plus wall angels and child's pose.
 */
export const recoveryItems: RecoveryItem[] = [
  { id: 'rec-chintuck', name: 'Chin Tucks', detail: '10 reps, 3s hold' },
  { id: 'rec-thoracic', name: 'Thoracic Extension', detail: '10 slow reps' },
  { id: 'rec-doorway', name: 'Doorway Stretch', detail: '2×30s' },
  { id: 'rec-hipflexor', name: 'Hip Flexor Stretch', detail: '30s per side' },
  { id: 'rec-catcow', name: 'Cat-Cow', detail: '10 slow reps' },
  { id: 'rec-birddog', name: 'Bird Dogs', detail: '10 per side' },
  { id: 'rec-wallangel', name: 'Wall Angels', detail: '10 slow reps' },
  { id: 'rec-childpose', name: "Child's Pose", detail: '60s' },
]
