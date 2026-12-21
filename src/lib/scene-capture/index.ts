/**
 * Browser-only frame sampling, capture and hashing shared by the dev lab and
 * the player's crowd contributor (S29).
 *
 * @module lib/scene-capture
 */
export { createHashWorker } from './create-hash-worker'
export {
  createCapturer,
  defaultMode,
  FRAME_H,
  FRAME_W,
  parseMode,
} from './frame-capture'
export type { Capture, CaptureMode } from './frame-capture'
export { startSampler } from './frame-sampler'
export type { WorkerRequest, WorkerResponse } from './types'
