/**
 * The add-to-queue request of a search row.
 *
 * @module domains/search/utils/row-queue-request/util
 * @remarks
 * Rows carry no catalog id, only their link (`/anime/52991`,
 * `/manga/2/...`) and, for songs, the `/media/music/{id}/audio` URL; the
 * request is read from those.
 */
import type { QueueAddRequest } from '@components/queue-add-button/request'
import type { SearchResultRow } from '@search/mappers/search-result-row'

const ENTITY_LINK = /^\/(anime|manga)\/(\d+)(?:[/?#]|$)/

/** Request for the row's add-to-queue button; `undefined` when none fits. */
export const getRowQueueRequest = (
  row: SearchResultRow
): QueueAddRequest | undefined => {
  const artworkUrl = row.imageUrl || undefined
  if (row.type === 'music') {
    if (!row.audioUrl) return undefined
    return {
      kind: 'music',
      audioUrl: row.audioUrl,
      title: row.title,
      ...(row.subtitle ? { artist: row.subtitle } : {}),
      ...(artworkUrl ? { artworkUrl } : {}),
    }
  }
  if (row.type !== 'anime' && row.type !== 'manga') return undefined
  const match = ENTITY_LINK.exec(row.href ?? '')
  if (match?.[1] !== row.type) return undefined
  return {
    kind: row.type,
    malId: Number(match[2]),
    title: row.title,
    ...(artworkUrl ? { artworkUrl } : {}),
  }
}
