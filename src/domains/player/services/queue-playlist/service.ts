/**
 * "Save as playlist": turns the songs of the queue into a playlist.
 *
 * @module domains/player/services/queue-playlist/service
 * @remarks
 * `createPlaylist` reads "New playlists are" (private, with a link or public).
 * Songs are added one by one in play order; the API has no bulk add.
 */
import { createPlaylist } from '@settings/utils/new-playlist'
import type { MediaItem } from '@player/types'

const MAX_SONGS = 200
export const NO_SONGS = 'There are no songs in the queue to save.'
export const PARTIAL =
  'The playlist was created, but some songs could not be added.'

export type Fetcher = (url: string, init: RequestInit) => Promise<Response>

export type SaveResult =
  { ok: true; id: number } | { ok: false; message: string }

/** Song ids of the queue, each once, in play order. */
export const queueMusicIds = (
  items: Readonly<Record<string, MediaItem | undefined>>,
  order: readonly string[]
): number[] => {
  const ids = order.flatMap((uid) => {
    const item = items[uid]
    return item?.kind === 'music' ? [item.payload.musicId] : []
  })
  return [...new Set(ids)].slice(0, MAX_SONGS)
}

/** Creates the playlist and appends `musicIds`; never throws. */
export const saveQueueAsPlaylist = async (
  name: string,
  musicIds: readonly number[],
  fetcher: Fetcher = (url, init) => fetch(url, init)
): Promise<SaveResult> => {
  if (musicIds.length === 0) return { ok: false, message: NO_SONGS }
  const created = await createPlaylist(name)
  if (!created.ok) return created
  try {
    for (const musicId of musicIds) {
      const response = await fetcher(
        `/api/user/playlists/${created.id}/tracks`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ musicId }),
        }
      )
      // 409: the song is already there; anything else is a real failure.
      if (!response.ok && response.status !== 409)
        return { ok: false, message: PARTIAL }
    }
  } catch {
    return { ok: false, message: PARTIAL }
  }
  return { ok: true, id: created.id }
}
