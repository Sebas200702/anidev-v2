/**
 * Add-to-queue requests the shell handles without asking.
 *
 * @module domains/player/components/QueueAddPicker/direct-add
 * @remarks
 * A song, an episode or a chapter goes straight to the end of the queue; an
 * anime or a manga opens the picker instead.
 */
import { clientText } from '@shared/i18n/translate/client'
import type { QueueAddRequest } from '@components/queue-add-button/request'
import { addWithFeedback } from '@player/commands/add-with-feedback'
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
        label: clientText('{title} · Episode {number}', {
          title: request.animeTitle,
          number: request.number,
        }),
      }
    case 'chapter':
      return {
        item: createChapterQueueItem(request),
        label: clientText('{title} · Chapter {number}', {
          title: request.title,
          number: request.number,
        }),
      }
    default:
      return undefined
  }
}

/**
 * Queues a song, episode or chapter and says so. Ignores an anime or a manga
 * (the picker asks first) and a song URL that names no track.
 */
export const addRequestNow = (request: QueueAddRequest): void => {
  const entry = toItem(request)
  if (!entry) return
  // Like the shift-click enqueue: a running 30 s preview hands the player back.
  if (request.kind === 'music') previewSlot.stop()
  const { item, label } = entry
  addWithFeedback([item], { label })
}
