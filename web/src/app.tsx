import { useState } from 'preact/hooks'
import { Icon, type IconName } from './icons'
import { dailyTasks } from './domain/checklists'
import { dayTypeInfo, exercisesFor, repRangeText, scheduledToday } from './domain/program'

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
      <main>{tab === 'home' ? <HomePreview /> : <Placeholder title={tabs.find((t) => t.id === tab)!.label} />}</main>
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

/** Temporary Home: shows today's plan straight from the ported program logic. */
function HomePreview() {
  const today = scheduledToday()
  const info = dayTypeInfo[today]
  const exercises = exercisesFor(today)

  return (
    <section class="screen">
      <h1>Today</h1>
      <div class="card">
        <div style={{ color: info.color, fontWeight: 700, fontSize: 22 }}>{info.name}</div>
        <div class="muted">{info.description}</div>
      </div>
      {exercises.length > 0 && (
        <div class="card">
          {exercises.map((e) => (
            <div key={e.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}>
              <span>{e.name}</span>
              <span class="number muted">{repRangeText(e)}</span>
            </div>
          ))}
        </div>
      )}
      <div class="card">
        {dailyTasks(today).map((t) => (
          <div key={t.id} style={{ padding: '6px 0' }}>
            {t.label}
          </div>
        ))}
      </div>
      <p class="muted">Web version in progress: logging, history and import arrive in the next phases.</p>
    </section>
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
