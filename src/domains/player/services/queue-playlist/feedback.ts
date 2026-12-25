/**
 * "Save as playlist" told by the toaster: working, result, Undo and Retry.
 *
 * @module domains/player/services/queue-playlist/feedback
 */
import { toast } from '@components/toaster'
import { countNoun } from '@player/utils/media-noun'
import { type Fetcher, NO_SONGS, PARTIAL, saveQueueAsPlaylist } from './service'

const TOAST_ID = 'queue-playlist'
const send: Fetcher = (url, init) => fetch(url, init)

const deletePlaylist = async (id: number, fetcher: Fetcher) => {
  const response = await fetcher(`/api/user/playlists/${id}`, {
    method: 'DELETE',
  }).catch(() => undefined)
  if (response?.ok) {
    toast({ id: TOAST_ID, kind: 'removed', title: 'Playlist deleted' })
    return
  }
  toast({
    id: TOAST_ID,
    kind: 'error',
    title: 'Could not delete the playlist',
    action: { label: 'Retry', run: () => deletePlaylist(id, fetcher) },
  })
}

/** @returns Whether the whole queue was saved */
export const saveQueueWithFeedback = async (
  name: string,
  musicIds: readonly number[],
  fetcher: Fetcher = send
): Promise<boolean> => {
  if (musicIds.length === 0) {
    toast({ id: TOAST_ID, kind: 'info', title: NO_SONGS })
    return false
  }
  toast({
    id: TOAST_ID,
    kind: 'working',
    title: `Saving ${countNoun(musicIds.length, 'song')} to a playlist`,
  })
  const result = await saveQueueAsPlaylist(name, musicIds, fetcher)
  if (result.ok) {
    toast({
      id: TOAST_ID,
      kind: 'success',
      title: 'Queue saved as a playlist',
      detail: name,
      action: {
        label: 'Undo',
        run: () => deletePlaylist(result.id, fetcher),
      },
    })
    return true
  }
  // A partial save left a playlist behind: trying again would make another.
  const isPartial = result.message === PARTIAL
  toast({
    id: TOAST_ID,
    kind: 'error',
    title: isPartial ? PARTIAL : 'Could not save the playlist',
    detail: isPartial ? undefined : result.message,
    action: isPartial
      ? undefined
      : {
          label: 'Retry',
          run: () => saveQueueWithFeedback(name, musicIds, fetcher),
        },
  })
  return false
}
