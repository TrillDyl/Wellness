/** Port of DoseCard and DoseHistorySheet: the weekly Dupixent countdown. */
import { useState } from 'preact/hooks'
import { deleteDose, logDose } from '../../data/actions'
import { db } from '../../data/db'
import { isSameDay, startOfDay } from '../../domain/dates'
import { DOSE_INTERVAL_DAYS, DOSE_NAME, doseStatus } from '../../domain/doseSchedule'
import { doseDetail, doseHeadline, doseHistory, doseProgress, doseTint, newestDose } from '../../domain/home'
import type { MedicationDose } from '../../domain/models'
import { Icon } from '../../icons'

const R = 30
const RING = 2 * Math.PI * R

/** "4 days" → a big 4 and a quiet "days"; anything else stays words. */
function splitHeadline(text: string): { value?: string; unit: string } {
  const m = /^(\d+) (.+)$/.exec(text)
  return m ? { value: m[1], unit: m[2] } : { unit: text }
}

export function DoseCard({ doses }: { doses: MedicationDose[] }) {
  const [showHistory, setShowHistory] = useState(false)
  const last = newestDose(doses)
  const status = doseStatus(last)
  const tint = doseTint(status)
  const progress = doseProgress(status)
  const takenToday = last !== undefined && isSameDay(last, new Date())
  const urgent = !takenToday && (status.kind === 'dueToday' || status.kind === 'overdue')
  const headline = splitHeadline(doseHeadline(status))
  const buttonTint = takenToday ? 'var(--success)' : tint

  return (
    <div class="card dose-card" style={{ '--dose': tint }}>
      <div class="dose-top">
        <span class="eyebrow label-icon">
          <Icon name="syringe" size={14} />
          {DOSE_NAME}
        </span>
        <button type="button" class="chip-button" onClick={() => setShowHistory(true)}>
          History
        </button>
      </div>

      <div class="dose-body">
        <div class="dose-ring" aria-hidden="true">
          <svg viewBox="0 0 72 72">
            <circle class="ring-track" cx="36" cy="36" r={R} />
            <circle
              class="ring-fill"
              cx="36"
              cy="36"
              r={R}
              stroke-dasharray={RING}
              stroke-dashoffset={RING * (1 - progress)}
              stroke-opacity={progress > 0 ? 1 : 0}
              transform="rotate(-90 36 36)"
            />
          </svg>
          <Icon name={takenToday ? 'check' : 'syringe'} size={22} />
        </div>
        <div class="grow">
          <div class="dose-headline">
            {headline.value !== undefined && <span class="dose-value number">{headline.value}</span>}
            <span class={headline.value !== undefined ? 'dose-unit' : 'dose-words'}>{headline.unit}</span>
          </div>
          <div class="muted small">{doseDetail(status, last)}</div>
        </div>
      </div>

      <button
        type="button"
        class={`button full dose-action${urgent ? ' urgent' : ''}`}
        style={{ '--dose-button': status.kind === 'notStarted' && !takenToday ? 'var(--accent)' : buttonTint }}
        disabled={takenToday}
        onClick={() => void logDose(db())}
      >
        <Icon name={takenToday ? 'check' : 'syringe'} size={18} />
        {takenToday ? 'Taken today' : 'Mark taken'}
      </button>

      {showHistory && <DoseHistory doses={doses} onClose={() => setShowHistory(false)} />}
    </div>
  )
}

const inputDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

function DoseHistory({ doses, onClose }: { doses: MedicationDose[]; onClose: () => void }) {
  const [day, setDay] = useState(inputDate(new Date()))
  const picked = (() => {
    const [y, m, d] = day.split('-').map(Number)
    return y ? startOfDay(new Date(y, m - 1, d)) : undefined
  })()
  const alreadyLogged = !picked || doses.some((d) => isSameDay(d.date, picked))
  const rows = doseHistory(doses)

  const remove = (dose: MedicationDose) => {
    const when = dose.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
    if (confirm(`Delete the dose on ${when}?`)) void deleteDose(db(), dose.id)
  }

  return (
    <div class="overlay-screen" role="dialog" aria-modal="true" aria-label={DOSE_NAME}>
      <header class="overlay-bar">
        <span class="bar-button" />
        <strong>{DOSE_NAME}</strong>
        <button type="button" class="bar-button text accent" onClick={onClose}>
          Done
        </button>
      </header>
      <div class="overlay-content">
        <h2 class="section-header">Log a past dose</h2>
        <div class="card dose-log">
          <label class="row dose-log-row">
            <span>Date taken</span>
            <input type="date" class="date-input" value={day} max={inputDate(new Date())} onInput={(e) => setDay(e.currentTarget.value)} />
          </label>
          <button type="button" class="button full" disabled={alreadyLogged} onClick={() => picked && void logDose(db(), picked)}>
            <Icon name="plus" size={18} />
            {alreadyLogged && picked ? 'Already logged' : 'Log dose'}
          </button>
        </div>
        <p class="muted small section-footer">The next dose is due {DOSE_INTERVAL_DAYS} days after your most recent one.</p>

        <h2 class="section-header">History</h2>
        <div class="card dose-history">
          {rows.length === 0 && (
            <div class="empty">
              <Icon name="syringe" size={22} />
              <span class="muted">No doses logged yet.</span>
            </div>
          )}
          {rows.map(({ dose, gap, late }) => (
            <div class="dose-history-row" key={dose.id}>
              <span class={`dose-history-dot${late ? ' late' : ''}`} aria-hidden="true" />
              <div class="grow">
                <div>{dose.date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</div>
                {gap !== undefined && (
                  <div class={`small ${late ? 'warning-text' : 'muted'}`}>
                    <span class="number">{gap}</span> day{gap === 1 ? '' : 's'} after last{late ? ' · late' : ''}
                  </div>
                )}
              </div>
              <button type="button" class="icon-button dose-delete" aria-label="Delete dose" onClick={() => remove(dose)}>
                <Icon name="trash" size={18} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
