/**
 * Writing in the room's chat and keeping track of what was read.
 *
 * @module domains/party/session/chat
 */
import type { PartyChatMessage } from '@party/schemas'
import { type PartyAnswer, callParty } from './api'
import { reduceChat } from './reduce-chat'
import { partySessionStore } from './store'

/** Sends `text`; it shows as soon as the server accepts it. */
export const sayInRoom = async (
  text: string
): Promise<PartyAnswer<PartyChatMessage>> => {
  const { code } = partySessionStore.getState()
  const answer = await callParty<PartyChatMessage>('POST', `/${code}/chat`, {
    text,
  })
  const message = answer.data
  if (message && partySessionStore.getState().code === code)
    partySessionStore.setState((state) =>
      reduceChat(state, { action: 'message', message })
    )
  return answer
}

/** Tells whether the chat is on screen; opening it marks everything as read. */
export const setChatOpen = (isChatOpen: boolean): void =>
  partySessionStore.setState((state) => ({
    isChatOpen,
    unread: isChatOpen ? 0 : state.unread,
  }))
