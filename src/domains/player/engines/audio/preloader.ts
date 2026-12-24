/**
 * Asks the server to get a music file ready before it is played.
 *
 * @module domains/player/engines/audio/preloader
 * @remarks
 * Two bytes are enough: they make the proxy download the whole file from the
 * slow upstream host to its own disk. Nothing else reaches the viewer, so
 * getting ready costs them neither data nor disk.
 */

/** Gets the file behind the proxy `url` ready; a failure changes nothing. */
export const warmMusicFile = async (url: string): Promise<void> => {
  try {
    // One byte (`0-0`) only asks whether the file exists.
    const answer = await fetch(url, { headers: { Range: 'bytes=0-1' } })
    await answer.arrayBuffer()
  } catch {
    // It will be downloaded when it is played.
  }
}
