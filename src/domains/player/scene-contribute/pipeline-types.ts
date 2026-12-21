/**
 * Option types of the sampling pipeline.
 *
 * @module domains/player/scene-contribute/pipeline-types
 */
import type { createCapturer, startSampler } from '@lib/scene-capture'
import type { ContributeDevice, SceneBatch, SceneSession } from './types'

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
