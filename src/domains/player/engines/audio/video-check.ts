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
import { MISSING } from './failure'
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

/** Whether the proxy answers that the file does not exist (not a blip). */
const answersMissing = async (url: string, signal: AbortSignal) => {
  try {
    const { status } = await fetch(url, {
      headers: { Range: 'bytes=0-0' },
      signal,
    })
    return MISSING.has(status)
  } catch {
    return false
  }
}

/**
 * Whether a video that just errored is definitively gone: the sources show no
 * video or the proxy answers 400/404/410. Both checks run at once; a network
 * error, a 5xx or a timeout is transient and returns `false` without waiting
 * for sources that have not answered yet.
 */
export const isVideoMissing = (
  source: SourceRows,
  version: number | undefined,
  url: string,
  signal: AbortSignal
): Promise<boolean> =>
  new Promise((resolve) => {
    const noVideo = hasVideoFor(source, version).then((has) => !has)
    void noVideo.then((missing) => missing && resolve(true))
    void answersMissing(url, signal).then(async (missing) =>
      resolve(
        missing || (await Promise.race([noVideo, Promise.resolve(false)]))
      )
    )
  })
