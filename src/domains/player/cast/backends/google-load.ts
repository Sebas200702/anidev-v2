/**
 * Loads media on the receiver, with one more try when it could not.
 *
 * @module domains/player/cast/backends/google-load
 */
/** @param isCurrent - `false` once a newer load replaced this one */
export const loadWithRetry = async <R>(
  session: () => { loadMedia(request: R): Promise<unknown> } | null | undefined,
  request: () => R,
  isCurrent: () => boolean
) => {
  const attempt = async () => {
    const error = await session()?.loadMedia(request())
    if (error) throw new Error(`Cast load failed: ${String(error)}`)
  }
  try {
    await attempt()
  } catch (error) {
    // A slow video server often answers the second time.
    if (!isCurrent()) throw error
    await attempt()
  }
}
