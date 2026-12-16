/**
 * Add-to-queue requests the shell handles without asking.
 *
 * @module domains/player/components/QueueAddPicker/direct-add
 * @remarks
 * A song, an episode or a chapter goes straight to the end of the queue; an
 * anime or a manga opens the picker instead. Each add answers with the line
 * the toast shows.
 */
import type { QueueAddRequest } from '@components/queue-add-button/request'
import { addToQueue } from '@player/commands/add-to-queue'
import { previewSlot } from '@player/services/preview'
import type { MediaItem } from '@player/types'
import { createMusicItem } from '@player/utils/music-item'
import {
  createChapterQueueItem,
  createEpisodeQueueItem,
} from '@player/utils/queue-add'

const toItem = (
  request: QueueAddRequest
): { item: MediaItem; label: string } | undefined => {
  switch (request.kind) {
    case 'music': {
      const item = createMusicItem({
        audioUrl: request.audioUrl,
        title: request.title,
        artist: request.artist,
        artworkUrl: request.artworkUrl,
      })
      return item && { item, label: request.title }
    }
    case 'episode':
      return {
        item: createEpisodeQueueItem(request),
        label: `${request.animeTitle} · Episode ${request.number}`,
      }
    case 'chapter':
      return {
        item: createChapterQueueItem(request),
        label: `${request.title} · Chapter ${request.number}`,
      }
    default:
      return undefined
  }
}

/**
 * Queues a song, episode or chapter.
 *
 * @returns The toast line, or `undefined` for an anime or manga (the picker
 * asks first) and for a song URL that names no track
 */
export const addRequestNow = (request: QueueAddRequest): string | undefined => {
  const entry = toItem(request)
  if (!entry) return undefined
  // Like the shift-click enqueue: a running 30 s preview hands the player back.
  if (request.kind === 'music') previewSlot.stop()
  const added = addToQueue([entry.item])
  return `${added > 0 ? 'Added to queue' : 'Already in queue'}: ${entry.label}`
}

/** `1 episode`, `3 chapters`. */
export const countNoun = (count: number, noun: string): string =>
  `${count} ${noun}${count === 1 ? '' : 's'}`

/** Toast line after the picker added `count` episodes or chapters. */
export const formatAddedMessage = (
  count: number,
  noun: 'episode' | 'chapter'
): string =>
  count > 0
    ? `Added ${countNoun(count, noun)} to queue`
    : `Those ${noun}s are already in the queue`
