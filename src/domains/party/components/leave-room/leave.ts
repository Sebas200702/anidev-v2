/**
 * @module domains/party/components/leave-room/leave
 */
import { leaveParty } from '@party/session'
import { navigateTo } from '@player/components/MediaShell/browser'

/** Leaves the room and goes back to the lobby. */
export const goToLobby = (): void => {
  leaveParty()
  void navigateTo('/party')
}
