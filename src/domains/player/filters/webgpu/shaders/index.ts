/**
 * WGSL sources of the WebGPU backend, by pass.
 *
 * @module domains/player/filters/webgpu/shaders
 */
import type { PassId } from '@player/filters/types'
import { WGSL_DEBLOCK, WGSL_DENOISE } from './cleanup'
import { WGSL_COPY, WGSL_HEADER } from './common'
import { WGSL_DEBAND } from './deband'
import { WGSL_EASU } from './easu'
import { WGSL_LINE_SMOOTH } from './line-smooth'
import { WGSL_CAS, WGSL_RCAS } from './sharpen'

/** Passes this backend can run today. */
const WGSL_PASS_BODIES: Partial<Record<PassId, string>> = {
  deblock: WGSL_DEBLOCK,
  denoise: WGSL_DENOISE,
  deband: WGSL_DEBAND,
  'line-smooth': WGSL_LINE_SMOOTH,
  cas: WGSL_CAS,
  sharpen: WGSL_CAS,
  easu: WGSL_EASU,
  rcas: WGSL_RCAS,
  fit: WGSL_COPY,
}

/** Full module source for a pass, or the copy shader when `null`. */
export function wgslSource(id: PassId | null): string | null {
  const body = id === null ? WGSL_COPY : WGSL_PASS_BODIES[id]
  return body ? WGSL_HEADER + body : null
}
