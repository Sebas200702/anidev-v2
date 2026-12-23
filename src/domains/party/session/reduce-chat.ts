/**
 * Applies a `chat` event.
 *
 * @module domains/party/session/reduce-chat
 * @remarks
 * A message can arrive twice: in the snapshot and live, or as the answer to
 * sending it and live. Its id tells.
 */
import { CHAT_HISTORY_LENGTH } from '@party/constants'
import type { ChatData } from './event-types'
import type { PartySessionState } from './types'

export const reduceChat = (
  state: PartySessionState,
  data: ChatData
): PartySessionState => {
  if (data.action === 'snapshot') return { ...state, messages: data.messages }
  const { message } = data
  if (state.messages.some(({ id }) => id === message.id)) return state
  const isSeen = state.isChatOpen || message.userId === state.userId
  return {
    ...state,
    messages: [...state.messages, message].slice(-CHAT_HISTORY_LENGTH),
    unread: isSeen ? state.unread : state.unread + 1,
  }
}
