/** Port of DataManagementView: export, import and reset. */
import { useRef, useState } from 'preact/hooks'
import { db } from '../data/db'
import { counts, describeCounts, exportFile, importFile, lastBackup, markBackedUp, resetAll } from '../data/repository'
import { shareOrDownload } from '../data/share'
import { useLive } from '../data/useLive'

type Message = { tone: 'success' | 'error'; text: string }

export function DataCard() {
  const stored = useLive(() => counts(db()))
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<Message>()
  const [backedUp, setBackedUp] = useState(() => lastBackup())
  // A real input in the page: iOS Safari can drop the change event from detached ones.
  const fileInput = useRef<HTMLInputElement>(null)

  async function run(action: () => Promise<Message | undefined>) {
    setBusy(true)
    setMessage(undefined)
    try {
      setMessage(await action())
    } catch (error) {
      setMessage({ tone: 'error', text: `Failed: ${error instanceof Error ? error.message : String(error)}` })
    } finally {
      setBusy(false)
    }
  }

  const onExport = () =>
    run(async () => {
      const file = await exportFile(db())
      if (!(await shareOrDownload(file.name, file.text))) return undefined
      markBackedUp()
      setBackedUp(lastBackup())
      return { tone: 'success', text: `Saved ${file.name}.` }
    })

  const onFileChosen = (input: HTMLInputElement) =>
    run(async () => {
      const file = input.files?.[0]
      input.value = '' // so choosing the same file again still fires
      if (!file) return undefined
      const text = await file.text()
      let result
      try {
        result = await importFile(db(), text)
      } catch (error) {
        const reason = error instanceof SyntaxError ? "the file isn't valid JSON" : error instanceof Error ? error.message : String(error)
        return { tone: 'error', text: `Import failed: ${reason}. Nothing was changed.` }
      }
      return { tone: 'success', text: result.summary }
    })

  const onReset = () => {
    const ok = confirm(
      'Reset all data?\n\nThis permanently deletes all workouts, weigh-ins, checklist ticks, diary notes and doses on this device. Export first if you might want it back.',
    )
    if (ok) run(async () => (await resetAll(db()), { tone: 'success', text: 'All data deleted.' }))
  }

  return (
    <div class="card">
      <h2 class="card-title">Data Management</h2>
      {stored && (
        <p class="muted small number">
          {describeCounts(stored, ' · ')}
        </p>
      )}
      <div class="stack">
        <button type="button" class="button prominent" disabled={busy} onClick={onExport}>
          Export Data
        </button>
        <button type="button" class="button" disabled={busy} onClick={() => fileInput.current?.click()}>
          Import Data
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          aria-label="Choose an export file to import"
          onChange={(e) => onFileChosen(e.currentTarget)}
        />
        <button type="button" class="button destructive" disabled={busy} onClick={onReset}>
          Reset All Data
        </button>
      </div>
      {message && (
        <p class={`small ${message.tone}`} role="status">
          {message.text}
        </p>
      )}
      <p class="muted small">
        Everything is stored only on this device. Import the file from the iPhone app's Export Data to bring your history
        over. Export regularly: it's your backup.
        {backedUp && ` Last export: ${backedUp.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}.`}
      </p>
    </div>
  )
}
