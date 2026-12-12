/**
 * Port of ReminderSettingsCard. The settings save under the iOS app's keys; the web app can't
 * send notifications on its own yet, so the card says so rather than pretending.
 */
import { useState } from 'preact/hooks'
import { Icon, type IconName } from '../../icons'
import { DOSE_NAME } from '../../domain/doseSchedule'
import { loadReminders, minutesToTime, saveReminder, timeToMinutes, type ReminderSetting, type ReminderSettings } from '../../domain/programEdit'

export function ReminderCard() {
  const [settings, setSettings] = useState(loadReminders)

  const update = (which: keyof ReminderSettings, next: ReminderSetting) => {
    saveReminder(which, next)
    setSettings({ ...settings, [which]: next })
  }

  return (
    <div class="card reminder-card">
      <h2 class="card-title">Reminders</h2>
      <Reminder
        icon="scale"
        label="Morning weigh-in"
        hint="Skipped on days you've already logged your weight."
        setting={settings.weighIn}
        onChange={(s) => update('weighIn', s)}
      />
      <Reminder
        icon="syringe"
        label={`${DOSE_NAME} due`}
        hint="On the due day, then daily until you mark it taken."
        setting={settings.dose}
        onChange={(s) => update('dose', s)}
      />
      <div class="reminder-note" role="note">
        <Icon name="bell" size={18} />
        <p class="small">
          The web app can't send notifications yet. Your times are saved for when it can; until then, Home shows what's due.
        </p>
      </div>
    </div>
  )
}

function Reminder({
  icon,
  label,
  hint,
  setting,
  onChange,
}: {
  icon: IconName
  label: string
  hint: string
  setting: ReminderSetting
  onChange: (s: ReminderSetting) => void
}) {
  return (
    <div class={`reminder${setting.enabled ? ' on' : ''}`}>
      <label class="reminder-main">
        <span class="reminder-icon" aria-hidden="true">
          <Icon name={icon} size={18} />
        </span>
        <span class="grow">{label}</span>
        <input type="checkbox" role="switch" class="switch" checked={setting.enabled} onChange={(e) => onChange({ ...setting, enabled: e.currentTarget.checked })} />
      </label>
      {setting.enabled && (
        <label class="reminder-time">
          <span class="muted small">Time</span>
          <input
            type="time"
            class="date-input number"
            value={minutesToTime(setting.minutes)}
            onChange={(e) => {
              const minutes = timeToMinutes(e.currentTarget.value)
              if (minutes !== undefined) onChange({ ...setting, minutes })
            }}
          />
        </label>
      )}
      {setting.enabled && <p class="small tertiary reminder-hint">{hint}</p>}
    </div>
  )
}
