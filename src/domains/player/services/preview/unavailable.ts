/**
 * Tracks whose preview failed on every attempt, for this page session.
 *
 * @module domains/player/services/preview/unavailable
 * @remarks
 * A dead track keeps failing, so once both attempts of a start failed the
 * viewer is not offered another try. The set lives in memory only: a reload
 * forgets it. A blocked autoplay never lands here, it is not the track's fault.
 */
const unavailable = new Set<number>()

/** Remembers that `musicId` has no playable preview. */
export const markPreviewUnavailable = (musicId: number): void => {
  unavailable.add(musicId)
}

/** `true` when the preview of `musicId` failed on every attempt. */
export const isPreviewUnavailable = (musicId: number): boolean =>
  unavailable.has(musicId)

/** Forgets every unavailable track (tests, session reset). */
export const clearUnavailablePreviews = (): void => unavailable.clear()
