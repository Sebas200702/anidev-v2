/**
 * RoomHeader — the header of the room this tab is in.
 *
 * @module domains/party/components/RoomHeader/RoomHeader
 * @remarks
 * Draws what the page knew (`name`, `people`) until the room's own state
 * arrives.
 */
import type { PartyFace } from '@party/components/PartyAvatar'
import type { SyncStatus } from '@party/components/SyncGauge'
import { goToLobby } from '@party/components/leave-room'
import { selectMe, usePartySession } from '@party/session'
import type { PartySessionState } from '@party/session'
import { RoomHeaderView } from './RoomHeaderView'

export interface RoomHeaderProps {
  code: string
  name: string
  people: readonly PartyFace[]
  total: number
}

const readStatus = (state: PartySessionState): SyncStatus | undefined => {
  if (state.ending) return undefined
  if (state.connection === 'reconnecting') return 'reconnecting'
  if (state.connection !== 'live') return 'connecting'
  return state.isCatchingUp ? 'catching' : 'synced'
}

export function RoomHeader({
  code,
  name,
  people,
  total,
}: Readonly<RoomHeaderProps>) {
  const members = usePartySession((state) => state.members)
  const status = usePartySession(readStatus)
  const isHost = usePartySession((state) => selectMe(state)?.role === 'host')
  const isKnown = members.length > 0
  return (
    <RoomHeaderView
      code={code}
      name={name}
      people={isKnown ? members : people}
      total={isKnown ? members.length : total}
      status={status}
      isAskingFirst={isHost}
      onLeave={goToLobby}
    />
  )
}
