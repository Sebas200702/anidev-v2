/**
 * How long each source of an episode lasts.
 *
 * @module domains/streaming/services/source-duration/service
 * @remarks
 * Two sources with the same length are the same cut of the episode; people who
 * watch together may only mix those. Reading it costs one or two small
 * requests per source, done once and remembered for everybody. A source that
 * cannot be measured is left out: it is not a playback failure.
 */
import {
  getSourceDurations,
  setSourceDuration,
} from '@streaming/cache/source-duration'
import { assertUpstreamHostAllowed, mergeRowHeaders } from '@streaming/hosts'
import { STREAM_MAX_MANIFEST_BYTES } from '@streaming/constants'
import { resolveProviderStrategy } from '@streaming/providers'
import {
  type EpisodeSourceRow,
  episodeSourceRepository,
} from '@streaming/repositories/episode-source'
import { readBoundedText } from '@streaming/services/streaming'
import { fetchUpstreamStream } from '@streaming/services/upstream-fetch'
import { MP4_CHUNK_BYTES, mp4Seconds } from './mp4'
import { firstVariantUrl, playlistSeconds } from './playlist'

/** Longest a source is waited for; it goes on alone and is there next time. */
const SOURCE_WAIT_MS = 6000
/** Sources measured at once. */
const PARALLEL = 5

const inFlight = new Map<string, Promise<number | undefined>>()

const fetchFrom = (row: EpisodeSourceRow, kind: 'pl' | 'seg') => {
  const strategy = resolveProviderStrategy(row.provider, row.src)
  return (url: string, range?: string) =>
    fetchUpstreamStream({
      url,
      kind,
      headers: mergeRowHeaders(
        assertUpstreamHostAllowed(new URL(url).hostname),
        row.headers
      ),
      range,
      ...(strategy.usesKeeplyProxy ? {} : { direct: true }),
    })
}

const measureHls = async (row: EpisodeSourceRow, url: string) => {
  const load = fetchFrom(row, 'pl')
  const read = async (from: string) =>
    readBoundedText(await load(from), STREAM_MAX_MANIFEST_BYTES)
  const text = await read(url)
  const variant = firstVariantUrl(text, url)
  return playlistSeconds(variant ? await read(variant) : text)
}

const measureMp4 = (row: EpisodeSourceRow, url: string) => {
  const load = fetchFrom(row, 'seg')
  return mp4Seconds(async (offset) => {
    const last = offset + MP4_CHUNK_BYTES - 1
    const response = await load(url, `bytes=${offset}-${last}`)
    if (response.status !== 206) {
      await response.body?.cancel().catch(() => undefined)
      return undefined
    }
    return new Uint8Array(await response.arrayBuffer())
  })
}

const measure = async (id: string, format: string) => {
  let seconds: number | undefined
  try {
    const row = await episodeSourceRepository.getEpisodeSourceById(id)
    if (!row) return undefined
    const url = resolveProviderStrategy(row.provider, row.src).resolveSourceUrl(
      row.src
    )
    const read = format === 'hls' ? measureHls : measureMp4
    seconds = await read(row, url)
  } catch {
    seconds = undefined
  }
  await setSourceDuration(id, seconds)
  return seconds
}

const measureOnce = (id: string, format: string) => {
  const running = inFlight.get(id)
  if (running) return running
  const started = measure(id, format).finally(() => inFlight.delete(id))
  inFlight.set(id, started)
  return started
}

const within = async <T>(work: Promise<T>): Promise<T | undefined> => {
  let timer: ReturnType<typeof setTimeout> | undefined
  const limit = new Promise<undefined>((resolve) => {
    timer = setTimeout(() => resolve(undefined), SOURCE_WAIT_MS)
  })
  return Promise.race([work, limit]).finally(() => clearTimeout(timer))
}

export const sourceDurationService = {
  /** @returns Seconds by source id; the ones nobody could measure are missing */
  async ofEpisode(episodeId: number): Promise<Record<string, number>> {
    const rows =
      await episodeSourceRepository.getEpisodeSourcesByEpisodeId(episodeId)
    const known = await getSourceDurations(rows.map(({ id }) => id))
    const pending = rows.filter(({ id }) => !known.has(id))
    const takeNext = async (): Promise<void> => {
      for (let row = pending.shift(); row; row = pending.shift())
        known.set(
          row.id,
          (await within(measureOnce(row.id, row.format))) ?? null
        )
    }
    await Promise.all(Array.from({ length: PARALLEL }, takeNext))
    return Object.fromEntries(
      [...known].filter((entry): entry is [string, number] => entry[1] !== null)
    )
  },
}
