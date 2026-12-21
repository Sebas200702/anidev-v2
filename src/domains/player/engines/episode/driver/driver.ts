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
import type { PageLifecycleEnv } from '@player/engines/episode/failover'
import { attachHls } from './hls-attach'
import { waitUntilPlayable } from './ready'
import type {
  AttachOptions,
  AttachResult,
  HlsConstructorLike,
  HlsInstanceLike,
  SourceDriver,
} from './types'

/** Injection points, replaced by fakes in tests. */
export interface DriverDeps {
  loadHls?: () => Promise<HlsConstructorLike>
  stallMs?: number
  /** Tab lifecycle for the startup stall watch (tests). */
  lifecycle?: PageLifecycleEnv
}

/**
 * Default hls.js loader. Must be the full build: `hls.js/light` drops the
 * alternate-audio controllers, so masters that declare audio as a separate
 * `#EXT-X-MEDIA:TYPE=AUDIO,URI=` rendition (video segments carry no audio)
 * would play silent and expose no audio-language list.
 */
export const defaultLoadHls = async (): Promise<HlsConstructorLike> =>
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
  /** Cancels the wait of the attach in flight (a newer attach replaces it). */
  let inFlight: AbortController | undefined

  const release = () => {
    hls?.destroy()
    hls = undefined
    if (fatalHandler) video.removeEventListener('error', fatalHandler)
    fatalHandler = undefined
  }

  return {
    async attach(source, options: AttachOptions): Promise<AttachResult> {
      const { startAt, onFatal, onLevel } = options
      const mine = new AbortController()
      const previous = inFlight
      inFlight = mine
      previous?.abort()
      release()
      // Aborts with the caller's signal or when a newer attach supersedes it.
      const abortMine = () => mine.abort()
      options.signal.addEventListener('abort', abortMine, { once: true })
      if (options.signal.aborted) mine.abort()
      const { signal } = mine
      const isCurrent = () => inFlight === mine
      let isReady = false
      const heights: number[] = []
      const Hls = isHls(source.format) ? await loadHls() : undefined
      if (signal.aborted) throw new DOMException('Load aborted', 'AbortError')

      // Set by the branch below: the tab returned before the media loaded.
      let reload = () => {}
      const ready = waitUntilPlayable(
        video,
        signal,
        // A superseded attach must not release the source of the newer one.
        () => {
          if (isCurrent()) release()
        },
        deps.stallMs,
        () => reload(),
        deps.lifecycle
      )
      if (Hls?.isSupported()) {
        const attached = attachHls({
          Hls,
          video,
          source,
          startAt,
          onFatal,
          onLevel,
          isReady: () => isReady,
          heights,
        })
        hls = attached.instance
        reload = attached.reload
      } else {
        video.src = source.url
        const seekWhenKnown = () => {
          if (startAt > 0) video.currentTime = startAt
        }
        video.addEventListener('loadedmetadata', seekWhenKnown, { once: true })
        video.load()
        reload = () => video.load()
      }
      try {
        await ready
      } finally {
        options.signal.removeEventListener('abort', abortMine)
      }
      if (!isCurrent()) throw new DOMException('Load aborted', 'AbortError')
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
