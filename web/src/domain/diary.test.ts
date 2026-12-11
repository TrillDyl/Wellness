import { expect, test } from 'vitest'
import { canOpenDay, dayLinks, earlierByMonth, isBlankNote, notePreview, weightByDay } from './diary'
import { makeSession, makeWellnessEntry } from './models'

const now = new Date(2026, 11, 11, 18)

test('earlier entries leave out today and group by month, newest first', () => {
  const days = [new Date(2026, 11, 11), new Date(2026, 10, 3), new Date(2026, 11, 2), new Date(2026, 11, 9), new Date(2026, 10, 28)]
  const groups = earlierByMonth(days.map((date) => ({ date })), now)
  expect(groups.map((g) => g.month)).toEqual([new Date(2026, 11, 1), new Date(2026, 10, 1)])
  expect(groups[0].entries.map((e) => e.date.getDate())).toEqual([9, 2])
  expect(groups[1].entries.map((e) => e.date.getDate())).toEqual([28, 3])
})

test('weight by day skips zero weights and keeps the first per day', () => {
  const map = weightByDay([
    makeWellnessEntry(new Date(2026, 11, 10), 0),
    makeWellnessEntry(new Date(2026, 11, 10), 158.4),
    makeWellnessEntry(new Date(2026, 11, 10), 159),
  ])
  expect([...map]).toEqual([[new Date(2026, 11, 10).getTime(), 158.4]])
})

test('a photo-only note previews as Photo; blank means no text and no photo', () => {
  expect(notePreview({ text: ' ' })).toBe('Photo')
  expect(notePreview({ text: 'Good' })).toBe('Good')
  expect(isBlankNote(' \n', false)).toBe(true)
  expect(isBlankNote('', true)).toBe(false)
})

test('day links find that day’s weigh-in and workouts', () => {
  const day = new Date(2026, 11, 9)
  const late = makeSession(new Date(2026, 11, 9, 19), 'legs')
  const early = makeSession(new Date(2026, 11, 9, 7), 'push')
  const other = makeSession(new Date(2026, 11, 10, 7), 'pull')
  const links = dayLinks(day, [makeWellnessEntry(new Date(2026, 11, 9), 158.2)], [late, other, early])
  expect(links.weight).toBe(158.2)
  expect(links.workouts.map((s) => s.dayType).sort()).toEqual(['legs', 'push'])
  expect(dayLinks(new Date(2026, 11, 8), [], []).weight).toBeUndefined()
})

test('only today and earlier can be opened', () => {
  expect(canOpenDay(new Date(2026, 11, 11, 23), now)).toBe(true)
  expect(canOpenDay(new Date(2026, 11, 12), now)).toBe(false)
})
