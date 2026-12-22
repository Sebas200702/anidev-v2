/**
 * Passing lines over the picture.
 *
 * @module domains/party/session/notices
 */
import { partySessionStore } from './store'

const NOTICE_MS = 4500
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

/** Shows `text` for a moment, next to the picture of who it is about. */
export const tell = (text: string, actorId?: string): void => {
  const id = crypto.randomUUID()
  partySessionStore.setState((state) => ({
    notices: [...state.notices, { id, actorId, text }].slice(-MAX_NOTICES),
  }))
  dropLater('notices', id, NOTICE_MS)
}
