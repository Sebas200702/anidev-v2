/**
 * Portals of the room driving the player, outside the room's own page.
 *
 * @module domains/player/components/MediaShell/RoomPortals
 */
import { RoomStrip } from '@player/components/RoomStrip'
import { useRoomSession } from '@player/services/room-session'
import { createPortal } from 'react-dom'
import type { ShellPortalsProps } from './ShellPortals'

/**
 * The way back to the room in a page whose player is for something else, and
 * what the room says over the picture where its page is not in view.
 */
export function RoomPortals({
  dock,
  isDocked,
  isFullscreen,
  hasMounted,
  overlay,
}: Readonly<
  Pick<
    ShellPortalsProps,
    'dock' | 'isDocked' | 'isFullscreen' | 'hasMounted' | 'overlay'
  >
>) {
  const room = useRoomSession((state) => state.room)
  if (!room || !hasMounted) return null
  const { Overlay } = room
  const isElsewhere = isDocked && !dock.isRoom
  return (
    <>
      {dock.bar && dock.item && !dock.isRoom && !isDocked
        ? createPortal(<RoomStrip isDocked />, dock.bar)
        : null}
      {Overlay && overlay && (isFullscreen || isElsewhere)
        ? createPortal(<Overlay />, overlay)
        : null}
    </>
  )
}
