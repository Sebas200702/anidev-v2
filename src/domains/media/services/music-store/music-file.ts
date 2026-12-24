/**
 * One music file on disk that is read while it is still being downloaded.
 *
 * @module domains/media/services/music-store/music-file
 */
import { UpstreamThrottledError } from '@media/errors'
import { writeAll } from './disk'
import { createDownloads } from './downloads'
import {
  FAILURE_BACKOFF_MS,
  HOT_MS,
  MAX_FAILURES,
  READ_BYTES,
  THROTTLED_WEIGHT,
} from './limits'
import type { MusicFile, MusicFileOptions } from './types'
import { createUnitMap } from './units'

/** Creates the file around an open `handle`. */
export const createMusicFile = (options: MusicFileOptions): MusicFile => {
  const { handle, total, mimeType } = options
  const units = createUnitMap(total, options.isComplete)
  const downloads = createDownloads(units)
  const waiters = new Set<() => void>()
  /** Byte each listener is at. */
  const readers = new Map<symbol, number>()
  let failures = 0
  let retryAt = 0
  let failure: unknown
  let position = 0
  let readAt = Date.now()

  const wake = () => {
    for (const waiter of [...waiters]) waiter()
  }
  const touch = (reader: symbol, at: number) => {
    readers.set(reader, at)
    position = at
    readAt = Date.now()
  }
  const nextNews = () =>
    new Promise<void>((resolve) => {
      const waiter = () => {
        waiters.delete(waiter)
        resolve()
      }
      waiters.add(waiter)
    })
  /** Waits until the byte at `at` is here, or `reader` left. */
  const waitFor = async (reader: symbol, at: number) => {
    while (units.readyUntil(at) <= at && readers.has(reader)) {
      if (failure) throw failure
      const others = [...readers].filter(([it]) => it !== reader)
      if (
        downloads.want(
          at,
          others.map(([, place]) => place)
        )
      )
        options.onDemand()
      await nextNews()
    }
  }

  return {
    total,
    mimeType,
    readers: () => readers.size,
    idleMs: () => Date.now() - readAt,
    isComplete: units.isComplete,
    hasFailed: () => failure !== undefined,
    retryInMs: () => Math.max(retryAt - Date.now(), 0),
    lead: () => units.readyUntil(position) - position,
    claim() {
      if (failure || Date.now() < retryAt) return undefined
      if (readers.size === 0 && Date.now() - readAt > HOT_MS) return undefined
      return downloads.claim(position)
    },
    async fill(download, stream) {
      const { run, controller } = download
      for await (const chunk of stream) {
        if (controller.signal.aborted) return
        const bytes = chunk.subarray(0, Math.max(run.end - download.at, 0))
        await writeAll(handle, bytes, download.at)
        download.at += bytes.byteLength
        failures = 0
        units.settle({ start: run.start, end: download.at })
        wake()
        if (download.at >= run.end) return
      }
      if (!controller.signal.aborted) throw new Error('Upstream ended early')
    },
    async end(download, error) {
      downloads.end(download)
      if (error && !download.controller.signal.aborted) {
        failures +=
          error instanceof UpstreamThrottledError ? THROTTLED_WEIGHT : 1
        retryAt = Date.now() + Math.ceil(failures) * FAILURE_BACKOFF_MS
        if (failures >= MAX_FAILURES) failure = error
      }
      if (units.isComplete()) await options.onComplete()
      wake()
    },
    yieldLanes: downloads.abortAll,
    read(start, end) {
      const reader = Symbol('reader')
      let at = start
      touch(reader, at)
      const leave = () => {
        if (!readers.delete(reader)) return
        readAt = Date.now()
        wake()
        options.onLeave()
      }
      const pull = async (
        controller: ReadableStreamDefaultController<Uint8Array>
      ) => {
        await waitFor(reader, at)
        if (!readers.has(reader)) return
        const stop = Math.min(units.readyUntil(at), end, at + READ_BYTES)
        const buffer = new Uint8Array(stop - at)
        const { bytesRead } = await handle.read(buffer, 0, stop - at, at)
        if (!readers.has(reader)) return
        if (bytesRead === 0) throw new Error('Stored file is truncated')
        controller.enqueue(buffer.subarray(0, bytesRead))
        at += bytesRead
        touch(reader, at)
        if (at < end) return
        controller.close()
        leave()
      }
      return new ReadableStream<Uint8Array>(
        {
          pull: (controller) =>
            pull(controller).catch((error) => {
              leave()
              controller.error(error)
            }),
          cancel: leave,
        },
        { highWaterMark: 0 }
      )
    },
    async close() {
      downloads.abortAll()
      await handle.close().catch(() => {})
    },
  }
}
