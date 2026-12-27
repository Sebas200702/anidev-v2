/**
 * Turns a player item into what a room accepts, and back.
 *
 * @module domains/party/utils/to-party-item
 * @remarks
 * Rooms never carry media addresses: a poster or cover that is not a plain
 * path is dropped, and every device resolves its own.
 */
import { toStoredMediaUrl } from '@utils/media-revision'
import type { PartyMediaItem, PartyQueueItem } from '@party/schemas'
import type { MediaItem } from '@player/types'

const TEXT_MAX = 200

const isPlainArtwork = (url: string): boolean =>
  (url.startsWith('/') && !url.startsWith('//')) ||
  (url.startsWith('https://') && !/[?#]/.test(url))

const withoutUrls = (payload: MediaItem['payload']): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(payload).filter(
      ([, value]) =>
        value !== undefined &&
        !(typeof value === 'string' && /https?:\/\//i.test(value))
    )
  )

export const toPartyItem = (item: MediaItem): PartyMediaItem => {
  const { subtitle, durationSeconds, context } = item
  const artworkUrl = item.artworkUrl && toStoredMediaUrl(item.artworkUrl)
  return {
    uid: item.uid,
    kind: item.kind,
    resourceId: item.resourceId,
    title: item.title.slice(0, TEXT_MAX) || 'Untitled',
    ...(subtitle && { subtitle: subtitle.slice(0, TEXT_MAX) }),
    ...(artworkUrl && isPlainArtwork(artworkUrl) && { artworkUrl }),
    ...(durationSeconds && { durationSeconds }),
    ...(context && { context: { kind: context.kind, id: context.id } }),
    transition: {
      crossfadeSeconds: item.transition.crossfadeSeconds,
      autoAdvance: item.transition.autoAdvance,
    },
    ...(item.origin === 'auto' && { origin: 'auto' as const }),
    payload: withoutUrls(item.payload),
  }
}

/** The same item for the player's queue. */
export const toPlayerItem = ({
  addedBy: _addedBy,
  adder: _adder,
  ...item
}: PartyQueueItem): MediaItem =>
  ({
    transition: { crossfadeSeconds: 0, autoAdvance: true },
    origin: 'user',
    ...item,
  }) as unknown as MediaItem
