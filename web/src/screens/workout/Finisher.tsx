/** The daily posture finisher. Port of RecoveryView. */
import { completedTaskIds, toggleTask } from '../../data/actions'
import { db } from '../../data/db'
import { useLive } from '../../data/useLive'
import { recoveryItems } from '../../domain/checklists'

export function Finisher({ onDone }: { onDone: () => void }) {
  const done = useLive(() => completedTaskIds(db())) ?? new Set<string>()
  const count = recoveryItems.filter((i) => done.has(i.id)).length
  const all = count === recoveryItems.length

  return (
    <div class="overlay-screen" role="dialog" aria-modal="true" aria-label="Daily Finisher">
      <header class="overlay-bar">
        <button type="button" class="bar-button text accent" onClick={onDone}>
          Done
        </button>
        <strong>Daily Finisher</strong>
        <span class="bar-button" />
      </header>
      <div class="overlay-content">
        {recoveryItems.map((item) => {
          const checked = done.has(item.id)
          return (
            <button
              key={item.id}
              type="button"
              class={`check-row${checked ? ' checked' : ''}`}
              aria-pressed={checked}
              onClick={() => void toggleTask(db(), item.id)}
            >
              <span class="check-box" aria-hidden="true">
                {checked ? '✓' : ''}
              </span>
              <span>
                {item.name} — <span class="muted">{item.detail}</span>
              </span>
            </button>
          )
        })}
        <p class="center small" style={{ color: all ? 'var(--success)' : 'var(--text-secondary)', fontWeight: 600 }}>
          {count}/{recoveryItems.length} complete
        </p>
      </div>
    </div>
  )
}

export function finisherDone(done: Set<string>): boolean {
  return recoveryItems.every((i) => done.has(i.id))
}
