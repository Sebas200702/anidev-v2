/**
 * Crowd scene-indexing contributor of one `<video>` (S29).
 *
 * @module domains/player/scene-contribute/contributor
 * @remarks
 * `start(target)` checks the conditions, waits for playback, asks the server
 * for a session and, only with a token, runs the sampling pipeline. `stop()`
 * (episode/source change, cast, destroy) tears everything down. Nothing here
 * throws into playback; errors are swallowed and logged at debug level.
 */
import { startPipeline, type PipelineDeps } from './pipeline'
import {
  canContribute,
  readDevice,
  readOptedIn,
  readSaveData,
} from './conditions'
import { sendBatch } from './send-batch'
import { requestSession } from './session'
import type { ContributeDevice, ContributeTarget } from './types'

/** Environment readers and transports, replaced in tests. */
export interface ContributorDeps {
  fetchImpl?: typeof fetch
  sendBeacon?: (url: string, body: Blob) => boolean
  isCasting?: () => boolean
  /** Calls back when casting starts; returns the unsubscribe. */
  onCastStart?: (cb: () => void) => () => void
  isOptedIn?: () => boolean
  saveData?: () => boolean
  device?: () => ContributeDevice
  pipeline?: PipelineDeps
}

/** Handle used by the engine. */
export interface SceneContributor {
  start: (target: ContributeTarget) => void
  stop: () => void
}

const debug = (error: unknown) => {
  if (import.meta.env?.DEV) console.debug('[scene-contribute]', error)
}

/** Creates the contributor of `video`. */
export const createSceneContributor = (
  video: HTMLVideoElement,
  deps: ContributorDeps = {}
): SceneContributor => {
  let teardown: (() => void) | undefined

  const stop = () => {
    const done = teardown
    teardown = undefined
    try {
      done?.()
    } catch (error) {
      debug(error)
    }
  }

  const run = async (target: ContributeTarget, signal: AbortSignal) => {
    const fetchImpl = deps.fetchImpl ?? fetch.bind(globalThis)
    const device = (deps.device ?? readDevice)()
    const session = await requestSession(target, device, fetchImpl, signal)
    if (!session || signal.aborted) return
    const expiresAt = session.expiresAt
    const stopPipeline = startPipeline({
      video,
      session,
      device,
      deps: deps.pipeline,
      onBatch: (batch, isPageExit) => {
        if (expiresAt !== null && Date.now() >= expiresAt) return
        sendBatch(
          session.token,
          batch,
          { fetchImpl, sendBeacon: deps.sendBeacon ?? beacon },
          isPageExit
        )
      },
    })
    if (signal.aborted) return stopPipeline()
    const previous = teardown
    teardown = () => {
      previous?.()
      stopPipeline()
    }
  }

  return {
    stop,
    start(target) {
      stop()
      try {
        const ok = canContribute({
          target,
          isCasting: (deps.isCasting ?? (() => false))(),
          optedIn: (deps.isOptedIn ?? readOptedIn)(),
          saveData: (deps.saveData ?? readSaveData)(),
          origin: location.origin,
        })
        if (!ok) return
        const abort = new AbortController()
        const offCast = deps.onCastStart?.(stop)
        teardown = () => {
          abort.abort()
          offCast?.()
        }
        const begin = () => {
          if (abort.signal.aborted) return
          run(target, abort.signal).catch(debug)
        }
        if (!video.paused && video.readyState >= 3) return begin()
        video.addEventListener('playing', begin, { once: true })
        const outer = teardown
        teardown = () => {
          video.removeEventListener('playing', begin)
          outer?.()
        }
      } catch (error) {
        debug(error)
      }
    },
  }
}

const beacon = (url: string, body: Blob): boolean =>
  typeof navigator !== 'undefined' &&
  typeof navigator.sendBeacon === 'function' &&
  navigator.sendBeacon(url, body)
