/**
 * Capability detection: which options this device can run, and why not.
 *
 * @module domains/player/filters/capabilities/service
 */
import { IMPLEMENTED_UPSCALERS } from '@player/filters/constants'
import type {
  FilterCapabilities,
  OptionAvailability,
  UnavailableReason,
  UpscalerId,
} from '@player/filters/types'

/** What the environment exposes; probed once, injected in tests. */
export interface CapabilityEnv {
  webgpu: boolean
  webgl2: boolean
}

const UPSCALERS: readonly UpscalerId[] = [
  'off',
  'cas',
  'fsr1',
  'anime4k-light',
  'anime4k-quality',
  'real-cugan',
]

const no = (reason: UnavailableReason): OptionAvailability => ({
  available: false,
  reason,
})
const yes: OptionAvailability = { available: true }

const upscalerMap = (
  pick: (id: UpscalerId) => OptionAvailability
): Record<UpscalerId, OptionAvailability> =>
  Object.fromEntries(UPSCALERS.map((id) => [id, pick(id)])) as Record<
    UpscalerId,
    OptionAvailability
  >

function upscalerAvailability(
  id: UpscalerId,
  supported: boolean
): OptionAvailability {
  if (id === 'off') return yes
  if (!supported) return no('unsupported-device')
  if (id === 'real-cugan') return no('experimental')
  return IMPLEMENTED_UPSCALERS.includes(id) ? yes : no('coming-soon')
}

/** Resolves backend and per-option availability from the environment. */
export function detectCapabilities(env: CapabilityEnv): FilterCapabilities {
  let backend: FilterCapabilities['backend'] = null
  if (env.webgpu) backend = 'webgpu'
  else if (env.webgl2) backend = 'webgl2'
  const supported = backend !== null
  return {
    backend,
    upscalers: upscalerMap((id) => upscalerAvailability(id, supported)),
    cleanup: supported ? yes : no('unsupported-device'),
    temporalDenoise: supported ? no('coming-soon') : no('unsupported-device'),
  }
}

/** Filters are disabled while the video plays on another screen. */
export function applyRemotePlayback(
  caps: FilterCapabilities,
  active: boolean
): FilterCapabilities {
  if (!active) return caps
  const blocked = no('remote-playback')
  return {
    backend: caps.backend,
    upscalers: upscalerMap((id) => (id === 'off' ? yes : blocked)),
    cleanup: blocked,
    temporalDenoise: blocked,
  }
}
