/**
 * Chapters track URL built from skip segments once the real duration is known.
 *
 * @module anime/components/videojs-episode-player/use-episode-chapters-src
 * @remarks
 * Skip timestamps are keyed by release cut, so they must be requested with the
 * duration the media element reports, not the catalog's rounded value.
 */
import type { SkipSegment } from '@anime/services/skip-times/skip-times-types'
import { useEffect, useState } from 'react'
import { buildChaptersVtt } from '@player/engines/episode/chapters'
import { usePlayer } from './episode-player-store'

export type ChaptersLoader = (
  durationSeconds: number,
  signal: AbortSignal
) => Promise<readonly SkipSegment[]>

/** Returns a `blob:` URL of the WebVTT chapters, or `undefined` until ready. */
export const useEpisodeChaptersSrc = (
  loadSegments: ChaptersLoader | undefined
): string | undefined => {
  const duration = usePlayer((s) => s.duration)
  const [src, setSrc] = useState<string>()

  useEffect(() => {
    if (!loadSegments || !Number.isFinite(duration) || duration <= 0) return
    const controller = new AbortController()
    let objectUrl: string | undefined

    void loadSegments(duration, controller.signal).then((segments) => {
      if (controller.signal.aborted) return
      const vtt = buildChaptersVtt(segments, duration)
      if (!vtt) return
      objectUrl = URL.createObjectURL(new Blob([vtt], { type: 'text/vtt' }))
      setSrc(objectUrl)
    })

    return () => {
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
      setSrc(undefined)
    }
  }, [loadSegments, duration])

  return src
}
