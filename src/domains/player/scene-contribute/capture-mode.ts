/**
 * Capture mode by device.
 *
 * @module domains/player/scene-contribute/capture-mode
 */
import type { CaptureMode } from '@lib/scene-capture'
import type { ContributeDevice } from './types'

/** Capture mode by device: native bitmap on touch, offscreen otherwise. */
export const modeFor = (device: ContributeDevice): CaptureMode | undefined =>
  device === 'coarse' ? 'bitmap-native' : undefined
