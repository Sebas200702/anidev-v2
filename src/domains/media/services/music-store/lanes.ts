/**
 * Shares the few downloads the host allows among the files being played.
 *
 * @module domains/media/services/music-store/lanes
 */
import { UpstreamThrottledError } from '@media/errors'
import { MAX_LANES } from './limits'
import { createPace } from './pace'
import type { DownloadRun, MusicFile } from './types'
import type { ByteRun } from './units'

export type FetchRun = (
  run: ByteRun,
  signal: AbortSignal
) => Promise<ReadableStream<Uint8Array>>

interface Entry {
  file: MusicFile
  /** Asks for a stretch; takes a turn of the pace when it asks the host. */
  fetchRun: FetchRun
  /** Its first stretch is already on its way: no turn is needed. */
  isOnItsWay: () => boolean
}

/** Creates the pool; `entries` lists the files that may want a download. */
export const createLanes = (entries: () => Iterable<Entry>) => {
  let active = 0
  const pace = createPace()
  let timer: ReturnType<typeof setTimeout> | undefined

  const pumpIn = (ms: number) => {
    clearTimeout(timer)
    timer = setTimeout(pump, ms + 10)
    timer.unref?.()
  }

  const run = async ({ file, fetchRun }: Entry, download: DownloadRun) => {
    let error: unknown
    try {
      const { signal } = download.controller
      await file.fill(download, await fetchRun(download.run, signal))
    } catch (cause) {
      error = cause
    }
    if (error instanceof UpstreamThrottledError) pace.refused()
    await file.end(download, error)
    if (error) pumpIn(file.retryInMs())
  }

  /** The next download: the file closest to running out goes first. */
  const next = (canAsk: boolean) => {
    const unfinished = [...entries()].filter(
      (entry) => !entry.file.isComplete()
    )
    const isAnyHeard = unfinished.some(({ file }) => file.readers() > 0)
    const waiting = unfinished
      .filter(({ file }) => !(isAnyHeard && file.isAbandoned()))
      .filter((entry) => canAsk || entry.isOnItsWay())
      .sort((a, b) => a.file.lead() - b.file.lead())
    for (const entry of waiting) {
      const download = entry.file.claim()
      if (download) return { entry, download }
    }
    return undefined
  }

  /** Starts downloads while there is room and the host may be asked. */
  function pump() {
    while (active < MAX_LANES) {
      const wait = pace.waitMs()
      const found = next(wait === 0)
      if (!found) {
        if (wait > 0) pumpIn(wait)
        return
      }
      active++
      void run(found.entry, found.download).finally(() => {
        active--
        pump()
      })
    }
  }

  return {
    pace,
    pump,
    /** `file` is being listened to: what nobody hears any more makes way. */
    favour(file: MusicFile) {
      for (const { file: other } of entries())
        if (other !== file && other.isAbandoned()) other.yieldLanes()
      pump()
    },
  }
}
