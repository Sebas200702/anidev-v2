/**
 * QueueColumn — what comes next, rendered into the page's
 * `[data-player-queue]` slot, the drawer and the fullscreen side by the shell.
 *
 * @module domains/player/components/QueueColumn/QueueColumn
 * @remarks
 * In a room the shared queue, its people and its chat take this place, so
 * whoever runs it has the controls on any page.
 */
import { useRoomSession } from '@player/services/room-session'
import { type ComponentType, Suspense, useLayoutEffect } from 'react'
import { OwnQueue } from './OwnQueue'
import { removeQueuePrerender } from './prerender'

function RoomSide({ Panel }: Readonly<{ Panel: ComponentType }>) {
  useLayoutEffect(() => removeQueuePrerender(document), [])
  return (
    <Suspense fallback={null}>
      <Panel />
    </Suspense>
  )
}

/** The person's own queue, or the room's side while in one. */
export function QueueColumn() {
  const Panel = useRoomSession((state) => state.room?.Panel)
  return Panel ? <RoomSide Panel={Panel} /> : <OwnQueue />
}
