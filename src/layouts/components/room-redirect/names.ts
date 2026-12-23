/**
 * What the script of `RoomRedirect` needs to know.
 *
 * @module layouts/components/room-redirect/names
 */
import { OPENED_KEY, ROOM_KEY } from '@party/session/memory'
import { PLAYER_PAGE_PATTERN } from '@party/utils/parse-player-page'

export const ROOM_REDIRECT_NAMES = {
  opened: OPENED_KEY,
  room: ROOM_KEY,
  pages: PLAYER_PAGE_PATTERN,
}
