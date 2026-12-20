/**
 * Whether a track has the video the viewer just asked for.
 *
 * @module domains/player/engines/audio/video-check
 * @remarks
 * The options load in parallel with the video, so a click made before they
 * answer cannot know yet. Once they do, a track with no video ends the wait
 * at once instead of after the load timeout.
 */
import { hasVideoSource } from '@player/utils/music-source'
import type { SourceRows } from './source-rows'

/** Raised when the sources show the track has no video. */
export class NoVideoError extends Error {
  constructor() {
    super('no-video')
  }
}

/** Resolves `true` unless the sources of the track show it has no video. */
export const hasVideoFor = async (
  source: SourceRows,
  version: number | undefined
): Promise<boolean> => {
  await source.whenLoaded()
  return source.rows.length === 0 || hasVideoSource(source.rows, version)
}
