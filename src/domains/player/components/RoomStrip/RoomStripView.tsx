/**
 * RoomStripView — the band that says the player belongs to a room.
 *
 * @module domains/player/components/RoomStrip/RoomStripView
 * @remarks
 * Sits on top of the floating player, and over the bar of a page's own player,
 * while someone is elsewhere with a room on. The whole band is the way back to
 * the room, where its people, permissions and chat are.
 */
import { clientText } from '@shared/i18n/translate/client'
import { Picture } from '@components/picture/Picture'
import type { RoomPerson } from '@player/services/room-session'
import { IconTicket } from '@tabler/icons-react'

/** Props of {@link RoomStripView}. */
export interface RoomStripViewProps {
  name: string
  href: string
  people: readonly RoomPerson[]
  /** People waiting for this person's answer. */
  waiting?: number
  /** Roomier, with the way back in words. */
  isDocked?: boolean
}

const SHOWN = 3

export function RoomStripView({
  name,
  href,
  people,
  waiting = 0,
  isDocked = false,
}: Readonly<RoomStripViewProps>) {
  const rest = people.length - SHOWN
  const asking =
    waiting > 0
      ? clientText(', {count} waiting for you', { count: waiting })
      : ''
  const label = clientText('Back to the room {code}{asking}', {
    code: name,
    asking,
  })
  return (
    <a
      href={href}
      aria-label={label}
      className={`focus-visible:outline-focus bg-brand-700 flex items-center gap-2.5 text-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2 ${isDocked ? 'rounded-editorial h-11 px-3.5' : 'h-9 px-2.5'}`}
    >
      <IconTicket aria-hidden="true" className="size-4 shrink-0" />
      <span className="font-label min-w-0 flex-1 truncate text-xs font-bold">
        {name}
      </span>
      {waiting > 0 ? (
        <span className="font-label text-brand-900 shrink-0 rounded-full bg-neutral-50 px-2 py-0.5 text-xs font-bold">
          {clientText(
            isDocked ? '{count} waiting for you' : '{count} waiting',
            {
              count: waiting,
            }
          )}
        </span>
      ) : null}
      <span aria-hidden="true" className="flex -space-x-1.5">
        {people.slice(0, SHOWN).map((person) => (
          <span
            key={person.id}
            className="font-label ring-brand-700 bg-brand-900 text-10 grid size-6 place-items-center overflow-hidden rounded-full font-bold uppercase ring-2"
          >
            {person.avatar ? (
              <Picture
                imageUrl={person.avatar}
                alt=""
                width={24}
                height={24}
                imageStyles="size-full object-cover"
              />
            ) : (
              [...person.name][0]
            )}
          </span>
        ))}
        {rest > 0 ? (
          <span className="font-label ring-brand-700 bg-surface-overlay text-10 grid size-6 place-items-center rounded-full ring-2">
            +{rest}
          </span>
        ) : null}
      </span>
      {isDocked ? (
        <span className="font-label shrink-0 text-xs font-bold underline underline-offset-4">
          {clientText('Open the room')}
        </span>
      ) : null}
    </a>
  )
}
