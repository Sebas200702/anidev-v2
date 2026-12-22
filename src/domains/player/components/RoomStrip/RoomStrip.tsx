/**
 * RoomStrip — store-connected {@link RoomStripView}; nothing without a room.
 *
 * @module domains/player/components/RoomStrip/RoomStrip
 */
import { useRoomSession } from '@player/services/room-session'
import { RoomStripView } from './RoomStripView'

export interface RoomStripProps {
  /** Over the bar of a page's player instead of the floating one. */
  isDocked?: boolean
}

export function RoomStrip({ isDocked = false }: Readonly<RoomStripProps>) {
  const href = useRoomSession((state) => state.room?.href)
  const name = useRoomSession((state) => state.name)
  const people = useRoomSession((state) => state.people)
  const waiting = useRoomSession((state) => state.waiting)
  // The page of the room says all of this already.
  if (!href || (isDocked && location.pathname === href)) return null
  return (
    <RoomStripView
      href={href}
      name={name}
      people={people}
      waiting={waiting}
      isDocked={isDocked}
    />
  )
}
