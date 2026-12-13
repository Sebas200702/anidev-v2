/**
 * Device state the image settings banner reports.
 *
 * @module domains/player/utils/enhance-menu/banner
 */
import type { FilterCapabilities } from '@player/filters/types'

/** `checking` until the device was probed. */
export type BannerState = 'checking' | 'ready' | 'unsupported' | 'remote'

/** Maps the capabilities (Remote Playback already applied) to a banner. */
export const bannerStateOf = (caps: FilterCapabilities | null): BannerState => {
  if (!caps) return 'checking'
  if (caps.cleanup.reason === 'remote-playback') return 'remote'
  return caps.backend === null || !caps.cleanup.available
    ? 'unsupported'
    : 'ready'
}
