/**
 * @module domains/music/components/music-page/api
 * @remarks The requests of the song page script: like and unlike a song, and
 * save it to the viewer's playlists. Each takes the fetcher so tests need no
 * network; every failure becomes a plain result, never a throw.
 */

/** `fetch`-shaped function. */
export type Fetcher = (url: string, init?: RequestInit) => Promise<Response>

/** Answer of a like request. */
export type LikeOutcome =
  | { ok: true; likeCount: number }
  | { ok: false; status: number }

/** A playlist of the viewer, as the menu lists it. */
export interface OwnedPlaylist {
  id: number
  name: string
  trackCount: number
}

/** What happened when a song was added to a playlist. */
export type AddOutcome = 'added' | 'duplicate' | 'error'

const readJson = async (response: Response): Promise<unknown> => {
  try {
    return await response.json()
  } catch {
    return undefined
  }
}

/** Likes (`true`) or unlikes (`false`) a song. */
export const sendLike = async (
  fetcher: Fetcher,
  musicId: number,
  isLiking: boolean
): Promise<LikeOutcome> => {
  try {
    const response = await fetcher(`/api/music/${musicId}/like`, {
      method: isLiking ? 'PUT' : 'DELETE',
    })
    if (!response.ok) return { ok: false, status: response.status }
    const body = (await readJson(response)) as {
      data?: { likeCount?: number }
    }
    return { ok: true, likeCount: body?.data?.likeCount ?? 0 }
  } catch {
    return { ok: false, status: 0 }
  }
}

/** The playlists the viewer owns (generated ones are not theirs to edit). */
export const listPlaylists = async (
  fetcher: Fetcher
): Promise<OwnedPlaylist[] | undefined> => {
  try {
    const response = await fetcher('/api/user/playlists')
    if (!response.ok) return undefined
    const body = (await readJson(response)) as {
      data?: {
        id: number
        name: string
        ownerKind: string
        trackCount: number
      }[]
    }
    return (body?.data ?? [])
      .filter(({ ownerKind }) => ownerKind === 'user')
      .map(({ id, name, trackCount }) => ({ id, name, trackCount }))
  } catch {
    return undefined
  }
}

/** Adds a song to one of the viewer's playlists. */
export const addToPlaylist = async (
  fetcher: Fetcher,
  playlistId: number,
  musicId: number
): Promise<AddOutcome> => {
  try {
    const response = await fetcher(`/api/user/playlists/${playlistId}/tracks`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ musicId }),
    })
    if (response.ok) return 'added'
    const body = (await readJson(response)) as { code?: string }
    return body?.code === 'PLAYLIST_TRACK_DUPLICATE' ? 'duplicate' : 'error'
  } catch {
    return 'error'
  }
}

/** Creates an empty playlist for the viewer. */
export const createPlaylist = async (
  fetcher: Fetcher,
  name: string
): Promise<{ id: number; name: string } | undefined> => {
  try {
    const response = await fetcher('/api/user/playlists', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name }),
    })
    if (!response.ok) return undefined
    const body = (await readJson(response)) as {
      data?: { id: number; name: string }
    }
    return body?.data ? { id: body.data.id, name: body.data.name } : undefined
  } catch {
    return undefined
  }
}
