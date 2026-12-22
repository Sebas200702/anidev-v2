/**
 * MiniCloseButton — closes the reader's floating card.
 *
 * @module domains/player/components/MiniPlayer/MiniCloseButton
 */
import { IconX } from '@tabler/icons-react'
import { MINI_BUTTON } from './MiniTransport'

export function MiniCloseButton({
  onClose,
}: Readonly<{ onClose: () => void }>) {
  return (
    <button
      type="button"
      aria-label="Close player"
      className={MINI_BUTTON}
      onClick={onClose}
    >
      <IconX aria-hidden="true" className="size-5" strokeWidth={2} />
    </button>
  )
}
