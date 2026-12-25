/**
 * What others do in the room, told in one toast that keeps updating.
 *
 * @module domains/party/session/activity
 */
import { toast } from '@components/toaster'
import { toastStore } from '@components/toaster/instance'
import { MAX_TOASTS } from '@components/toaster/constants'
import type { RoomEvent } from './event-types'
import { selectMe } from './selectors'
import type { PartySessionState } from './types'

const ID = 'party-activity'

/** Whether showing it would push out an Undo or an error. */
const isInTheWay = (): boolean => {
  const shown = toastStore.items()
  if (shown.length < MAX_TOASTS || shown.some(({ id }) => id === ID))
    return false
  const [oldest] = shown
  return Boolean(oldest?.action) || oldest?.kind === 'error'
}

/** Only the host does these, so as host they are one's own. */
export const isOwnDoing = (
  before: PartySessionState,
  event: RoomEvent
): boolean => {
  if (event.type !== 'members') return false
  const { data } = event
  if (data.action === 'host') return data.previousHostId === before.userId
  const isHosting = selectMe(before)?.role === 'host'
  return (
    isHosting &&
    (data.action === 'role' || (data.action === 'left' && !!data.isRemoved))
  )
}

export const showActivity = (title: string, image?: string | null): void => {
  if (isInTheWay()) return
  toast({ id: ID, kind: 'info', title, image: image ?? undefined })
}
