/**
 * SubtitleOverlay — our own subtitle renderer over the video (E11).
 *
 * @module domains/player/components/SubtitleOverlay/SubtitleOverlay
 * @remarks
 * Portaled into the media layer's overlay slot, so it follows the video
 * docked, in the mini-player and in fullscreen. It draws the active cues of
 * the episode session with the viewer's style; while the style panel is open
 * it shows a sample line instead, so every change is visible live. While the
 * video plays on a TV or in a floating window the page draws no cue.
 */
import { clientText } from '@shared/i18n/translate/client'
import { useIsPictureAway } from '@player/components/PictureAway'
import { useEpisodeSession } from '@player/engines/episode/session'
import { usePlayerStore } from '@player/stores/use-player-store'
import { layoutCues, renderCues } from '@player/utils/subtitle-cues'
import { useEffect, useMemo, useRef } from 'react'
import { createPortal } from 'react-dom'
import { SAMPLE_CUE } from './constants'
import { useSettingsAside } from '@player/services/settings-aside'

/** Props of {@link SubtitleOverlay}. */
export interface SubtitleOverlayProps {
  /** The media layer's overlay slot. */
  target: HTMLElement
}

/** DOM subtitle layer. */
export function SubtitleOverlay({ target }: SubtitleOverlayProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const cues = useEpisodeSession((state) => state.cues)
  const style = usePlayerStore((state) => state.prefs.subtitles)
  // A sample cue shows while the aside's subtitle style level is open.
  const isPreview = useSettingsAside(
    (state) => state.isOpen && state.stack.at(-1) === 'subtitle-style'
  )
  const isPictureAway = useIsPictureAway()
  const laidOut = useMemo(() => {
    const shown = isPictureAway ? [] : cues
    return layoutCues(
      isPreview
        ? [{ ...SAMPLE_CUE, text: clientText(SAMPLE_CUE.text) }]
        : shown,
      style
    )
  }, [cues, isPictureAway, isPreview, style])
  useEffect(() => {
    if (hostRef.current) renderCues(hostRef.current, laidOut, style)
  }, [laidOut, style])
  return createPortal(
    <div
      ref={hostRef}
      data-subtitle-overlay
      aria-hidden="true"
      className={`pointer-events-none absolute inset-y-0 left-0 z-10 ${isPreview ? 'right-85 max-md:portrait:right-0' : 'right-0'}`}
    />,
    target
  )
}
