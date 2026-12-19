/**
 * AirPlay backend (`webkitShowPlaybackTargetPicker`, Safari).
 *
 * @module domains/player/cast/backends/airplay
 * @remarks
 * Like Remote Playback the browser owns the session; the page keeps driving
 * the `<video>` and Safari mirrors it to the Apple TV or AirPlay speaker.
 */
import type { CastTarget } from '@player/types'
import type { CastBackend } from '@player/cast/types'

/** Safari's AirPlay members of a media element. */
interface AirPlayVideoLike extends EventTarget {
  webkitShowPlaybackTargetPicker?: () => void
  webkitCurrentPlaybackTargetIsWireless?: boolean
}

const AVAILABILITY_EVENT = 'webkitplaybacktargetavailabilitychanged'
const WIRELESS_EVENT = 'webkitcurrentplaybacktargetiswirelesschanged'

const videoOf = (target: CastTarget): AirPlayVideoLike | undefined => {
  const element = target.element as AirPlayVideoLike | undefined
  return element?.webkitShowPlaybackTargetPicker ? element : undefined
}

/** Creates the AirPlay backend. */
export const createAirPlayBackend = (): CastBackend => ({
  id: 'airplay',
  watch(target, hooks) {
    const video = videoOf(target)
    if (!video) {
      hooks.onAvailability('no')
      return () => undefined
    }
    const onAvailability = (event: Event) =>
      hooks.onAvailability(
        (event as Event & { availability?: string }).availability ===
          'available'
          ? 'yes'
          : 'no'
      )
    const onWireless = () =>
      video.webkitCurrentPlaybackTargetIsWireless
        ? hooks.onConnected(undefined)
        : hooks.onDisconnected()
    video.addEventListener(AVAILABILITY_EVENT, onAvailability)
    video.addEventListener(WIRELESS_EVENT, onWireless)
    return () => {
      video.removeEventListener(AVAILABILITY_EVENT, onAvailability)
      video.removeEventListener(WIRELESS_EVENT, onWireless)
    }
  },
  async start(target) {
    const video = videoOf(target)
    if (!video?.webkitShowPlaybackTargetPicker)
      throw new Error('AirPlay is not available')
    video.webkitShowPlaybackTargetPicker()
    return undefined
  },
})
