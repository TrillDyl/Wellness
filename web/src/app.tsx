import { useCallback, useState } from 'preact/hooks'
import { Icon, type IconName } from './icons'
import type { DayType } from './domain/program'
import { DaySheet, OpenDay } from './screens/diary/DaySheet'
import { DiaryScreen } from './screens/diary/DiaryScreen'
import { HistoryScreen } from './screens/history/HistoryScreen'
import { HomeScreen } from './screens/HomeScreen'
import { StatsScreen } from './screens/stats/StatsScreen'
import { WorkoutScreen } from './screens/workout/WorkoutScreen'

type Tab = 'home' | 'workout' | 'stats' | 'history' | 'diary'

const tabs: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'workout', label: 'Workout', icon: 'dumbbell' },
  { id: 'stats', label: 'Stats', icon: 'chart' },
  { id: 'history', label: 'History', icon: 'clock' },
  { id: 'diary', label: 'Diary', icon: 'book' },
]

export function App() {
  const [tab, setTab] = useState<Tab>('home')
  const [requestedDay, setRequestedDay] = useState<DayType>()
  const [openDay, setOpenDay] = useState<Date>()
  const closeDay = useCallback(() => setOpenDay(undefined), [])

  const startWorkout = (day: DayType) => {
    setRequestedDay(day)
    setTab('workout')
  }

  const screen = () => {
    switch (tab) {
      case 'home':
        return <HomeScreen onStart={startWorkout} />
      case 'workout':
        return <WorkoutScreen requested={requestedDay} onRequestHandled={() => setRequestedDay(undefined)} />
      case 'stats':
        return <StatsScreen />
      case 'history':
        return <HistoryScreen />
      case 'diary':
        return <DiaryScreen />
    }
  }

  return (
    <OpenDay.Provider value={setOpenDay}>
      <main>{screen()}</main>
      <nav class="tabbar" aria-label="Sections">
        {tabs.map((t) => (
          <button key={t.id} type="button" aria-current={tab === t.id ? 'page' : undefined} onClick={() => setTab(t.id)}>
            <Icon name={t.icon} />
            {t.label}
          </button>
        ))}
      </nav>
      {openDay && <DaySheet key={openDay.getTime()} date={openDay} onClose={closeDay} />}
    </OpenDay.Provider>
  )
}
