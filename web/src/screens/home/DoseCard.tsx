/** Port of DoseCard and DoseHistorySheet: the weekly Dupixent countdown. */
import { useState } from 'preact/hooks'
import { deleteDose, logDose } from '../../data/actions'
import { db } from '../../data/db'
import { isSameDay, startOfDay } from '../../domain/dates'
import { DOSE_INTERVAL_DAYS, DOSE_NAME, doseStatus } from '../../domain/doseSchedule'
import { doseDetail, doseHeadline, doseHistory, doseProgress, doseTint, newestDose } from '../../domain/home'
import type { MedicationDose } from '../../domain/models'
import { Icon } from '../../icons'

const RING = 2 * Math.PI * 25

export function DoseCard({ doses }: { doses: MedicationDose[] }) {
  const [showHistory, setShowHistory] = useState(false)
  const last = newestDose(doses)
  const status = doseStatus(last)
  const tint = doseTint(status)
  const progress = doseProgress(status)
  const takenToday = last !== undefined && isSameDay(last, new Date())

  return (
    <div class="card">
      <div class="row card-heading">
        <strong class="label-icon">
          <Icon name="syringe" size={18} />
          {DOSE_NAME}
        </strong>
        <button type="button" class="text-button muted" onClick={() => setShowHistory(true)}>
          History
        </button>
      </div>

      <div class="dose-body">
        <div class="dose-ring" style={{ color: tint }} aria-hidden="true">
          <svg viewBox="0 0 56 56">
            <circle class="ring-track" cx="28" cy="28" r="25" />
            <circle
              cx="28"
              cy="28"
              r="25"
              stroke="currentColor"
              stroke-dasharray={RING}
              stroke-dashoffset={RING * (1 - progress)}
              stroke-opacity={progress > 0 ? 1 : 0}
              transform="rotate(-90 28 28)"
            />
          </svg>
          <Icon name="syringe" size={22} />
        </div>
        <div>
          <div class="metric" style={{ color: tint }}>
            {doseHeadline(status)}
          </div>
          <div class="muted small">{doseDetail(status, last)}</div>
        </div>
      </div>

      <button
        type="button"
        class="button prominent full"
        style={{ background: takenToday ? 'var(--success)' : status.kind === 'notStarted' ? 'var(--card-lighter)' : tint }}
        disabled={takenToday}
        onClick={() => void logDose(db())}
      >
        <Icon name={takenToday ? 'check' : 'syringe'} size={18} />
        {takenToday ? 'Taken Today' : 'Mark Taken'}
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
        <h2 class="section-header">LOG A PAST DOSE</h2>
        <div class="card">
          <label class="row">
            <span>Date taken</span>
            <input type="date" class="date-input" value={day} max={inputDate(new Date())} onInput={(e) => setDay(e.currentTarget.value)} />
          </label>
          <button type="button" class="button full" disabled={alreadyLogged} onClick={() => picked && void logDose(db(), picked)}>
            Log Dose
          </button>
        </div>
        <p class="muted small section-footer">The next dose is due {DOSE_INTERVAL_DAYS} days after your most recent one.</p>

        <h2 class="section-header">HISTORY</h2>
        <div class="card list-card">
          {rows.length === 0 && <div class="muted">No doses logged yet.</div>}
          {rows.map(({ dose, gap, late }) => (
            <div class="row list-row" key={dose.id}>
              <span>{dose.date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</span>
              <span class="row-trailing">
                {gap !== undefined && (
                  <span class="small" style={{ color: late ? 'var(--warning)' : 'var(--text-secondary)' }}>
                    {gap} day{gap === 1 ? '' : 's'} after last
                  </span>
                )}
                <button type="button" class="text-button destructive small" aria-label="Delete dose" onClick={() => remove(dose)}>
                  Delete
                </button>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
