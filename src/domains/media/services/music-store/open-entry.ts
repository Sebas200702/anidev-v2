/**
 * Opens a music file: from the disk when it is there, or starting its download.
 *
 * @module domains/media/services/music-store/open-entry
 */
import { UpstreamThrottledError } from '@media/errors'
import { fetchMediaStream } from '@media/services/media-fetch'
import { logger } from '@utils/logger-util'
import { createPartial, openStored } from './disk'
import { createLanes, type FetchRun } from './lanes'
import {
  MAX_RUN_BYTES,
  OPEN_ATTEMPTS,
  PACE_MS,
  TAIL_BYTES,
  UNIT_BYTES,
} from './limits'
import { createMusicFile } from './music-file'
import { type MusicEntry, musicRegistry } from './registry'

const TOTAL = /\/(\d+)$/

export const lanes = createLanes(musicRegistry.values)

const ask = (url: string, start: number, end: number, signal?: AbortSignal) => {
  lanes.pace.take()
  return fetchMediaStream(url, {
    range: `bytes=${start}-${end - 1}`,
    signal,
    maxBytes: MAX_RUN_BYTES,
  })
}

/** Asks for the end of the file, unless the host would refuse. */
const askTail = (url: string) => {
  if (lanes.pace.waitMs() > 0) return undefined
  lanes.pace.take()
  const answer = fetchMediaStream(url, { range: `bytes=-${TAIL_BYTES}` })
  const stream = answer.then((it) => it.stream)
  stream.catch(() => {})
  return stream
}

const drop = (stream: Promise<ReadableStream<Uint8Array>> | undefined) =>
  void stream?.then((it) => it.cancel()).catch(() => {})

/** Asks for the first stretch, waiting while the host refuses. */
const askFirst = async (url: string, start: number) => {
  for (let attempt = 1; ; attempt++) {
    try {
      return await ask(url, start, start + MAX_RUN_BYTES)
    } catch (error) {
      if (!(error instanceof UpstreamThrottledError)) throw error
      lanes.pace.refused()
      if (attempt === OPEN_ATTEMPTS) throw error
      await new Promise((resolve) => setTimeout(resolve, PACE_MS))
    }
  }
}

/** Downloads stretches of `url`; `first` was already asked for on opening. */
const createFetcher = (
  url: string,
  first: { start: number; stream: ReadableStream<Uint8Array> }
) => {
  let opened: typeof first | undefined = first
  const fetchRun: FetchRun = async ({ start, end }, signal) => {
    const ready = opened
    opened = undefined
    if (ready?.start === start) return ready.stream
    void ready?.stream.cancel().catch(() => {})
    const { stream, status } = await ask(url, start, end, signal)
    if (status === 206) return stream
    await stream.cancel().catch(() => {})
    throw new Error('Upstream ignored the range')
  }
  return { fetchRun, isOnItsWay: () => opened !== undefined }
}

/** Opens a finished file; `undefined` when it is not on disk. */
export const openFromDisk = async (
  url: string
): Promise<MusicEntry | undefined> => {
  const stored = await openStored(url)
  if (!stored) return undefined
  return musicRegistry.add(url, {
    file: createMusicFile({
      ...stored,
      isComplete: true,
      onDemand: () => {},
      onComplete: async () => {},
      onLeave: musicRegistry.onLeave,
    }),
    fetchRun: () => Promise.reject(new Error('Already here')),
    isOnItsWay: () => false,
    discard: async () => {},
  })
}

/**
 * Opens `url`, ready to be read from the byte `from`.
 *
 * @returns `undefined` when the host serves no ranges or the disk refuses
 */
export const openEntry = async (
  url: string,
  from: number
): Promise<MusicEntry | undefined> => {
  const stored = await openFromDisk(url)
  if (stored) return stored
  const start = from - (from % UNIT_BYTES)
  const first = askFirst(url, start)
  const tail = askTail(url)
  const answer = await first.catch((error) => {
    drop(tail)
    throw error
  })
  const { mimeType, stream } = answer
  const total = Number(TOTAL.exec(answer.contentRange ?? '')?.[1])
  const partial =
    answer.status === 206 && total
      ? await createPartial(url).catch(() => undefined)
      : undefined
  if (!partial) {
    drop(tail)
    await stream.cancel().catch(() => {})
    return undefined
  }
  const entry = musicRegistry.add(url, {
    file: createMusicFile({
      handle: partial.handle,
      total,
      mimeType,
      onDemand: lanes.pump,
      onComplete: () =>
        partial.keep(total, mimeType).catch(async (error) => {
          logger.warn({ err: error }, 'Music file not kept on disk')
          await partial.discard()
        }),
      onLeave: musicRegistry.onLeave,
    }),
    ...createFetcher(url, { start, stream }),
    discard: partial.discard,
  })
  if (tail && total > TAIL_BYTES) void entry.file.fillTail(tail)
  else drop(tail)
  return entry
}
