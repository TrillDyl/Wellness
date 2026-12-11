import { useState } from 'preact/hooks'
import { Icon, type IconName } from './icons'
import { HomeScreen } from './screens/HomeScreen'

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

  return (
    <>
      <main>{tab === 'home' ? <HomeScreen /> : <Placeholder title={tabs.find((t) => t.id === tab)!.label} />}</main>
      <nav class="tabbar" aria-label="Sections">
        {tabs.map((t) => (
          <button key={t.id} type="button" aria-current={tab === t.id ? 'page' : undefined} onClick={() => setTab(t.id)}>
            <Icon name={t.icon} />
            {t.label}
          </button>
        ))}
      </nav>
    </>
  )
}

function Placeholder({ title }: { title: string }) {
  return (
    <section class="screen">
      <h1>{title}</h1>
      <div class="card muted">Coming in a later phase.</div>
    </section>
  )
}
