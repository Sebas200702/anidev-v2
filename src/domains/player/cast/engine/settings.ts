/**
 * Playback settings the receiver follows while casting.
 *
 * @module domains/player/cast/engine/settings
 * @remarks
 * The speed and the subtitle style belong to the viewer's player, not to the
 * engine: they ride along with every load and are forwarded when they change
 * during a session. The speed is read from the store because the Speed menu
 * sets the video element directly, bypassing the engine's `setRate`. Prefs
 * the store does not hold fall back to the subtitle defaults the local
 * renderer uses.
 */
import { DEFAULT_SUBTITLE_STYLE } from '@player/constants'
import { playerStore } from '@player/stores/use-player-store/store'
import type { SubtitleStyle } from '@player/types'
import type { CastController } from '@player/cast/controller'
import { toCastTextStyle } from '@player/cast/text-style'
import type { ReceiverMedia } from '@player/cast/types'

/** Where the cast reads the viewer's speed and subtitle style. */
export interface CastSettings {
  getRate(): number
  getStyle(): SubtitleStyle
  /** Tells `listener` the new speed until the returned cleanup runs. */
  watchRate(listener: (rate: number) => void): () => void
  /** Tells `listener` the new style until the returned cleanup runs. */
  watchStyle(listener: (style: SubtitleStyle) => void): () => void
  /** Tells `listener` the volume when the viewer changes or mutes it. */
  watchVolume?(listener: (volume: number) => void): () => void
}

const styleOf = (subtitles: SubtitleStyle | undefined) =>
  subtitles ?? DEFAULT_SUBTITLE_STYLE

/** Settings of the page's player store. */
export const playerCastSettings: CastSettings = {
  getRate: () => playerStore.getState().playback?.rate || 1,
  getStyle: () => styleOf(playerStore.getState().prefs?.subtitles),
  watchRate: (listener) =>
    playerStore.subscribe((state, previous) => {
      if (state.playback.rate !== previous.playback.rate)
        listener(state.playback.rate || 1)
    }),
  watchStyle: (listener) =>
    playerStore.subscribe((state, previous) => {
      if (state.prefs.subtitles !== previous.prefs.subtitles)
        listener(styleOf(state.prefs.subtitles))
    }),
  watchVolume: (listener) =>
    playerStore.subscribe(({ prefs }, previous) => {
      const { volume, isMuted } = previous.prefs
      if (prefs.volume !== volume || prefs.isMuted !== isMuted)
        listener(prefs.isMuted ? 0 : prefs.volume)
    }),
}

/** `media` with the speed and subtitle style the receiver starts with. */
export const withSettings = (
  media: ReceiverMedia,
  settings: CastSettings = playerCastSettings
): ReceiverMedia => ({
  ...media,
  playbackRate: settings.getRate(),
  textStyle: toCastTextStyle(settings.getStyle()),
})

/**
 * Forwards speed and style changes to the page-driven session; a no-op while
 * none runs. Returns the cleanup.
 */
export const followSettings = (
  controller: CastController,
  settings: CastSettings
) => {
  const stopRate = settings.watchRate((rate) =>
    controller.control?.setRate(rate)
  )
  const stopStyle = settings.watchStyle((style) =>
    controller.control?.setTextStyle(toCastTextStyle(style))
  )
  const stopVolume = settings.watchVolume?.((volume) =>
    controller.control?.setVolume(volume)
  )
  return () => {
    stopVolume?.()
    stopRate()
    stopStyle()
  }
}
