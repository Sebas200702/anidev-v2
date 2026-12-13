/**
 * PreviewButton — store-connected preview ring for one track.
 *
 * @module domains/player/components/PreviewButton/PreviewButton
 * @remarks
 * Meant for a React island beside a track (theme rows, song cards). It shows
 * the state of the shared preview slot only while the slot belongs to this
 * track, so many buttons on a page never all light up.
 */
import { previewSlot, usePreview } from '@player/services/preview'
import { PreviewRing } from './PreviewRing'

/** Props of {@link PreviewButton}. */
export interface PreviewButtonProps {
  musicId: number
}

/** Ring button for `musicId`. */
export function PreviewButton({ musicId }: PreviewButtonProps) {
  const state = usePreview((current) => current)
  const isMine = state.musicId === musicId
  const status = isMine ? state.status : 'idle'
  const progress =
    isMine && state.duration > 0 ? state.position / state.duration : 0
  return (
    <PreviewRing
      status={status}
      progress={progress}
      onToggle={() =>
        status === 'playing' || status === 'loading'
          ? previewSlot.stop()
          : void previewSlot.start(musicId)
      }
    />
  )
}
