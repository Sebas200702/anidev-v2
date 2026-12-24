/**
 * Asks the server to get a music file ready before it is played.
 *
 * @module domains/player/engines/audio/preloader
 * @remarks
 * The server has the CDN fetch the whole file. Nothing of it reaches the
 * viewer, so getting ready costs them neither data nor disk.
 */

/** Header the proxy reads as "only get it ready" (`@media` answers `204`). */
const WARM_HEADERS = { 'x-music-warm': '1' }

/** Gets the file behind the proxy `url` ready; a failure changes nothing. */
export const warmMusicFile = async (url: string): Promise<void> => {
  try {
    await fetch(url, { headers: WARM_HEADERS })
  } catch {
    // It will be downloaded when it is played.
  }
}
