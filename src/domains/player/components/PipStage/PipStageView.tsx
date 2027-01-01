/**
 * PipStageView — what the picture area shows while the video floats.
 *
 * @module domains/player/components/PipStage/PipStageView
 */
import { PictureAwayView } from '@player/components/PictureAway'
import { clientText } from '@shared/i18n/translate/client'
import { IconPictureInPicture } from '@tabler/icons-react'

/** Props of {@link PipStageView}. */
export interface PipStageViewProps {
  /** Brings the video back to the page. */
  onBack: () => void
}

/** Scrim that says the video is in its own window. */
export function PipStageView({ onBack }: Readonly<PipStageViewProps>) {
  return (
    <PictureAwayView
      kind="pip"
      icon={IconPictureInPicture}
      label={clientText('Picture in picture')}
      hint={clientText('The video is in a floating window.')}
      actionLabel={clientText('Back to the page')}
      onAction={onBack}
    />
  )
}
