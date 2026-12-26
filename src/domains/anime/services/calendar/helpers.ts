/**
 * Calendar rows into card payloads.
 *
 * @module domains/anime/services/calendar/helpers
 */
import type { CalendarAnimeRow } from '@anime/repositories/calendar'
import type { CalendarSeasonAnime } from '@anime/types'
import { parseBroadcastTime } from '@anime/utils/calendar-time'
import { toWeekday } from '@anime/utils/jst'
import { buildMediaUrl } from '@media/mappers/media-url'
import { premierePrecision } from '@utils/premiere-date'

export const toArt = (row: CalendarAnimeRow) => {
  const posterUrl = buildMediaUrl({
    entity: 'anime',
    entity_id: row.malId,
    type: 'poster',
    size: 'large',
    source: 'myanimelist',
  })
  return {
    posterUrl,
    artUrl: row.hasBanner
      ? buildMediaUrl({ entity: 'anime', entity_id: row.malId, type: 'banner' })
      : posterUrl,
  }
}

export const toSeasonAnime = (row: CalendarAnimeRow): CalendarSeasonAnime => {
  // A movie has no weekly slot, whatever the source lists.
  const isMovie = row.type === 'Movie'
  return {
    malId: row.malId,
    title: row.title,
    type: row.type,
    score: row.score,
    members: row.members,
    studio: row.studio,
    genres: row.genres ?? [],
    airedFrom: row.airedFrom,
    precision: premierePrecision(row),
    day: isMovie ? null : toWeekday(row.broadcastDay),
    minutes: isMovie ? null : parseBroadcastTime(row.broadcastTime),
    synopsis: row.synopsis,
    ...toArt(row),
  }
}
