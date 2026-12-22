/**
 * RoomStrip — store-connected {@link RoomStripView}; nothing without a room.
 *
 * @module domains/player/components/RoomStrip/RoomStrip
 */
import { useRoomSession } from '@player/services/room-session'
import { RoomStripView } from './RoomStripView'

export function RoomStrip() {
  const href = useRoomSession((state) => state.room?.href)
  const name = useRoomSession((state) => state.name)
  const people = useRoomSession((state) => state.people)
  if (!href) return null
  return <RoomStripView href={href} name={name} people={people} />
}
