/**
 * Source driver: hls.js, native HLS or a direct file on one `<video>`.
 *
 * @module domains/player/engines/episode/driver/driver
 * @remarks
 * hls.js is imported lazily and only for HLS sources. A fatal media error is
 * recovered once; anything else fatal (an expired signed link, a dead
 * server) is reported so the engine can fail over. Before the first frame
 * that is a rejection of `attach`, after it a call to `onFatal`.
 */
import { createStartupStallWatch } from '../failover'
import type {
  AttachOptions,
  AttachResult,
  HlsConstructorLike,
  HlsInstanceLike,
  SourceDriver,
} from './types'

const MAX_MEDIA_RECOVERIES = 1

/** Injection points, replaced by fakes in tests. */
export interface DriverDeps {
  loadHls?: () => Promise<HlsConstructorLike>
  stallMs?: number
}

const defaultLoadHls = async (): Promise<HlsConstructorLike> =>
  (await import('hls.js')).default as unknown as HlsConstructorLike

const isHls = (format: string) => format.toLowerCase() === 'hls'

/** Creates the driver for one video element. */
export const createSourceDriver = (
  video: HTMLVideoElement,
  deps: DriverDeps = {}
): SourceDriver => {
  const loadHls = deps.loadHls ?? defaultLoadHls
  let hls: HlsInstanceLike | undefined
  let fatalHandler: (() => void) | undefined

  const release = () => {
    hls?.destroy()
    hls = undefined
    if (fatalHandler) video.removeEventListener('error', fatalHandler)
    fatalHandler = undefined
  }

  const waitUntilPlayable = (signal: AbortSignal, onFail: () => void) =>
    new Promise<void>((resolve, reject) => {
      const stall = createStartupStallWatch(
        () => fail(new Error('startup-stall')),
        deps.stallMs
      )
      const cleanup = () => {
        stall.dispose()
        video.removeEventListener('canplay', onCanPlay)
        video.removeEventListener('error', onError)
        signal.removeEventListener('abort', onAbort)
      }
      const fail = (error: Error) => {
        cleanup()
        onFail()
        reject(error)
      }
      const onCanPlay = () => {
        cleanup()
        resolve()
      }
      const onError = () => fail(new Error('media-error'))
      const onAbort = () =>
        fail(new DOMException('Load aborted', 'AbortError') as Error)
      if (signal.aborted) return onAbort()
      video.addEventListener('canplay', onCanPlay)
      video.addEventListener('error', onError)
      signal.addEventListener('abort', onAbort)
    })

  return {
    async attach(source, options: AttachOptions): Promise<AttachResult> {
      release()
      const { startAt, signal, onFatal, onLevel } = options
      let isReady = false
      let recoveries = 0
      const heights: number[] = []
      const Hls = isHls(source.format) ? await loadHls() : undefined
      if (signal.aborted) throw new DOMException('Load aborted', 'AbortError')

      const ready = waitUntilPlayable(signal, release)
      if (Hls?.isSupported()) {
        const instance = new Hls({ startPosition: startAt || -1 })
        hls = instance
        instance.on(Hls.Events.MANIFEST_PARSED, () => {
          for (const level of instance.levels) heights.push(level.height ?? 0)
        })
        instance.on(Hls.Events.LEVEL_SWITCHED, ((
          _: unknown,
          data: { level: number }
        ) => onLevel(instance.levels[data.level]?.height ?? 0)) as never)
        instance.on(Hls.Events.ERROR, ((
          _: unknown,
          data: { fatal: boolean; type: string }
        ) => {
          if (!data.fatal) return
          if (
            data.type === Hls.ErrorTypes.MEDIA_ERROR &&
            recoveries < MAX_MEDIA_RECOVERIES
          ) {
            recoveries += 1
            instance.recoverMediaError()
            return
          }
          if (isReady) onFatal()
          else video.dispatchEvent(new Event('error'))
        }) as never)
        instance.loadSource(source.url)
        instance.attachMedia(video)
      } else {
        video.src = source.url
        const seekWhenKnown = () => {
          if (startAt > 0) video.currentTime = startAt
        }
        video.addEventListener('loadedmetadata', seekWhenKnown, { once: true })
        video.load()
      }
      await ready
      // A server without range support may ignore the early seek: retry it now
      // that the element can play.
      if (startAt > 0 && Math.abs(video.currentTime - startAt) > 1)
        video.currentTime = startAt
      isReady = true
      fatalHandler = onFatal
      video.addEventListener('error', onFatal)
      return { heights }
    },
    setLevel(height) {
      if (!hls) return
      if (height === 'auto') {
        hls.currentLevel = -1
        return
      }
      const index = hls.levels.findIndex((level) => level.height === height)
      if (index >= 0) hls.currentLevel = index
    },
    destroy() {
      release()
      video.removeAttribute('src')
      video.load()
    },
  }
}
