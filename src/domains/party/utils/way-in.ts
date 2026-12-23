/**
 * Where "Join" leads from the lobby.
 *
 * @module domains/party/utils/way-in
 */
import { buildAuthHref } from '@auth/utils/auth-href'

/** The room, or for a guest creating an account first and then the room. */
export const wayIn = (code: string, isGuest: boolean): string => {
  const room = `/party/${code}`
  return isGuest ? buildAuthHref('/register', room) : room
}
