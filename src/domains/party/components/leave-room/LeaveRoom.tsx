/**
 * LeaveRoom — content of the dialog a host sees before leaving.
 *
 * @module domains/party/components/leave-room/LeaveRoom
 */
import { closeRoom, selectHeir, usePartySession } from '@party/session'
import { goToLobby } from './leave'
import { LeaveRoomView } from './LeaveRoomView'

export function LeaveRoom() {
  const heir = usePartySession(selectHeir)
  const total = usePartySession((state) => state.members.length)
  const close = async () => {
    if (await closeRoom()) goToLobby()
  }
  return (
    <LeaveRoomView
      heir={heir?.name}
      total={total}
      onLeave={goToLobby}
      onClose={close}
    />
  )
}
