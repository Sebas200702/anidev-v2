/**
 * Loads an episode's playback and keeps polling while it is still resolving.
 *
 * @module domains/player/engines/episode/playback/loader
 * @remarks
 * Payloads never carry signed URLs, so the engine fetches them when it
 * activates. The server may answer before every provider settled
 * (`pending`); the loader polls with {@link PLAYBACK_POLL_DELAYS_MS} and
 * merges each answer in (sources already held keep their object and signed
 * `url`, so a re-signed URL never reloads the media). Network, status and
 * shape errors only skip to the next delay.
 */
import { PLAYBACK_POLL_DELAYS_MS } from '@player/constants'
import type {
  EpisodePlaybackSource,
  EpisodeSubtitleTrack,
  PlaybackData,
  PlaybackLanguageOption,
} from '@player/engines/episode/types'
import { mergePlayback } from './merge'

/** Endpoint of an episode's playback. */
export const getPlaybackUrl = (malId: number, number: number): string =>
  `/api/anime/${malId}/episodes/${number}/playback`

interface PlaybackResponse {
  data: PlaybackData
  pending: boolean
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

/** Minimal shape check of the envelope; `undefined` when malformed. */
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
  )
    return undefined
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

/** Collaborators of {@link pollPlayback}. */
export interface PollOptions {
  url: string
  signal: AbortSignal
  /** Called with the merged playback after every answer. */
  onData: (data: PlaybackData) => void
  fetchImpl?: typeof fetch
  delays?: readonly number[]
  sleep?: (ms: number) => Promise<void>
}

const fetchPlayback = async (
  url: string,
  signal: AbortSignal,
  fetchImpl: typeof fetch
) => {
  const response = await fetchImpl(url, { signal })
  return response.ok ? parsePlaybackResponse(await response.json()) : undefined
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

/** One poll attempt; `true` when polling is over (settled or aborted). */
const pollOnce = async (
  { url, signal, onData, fetchImpl = fetch }: PollOptions,
  held: { data?: PlaybackData }
): Promise<boolean> => {
  try {
    const result = await fetchPlayback(url, signal, fetchImpl)
    if (signal.aborted) return true
    if (!result) return false
    held.data = held.data ? mergePlayback(held.data, result.data) : result.data
    onData(held.data)
    return !result.pending
  } catch {
    return signal.aborted
  }
}

/**
 * Fetches now, then again after each delay while the server says `pending`.
 * Resolves when the server settled, the delays ran out or `signal` aborted.
 */
export const pollPlayback = async (options: PollOptions): Promise<void> => {
  const { signal, delays = PLAYBACK_POLL_DELAYS_MS, sleep = wait } = options
  const held: { data?: PlaybackData } = {}
  for (let attempt = 0; attempt <= delays.length; attempt += 1) {
    if (attempt > 0) await sleep(delays[attempt - 1] ?? 0)
    if (signal.aborted || (await pollOnce(options, held))) return
  }
}
