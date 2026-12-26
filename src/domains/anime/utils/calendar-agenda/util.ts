/**
 * The week as a viewer in any zone sees it. Shared by the server (Japan
 * time) and the browser (the viewer's zone).
 *
 * @module domains/anime/utils/calendar-agenda/util
 */
import { weekDates, zonedParts } from '@anime/utils/calendar-time'
import type { AgendaDay, AgendaEntry } from './types'

/** A slot without an hour and a chapter keep their own date. */
export const entryDate = (
  { at, date }: Pick<AgendaEntry, 'at' | 'date'>,
  timeZone: string
): string => (at === null ? date : zonedParts(at, timeZone).date)

/** Chapters first, then by instant, unknown hours last. */
export const compareEntries = (a: AgendaEntry, b: AgendaEntry): number =>
  Number(a.kind === 'anime') - Number(b.kind === 'anime') ||
  (a.at ?? Number.MAX_SAFE_INTEGER) - (b.at ?? Number.MAX_SAFE_INTEGER)

/** Seven days, Monday first, with their counts and covers. */
export const summarizeWeek = (
  entries: readonly AgendaEntry[],
  monday: string,
  timeZone: string
): AgendaDay[] => {
  const dated = entries.map((entry) => ({
    ...entry,
    local: entryDate(entry, timeZone),
  }))
  return weekDates(monday).map((date) => {
    const day = dated.filter((e) => e.local === date).sort(compareEntries)
    return {
      date,
      episodes: day.filter((e) => e.kind === 'anime').length,
      chapters: day.filter((e) => e.kind === 'manga').length,
      covers: day.slice(0, 3).map((e) => e.cover),
    }
  })
}

/** The first entry that has not aired at `now`. */
export const nextOnAir = <T extends AgendaEntry>(
  entries: readonly T[],
  now: number
): T | undefined =>
  entries
    .filter((entry) => entry.at !== null && entry.at >= now)
    .sort(compareEntries)[0]
