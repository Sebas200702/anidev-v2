/**
 * RoomPulse — sync and people under the player, on a phone.
 *
 * @module domains/party/components/RoomHeader/RoomPulse
 */
import { AvatarStack } from '@party/components/PartyAvatar'
import { SyncGauge } from '@party/components/SyncGauge'
import { usePartySession } from '@party/session'
import { readStatus } from './read-status'

export function RoomPulse() {
  const members = usePartySession((state) => state.members)
  const status = usePartySession(readStatus)
  return (
    <div className="flex min-h-9 shrink-0 items-center justify-between px-4 pt-2.5 pb-0.5 md:hidden">
      {status ? <SyncGauge status={status} /> : <span />}
      <AvatarStack people={members} total={members.length} />
    </div>
  )
}
