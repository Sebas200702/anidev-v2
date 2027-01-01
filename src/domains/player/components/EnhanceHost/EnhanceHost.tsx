/**
 * EnhanceHost — runs the episode enhancement and draws its overlays.
 *
 * @module domains/player/components/EnhanceHost/EnhanceHost
 * @remarks
 * Mounted by the shell only while an episode is current, so music and
 * manga pages never load the filters. Renders nothing itself: the readout and
 * the notice go into the same element as the episode controls, above them.
 */
import {
  patchEnhance,
  turnOffEnhance,
  useEnhanceRuntime,
} from '@player/services/enhance'
import { useIsPictureAway } from '@player/components/PictureAway'
import { usePlayerStore } from '@player/stores/use-player-store'
import { createPortal } from 'react-dom'
import { EnhanceOverlays } from './EnhanceOverlays'
import { useVideoEnhance } from './use-video-enhance'

/** Props of {@link EnhanceHost}. */
export interface EnhanceHostProps {
  /** Element the engine's video is attached to. */
  surface: HTMLElement | null
  /**
   * Element the overlays go into: the one that holds the episode controls, so
   * their click area does not cover the notice.
   */
  overlay: HTMLElement | null
}

/** Connects the video to the filters and shows the optional overlays. */
export function EnhanceHost({ surface, overlay }: EnhanceHostProps) {
  useVideoEnhance(surface)
  const showFrameTime = usePlayerStore((s) => s.prefs.enhance.showFrameTime)
  const stats = useEnhanceRuntime((state) => state.stats)
  const notice = useEnhanceRuntime((state) => state.notice)
  // The filters are off while the video plays elsewhere: nothing to report.
  const isPictureAway = useIsPictureAway()
  if (!overlay || isPictureAway) return null
  return createPortal(
    <EnhanceOverlays
      stats={showFrameTime ? stats : null}
      notice={notice}
      onTurnOff={() => {
        patchEnhance({ notice: null })
        turnOffEnhance()
      }}
      onDismiss={() => patchEnhance({ notice: null })}
    />,
    overlay
  )
}
