/**
 * The episodes around a moment, from the calendar weeks.
 *
 * @module domains/anime/services/anime-landing/recent
 * @remarks
 * The page is edge cached, so the list holds a day of past slots and a day of
 * coming ones and the browser shows those that have aired. Only slots with a
 * stored episode count: a number is never guessed.
 */
import { animeLandingRepository } from '@anime/repositories/anime-landing'
import { calendarService } from '@anime/services/calendar'
import type { RecentEpisode } from '@anime/types'
import {
  broadcastInstant,
  jstDateOf,
  weekStart,
} from '@anime/utils/calendar-time'
import { EPISODE_THUMBNAIL_MEDIA_TYPE } from '@media/constants'
import { buildMediaUrl } from '@media/mappers/media-url'

const DAY_MS = 86_400_000

/** Titles that only say the number again. */
const GENERIC_TITLE = /^episode\s*\d+$/i

/** Slots from a day before `now` to a day after, newest first. */
const loadSlots = async (now: number) => {
  const mondays = new Set(
    [now - DAY_MS, now + DAY_MS].map((at) => weekStart(jstDateOf(at)))
  )
  const weeks = await Promise.all(
    [...mondays].map((monday) => calendarService.getWeek(monday))
  )
  // Neighbouring weeks share their edge days.
  const bySlot = new Map(
    weeks.flat().map((slot) => [`${slot.malId}:${slot.date}`, slot])
  )
  return [...bySlot.values()]
    .flatMap(({ malId, title, date, minutes, episode }) => {
      if (episode === null || minutes === null) return []
      const at = broadcastInstant(date, minutes)
      if (Math.abs(at - now) >= DAY_MS) return []
      return [{ malId, title, number: episode, at }]
    })
    .sort((a, b) => b.at - a.at || a.malId - b.malId)
}

/**
 * @param now - Moment of the read, epoch ms
 * @throws {InfraError} On database or cache failure
 */
export const loadRecentEpisodes = async (
  now: number
): Promise<RecentEpisode[]> => {
  const slots = await loadSlots(now)
  const rows = await animeLandingRepository.findEpisodes(slots)
  const byKey = new Map(
    rows.map((row) => [`${row.animeId}:${row.number}`, row])
  )

  return slots.flatMap((slot) => {
    const row = byKey.get(`${slot.malId}:${slot.number}`)
    if (!row) return []
    return [
      {
        ...slot,
        episodeTitle: GENERIC_TITLE.test(row.title) ? null : row.title,
        imageUrl: buildMediaUrl({
          entity: 'episode',
          entity_id: row.id,
          type: EPISODE_THUMBNAIL_MEDIA_TYPE,
        }),
      },
    ]
  })
}
