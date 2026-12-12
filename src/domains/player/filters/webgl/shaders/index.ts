/**
 * Fragment sources of the WebGL2 backend, by pass.
 *
 * @module domains/player/filters/webgl/shaders
 */
import type { PassId } from '../../types'
import {
  A4K_RESTORE_BODY,
  A4K_RESTORE_QUALITY_BODY,
  A4K_UPSCALE_BODY,
  A4K_UPSCALE_QUALITY_BODY,
} from './anime4k'
import { DEBLOCK_BODY, DENOISE_BODY } from './cleanup'
import { COPY_BODY, FRAGMENT_HEADER, VERTEX_SOURCE } from './common'
import { DEBAND_BODY } from './deband'
import { EASU_BODY } from './easu'
import { CAS_BODY, RCAS_BODY } from './sharpen'

export { VERTEX_SOURCE }

/** Passes this backend can run today. */
export const GL_PASS_BODIES: Partial<Record<PassId, string>> = {
  deblock: DEBLOCK_BODY,
  denoise: DENOISE_BODY,
  deband: DEBAND_BODY,
  cas: CAS_BODY,
  sharpen: CAS_BODY,
  easu: EASU_BODY,
  rcas: RCAS_BODY,
  'anime4k-restore': A4K_RESTORE_BODY,
  'anime4k-restore-quality': A4K_RESTORE_QUALITY_BODY,
  'anime4k-upscale': A4K_UPSCALE_BODY,
  'anime4k-upscale-quality': A4K_UPSCALE_QUALITY_BODY,
}

/** Full fragment source for a pass, or the copy shader when `null`. */
export function fragmentSource(id: PassId | null): string | null {
  const body = id === null ? COPY_BODY : GL_PASS_BODIES[id]
  return body ? FRAGMENT_HEADER + body : null
}
