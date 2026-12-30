/**
 * FullscreenQueueButton — queue toggle of the fullscreen bar.
 *
 * @module domains/player/components/EpisodeFullscreenBar/FullscreenQueueButton
 */
import { clientText } from '@shared/i18n/translate/client'
import { IconList } from '@tabler/icons-react'

/** Props of {@link FullscreenQueueButton}. */
export interface FullscreenQueueButtonProps {
  isOpen: boolean
  className: string
  onClick: () => void
}

/** Icon button that shows or hides the queue popover. */
export function FullscreenQueueButton({
  isOpen,
  className,
  onClick,
}: Readonly<FullscreenQueueButtonProps>) {
  return (
    <button
      type="button"
      aria-label={clientText('Queue')}
      aria-expanded={isOpen}
      className={className}
      onClick={onClick}
    >
      <IconList aria-hidden="true" className="size-5" strokeWidth={1.75} />
    </button>
  )
}
