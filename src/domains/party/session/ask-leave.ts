/**
 * Leaving the room, from its header or from the player: one question for both.
 *
 * @module domains/party/session/ask-leave
 * @remarks
 * Everybody is asked first. The host is also told what happens to the room,
 * because it passes to someone else or closes.
 */
import { confirmAction, type ConfirmOptions } from '@components/confirm'
import { closeRoom } from './manage'
import { selectHeir, selectMe } from './selectors'
import { partySessionStore } from './store'

type Question = Omit<ConfirmOptions, 'anchor'>

const hostQuestion = (): Question => {
  const state = partySessionStore.getState()
  const heir = selectHeir(state)
  return {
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
  }
}

const GUEST_QUESTION: Question = {
  title: 'Leave the room?',
  body: 'The party goes on without you.',
  confirmLabel: 'Leave',
  cancelLabel: 'Stay',
  tone: 'default',
}

/** @returns How they want out, or `null` to stay */
export const askToDepart = async (
  anchor?: HTMLElement
): Promise<'leave' | 'close' | null> => {
  const state = partySessionStore.getState()
  const question =
    selectMe(state)?.role === 'host' ? hostQuestion() : GUEST_QUESTION
  const answer = await confirmAction({ anchor, ...question })
  // The room may have ended while the question was open.
  if (!answer || partySessionStore.getState().code !== state.code) return null
  return answer === 'close' ? 'close' : 'leave'
}

/**
 * @param leave - Leaves the room, keeping it open
 * @returns `false` when they stayed
 */
export const askToLeave = async (
  leave: () => void,
  anchor?: HTMLElement
): Promise<boolean> => {
  const departure = await askToDepart(anchor)
  if (!departure) return false
  if (departure === 'close' && !(await closeRoom())) return false
  leave()
  return true
}
