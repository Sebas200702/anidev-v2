/**
 * Shapes of the anime landing payload.
 *
 * @module domains/anime/services/anime-landing/helpers
 */
import type { AiringRow } from '@anime/repositories/anime-landing'
import type { AiringSlot } from '@anime/types'
import { toWeekday } from '@anime/utils/jst'
import { buildMediaUrl } from '@media/mappers/media-url'

/** `HH:MM` on a 24-hour clock. */
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d/

/** Keeps only the rows with a real day and time: a slot is never invented. */
export const toAiringSlots = (rows: readonly AiringRow[]): AiringSlot[] =>
  rows.flatMap(({ broadcastDay, broadcastTime, type, ...row }) => {
    const day = toWeekday(broadcastDay)
    const time = broadcastTime?.match(CLOCK)?.[0]
    if (day === null || !time) return []
    return [
      {
        ...row,
        type: type || 'Unknown',
        day,
        time,
        imageUrl: buildMediaUrl({
          entity: 'anime',
          entity_id: row.malId,
          type: 'poster',
          size: 'small',
          source: 'myanimelist',
        }),
      },
    ]
  })

export const toBannerUrl = (malId: number): string =>
  buildMediaUrl({ entity: 'anime', entity_id: malId, type: 'banner' })

/** Rows in the order their names are listed; unlisted names are dropped. */
export const byListOrder = <T extends { name: string }>(
  rows: readonly T[],
  order: readonly string[]
): T[] => order.flatMap((name) => rows.filter((row) => row.name === name))
