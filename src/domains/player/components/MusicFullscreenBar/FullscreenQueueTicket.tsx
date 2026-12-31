/**
 * FullscreenQueueTicket — icon and count ticket that opens the queue.
 *
 * @module domains/player/components/MusicFullscreenBar/FullscreenQueueTicket
 * @remarks
 * Icon plus value only; the name lives in `aria-label` and `title`. Borderless
 * like the other fullscreen-bar tickets.
 */
import { clientText } from '@shared/i18n/translate/client'
import { IconPlaylist } from '@tabler/icons-react'

/** Props of {@link FullscreenQueueTicket}. */
export interface FullscreenQueueTicketProps {
  count: number
  isOpen: boolean
  onClick: () => void
}

/** Queue toggle with the number of tracks. */
export function FullscreenQueueTicket(
  props: Readonly<FullscreenQueueTicketProps>
) {
  return (
    <button
      type="button"
      aria-label={clientText('Queue')}
      title={clientText('Queue')}
      aria-expanded={props.isOpen}
      onClick={props.onClick}
      className="font-label focus-visible:outline-focus rounded-editorial hover:bg-veil/10 inline-flex h-9 cursor-pointer items-center gap-1.5 px-2 text-xs text-neutral-200 focus-visible:outline-2"
    >
      <IconPlaylist
        aria-hidden="true"
        className="size-4 text-neutral-300"
        strokeWidth={1.75}
      />
      <b className="font-bold">{props.count}</b>
    </button>
  )
}
