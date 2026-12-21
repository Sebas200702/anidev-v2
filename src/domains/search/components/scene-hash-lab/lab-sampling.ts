/**
 * Sampling loop of the lab: sampler -> capture -> worker hash -> match.
 *
 * @module domains/search/components/scene-hash-lab/lab-sampling
 */
import {
  createCapturer,
  createHashWorker,
  parseMode,
  startSampler,
  type WorkerResponse,
} from '@lib/scene-capture'
import { recordSample, type LabState } from './lab-summary'
import type { createProbe } from './lab-probe'
import type { IndexedFrame } from './types'

const SAMPLE_FPS = 3
const MAX_IN_FLIGHT = 3

/** Collaborators of {@link startSampling}. */
export interface SamplingContext {
  video: HTMLVideoElement
  state: LabState
  indexed: IndexedFrame[]
  probe: ReturnType<typeof createProbe>
  /** Current value of the capture-mode select. */
  mode: () => string
  render: () => void
}

/** Starts sampling `ctx.video`; returns the function that stops it. */
export const startSampling = (ctx: SamplingContext): (() => void) => {
  const { video, state, indexed, probe, render } = ctx
  const worker = createHashWorker()
  const pending = new Map<number, number>()
  const capture = createCapturer(video, () => parseMode(ctx.mode()))
  worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
    const r = e.data
    probe.onResult(r)
    const ptsMs = pending.get(r.id)
    pending.delete(r.id)
    if (ptsMs === undefined) return
    if (!r.ok) {
      state.errors++
      if (/security|tainted/i.test(r.message)) state.tainted = true
      return render()
    }
    recordSample(state, ptsMs, r, indexed)
    if (state.hashMs.length % 3 === 0) render()
  }
  const stopSampler = startSampler(video, SAMPLE_FPS, (mediaTime) => {
    state.sampled++
    if (pending.size >= MAX_IN_FLIGHT) return void state.dropped++
    const ptsMs = Math.round(mediaTime * 1000)
    const timing = probe.want(ptsMs, mediaTime, video)
    capture()
      .then((c) => {
        state.mainMs.push(c.mainMs)
        pending.set(c.request.id, ptsMs)
        if (timing) {
          c.request.png = true
          probe.tag(c.request.id, timing)
        }
        worker.postMessage(c.request, c.transfer)
      })
      .catch((error: Error) => {
        if (timing) probe.refund()
        state.errors++
        if (error.name === 'SecurityError') state.tainted = true
        render()
      })
  })
  return () => {
    stopSampler()
    worker.terminate()
  }
}

export { SAMPLE_FPS }
