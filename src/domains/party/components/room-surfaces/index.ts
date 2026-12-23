/**
 * The room's panel and cards, for the player to show anywhere.
 *
 * @module domains/party/components/room-surfaces
 * @remarks
 * Importing it is enough; everything that joins a room does. The components
 * load when the player first shows them.
 */
import { setRoomSurfaces } from '@party/session'
import { lazy } from 'react'

setRoomSurfaces({
  Panel: lazy(() =>
    import('@party/components/RoomPanel').then((m) => ({
      default: m.RoomPanel,
    }))
  ),
  Overlay: lazy(() =>
    import('@party/components/RoomStage/StageFeed').then((m) => ({
      default: m.StageFeed,
    }))
  ),
})
