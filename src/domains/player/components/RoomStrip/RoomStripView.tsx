/**
 * RoomStripView — the band that says the player belongs to a room.
 *
 * @module domains/player/components/RoomStrip/RoomStripView
 * @remarks
 * Sits on top of the floating player while someone browses with a room on.
 * The whole band is the way back to the room.
 */
import { Picture } from '@components/picture/Picture'
import type { RoomPerson } from '@player/services/room-session'
import { IconTicket } from '@tabler/icons-react'

/** Props of {@link RoomStripView}. */
export interface RoomStripViewProps {
  name: string
  href: string
  people: readonly RoomPerson[]
}

const SHOWN = 3

export function RoomStripView({
  name,
  href,
  people,
}: Readonly<RoomStripViewProps>) {
  const rest = people.length - SHOWN
  return (
    <a
      href={href}
      aria-label={`Back to the room ${name}`}
      className="focus-visible:outline-focus bg-brand-700 flex h-9 items-center gap-2.5 px-2.5 text-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2"
    >
      <IconTicket aria-hidden="true" className="size-4 shrink-0" />
      <span className="font-label min-w-0 flex-1 truncate text-xs font-bold">
        {name}
      </span>
      <span aria-hidden="true" className="flex -space-x-1.5">
        {people.slice(0, SHOWN).map((person) => (
          <span
            key={person.id}
            className="font-label ring-brand-700 bg-brand-900 grid size-6 place-items-center overflow-hidden rounded-full text-10 font-bold uppercase ring-2"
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
          <span className="font-label ring-brand-700 bg-surface-overlay grid size-6 place-items-center rounded-full text-10 ring-2">
            +{rest}
          </span>
        ) : null}
      </span>
    </a>
  )
}
