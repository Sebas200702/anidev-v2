/**
 * Passing lines over the picture and between the chat messages.
 *
 * @module domains/party/session/notices
 */
import type { PartyChatMessage } from '@party/schemas'
import { partySessionStore } from './store'

/** Long enough to read a message without looking for it. */
const MESSAGE_MS = 8000
const MAX_NOTICES = 3

/** Takes an entry off the screen after `ms`. */
export const dropLater = (
  key: 'notices' | 'asks' | 'asked',
  id: string,
  ms: number
): void => {
  setTimeout(() => {
    partySessionStore.setState((state) => ({
      [key]: state[key].filter((entry) => entry.id !== id),
    }))
  }, ms)
}

/** Shows what someone wrote, for whoever is not looking at the chat. */
export const tellMessage = (message: PartyChatMessage): void => {
  const notice = { id: message.id, message }
  partySessionStore.setState((state) => ({
    notices: [...state.notices, notice].slice(-MAX_NOTICES),
  }))
  dropLater('notices', notice.id, MESSAGE_MS)
}

const MAX_MOMENTS = 50

/** Leaves `text` in the chat, between the messages. */
export const keepMoment = (text: string): void =>
  partySessionStore.setState(({ moments }) => ({
    moments: [
      ...moments,
      { id: crypto.randomUUID(), text, sentAt: Date.now() },
    ].slice(-MAX_MOMENTS),
  }))
