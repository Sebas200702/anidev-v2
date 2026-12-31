/**
 * Device state the image settings banner reports.
 *
 * @module domains/player/utils/enhance-menu/banner
 */
import type { FilterCapabilities } from '@player/filters/types'

/** `checking` until the device was probed. */
export type BannerState =
  'checking' | 'ready' | 'unsupported' | 'remote' | 'battery'

/** Maps the capabilities (Remote Playback already applied) to a banner. */
export const bannerStateOf = (
  caps: FilterCapabilities | null,
  isBatteryPaused = false
): BannerState => {
  if (!caps) return 'checking'
  if (caps.cleanup.reason === 'remote-playback') return 'remote'
  if (caps.backend === null || !caps.cleanup.available) return 'unsupported'
  return isBatteryPaused ? 'battery' : 'ready'
}
