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
  TAIL_BYTES,
  THROTTLED_WEIGHT,
} from './limits'
import { createListenerStream } from './listener-stream'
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
  let hasLeftEarly = false

  const wake = () => {
    const woken = [...waiters]
    waiters.clear()
    for (const waiter of woken) waiter()
  }
  const touch = (reader: symbol, at: number) => {
    readers.set(reader, at)
    position = at
    readAt = Date.now()
  }
  const nextNews = () =>
    new Promise<void>((resolve) => {
      waiters.add(resolve)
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

  const fill: MusicFile['fill'] = async (download, stream) => {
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
    fill,
    async fillTail(stream) {
      const run = { start: total - TAIL_BYTES, end: total }
      const tail = { run, at: run.start, controller: new AbortController() }
      downloads.setTail(tail)
      // Without it a listener who needs the end asks for it as for any jump.
      await stream.then((bytes) => fill(tail, bytes)).catch(() => {})
      downloads.setTail(undefined)
      wake()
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
    isAbandoned: () => readers.size === 0 && hasLeftEarly,
    yieldLanes: downloads.abortAll,
    read(start, end) {
      const reader = Symbol('reader')
      hasLeftEarly = false
      touch(reader, start)
      return createListenerStream({
        start,
        end,
        async next(at) {
          touch(reader, at)
          await waitFor(reader, at)
          if (!readers.has(reader)) return undefined
          const stop = Math.min(units.readyUntil(at), end, at + READ_BYTES)
          const buffer = new Uint8Array(stop - at)
          const { bytesRead } = await handle.read(buffer, 0, stop - at, at)
          if (!readers.has(reader)) return undefined
          if (bytesRead === 0) throw new Error('Stored file is truncated')
          return buffer.subarray(0, bytesRead)
        },
        onLeave(isEarly) {
          if (!readers.delete(reader)) return
          hasLeftEarly = isEarly
          readAt = Date.now()
          wake()
          options.onLeave()
        },
      })
    },
    async close() {
      downloads.abortAll()
      await handle.close().catch(() => {})
    },
  }
}
