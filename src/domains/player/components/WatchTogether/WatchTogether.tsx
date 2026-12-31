/**
 * WatchTogether — turns what plays into a shared room.
 *
 * @module domains/player/components/WatchTogether/WatchTogether
 * @remarks
 * The ticket of every player bar. It explains what a room does and links to
 * the page that opens one, which reads this player's queue and second. Not
 * shown while a room drives the player: it is shared already.
 */
import { clientText } from '@shared/i18n/translate/client'
import {
  getMenuPositionClass,
  QUIET_CLASS,
  useMenuPlacement,
} from '@player/components/TicketMenu'
import { useRoomSession } from '@player/services/room-session'
import { IconTicket } from '@tabler/icons-react'
import { useEffect, useId, useRef, useState } from 'react'

/** Page that opens a room, with its dialog up. */
const CREATE_ROOM_HREF = '/party#create'

export interface WatchTogetherProps {
  /** Heading of the card, for example `Bring people to 04:10`. */
  title: string
}

export function WatchTogether({ title }: Readonly<WatchTogetherProps>) {
  const isInRoom = useRoomSession((state) => state.room !== null)
  const [isOpen, setIsOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const position = useMenuPlacement(isOpen, rootRef, cardRef, 'top')

  useEffect(() => {
    if (!isOpen) return
    const onPress = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setIsOpen(false)
      rootRef.current?.querySelector('button')?.focus({ preventScroll: true })
    }
    document.addEventListener('pointerdown', onPress)
    document.addEventListener('keydown', onKey)
    cardRef.current?.querySelector('a')?.focus({ preventScroll: true })
    return () => {
      document.removeEventListener('pointerdown', onPress)
      document.removeEventListener('keydown', onKey)
    }
  }, [isOpen])

  if (isInRoom) return null
  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={clientText('Watch together')}
        title={clientText('Watch together')}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        className={`${QUIET_CLASS} aria-expanded:bg-brand-700 aria-expanded:text-neutral-50`}
      >
        <IconTicket aria-hidden="true" className="size-5" strokeWidth={1.75} />
      </button>
      {isOpen ? (
        <dialog
          ref={cardRef}
          open
          aria-labelledby={titleId}
          className={`bg-surface-overlay shadow-hard rounded-editorial absolute inset-auto z-20 flex w-90 max-w-[calc(100vw-2rem)] flex-col gap-3 border-2 border-neutral-500 p-4.5 text-inherit max-sm:fixed! max-sm:inset-x-4! max-sm:top-auto! max-sm:bottom-20! max-sm:w-auto ${getMenuPositionClass(position)}`}
        >
          <p className="kicker">{clientText('Watch together')}</p>
          <p
            id={titleId}
            className="font-label text-lg leading-tight font-bold"
          >
            {title}
          </p>
          <p className="text-on-surface-muted text-sm leading-normal">
            {clientText(
              'Turns this player into a room. Your queue comes along and nothing restarts.'
            )}
          </p>
          <a href={CREATE_ROOM_HREF} className="button-primary mt-1 min-h-11">
            <IconTicket aria-hidden="true" className="size-4" />
            {clientText('Open a room')}
          </a>
        </dialog>
      ) : null}
    </div>
  )
}
