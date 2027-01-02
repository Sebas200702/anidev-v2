/**
 * Draws the chosen WebVTT file with the player's own renderer and style. A
 * hidden track of the video element keeps the cues in time with playback.
 *
 * @module domains/player/components/cast-tv/subtitles
 */
import type { SubtitleStyle } from '@player/types'
import { layoutCues, renderCues } from '@player/utils/subtitle-cues'

export function createTvSubtitles(video: HTMLVideoElement, host: HTMLElement) {
  let element: HTMLTrackElement | undefined
  let style: SubtitleStyle | undefined

  /** The Cast player clears or disables the text tracks of its video. */
  const revive = () => {
    if (!element) return
    if (element.parentNode !== video) video.append(element)
    if (element.track.mode !== 'hidden') element.track.mode = 'hidden'
  }

  const draw = () => {
    if (!style) return
    const cues = Array.from(element?.track.activeCues ?? []) as VTTCue[]
    renderCues(host, layoutCues(cues, style), style)
  }

  return {
    load(url: string | undefined) {
      element?.remove()
      element = undefined
      host.replaceChildren()
      if (!url) return
      element = document.createElement('track')
      element.kind = 'subtitles'
      element.src = url
      video.append(element)
      element.track.mode = 'hidden'
      element.track.addEventListener('cuechange', draw)
    },
    restyle(next: SubtitleStyle) {
      style = next
      revive()
      draw()
    },
  }
}
