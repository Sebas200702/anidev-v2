/**
 * Leaving the room, from its header or from the player: one question for both.
 *
 * @module domains/party/session/ask-leave
 * @remarks
 * A guest just goes (they can come back). The host is asked first, because
 * the room passes to someone else or closes.
 */
import { confirmAction } from '@components/confirm'
import { closeRoom } from './manage'
import { selectHeir, selectMe } from './selectors'
import { partySessionStore } from './store'

/**
 * @param leave - Leaves the room, keeping it open
 * @returns `false` when they stayed
 */
export const askToLeave = async (
  leave: () => void,
  anchor?: HTMLElement
): Promise<boolean> => {
  const state = partySessionStore.getState()
  if (selectMe(state)?.role !== 'host') {
    leave()
    return true
  }
  const heir = selectHeir(state)
  const answer = await confirmAction({
    anchor,
    title: 'Leave the room?',
    body: heir
      ? `${heir.name} becomes host and the party goes on. Closing ends it for all ${state.members.length}.`
      : 'Nobody else is here, so the room closes when you go.',
    confirmLabel: heir ? `Leave, ${heir.name} hosts` : 'Leave and close it',
    cancelLabel: 'Stay',
    tone: heir ? 'default' : 'danger',
    alternatives: heir
      ? [{ id: 'close', label: 'Close for everyone' }]
      : undefined,
  })
  // The room may have ended while the question was open.
  if (!answer || partySessionStore.getState().code !== state.code) return false
  if (answer === 'close' && !(await closeRoom())) return false
  leave()
  return true
}
