/**
 * Hydrates the player's playback data while the server is still resolving.
 *
 * @module anime/components/videojs-episode-player/use-playback-hydration
 * @remarks
 * The page may render before every provider settled (`pending`). While it is
 * pending the hook polls `playbackUrl` with {@link PLAYBACK_POLL_DELAYS_MS}
 * and merges each response in (the server ranks the sources; sources already
 * held keep their object and signed `url`, so re-signed URLs never reload the
 * media). It stops when the
 * server reports `pending: false`, on unmount, or when the delays run out.
 * Network, status and shape errors only skip to the next delay. Without
 * `pending` it never fetches.
 */
import { useEffect, useState } from 'react'
import type {
  EpisodePlaybackSource,
  EpisodeSubtitleTrack,
} from '../episode-player/types'
import type { PlaybackLanguageOption } from '@player/engines/episode/languages'
import { mergePlayback } from '@player/engines/episode/playback'

/** Wait before each poll; the poll count is the array length. */
export const PLAYBACK_POLL_DELAYS_MS = [
  1000, 2000, 3000, 4000, 5000, 5000,
] as const

/** Playback payload the player renders. */
export interface PlaybackData {
  sources: { sub: EpisodePlaybackSource[]; dub: EpisodePlaybackSource[] }
  subtitles: EpisodeSubtitleTrack[]
  languages: PlaybackLanguageOption[]
}

interface PlaybackResponse {
  data: PlaybackData
  pending: boolean
}

interface Params {
  initial: PlaybackData
  pending?: boolean
  playbackUrl?: string
}

export interface PlaybackHydration extends PlaybackData {
  /** `true` while more sources may still arrive. */
  isHydrating: boolean
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

/** Minimal shape check of the S6 envelope; `undefined` when malformed. */
const parsePlaybackResponse = (body: unknown): PlaybackResponse | undefined => {
  if (!isRecord(body) || !isRecord(body.data)) return undefined
  const { playback, pending } = body.data
  if (!isRecord(playback) || typeof pending !== 'boolean') return undefined
  const { sub, dub, subtitles, languages } = playback
  if (
    !Array.isArray(sub) ||
    !Array.isArray(dub) ||
    !Array.isArray(subtitles) ||
    !Array.isArray(languages)
  ) {
    return undefined
  }
  return {
    pending,
    data: {
      sources: {
        sub: sub as EpisodePlaybackSource[],
        dub: dub as EpisodePlaybackSource[],
      },
      subtitles: subtitles as EpisodeSubtitleTrack[],
      languages: languages as PlaybackLanguageOption[],
    },
  }
}

const fetchPlayback = async (
  url: string,
  signal: AbortSignal
): Promise<PlaybackResponse | undefined> => {
  const response = await fetch(url, { signal })
  if (!response.ok) return undefined
  return parsePlaybackResponse(await response.json())
}

/**
 * @param params - Server-rendered playback, pending flag and polling URL
 */
export const usePlaybackHydration = ({
  initial,
  pending = false,
  playbackUrl,
}: Params): PlaybackHydration => {
  const [data, setData] = useState(initial)
  const [isHydrating, setIsHydrating] = useState(
    pending && playbackUrl !== undefined
  )

  useEffect(() => {
    if (!pending || !playbackUrl) return
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined
    let attempt = 0

    const schedule = () => {
      const delay = PLAYBACK_POLL_DELAYS_MS[attempt++]
      if (delay === undefined) {
        setIsHydrating(false)
        return
      }
      timer = setTimeout(poll, delay)
    }

    const poll = async () => {
      try {
        const result = await fetchPlayback(playbackUrl, controller.signal)
        if (controller.signal.aborted) return
        if (result) {
          setData((previous) => mergePlayback(previous, result.data))
          if (!result.pending) {
            setIsHydrating(false)
            return
          }
        }
      } catch {
        if (controller.signal.aborted) return
      }
      schedule()
    }

    schedule()
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [pending, playbackUrl])

  return { ...data, isHydrating }
}
