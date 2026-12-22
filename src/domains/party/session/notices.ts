/**
 * Passing lines over the picture.
 *
 * @module domains/party/session/notices
 */
import type { PartyChatMessage } from '@party/schemas'
import { partySessionStore } from './store'
import type { PartyNotice } from './types'

const NOTICE_MS = 4500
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

const show = (notice: PartyNotice, ms: number) => {
  partySessionStore.setState((state) => ({
    notices: [...state.notices, notice].slice(-MAX_NOTICES),
  }))
  dropLater('notices', notice.id, ms)
}

/** Shows `text` for a moment, next to the picture of who it is about. */
export const tell = (text: string, actorId?: string): void =>
  show({ id: crypto.randomUUID(), actorId, text }, NOTICE_MS)

/** Shows what someone wrote, for whoever is not looking at the chat. */
export const tellMessage = (message: PartyChatMessage): void =>
  show(
    { id: message.id, actorId: message.userId, text: message.text, message },
    MESSAGE_MS
  )

const MAX_MOMENTS = 50

/** Leaves `text` in the chat, between the messages. */
export const keepMoment = (text: string): void =>
  partySessionStore.setState(({ moments }) => ({
    moments: [
      ...moments,
      { id: crypto.randomUUID(), text, sentAt: Date.now() },
    ].slice(-MAX_MOMENTS),
  }))
