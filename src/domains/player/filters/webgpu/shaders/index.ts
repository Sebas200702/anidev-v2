/**
 * WGSL sources of the WebGPU backend, by pass.
 *
 * @module domains/player/filters/webgpu/shaders
 */
import type { PassId } from '../../types'
import {
  WGSL_A4K_RESTORE,
  WGSL_A4K_RESTORE_QUALITY,
  WGSL_A4K_UPSCALE,
  WGSL_A4K_UPSCALE_QUALITY,
} from './anime4k'
import { WGSL_DEBLOCK, WGSL_DENOISE } from './cleanup'
import { WGSL_COPY, WGSL_HEADER } from './common'
import { WGSL_DEBAND } from './deband'
import { WGSL_EASU } from './easu'
import { WGSL_CAS, WGSL_RCAS } from './sharpen'

/** Passes this backend can run today. */
export const WGSL_PASS_BODIES: Partial<Record<PassId, string>> = {
  deblock: WGSL_DEBLOCK,
  denoise: WGSL_DENOISE,
  deband: WGSL_DEBAND,
  cas: WGSL_CAS,
  sharpen: WGSL_CAS,
  easu: WGSL_EASU,
  rcas: WGSL_RCAS,
  'anime4k-restore': WGSL_A4K_RESTORE,
  'anime4k-restore-quality': WGSL_A4K_RESTORE_QUALITY,
  'anime4k-upscale': WGSL_A4K_UPSCALE,
  'anime4k-upscale-quality': WGSL_A4K_UPSCALE_QUALITY,
}

/** Full module source for a pass, or the copy shader when `null`. */
export function wgslSource(id: PassId | null): string | null {
  const body = id === null ? WGSL_COPY : WGSL_PASS_BODIES[id]
  return body ? WGSL_HEADER + body : null
}
