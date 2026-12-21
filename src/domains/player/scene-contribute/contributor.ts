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
import {
  countBatch,
  note,
  noteError,
  patch,
  resetDiagnostics,
} from './diagnostics'
import { startPipeline, type PipelineDeps } from './pipeline'
import {
  canContribute,
  readDevice,
  readOptedIn,
  readSaveData,
} from './conditions'
import { globalFetch, sendBatch } from './send-batch'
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
      noteError('stop', error)
    }
  }

  const run = async (target: ContributeTarget, signal: AbortSignal) => {
    const fetchImpl = deps.fetchImpl ?? globalFetch
    const device = (deps.device ?? readDevice)()
    const session = await requestSession(target, device, fetchImpl, signal)
    note('session', session ? { ...session, token: '…' } : null)
    patch({ session: session && { ...session, token: '…' } })
    if (!session || signal.aborted) return
    const expiresAt = session.expiresAt
    const stopPipeline = startPipeline({
      video,
      session,
      device,
      deps: deps.pipeline,
      onBatch: (batch, isPageExit) => {
        countBatch('built')
        note('batch-built', {
          startMs: batch.startMs,
          endMs: batch.endMs,
          frames: batch.frames.length,
          isPageExit,
        })
        if (expiresAt !== null && Date.now() >= expiresAt) {
          note('batch-dropped', 'session expired')
          return
        }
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
      resetDiagnostics()
      patch({ target })
      try {
        const ok = canContribute({
          target,
          isCasting: (deps.isCasting ?? (() => false))(),
          optedIn: (deps.isOptedIn ?? readOptedIn)(),
          saveData: (deps.saveData ?? readSaveData)(),
          origin: location.origin,
        })
        note('conditions', ok)
        if (!ok) return
        const abort = new AbortController()
        const offCast = deps.onCastStart?.(stop)
        teardown = () => {
          abort.abort()
          offCast?.()
        }
        const begin = () => {
          if (abort.signal.aborted) return
          run(target, abort.signal).catch((e) => noteError('run', e))
        }
        if (!video.paused && video.readyState >= 3) return begin()
        video.addEventListener('playing', begin, { once: true })
        const outer = teardown
        teardown = () => {
          video.removeEventListener('playing', begin)
          outer?.()
        }
      } catch (error) {
        noteError('start', error)
      }
    },
  }
}

const beacon = (url: string, body: Blob): boolean =>
  typeof navigator !== 'undefined' &&
  typeof navigator.sendBeacon === 'function' &&
  navigator.sendBeacon(url, body)
