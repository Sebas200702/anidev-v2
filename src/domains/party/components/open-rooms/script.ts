/**
 * Points the room links of the cached lobby where this visitor goes.
 *
 * @module domains/party/components/open-rooms/script
 */
import { watchVisitor } from '@party/utils/watch-visitor'
import { wayIn } from '@party/utils/way-in'

export const initOpenRooms = (): undefined => {
  watchVisitor((isGuest) => {
    for (const item of document.querySelectorAll<HTMLElement>(
      '#rooms [data-room-code]'
    )) {
      const href = wayIn(item.dataset.roomCode ?? '', isGuest)
      for (const link of item.querySelectorAll('a'))
        link.setAttribute('href', href)
    }
  })
}
