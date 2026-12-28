/**
 * MiniCloseButton — closes the reader's floating card.
 *
 * @module domains/player/components/MiniPlayer/MiniCloseButton
 */
import { clientText } from '@shared/i18n/translate/client'
import { IconX } from '@tabler/icons-react'
import { MINI_BUTTON } from './MiniTransport'

export function MiniCloseButton({
  onClose,
  label = clientText('Close player'),
}: Readonly<{ onClose: (anchor: HTMLElement) => void; label?: string }>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={MINI_BUTTON}
      onClick={(event) => onClose(event.currentTarget)}
    >
      <IconX aria-hidden="true" className="size-5" strokeWidth={2} />
    </button>
  )
}
