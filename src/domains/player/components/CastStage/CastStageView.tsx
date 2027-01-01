/**
 * CastStageView — what the picture area shows while a TV plays the media.
 *
 * @module domains/player/components/CastStage/CastStageView
 */
import { PictureAwayView } from '@player/components/PictureAway'
import { clientText } from '@shared/i18n/translate/client'
import { IconCast } from '@tabler/icons-react'

/** Props of {@link CastStageView}. */
export interface CastStageViewProps {
  /** "Playing on <device>". */
  label: string
  onStop: () => void
}

/** Scrim with the destination and the way back. */
export function CastStageView({ label, onStop }: Readonly<CastStageViewProps>) {
  return (
    <PictureAwayView
      kind="cast"
      icon={IconCast}
      label={label}
      hint={clientText(
        'Change audio, subtitles and quality in Settings. Image filters are off while you cast.'
      )}
      actionLabel={clientText('Stop casting')}
      onAction={onStop}
    />
  )
}
