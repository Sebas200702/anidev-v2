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
import { clientText } from '@shared/i18n/translate/client'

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
    title: clientText('Leave the room?'),
    body: heir
      ? clientText(
          '{name} becomes host and the party goes on. Closing ends it for all {count}.',
          { name: heir.name, count: state.members.length }
        )
      : clientText('Nobody else is here, so the room closes when you go.'),
    confirmLabel: heir
      ? clientText('Leave, {name} hosts', { name: heir.name })
      : clientText('Leave and close it'),
    cancelLabel: clientText('Stay'),
    tone: heir ? 'default' : 'danger',
    alternatives: heir
      ? [{ id: 'close', label: clientText('Close for everyone') }]
      : undefined,
  })
  // The room may have ended while the question was open.
  if (!answer || partySessionStore.getState().code !== state.code) return false
  if (answer === 'close' && !(await closeRoom())) return false
  leave()
  return true
}
