/**
 * Fragment sources of the WebGL2 backend, by pass.
 *
 * @module domains/player/filters/webgl/shaders
 */
import type { PassId } from '@player/filters/types'
import { DEBLOCK_BODY, DENOISE_BODY } from './cleanup'
import { COPY_BODY, FRAGMENT_HEADER } from './common'
import { DEBAND_BODY } from './deband'
import { EASU_BODY } from './easu'
import { LINE_SMOOTH_BODY } from './line-smooth'
import { CAS_BODY, RCAS_BODY } from './sharpen'

export { VERTEX_SOURCE } from './common'

/** Passes this backend can run today. */
const GL_PASS_BODIES: Partial<Record<PassId, string>> = {
  deblock: DEBLOCK_BODY,
  denoise: DENOISE_BODY,
  deband: DEBAND_BODY,
  'line-smooth': LINE_SMOOTH_BODY,
  cas: CAS_BODY,
  sharpen: CAS_BODY,
  easu: EASU_BODY,
  rcas: RCAS_BODY,
  fit: COPY_BODY,
}

/** Full fragment source for a pass, or the copy shader when `null`. */
export function fragmentSource(id: PassId | null): string | null {
  const body = id === null ? COPY_BODY : GL_PASS_BODIES[id]
  return body ? FRAGMENT_HEADER + body : null
}
