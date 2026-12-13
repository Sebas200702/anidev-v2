/**
 * SubtitleStylePanel — store-connected style drawer over the video.
 *
 * @module domains/player/components/SubtitleStylePanel/SubtitleStylePanel
 * @remarks
 * Portaled into the media layer's overlay slot (docked and fullscreen). Every
 * change is saved in the player prefs at once and the overlay redraws with it.
 */
import { DEFAULT_SUBTITLE_STYLE } from '@player/constants'
import {
  setSubtitlePanelOpen,
  useSubtitlePanelOpen,
} from '@player/components/SubtitleOverlay'
import { usePlayerStore } from '@player/stores/use-player-store'
import { playerStore } from '@player/stores/use-player-store/store'
import type { SubtitleStyle } from '@player/types'
import { createPortal } from 'react-dom'
import { SubtitleStylePanelView } from './SubtitleStylePanelView'

const update = (change: Partial<SubtitleStyle>) =>
  playerStore.setState((state) => ({
    prefs: {
      ...state.prefs,
      subtitles: { ...state.prefs.subtitles, ...change },
    },
  }))

/** Props of {@link SubtitleStylePanel}. */
export interface SubtitleStylePanelProps {
  /** The media layer's overlay slot. */
  target: HTMLElement
}

/** Drawer shown while the «Subtítulos · Estilo» ticket is open. */
export function SubtitleStylePanel({ target }: SubtitleStylePanelProps) {
  const isOpen = useSubtitlePanelOpen()
  const style = usePlayerStore((state) => state.prefs.subtitles)
  if (!isOpen) return null
  return createPortal(
    <SubtitleStylePanelView
      style={style}
      onChange={update}
      onReset={() => update(DEFAULT_SUBTITLE_STYLE)}
      onClose={() => setSubtitlePanelOpen(false)}
    />,
    target
  )
}
