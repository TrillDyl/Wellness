import { useCallback, useLayoutEffect, useRef, useState } from 'preact/hooks'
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
  // `?tab=stats` opens a tab directly (handy for links and screenshots).
  const [tab, setTab] = useState<Tab>(() => {
    const asked = new URLSearchParams(location.search).get('tab')
    return tabs.some((t) => t.id === asked) ? (asked as Tab) : 'home'
  })
  const [requestedDay, setRequestedDay] = useState<DayType>()
  const [openDay, setOpenDay] = useState<Date>()
  const closeDay = useCallback(() => setOpenDay(undefined), [])

  // Each tab keeps its own scroll position, like a native tab bar.
  const scrolls = useRef<Partial<Record<Tab, number>>>({})
  const pendingScroll = useRef<number | undefined>(undefined)
  const goTo = (next: Tab) => {
    if (next === tab) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    scrolls.current[tab] = window.scrollY
    pendingScroll.current = scrolls.current[next] ?? 0
    setTab(next)
  }
  useLayoutEffect(() => {
    if (pendingScroll.current === undefined) return
    window.scrollTo(0, pendingScroll.current)
    pendingScroll.current = undefined
  }, [tab])

  const startWorkout = (day: DayType) => {
    setRequestedDay(day)
    goTo('workout')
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
      <main key={tab}>{screen()}</main>
      <nav
        class="tabbar"
        aria-label="Sections"
        style={{ '--tab-count': tabs.length, '--tab-index': tabs.findIndex((t) => t.id === tab) }}
      >
        <span class="tab-indicator" aria-hidden="true" />
        {tabs.map((t) => (
          <button key={t.id} type="button" aria-current={tab === t.id ? 'page' : undefined} onClick={() => goTo(t.id)}>
            <Icon name={t.icon} />
            {t.label}
          </button>
        ))}
      </nav>
      {openDay && <DaySheet key={openDay.getTime()} date={openDay} onClose={closeDay} />}
    </OpenDay.Provider>
  )
}
