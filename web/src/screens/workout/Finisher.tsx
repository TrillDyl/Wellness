/** The daily posture finisher. Port of RecoveryView. */
import { completedTaskIds, toggleTask } from '../../data/actions'
import { db } from '../../data/db'
import { useLive } from '../../data/useLive'
import { recoveryItems } from '../../domain/checklists'
import { Icon } from '../../icons'

export function Finisher({ onDone }: { onDone: () => void }) {
  const done = useLive(() => completedTaskIds(db())) ?? new Set<string>()
  const count = recoveryItems.filter((i) => done.has(i.id)).length
  const all = count === recoveryItems.length

  const fraction = count / recoveryItems.length

  return (
    <div class="overlay-screen finisher-screen" role="dialog" aria-modal="true" aria-label="Daily Finisher">
      <header class="overlay-bar">
        <span class="bar-button" />
        <strong>Daily Finisher</strong>
        <button type="button" class="bar-button text accent" onClick={onDone}>
          Done
        </button>
      </header>
      <div class="overlay-content">
        <section class={`finisher-hero${all ? ' complete' : ''}`} aria-label="Progress">
          <span class="eyebrow">Posture &amp; mobility</span>
          <div class="finisher-figures">
            <span class="progress-count number">
              <span>{count}</span>
              <span class="progress-total">/{recoveryItems.length}</span>
            </span>
            <span class={`finisher-status small${all ? ' success' : ' muted'}`}>
              {all ? (
                <>
                  <Icon name="check" size={16} /> All done for today
                </>
              ) : (
                <>
                  {recoveryItems.length - count} to go<span class="sr-only"> · {count}/{recoveryItems.length} complete</span>
                </>
              )}
            </span>
          </div>
          <div class="progress-bar" aria-hidden="true">
            <span style={{ transform: `scaleX(${fraction})` }} />
          </div>
        </section>

        <div class="finisher-list">
          {recoveryItems.map((item) => {
            const checked = done.has(item.id)
            return (
              <button
                key={item.id}
                type="button"
                class={`check-row finisher-row${checked ? ' checked' : ''}`}
                aria-pressed={checked}
                onClick={() => void toggleTask(db(), item.id)}
              >
                <span class="check-box" aria-hidden="true">
                  {checked && <Icon name="check" size={16} />}
                </span>
                <span class="finisher-text">
                  <span class="finisher-name">{item.name}</span>
                  <span class="sr-only"> — </span>
                  <span class="muted small">{item.detail}</span>
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export function finisherDone(done: Set<string>): boolean {
  return recoveryItems.every((i) => done.has(i.id))
}
