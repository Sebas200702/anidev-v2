/**
 * EnhanceHost — runs the episode enhancement and draws its overlays.
 *
 * @module domains/player/components/EnhanceHost/EnhanceHost
 * @remarks
 * Mounted by the shell only while an episode is current, so music and
 * manga pages never load the filters. Renders nothing itself: the readout and
 * the notice go into the media layer's overlay slot.
 */
import {
  patchEnhance,
  turnOffEnhance,
  useEnhanceRuntime,
} from '@player/services/enhance'
import { usePlayerStore } from '@player/stores/use-player-store'
import { createPortal } from 'react-dom'
import { EnhanceOverlays } from './EnhanceOverlays'
import { useVideoEnhance } from './use-video-enhance'

/** Props of {@link EnhanceHost}. */
export interface EnhanceHostProps {
  /** Element the engine's video is attached to. */
  surface: HTMLElement | null
  /** Overlay slot of the media layer. */
  overlay: HTMLElement | null
}

/** Connects the video to the filters and shows the optional overlays. */
export function EnhanceHost({ surface, overlay }: EnhanceHostProps) {
  useVideoEnhance(surface)
  const showFrameTime = usePlayerStore((s) => s.prefs.enhance.showFrameTime)
  const frameMs = useEnhanceRuntime((state) => state.frameMs)
  const droppedFrames = useEnhanceRuntime((state) => state.droppedFrames)
  const notice = useEnhanceRuntime((state) => state.notice)
  if (!overlay) return null
  return createPortal(
    <EnhanceOverlays
      frameMs={showFrameTime ? frameMs : null}
      droppedFrames={droppedFrames}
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
