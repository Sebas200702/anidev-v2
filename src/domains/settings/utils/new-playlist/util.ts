/**
 * Creates a playlist as private, with a link or public, as "New playlists are" says.
 *
 * @module domains/settings/utils/new-playlist/util
 * @remarks
 * Whatever screen makes a playlist calls this, so the choice of the
 * preferences page is the one place that decides who can see it.
 */
import { clientText } from '@shared/i18n/translate/client'
import { readSetting } from '@settings/utils/settings-store'
import { ensureSession, withSessionRecovery } from '@utils/ensure-session'

export const PLAYLIST_VISIBILITY_SETTING = 'site.lists.playlistVisibility'
const VISIBILITIES = ['private', 'unlisted', 'published'] as const
export type NewPlaylistVisibility = (typeof VISIBILITIES)[number]

const FAILED = 'Could not create the playlist. Try again.'

/** The visibility new playlists start with. */
export const readPlaylistVisibility = (
  read: (path: string) => unknown = readSetting
): NewPlaylistVisibility =>
  VISIBILITIES.find((value) => value === read(PLAYLIST_VISIBILITY_SETTING)) ??
  'private'

interface CreateOptions {
  /** `fetch`, injected so tests need no network. */
  fetcher?: (url: string, init: RequestInit) => Promise<Response>
  read?: (path: string) => unknown
  /** Makes sure a (guest) session exists first; replaced in tests. */
  ensure?: () => Promise<boolean>
}

export type CreatePlaylistResult =
  { ok: true; id: number } | { ok: false; message: string }

/** Creates the playlist of the signed-in or guest person and never throws. */
export const createPlaylist = async (
  name: string,
  {
    fetcher = (url, init) => fetch(url, init),
    read,
    ensure = ensureSession,
  }: CreateOptions = {}
): Promise<CreatePlaylistResult> => {
  try {
    // A visitor's first playlist creates their guest session.
    if (!(await ensure())) return { ok: false, message: clientText(FAILED) }
    const payload = JSON.stringify({
      name,
      visibility: readPlaylistVisibility(read),
    })
    const response = await withSessionRecovery(() =>
      fetcher('/api/user/playlists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
      })
    )
    const body = (await response.json().catch(() => undefined)) as
      | { data?: { id?: number }; error?: string }
      | undefined
    const id = body?.data?.id
    if (response.status === 201 && typeof id === 'number')
      return { ok: true, id }
    return { ok: false, message: clientText(body?.error ?? FAILED) }
  } catch {
    return { ok: false, message: clientText(FAILED) }
  }
}
