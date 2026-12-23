/**
 * MiniCloseButton — closes the reader's floating card.
 *
 * @module domains/player/components/MiniPlayer/MiniCloseButton
 */
import { IconX } from '@tabler/icons-react'
import { MINI_BUTTON } from './MiniTransport'

export function MiniCloseButton({
  onClose,
  label = 'Close player',
}: Readonly<{ onClose: () => void; label?: string }>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={MINI_BUTTON}
      onClick={onClose}
    >
      <IconX aria-hidden="true" className="size-5" strokeWidth={2} />
    </button>
  )
}
