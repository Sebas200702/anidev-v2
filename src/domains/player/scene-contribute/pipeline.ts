/**
 * Sampling pipeline: sampler -> capture -> worker hash -> batcher -> upload.
 *
 * @module domains/player/scene-contribute/pipeline
 * @remarks
 * Samples only inside wanted ranges. A seek, pause, end, wanted-range change
 * or `pagehide` cuts the current batch; results of frames captured before a
 * seek are dropped (epoch). Low-information frames are skipped.
 */
import {
  createCapturer,
  createHashWorker,
  startSampler,
  type CaptureMode,
  type WorkerResponse,
} from '@lib/scene-capture'
import { createRangeBatcher } from './range-batcher'
import { findWanted } from './wanted'
import type { ContributeDevice, SceneBatch, SceneSession } from './types'

const MAX_IN_FLIGHT = 3

/** Replaceable pieces (tests). */
export interface PipelineDeps {
  createWorker?: () => Worker
  startSampler?: typeof startSampler
  createCapturer?: typeof createCapturer
}

/** What the pipeline needs to run. */
export interface PipelineOptions {
  video: HTMLVideoElement
  session: Pick<SceneSession, 'wanted' | 'fps'>
  device: ContributeDevice
  /** `isPageExit` is true for batches cut by `pagehide`. */
  onBatch: (batch: SceneBatch, isPageExit: boolean) => void
  deps?: PipelineDeps
}

/** Capture mode by device: native bitmap on touch, offscreen otherwise. */
export const modeFor = (device: ContributeDevice): CaptureMode | undefined =>
  device === 'coarse' ? 'bitmap-native' : undefined

/** Starts the pipeline; returns the stop function (flushes what is left). */
export const startPipeline = ({
  video,
  session,
  device,
  onBatch,
  deps = {},
}: PipelineOptions): (() => void) => {
  let exiting = false
  const batcher = createRangeBatcher({
    onBatch: (batch) => onBatch(batch, exiting),
  })
  const worker = (deps.createWorker ?? createHashWorker)()
  const forced = modeFor(device)
  const capture = (deps.createCapturer ?? createCapturer)(
    video,
    () =>
      forced ??
      (typeof OffscreenCanvas === 'undefined' ? 'main-canvas' : 'offscreen')
  )
  const pending = new Map<number, { t: number; epoch: number }>()
  let inFlight = 0
  let epoch = 0
  let currentRange: object | undefined

  const cut = () => {
    epoch++
    batcher.flush()
  }
  worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
    const r = event.data
    const job = pending.get(r.id)
    pending.delete(r.id)
    inFlight = Math.max(0, inFlight - 1)
    if (!job || job.epoch !== epoch || !r.ok || r.lowInfo) return
    batcher.add({ t: job.t, p: r.phash, d: r.dhash })
  }

  const onSample = (mediaTime: number) => {
    const t = Math.round(mediaTime * 1000)
    const range = findWanted(session.wanted, t)
    if (range !== currentRange) {
      cut()
      currentRange = range
    }
    if (!range || inFlight >= MAX_IN_FLIGHT) return
    const job = { t, epoch }
    inFlight++
    capture()
      .then(({ request, transfer }) => {
        pending.set(request.id, job)
        worker.postMessage(request, transfer)
      })
      .catch(() => {
        inFlight = Math.max(0, inFlight - 1)
      })
  }
  const stopSampler = (deps.startSampler ?? startSampler)(
    video,
    session.fps,
    onSample
  )

  const onPause = () => cut()
  const onPageHide = () => {
    exiting = true
    cut()
    exiting = false
  }
  video.addEventListener('pause', onPause)
  video.addEventListener('seeking', onPause)
  video.addEventListener('ended', onPause)
  window.addEventListener('pagehide', onPageHide)

  return () => {
    stopSampler()
    video.removeEventListener('pause', onPause)
    video.removeEventListener('seeking', onPause)
    video.removeEventListener('ended', onPause)
    window.removeEventListener('pagehide', onPageHide)
    cut()
    worker.terminate()
    pending.clear()
  }
}
