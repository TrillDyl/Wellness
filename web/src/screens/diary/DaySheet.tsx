/**
 * Port of DaySheet: one day's weigh-in, workouts, and the diary note with an optional photo.
 * The note saves as you type. Opened from the Diary tab, the week strip and the weight chart.
 */
import { createContext } from 'preact'
import { useContext, useEffect, useRef, useState } from 'preact/hooks'
import { ActionSheet } from '../../components/ActionSheet'
import { saveNoteText, setNotePhoto } from '../../data/actions'
import { db } from '../../data/db'
import { preparePhoto, usePhotoURL } from '../../data/photo'
import { useLive } from '../../data/useLive'
import { startOfDay } from '../../domain/dates'
import { dayLinks } from '../../domain/diary'
import { formatWeight, relativeTime } from '../../domain/format'
import { setCount } from '../../domain/history'
import type { ID, WorkoutSession } from '../../domain/models'
import { asDayType, dayTypeInfo } from '../../domain/program'
import { Icon, type IconName } from '../../icons'
import { SessionDetail } from '../history/SessionDetail'

/** Opens the day sheet for a date. Provided by the app shell. */
export const OpenDay = createContext<(day: Date) => void>(() => {})
export const useOpenDay = () => useContext(OpenDay)

export function DaySheet({ date, onClose }: { date: Date; onClose: () => void }) {
  const day = startOfDay(date)
  const data = useLive(async () => {
    const d = db()
    const [sessions, wellness, note] = await Promise.all([d.sessions.toArray(), d.wellness.toArray(), d.diary.where('date').equals(day).first()])
    return { sessions, wellness, note }
  }, [day.getTime()])

  const [text, setText] = useState<string>()
  const [openId, setOpenId] = useState<ID>()
  const [photoMenu, setPhotoMenu] = useState(false)
  const [fullPhoto, setFullPhoto] = useState(false)
  const [loadingPhoto, setLoadingPhoto] = useState(false)
  const picker = useRef<HTMLInputElement>(null)
  const note = data?.note
  const photo = usePhotoURL(note?.id)

  // Like onAppear: the field starts from the stored note once, then the field leads.
  useEffect(() => {
    if (data && text === undefined) setText(data.note?.text ?? '')
  }, [data, text])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !openId && !fullPhoto && !photoMenu && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, openId, fullPhoto, photoMenu])

  const write = (value: string) => {
    setText(value)
    void saveNoteText(db(), day, value)
  }

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return
    setLoadingPhoto(true)
    const bytes = await preparePhoto(file)
    if (bytes) await setNotePhoto(db(), day, bytes, text ?? '')
    else alert("That image couldn't be read.")
    setLoadingPhoto(false)
  }

  const open = openId ? data?.sessions.find((s) => s.id === openId) : undefined
  if (open && data) {
    return (
      <div class="overlay-screen scroll" role="dialog" aria-modal="true">
        <SessionDetail session={open} history={data.sessions} backLabel="Day" onBack={() => setOpenId(undefined)} />
      </div>
    )
  }

  const links = data ? dayLinks(day, data.wellness, data.sessions) : undefined
  const title = day.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })

  return (
    <div class="overlay-screen" role="dialog" aria-modal="true" aria-label={title}>
      <header class="overlay-bar">
        <span class="bar-button" />
        <strong>{title}</strong>
        <button type="button" class="bar-button text accent" onClick={onClose}>
          Done
        </button>
      </header>
      <div class="overlay-content">
        <div class="day-tiles">
          {links?.weight !== undefined ? (
            <Tile icon="scale" title="Weigh-in" value={`${formatWeight(links.weight)} lb`} tint="var(--accent)" />
          ) : (
            <Tile icon="scale" title="No weigh-in" />
          )}
          {links?.workouts.map((s) => <WorkoutTile key={s.id} session={s} onOpen={() => setOpenId(s.id)} />)}
          {links && links.workouts.length === 0 && <Tile icon="dumbbell" title="No workout" />}
        </div>

        <div class="card">
          <div class="row card-heading">
            <strong>Note</strong>
            {note && <span class="small tertiary">Edited {relativeTime(note.updatedAt)}</span>}
          </div>
          <textarea
            class="note-field"
            aria-label="Note"
            placeholder="How did today go?"
            rows={photo ? 2 : 6}
            value={text ?? ''}
            disabled={text === undefined}
            onInput={(e) => write(e.currentTarget.value)}
          />
          {photo ? (
            <div class="note-photo">
              <button type="button" class="plain photo-button" aria-label="Show photo full screen" onClick={() => setFullPhoto(true)}>
                <img src={photo} alt="Diary photo" />
              </button>
              <button type="button" class="photo-menu" aria-label="Photo options" onClick={() => setPhotoMenu(true)}>
                <Icon name="more" size={18} />
              </button>
            </div>
          ) : (
            <button type="button" class="text-button accent add-photo" disabled={loadingPhoto || !data} onClick={() => picker.current?.click()}>
              <Icon name="photo" size={20} />
              {loadingPhoto ? 'Adding Photo…' : 'Add Photo'}
            </button>
          )}
          <input
            ref={picker}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const input = e.currentTarget
              void pickPhoto(input.files?.[0]).finally(() => (input.value = ''))
            }}
          />
        </div>
      </div>

      {photoMenu && (
        <ActionSheet
          title="Photo"
          actions={[
            { label: 'Replace Photo', onSelect: () => (setPhotoMenu(false), picker.current?.click()) },
            { label: 'Remove Photo', destructive: true, onSelect: () => (setPhotoMenu(false), void setNotePhoto(db(), day, undefined)) },
          ]}
          onCancel={() => setPhotoMenu(false)}
        />
      )}

      {fullPhoto && photo && (
        <div class="full-photo" role="dialog" aria-modal="true" aria-label="Photo">
          <img src={photo} alt="Diary photo" />
          <button type="button" class="photo-menu close" aria-label="Close" onClick={() => setFullPhoto(false)}>
            ✕
          </button>
        </div>
      )}
    </div>
  )
}

function Tile({ icon, title, value, tint }: { icon: IconName; title: string; value?: string; tint?: string }) {
  return (
    <div class="day-tile">
      <span style={{ color: tint ?? 'var(--text-tertiary)' }}>
        <Icon name={icon} size={18} />
      </span>
      <span class="muted small">{title}</span>
      <span class={`metric-small number${value ? '' : ' tertiary'}`}>{value ?? '—'}</span>
    </div>
  )
}

function WorkoutTile({ session, onOpen }: { session: WorkoutSession; onOpen: () => void }) {
  const info = dayTypeInfo[asDayType(session.dayType)]
  const sets = setCount(session)
  return (
    <button type="button" class="day-tile plain" onClick={onOpen}>
      <span class="row">
        <span style={{ color: info.color }}>
          <Icon name="dumbbell" size={18} />
        </span>
        <span class="chevron" aria-hidden="true">
          ›
        </span>
      </span>
      <span class="muted small">{info.name}</span>
      <span class="metric-small number">
        {sets} {sets === 1 ? 'set' : 'sets'}
      </span>
    </button>
  )
}
