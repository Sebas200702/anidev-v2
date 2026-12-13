/**
 * PreviewButton — store-connected preview ring for one track.
 *
 * @module domains/player/components/PreviewButton/PreviewButton
 * @remarks
 * Meant for a React island on a track card (theme rows, song cards). It is
 * the only way a card previews: a click starts or stops the 30 s preview.
 * The card supplies the track's own audio (`audioUrl`, `duration`), so the
 * button never fetches anything on its own; the audio is buffered while the
 * card is in view (`usePreviewPriming`), so the click is instant. A card
 * without audio shows no control. It shows the state of the shared preview
 * slot only while the slot belongs to this track.
 */
import {
  isPreviewUnavailable,
  previewSlot,
  usePreview,
} from '@player/services/preview'
import { useRef } from 'react'
import { PreviewRing } from './PreviewRing'
import { usePreviewPriming } from './use-preview-priming'

/** Props of {@link PreviewButton}. */
export interface PreviewButtonProps {
  musicId: number
  /** The card's `audioUrl` (the track's own audio); no audio, no control. */
  audioUrl?: string | null
  /** The card's `duration` in seconds, used until the audio reports its own. */
  duration?: number | null
  /** Size and placement classes of the ring. */
  className?: string
}

/** Ring button for `musicId`; renders nothing when the card has no audio. */
export function PreviewButton({
  musicId,
  audioUrl,
  duration,
  className,
}: Readonly<PreviewButtonProps>) {
  const slotStatus = usePreview((state) =>
    state.musicId === musicId ? state.status : 'idle'
  )
  // Read at render: the failing start changes the slot, which re-renders us.
  const status = isPreviewUnavailable(musicId) ? 'unavailable' : slotStatus
  const progress = usePreview((state) =>
    state.musicId === musicId && state.duration > 0
      ? state.position / state.duration
      : 0
  )
  const ref = useRef<HTMLButtonElement>(null)
  const source = { audioUrl: audioUrl ?? undefined, duration }
  const isActive = slotStatus === 'playing' || slotStatus === 'loading'
  usePreviewPriming(ref, musicId, source, isActive)
  if (!audioUrl) return null
  return (
    <PreviewRing
      ref={ref}
      className={className}
      status={status}
      progress={progress}
      onPrime={() => previewSlot.prime(musicId, source)}
      onToggle={() =>
        isActive ? previewSlot.stop() : void previewSlot.start(musicId, source)
      }
    />
  )
}
