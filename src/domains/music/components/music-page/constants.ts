/**
 * @module domains/music/components/music-page/constants
 * @remarks Selectors and viewer-facing messages of the song page script.
 */

/** Root of the page; carries `data-music-id`, `data-resource-id` and `data-item`. */
export const PAGE_SELECTOR = '[data-music-page]'

/** Messages shown in the hero's live region. */
export const MUSIC_PAGE_MESSAGES = {
  queued: 'Añadida a la cola.',
  signInLike: 'Inicia sesión para dar me gusta a esta canción.',
  signInPlaylist: 'Inicia sesión para guardar esta canción en una playlist.',
  likeFailed: 'No pudimos guardar tu me gusta. Inténtalo de nuevo.',
  playlistFailed: 'No pudimos guardar la canción. Inténtalo de nuevo.',
  playlistsFailed: 'No pudimos cargar tus playlists. Inténtalo de nuevo.',
  noPlaylists: 'Aún no tienes playlists.',
} as const

/** Message after adding the song to a playlist. */
export const getAddedMessage = (
  outcome: 'added' | 'duplicate',
  playlistName: string
): string =>
  outcome === 'added'
    ? `Añadida a «${playlistName}».`
    : `Ya estaba en «${playlistName}».`

/** Longest name accepted for a new playlist (matches the API schema). */
export const PLAYLIST_NAME_MAX = 100
